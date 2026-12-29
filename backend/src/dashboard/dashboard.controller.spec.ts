import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtStrategy } from '../auth/jwt.strategy';
import { sessionFingerprint } from '../auth/session-fingerprint';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

type Published = { published: boolean };
type Contact = { read: boolean; deletedAt: Date | null };
let posts: Published[] = [];
let projects: Published[] = [];
let contacts: Contact[] = [];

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
    count: jest.fn(({ where }: { where: { published: boolean } }) =>
      Promise.resolve(
        posts.filter((item) => item.published === where.published).length,
      ),
    ),
  },
  project: {
    count: jest.fn(({ where }: { where: { published: boolean } }) =>
      Promise.resolve(
        projects.filter((item) => item.published === where.published).length,
      ),
    ),
  },
  contact: {
    count: jest.fn(
      ({ where }: { where: { deletedAt: null; read?: boolean } }) =>
        Promise.resolve(
          contacts.filter(
            (item) =>
              item.deletedAt === null &&
              (where.read === undefined || item.read === where.read),
          ).length,
        ),
    ),
  },
};

describe('Dashboard statistics (HTTP)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const previousSecret = process.env.JWT_SECRET;
  const secret = 'jwt-dashboard-test-only';

  beforeAll(async () => {
    process.env.JWT_SECRET = secret;
    const module = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret })],
      controllers: [DashboardController],
      providers: [
        DashboardService,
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
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    posts = [];
    projects = [];
    contacts = [];
  });

  const url = '/admin/dashboard/stats';
  const auth = () =>
    `Bearer ${jwt.sign({ sub: 'admin', sv: sessionFingerprint('fixture-hash') })}`;

  it('rejects anonymous and invalid credentials without querying records', async () => {
    await request(app.getHttpServer()).get(url).expect(401);
    await request(app.getHttpServer())
      .get(url)
      .set('Authorization', 'Bearer invalid')
      .expect(401);
    expect(prisma.post.count).not.toHaveBeenCalled();
    expect(prisma.project.count).not.toHaveBeenCalled();
    expect(prisma.contact.count).not.toHaveBeenCalled();
  });

  it('returns explicit zero counts with private no-store caching', async () => {
    await request(app.getHttpServer())
      .get(url)
      .set('Authorization', auth())
      .expect('Cache-Control', 'private, no-store')
      .expect(200, {
        posts: { published: 0, drafts: 0 },
        projects: { published: 0, drafts: 0 },
        messages: { received: 0, unread: 0 },
      });
  });

  it('counts publication and reading states without loading or modifying records', async () => {
    posts = [{ published: true }, { published: true }, { published: false }];
    projects = [
      { published: true },
      { published: false },
      { published: false },
    ];
    contacts = [
      { read: false, deletedAt: null },
      { read: true, deletedAt: null },
      { read: false, deletedAt: new Date() },
    ];
    await request(app.getHttpServer())
      .get(url)
      .set('Authorization', auth())
      .expect(200, {
        posts: { published: 2, drafts: 1 },
        projects: { published: 1, drafts: 2 },
        messages: { received: 2, unread: 1 },
      });
    expect(prisma.post.count).toHaveBeenCalledWith({
      where: { published: true },
    });
    expect(prisma.post.count).toHaveBeenCalledWith({
      where: { published: false },
    });
    expect(prisma.project.count).toHaveBeenCalledWith({
      where: { published: true },
    });
    expect(prisma.project.count).toHaveBeenCalledWith({
      where: { published: false },
    });
    expect(prisma.contact.count).toHaveBeenCalledWith({
      where: { deletedAt: null },
    });
    expect(prisma.contact.count).toHaveBeenCalledWith({
      where: { deletedAt: null, read: false },
    });
  });
});
