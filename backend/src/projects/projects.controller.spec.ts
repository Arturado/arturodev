import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { Prisma } from '@prisma/client';
import { JwtStrategy } from '../auth/jwt.strategy';
import { sessionFingerprint } from '../auth/session-fingerprint';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';

const published = { id: 'p1', slug: 'publicado', published: true };
const draft = { id: 'p2', slug: 'borrador', published: false };
const projects = [published, draft];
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
  project: {
    findMany: jest.fn(({ where }: Prisma.ProjectFindManyArgs) =>
      projects.filter(
        (p) =>
          where?.published === undefined || p.published === where.published,
      ),
    ),
    findUnique: jest.fn(
      ({ where }: Prisma.ProjectFindUniqueArgs) =>
        projects.find(
          (p) =>
            p.slug === where.slug &&
            (where.published === undefined || p.published === where.published),
        ) ?? null,
    ),
    update: jest.fn(({ where, data }: Prisma.ProjectUpdateArgs) => ({
      id: where.id,
      ...data,
    })),
  },
};

describe('Projects content security (HTTP)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const previousJwtSecret = process.env.JWT_SECRET;
  const secret = 'jwt-projects-test-only';

  beforeAll(async () => {
    process.env.JWT_SECRET = secret;
    const module = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret })],
      controllers: [ProjectsController],
      providers: [
        ProjectsService,
        JwtStrategy,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.init();
    jwt = module.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
  });

  const http = () => request(app.getHttpServer());
  const auth = () =>
    `Bearer ${jwt.sign({ sub: 'admin', sv: sessionFingerprint('fixture-hash') })}`;

  it('lists only published projects, even with a draft query parameter', () =>
    http().get('/projects?published=false').expect(200, [published]));

  it('returns a published project by slug', () =>
    http().get('/projects/publicado').expect(200, published));

  it.each(['borrador', 'inexistente'])('returns 404 for %s', (slug) =>
    http().get(`/projects/${slug}`).expect(404),
  );

  it('requires a valid JWT to list all projects', async () => {
    await http().get('/projects/admin/all').expect(401);
    await http()
      .get('/projects/admin/all')
      .set('Authorization', 'Bearer invalid')
      .expect(401);
    await http()
      .get('/projects/admin/all')
      .set('Authorization', auth())
      .expect('Cache-Control', 'private, no-store')
      .expect(200, projects);
  });

  it('allows admins to edit drafts and preserves protected reorder', async () => {
    await http().put('/projects/p2').send({ published: true }).expect(401);
    await http()
      .put('/projects/p2')
      .set('Authorization', auth())
      .send({ published: true })
      .expect(200, { id: 'p2', published: true });
    await http()
      .put('/projects/reorder')
      .set('Authorization', auth())
      .send({ ids: ['p2', 'p1'] })
      .expect(200, [
        { id: 'p2', order: 0 },
        { id: 'p1', order: 1 },
      ]);
  });
});
