import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtStrategy } from '../auth/jwt.strategy';
import { sessionFingerprint } from '../auth/session-fingerprint';
import { AllExceptionsFilter } from '../common/all-exceptions.filter';
import { PrismaService } from '../prisma/prisma.service';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';

const input = {
  postId: 'published-post',
  name: 'Example Visitor',
  email: 'visitor@example.invalid',
  content: 'A legitimate comment',
  recaptchaToken: 'captcha-fixture-only',
};
const publicComment = {
  id: 'comment-1',
  postId: input.postId,
  name: input.name,
  content: input.content,
  approved: false,
  createdAt: '2026-01-01T00:00:00.000Z',
};
const approvedComment = { ...publicComment, approved: true };
const adminComment = {
  ...approvedComment,
  email: input.email,
  post: { title: 'Post', slug: 'post' },
};
const validCaptcha = {
  success: true,
  action: 'comment',
  hostname: 'example.invalid',
  score: 0.8,
};
const prisma = {
  user: {
    findUnique: jest.fn(() =>
      Promise.resolve({
        id: 'admin',
        email: 'admin@example.invalid',
        password: 'fixture-hash',
      }),
    ),
  },
  comment: {
    create: jest.fn(({ data }: Prisma.CommentCreateArgs) => {
      const connect = data.post?.connect;
      if (connect?.id !== input.postId || connect.published !== true) {
        throw new Prisma.PrismaClientKnownRequestError('Fixture not found', {
          code: 'P2025',
          clientVersion: '5.22.0',
        });
      }
      return publicComment;
    }),
    findMany: jest.fn((args: Prisma.CommentFindManyArgs) => {
      if (!args.where) return [adminComment];
      return args.where.postId === input.postId ? [approvedComment] : [];
    }),
    update: jest.fn(() => adminComment),
    delete: jest.fn(() => adminComment),
  },
};

const captchaResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe('Public comments and administrative permissions (HTTP)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  let captcha: jest.SpiedFunction<typeof fetch>;
  const previousEnv = {
    JWT_SECRET: process.env.JWT_SECRET,
    RECAPTCHA_SECRET_KEY: process.env.RECAPTCHA_SECRET_KEY,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
  };
  const secret = 'jwt-comments-fixture-only';

  beforeAll(async () => {
    process.env.JWT_SECRET = secret;
    process.env.RECAPTCHA_SECRET_KEY = 'recaptcha-fixture-only';
    process.env.CORS_ORIGINS =
      'https://example.invalid,https://www.example.invalid';
    const module = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret })],
      controllers: [CommentsController],
      providers: [
        CommentsService,
        JwtStrategy,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
    jwt = module.get(JwtService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    captcha = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => Promise.resolve(captchaResponse(validCaptcha)));
  });

  afterEach(() => jest.restoreAllMocks());
  afterAll(async () => {
    await app.close();
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const http = () => request(app.getHttpServer());
  const create = (body: object) => http().post('/comments').send(body);
  const auth = () =>
    `Bearer ${jwt.sign({ sub: 'admin', sv: sessionFingerprint('fixture-hash') })}`;
  const publicSelect = {
    id: true,
    postId: true,
    name: true,
    content: true,
    approved: true,
    createdAt: true,
  };

  it('creates only a pending comment with explicit fields and a published post connection', async () => {
    await create(input).expect(201, publicComment);
    expect(prisma.comment.create).toHaveBeenCalledWith({
      data: {
        post: { connect: { id: input.postId, published: true } },
        name: input.name,
        email: input.email,
        content: input.content,
        approved: false,
      },
      select: publicSelect,
    });
    expect(captcha.mock.calls[0][0]).toBe(
      'https://www.google.com/recaptcha/api/siteverify',
    );
    expect(captcha.mock.calls[0][1]?.method).toBe('POST');
    expect(captcha.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
    const form = captcha.mock.calls[0][1]?.body as URLSearchParams;
    expect(form.get('response')).toBe(input.recaptchaToken);
    expect(form.get('secret')).toBe('recaptcha-fixture-only');
  });

  it.each([
    { approved: true },
    { id: 'arbitrary-id' },
    { createdAt: '2026-01-01' },
    { post: { connect: { id: 'another-post' } } },
    { unknownField: 'fixture' },
  ])(
    'rejects internal fields despite the global non-forbidding whitelist (%j)',
    async (extra) => {
      await create({ ...input, ...extra }).expect(400);
      expect(captcha).not.toHaveBeenCalled();
      expect(prisma.comment.create).not.toHaveBeenCalled();
    },
  );

  it.each([
    { postId: '' },
    { postId: ['published-post'] },
    { name: '  ' },
    { email: 'invalid' },
    { content: 'x'.repeat(5001) },
    { recaptchaToken: '' },
  ])('rejects invalid DTO fields (%j)', async (extra) => {
    await create({ ...input, ...extra }).expect(400);
    expect(captcha).not.toHaveBeenCalled();
    expect(prisma.comment.create).not.toHaveBeenCalled();
  });

  it.each(['unpublished-post', 'missing-post'])(
    'rejects absent or unpublished post (%s) via the write constraint',
    async (postId) => {
      await create({ ...input, postId }).expect(404);
      expect(prisma.comment.create.mock.calls[0][0].data).toMatchObject({
        post: { connect: { id: postId, published: true } },
      });
    },
  );

  it('only returns public fields on approved comments of a published post', async () => {
    await http()
      .get('/comments')
      .query({ postId: input.postId })
      .expect(200, [approvedComment]);
    expect(prisma.comment.findMany).toHaveBeenCalledWith({
      where: {
        postId: input.postId,
        approved: true,
        post: { published: true },
      },
      orderBy: { createdAt: 'desc' },
      select: publicSelect,
    });
    await http().get('/comments?postId=unpublished-post').expect(200, []);
  });

  it('rejects missing, repeated or additional query fields without reading comments', async () => {
    await http().get('/comments').expect(400);
    await http()
      .get('/comments?postId=published-post&postId=unpublished-post')
      .expect(400);
    await http()
      .get('/comments?postId=published-post&approved=false')
      .expect(400);
    expect(prisma.comment.findMany).not.toHaveBeenCalled();
  });

  it.each([
    { success: false },
    { score: 0.49 },
    { score: 1.1 },
    { score: '0.9' },
    { action: 'contact' },
    { hostname: 'untrusted.example.invalid' },
    { hostname: 'example.invalid.other.invalid' },
  ])('rejects incorrect captcha responses (%j)', async (extra) => {
    captcha.mockResolvedValueOnce(
      captchaResponse({ ...validCaptcha, ...extra }),
    );
    await create(input).expect(400);
    expect(prisma.comment.create).not.toHaveBeenCalled();
  });

  it('fails closed on invalid captcha JSON, non-success HTTP, timeout, or missing secret', async () => {
    const timeout = jest.spyOn(AbortSignal, 'timeout');
    captcha.mockResolvedValueOnce(new Response('invalid JSON'));
    await create(input).expect(400);
    captcha.mockResolvedValueOnce(captchaResponse(validCaptcha, 503));
    await create(input).expect(400);
    captcha.mockRejectedValueOnce(new DOMException('Timeout', 'TimeoutError'));
    await create(input).expect(400);
    expect(timeout).toHaveBeenCalledWith(5000);
    delete process.env.RECAPTCHA_SECRET_KEY;
    try {
      await create(input).expect(400);
      expect(captcha).toHaveBeenCalledTimes(3);
    } finally {
      process.env.RECAPTCHA_SECRET_KEY = 'recaptcha-fixture-only';
    }
    expect(prisma.comment.create).not.toHaveBeenCalled();
  });

  it('serializes the captcha token as a single form parameter', async () => {
    const recaptchaToken = 'fixture&extra=example';
    await create({ ...input, recaptchaToken }).expect(201);
    const form = captcha.mock.calls[0][1]?.body as URLSearchParams;
    expect(form.get('response')).toBe(recaptchaToken);
    expect(form.has('extra')).toBe(false);
  });

  it('maintains JWT-only administrative listing, approval and deletion including private email', async () => {
    await http().get('/comments/admin').expect(401);
    await http().put('/comments/comment-1/approve').expect(401);
    await http()
      .delete('/comments/comment-1')
      .set('Authorization', 'Bearer invalid')
      .expect(401);
    expect(prisma.comment.update).not.toHaveBeenCalled();
    expect(prisma.comment.delete).not.toHaveBeenCalled();
    await http()
      .get('/comments/admin')
      .set('Authorization', auth())
      .expect(200, [adminComment]);
    await http()
      .put('/comments/comment-1/approve')
      .set('Authorization', auth())
      .expect(200);
    expect(prisma.comment.update).toHaveBeenCalledWith({
      where: { id: 'comment-1' },
      data: { approved: true },
    });
    await http()
      .delete('/comments/comment-1')
      .set('Authorization', auth())
      .expect(200);
    expect(prisma.comment.delete).toHaveBeenCalledWith({
      where: { id: 'comment-1' },
    });
  });
});
