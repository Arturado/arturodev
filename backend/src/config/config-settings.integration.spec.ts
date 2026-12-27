import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtStrategy } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigController } from './config.controller';
import { ConfigService } from './config.service';

describe('Settings contract (local HTTP)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  const values = new Map<string, string>([
    ['site_name', 'Nombre legacy'],
    ['show_blog', 'false'],
  ]);
  const prisma = {
    config: {
      findMany: jest.fn(() =>
        Promise.resolve([...values].map(([key, value]) => ({ key, value }))),
      ),
      upsert: jest.fn(
        ({
          where,
          update,
        }: {
          where: { key: string };
          update: { value: string };
        }) => {
          values.set(where.key, update.value);
          return Promise.resolve({ key: where.key, value: update.value });
        },
      ),
    },
  };
  const previousSecret = process.env.JWT_SECRET;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'local-settings-test-only';
    const module = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret: process.env.JWT_SECRET }),
      ],
      controllers: [ConfigController],
      providers: [
        ConfigService,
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

  it('loads legacy fields and defaults, protects writes, persists bilingual footer and rejects bad URLs', async () => {
    const http = () => request(app.getHttpServer());
    const initial = await http().get('/config').expect(200);
    const initialConfig = initial.body as Record<string, string>;
    expect(initialConfig.site_name).toBe('Nombre legacy');
    expect(initialConfig.footer_copyright).toBe('');
    await http()
      .put('/config')
      .send({ footer_copyright: 'Mi texto' })
      .expect(401);
    const token = jwt.sign({
      sub: 'local-test-user',
      email: 'local@example.com',
    });
    const auth = `Bearer ${token}`;
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({
        footer_copyright: 'Texto editorial',
        footer_link_1_label_es: 'Portafolio',
        footer_link_1_label_en: 'Portfolio',
        footer_link_1_href: '/#work',
      })
      .expect(200);
    const reloaded = await http().get('/config').expect(200);
    expect(reloaded.body).toMatchObject({
      site_name: 'Nombre legacy',
      footer_copyright: 'Texto editorial',
      footer_link_1_label_es: 'Portafolio',
      footer_link_1_label_en: 'Portfolio',
      footer_link_1_href: '/#work',
    });
    const ordered = JSON.stringify({
      version: 1,
      links: [
        { labelEs: 'Blog', labelEn: 'Blog', href: '/blog' },
        { labelEs: 'Proyectos', labelEn: 'Projects', href: '/#work' },
      ],
    });
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({ footer_links_v1: ordered })
      .expect(200);
    const afterListSave = await http().get('/config').expect(200);
    expect((afterListSave.body as Record<string, string>).footer_links_v1).toBe(
      ordered,
    );
    expect(
      (afterListSave.body as Record<string, string>).footer_link_1_href,
    ).toBe('/#work');
    const writes = prisma.config.upsert.mock.calls.length;
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({ footer_link_1_href: 'javascript:alert(1)' })
      .expect(400);
    expect(prisma.config.upsert).toHaveBeenCalledTimes(writes);
  });
});
