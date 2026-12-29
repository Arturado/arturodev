import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { Prisma } from '@prisma/client';
import { JwtStrategy } from '../auth/jwt.strategy';
import { sessionFingerprint } from '../auth/session-fingerprint';
import { PrismaService } from '../prisma/prisma.service';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

const published = {
  id: 'p1',
  slug: 'publicado',
  published: true,
  category: { slug: 'web' },
};
const draft = {
  id: 'p2',
  slug: 'borrador',
  published: false,
  category: { slug: 'web' },
};
const posts = [published, draft];
const payload = {
  slug: 'nuevo',
  title: 'Nuevo',
  excerpt: 'Resumen',
  content: '<p>Artículo</p>',
  readTime: '1 min',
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
  post: {
    findMany: jest.fn(({ where }: Prisma.PostFindManyArgs) =>
      posts.filter(
        (p) =>
          (where?.published === undefined || p.published === where.published) &&
          (!where?.category ||
            p.category.slug ===
              ('slug' in where.category ? where.category.slug : undefined)),
      ),
    ),
    findUnique: jest.fn(
      ({ where }: Prisma.PostFindUniqueArgs) =>
        posts.find(
          (p) =>
            p.slug === where.slug &&
            (where.published === undefined || p.published === where.published),
        ) ?? null,
    ),
    create: jest.fn(({ data }: Prisma.PostCreateArgs) => ({
      published: true,
      ...data,
    })),
    update: jest.fn(({ where, data }: Prisma.PostUpdateArgs) => ({
      id: where.id,
      ...data,
    })),
    delete: jest.fn(({ where }: Prisma.PostDeleteArgs) => ({ id: where.id })),
  },
};

describe('Posts content security (HTTP)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const previousJwtSecret = process.env.JWT_SECRET;
  const previousBlogSecret = process.env.BLOG_API_SECRET;
  const jwtSecret = 'jwt-posts-test-only';
  const blogSecret = 'blog-posts-test-only';

  beforeAll(async () => {
    process.env.JWT_SECRET = jwtSecret;
    process.env.BLOG_API_SECRET = blogSecret;
    const module = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret: jwtSecret })],
      controllers: [PostsController],
      providers: [
        PostsService,
        JwtStrategy,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
    jwt = module.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
    if (previousBlogSecret === undefined) delete process.env.BLOG_API_SECRET;
    else process.env.BLOG_API_SECRET = previousBlogSecret;
  });

  beforeEach(() => jest.clearAllMocks());
  const http = () => request(app.getHttpServer());
  const auth = () =>
    `Bearer ${jwt.sign({ sub: 'admin', sv: sessionFingerprint('fixture-hash') })}`;

  it('lists only published posts, including category filtering', async () => {
    await http().get('/posts?published=false').expect(200, [published]);
    await http().get('/posts?category=web').expect(200, [published]);
    await http().get('/posts?category=other').expect(200, []);
  });

  it('returns a published post by slug', () =>
    http().get('/posts/publicado').expect(200, published));
  it.each(['borrador', 'inexistente'])('returns 404 for %s', (slug) =>
    http().get(`/posts/${slug}`).expect(404),
  );

  it('only allows JWT admin to list drafts', async () => {
    await http().get('/posts/admin/all').expect(401);
    await http()
      .get('/posts/admin/all')
      .set('x-api-key', blogSecret)
      .expect(401);
    await http()
      .get('/posts/admin/all')
      .set('Authorization', auth())
      .expect('Cache-Control', 'private, no-store')
      .expect(200, posts);
    await http()
      .get('/posts/borrador')
      .set('x-api-key', blogSecret)
      .expect(404);
  });

  it.each([undefined, false, true, null])(
    'forces published=false with API key (input %s)',
    async (published) => {
      await http()
        .post('/posts')
        .set('x-api-key', blogSecret)
        .send({ ...payload, published })
        .expect(201, { ...payload, published: false });
      expect(prisma.post.create).toHaveBeenCalledWith({
        data: { ...payload, published: false },
      });
    },
  );

  it('supports the Gemini generator headers and rejects publication even with a valid JWT and key', async () => {
    await http()
      .post('/posts')
      .set('x-api-key', blogSecret)
      .set('Authorization', `Bearer ${blogSecret}`)
      .send({ ...payload, published: false })
      .expect(201, { ...payload, published: false });
    await http()
      .post('/posts')
      .set('x-api-key', blogSecret)
      .set('Authorization', auth())
      .send({ ...payload, published: true })
      .expect(201, { ...payload, published: false });
  });

  it('rejects anonymous, invalid key and invalid DTO creations', async () => {
    await http().post('/posts').send(payload).expect(401);
    await http()
      .post('/posts')
      .set('x-api-key', 'invalid')
      .set('Authorization', auth())
      .send(payload)
      .expect(401);
    await http()
      .post('/posts')
      .set('x-api-key', blogSecret)
      .send({ ...payload, published: 'true' })
      .expect(400);
    expect(prisma.post.create).not.toHaveBeenCalled();
  });

  it('denies API key edits and deletions, including the generator Bearer header', async () => {
    await http()
      .put('/posts/p2')
      .set('x-api-key', blogSecret)
      .set('Authorization', `Bearer ${blogSecret}`)
      .send({ published: true })
      .expect(401);
    await http().delete('/posts/p2').set('x-api-key', blogSecret).expect(401);
    expect(prisma.post.update).not.toHaveBeenCalled();
    expect(prisma.post.delete).not.toHaveBeenCalled();
  });

  it('allows JWT admin to create published posts, edit drafts and delete', async () => {
    await http()
      .post('/posts')
      .set('Authorization', auth())
      .send({ ...payload, published: true })
      .expect(201, { ...payload, published: true });
    await http()
      .put('/posts/p2')
      .set('Authorization', auth())
      .send({ published: true })
      .expect(200);
    expect(prisma.post.update).toHaveBeenCalledWith({
      where: { id: 'p2' },
      data: { published: true, category: { disconnect: true } },
    });
    await http()
      .delete('/posts/p2')
      .set('Authorization', auth())
      .expect(200, { id: 'p2' });
  });
});
