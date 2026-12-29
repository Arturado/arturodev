import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtStrategy } from '../auth/jwt.strategy';
import { sessionFingerprint } from '../auth/session-fingerprint';
import { AllExceptionsFilter } from '../common/all-exceptions.filter';
import { PrismaService } from '../prisma/prisma.service';
import { ContactController } from './contact.controller';
import { ContactService } from './contact.service';
import { ContactRequestService } from './contact-request.service';

const input = {
  name: 'Fixture Visitor',
  email: 'visitor@example.invalid',
  message: 'Fixture message',
  recaptchaToken: 'fixture-token',
};
const record = {
  id: 'fixture-id',
  name: input.name,
  email: input.email,
  message: input.message,
  read: false,
  createdAt: '2026-01-01T00:00:00.000Z',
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
  contact: {
    create: jest.fn(() => ({ id: record.id })),
    findMany: jest.fn(() => [record]),
    findUnique: jest.fn(() => ({ kind: null as string | null })),
    update: jest.fn(() => ({ ...record, read: true })),
    delete: jest.fn(() => record),
  },
};
const validCaptcha = {
  success: true,
  action: 'contact',
  hostname: 'example.invalid',
  score: 0.8,
};
const captchaResponse = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status });

describe('Contact HTTP validation and persistence', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  let captcha: jest.SpiedFunction<typeof fetch>;
  const previousEnv = {
    JWT_SECRET: process.env.JWT_SECRET,
    RECAPTCHA_SECRET_KEY: process.env.RECAPTCHA_SECRET_KEY,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
  };
  const secret = 'jwt-contact-fixture-only';

  beforeAll(async () => {
    process.env.JWT_SECRET = secret;
    process.env.RECAPTCHA_SECRET_KEY = 'recaptcha-fixture-only';
    process.env.CORS_ORIGINS = 'https://example.invalid';
    const module = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret })],
      controllers: [ContactController],
      providers: [
        ContactService,
        { provide: ContactRequestService, useValue: { create: jest.fn() } },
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
  const create = (body: object) => http().post('/contact').send(body);
  const auth = () =>
    `Bearer ${jwt.sign({ sub: 'admin', sv: sessionFingerprint('fixture-hash') })}`;

  it('persists only visitor fields and returns a minimal receipt', async () => {
    await create(input).expect(201, { ok: true, id: record.id });
    expect(prisma.contact.create).toHaveBeenCalledWith({
      data: { name: input.name, email: input.email, message: input.message },
      select: { id: true },
    });
    expect(captcha.mock.calls[0][0]).toBe(
      'https://www.google.com/recaptcha/api/siteverify',
    );
    const options = captcha.mock.calls[0][1];
    expect(options?.signal).toBeInstanceOf(AbortSignal);
    expect(options?.redirect).toBe('error');
    const form = options?.body as URLSearchParams;
    expect(form.get('response')).toBe(input.recaptchaToken);
    expect(form.get('secret')).toBe('recaptcha-fixture-only');
  });

  it.each([
    { read: true },
    { id: 'arbitrary' },
    { createdAt: '2026-01-01' },
    { extra: true },
  ])(
    'rejects forbidden fields before captcha or Prisma (%j)',
    async (extra) => {
      await create({ ...input, ...extra }).expect(400);
      expect(captcha).not.toHaveBeenCalled();
      expect(prisma.contact.create).not.toHaveBeenCalled();
    },
  );

  it.each([
    { name: ' ' },
    { name: 'x'.repeat(121) },
    { email: 'invalid' },
    { message: '' },
    { message: 'x'.repeat(5001) },
    { recaptchaToken: '' },
    { recaptchaToken: ['invalid'] },
  ])('rejects invalid required fields (%j)', async (extra) => {
    await create({ ...input, ...extra }).expect(400);
    expect(prisma.contact.create).not.toHaveBeenCalled();
  });

  it.each([
    { success: false },
    { score: 0.69 },
    { score: 1.1 },
    { score: '0.8' },
    { action: 'comment' },
    { hostname: 'not-example.invalid' },
  ])('rejects invalid captcha claims (%j)', async (extra) => {
    captcha.mockResolvedValueOnce(
      captchaResponse({ ...validCaptcha, ...extra }),
    );
    await create(input).expect(400);
    expect(prisma.contact.create).not.toHaveBeenCalled();
  });

  it('fails closed on verifier error, timeout or absent secret', async () => {
    captcha.mockResolvedValueOnce(captchaResponse(validCaptcha, 503));
    await create(input).expect(400);
    captcha.mockRejectedValueOnce(new DOMException('Timeout', 'TimeoutError'));
    await create(input).expect(400);
    delete process.env.RECAPTCHA_SECRET_KEY;
    try {
      await create(input).expect(400);
    } finally {
      process.env.RECAPTCHA_SECRET_KEY = 'recaptcha-fixture-only';
    }
    expect(prisma.contact.create).not.toHaveBeenCalled();
  });

  it('does not expose database error details or visitor email when persistence fails', async () => {
    prisma.contact.create.mockImplementationOnce(() => {
      throw new Error(input.email);
    });
    const response = await create(input).expect(503);
    expect(JSON.stringify(response.body)).not.toContain(input.email);
  });

  it('keeps list, read and delete behind JWT for the admin panel', async () => {
    await http().get('/contact').expect(401);
    await http().put('/contact/fixture-id/read').expect(401);
    await http().delete('/contact/fixture-id').expect(401);
    await http()
      .get('/contact')
      .set('Authorization', auth())
      .expect(200, [record]);
    expect(prisma.contact.findMany).toHaveBeenCalledWith({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        message: true,
        read: true,
        createdAt: true,
        kind: true,
        categoryId: true,
        requestData: true,
      },
    });
    await http()
      .put('/contact/fixture-id/read')
      .set('Authorization', auth())
      .expect(200);
    await http()
      .delete('/contact/fixture-id')
      .set('Authorization', auth())
      .expect(200);
    expect(prisma.contact.update).toHaveBeenCalledWith({
      where: { id: 'fixture-id' },
      data: { read: true },
    });
  });

  it('cancels and soft-deletes an R4 request without changing legacy deletion', async () => {
    prisma.contact.findUnique.mockReturnValueOnce({ kind: 'project' });
    await http()
      .delete('/contact/fixture-id')
      .set('Authorization', auth())
      .expect(200);
    expect(prisma.contact.delete).not.toHaveBeenCalled();
    const calls: unknown = prisma.contact.update.mock.calls;
    const update = (
      calls as Array<
        [
          {
            where: { id: string };
            data: {
              deletedAt: Date;
              notificationStatus: string;
              notificationLeaseId: string | null;
              notificationLeaseUntil: Date | null;
            };
          },
        ]
      >
    )[0][0];
    expect(update.where.id).toBe('fixture-id');
    expect(update.data.deletedAt).toBeInstanceOf(Date);
    expect(update.data.notificationStatus).toBe('cancelled');
    expect(update.data.notificationLeaseId).toBeNull();
    expect(update.data.notificationLeaseUntil).toBeNull();
  });
});
