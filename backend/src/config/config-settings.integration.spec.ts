import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtStrategy } from '../auth/jwt.strategy';
import { sessionFingerprint } from '../auth/session-fingerprint';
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
    user: {
      findUnique: jest.fn(() =>
        Promise.resolve({
          id: 'local-test-user',
          email: 'local@example.invalid',
          password: 'fixture-hash',
        }),
      ),
    },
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

  it('provides a compatible analytics default and protects independent updates', async () => {
    const http = () => request(app.getHttpServer());
    const initial = await http().get('/config').expect(200);
    expect(
      JSON.parse((initial.body as Record<string, string>).analytics_v1),
    ).toEqual({
      version: 1,
      enabled: true,
      gtmId: 'GTM-MWH2HPZ6',
    });
    const analytics_v1 = JSON.stringify({
      version: 1,
      enabled: false,
      gtmId: 'GTM-ABC1234',
    });
    await http().put('/config').send({ analytics_v1 }).expect(401);
    const auth = `Bearer ${jwt.sign({ sub: 'local-test-user', sv: sessionFingerprint('fixture-hash') })}`;
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({ analytics_v1 })
      .expect(200);
    const updated = await http().get('/config').expect(200);
    expect((updated.body as Record<string, string>).analytics_v1).toBe(
      analytics_v1,
    );
    expect((updated.body as Record<string, string>).site_name).toBe(
      'Nombre legacy',
    );
  });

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
      sv: sessionFingerprint('fixture-hash'),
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

  it('persists editorial documents independently of Settings updates', async () => {
    const http = () => request(app.getHttpServer());
    const auth = `Bearer ${jwt.sign({ sub: 'local-test-user', sv: sessionFingerprint('fixture-hash') })}`;
    const localized = { es: 'Texto', en: 'Text' };
    const services = JSON.stringify({
      version: 1,
      heading: { eyebrow: localized, title: localized, description: localized },
      items: [],
    });
    const collaboration = JSON.stringify({
      version: 1,
      heading: {
        eyebrow: localized,
        title: localized,
        description: { es: '', en: '' },
      },
      modes: [],
      method: { title: localized, steps: [] },
      cta: { label: { es: '', en: '' }, href: '' },
    });
    await http()
      .put('/config')
      .send({ services_editorial_v1: services })
      .expect(401);
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({ services_editorial_v1: services })
      .expect(200);
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({ collaboration_editorial_v1: collaboration })
      .expect(200);
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({ footer_copyright: 'Nuevo texto' })
      .expect(200);
    const reloaded = await http().get('/config').expect(200);
    const config = reloaded.body as Record<string, string>;
    expect(config.services_editorial_v1).toBe(services);
    expect(config.collaboration_editorial_v1).toBe(collaboration);
    expect(config.footer_copyright).toBe('Nuevo texto');
  });

  it('persists featured project IDs without changing other Config documents', async () => {
    const http = () => request(app.getHttpServer());
    const featured = JSON.stringify({
      version: 1,
      ids: ['project-one', 'project-two'],
    });
    await http()
      .put('/config')
      .send({ featured_projects_v1: featured })
      .expect(401);
    const auth = `Bearer ${jwt.sign({ sub: 'local-test-user', sv: sessionFingerprint('fixture-hash') })}`;
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({ featured_projects_v1: featured })
      .expect(200);
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({ footer_copyright: 'Footer actualizado' })
      .expect(200);
    const config = (await http().get('/config').expect(200)).body as Record<
      string,
      string
    >;
    expect(config.featured_projects_v1).toBe(featured);
    expect(config.services_editorial_v1).toBeTruthy();
    expect(config.collaboration_editorial_v1).toBeTruthy();
  });

  it('persists appearance presets without overwriting editorial documents', async () => {
    const http = () => request(app.getHttpServer());
    const auth = `Bearer ${jwt.sign({ sub: 'local-test-user', sv: sessionFingerprint('fixture-hash') })}`;
    const before = (await http().get('/config').expect(200)).body as Record<
      string,
      string
    >;
    await http()
      .put('/config')
      .send({ appearance_palette: 'warm' })
      .expect(401);
    await http()
      .put('/config')
      .set('Authorization', auth)
      .send({
        appearance_palette: 'warm',
        appearance_typography: 'alternative',
      })
      .expect(200);
    const config = (await http().get('/config').expect(200)).body as Record<
      string,
      string
    >;
    expect(config.appearance_palette).toBe('warm');
    expect(config.appearance_typography).toBe('alternative');
    expect(config.services_editorial_v1).toBe(before.services_editorial_v1);
    expect(config.featured_projects_v1).toBe(before.featured_projects_v1);
  });
});
