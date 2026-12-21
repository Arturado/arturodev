import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../prisma/prisma.service';
import { ContactController } from './contact.controller';
import { ContactService } from './contact.service';
import { ContactRequestService } from './contact-request.service';
import { R4_QUESTIONS } from './contact-request.contract';

const saved = new Map<string, { id: string; contentHash: string }>();
const prisma = {
  contact: {
    create: jest.fn(
      ({
        data,
      }: {
        data: {
          clientRequestId: string;
          contentHash: string;
          notificationStatus: string;
          kind: string;
          requestData: unknown;
        };
      }) => {
        if (saved.has(data.clientRequestId)) {
          throw new Prisma.PrismaClientKnownRequestError('duplicate', {
            code: 'P2002',
            clientVersion: '5.22.0',
          });
        }
        const row = {
          id: `fixture-${saved.size + 1}`,
          contentHash: data.contentHash,
        };
        saved.set(data.clientRequestId, row);
        return Promise.resolve({ id: row.id });
      },
    ),
    findUnique: jest.fn(({ where }: { where: { clientRequestId: string } }) =>
      Promise.resolve(saved.get(where.clientRequestId) ?? null),
    ),
  },
};

function project(categoryId: string) {
  const questions = R4_QUESTIONS[categoryId];
  const answers = Object.fromEntries(
    Object.entries(questions)
      .filter(([id]) => id !== 'store_platform')
      .map(([id, question]) => [
        id,
        question.type === 'multiple'
          ? [question.options[0]]
          : question.options[0],
      ]),
  ) as Record<string, string | string[]>;
  const payload: {
    categoryId: string;
    path: string;
    answers: Record<string, string | string[]>;
    description: string;
    timeframeId?: string;
    budget?: unknown;
  } = {
    categoryId,
    path: 'full',
    answers,
    description: 'A legitimate fixture description.',
    timeframeId: 'month',
  };
  return {
    schemaVersion: 1,
    kind: 'project',
    clientRequestId: randomUUID(),
    locale: 'es',
    contact: { name: 'Fixture Visitor', email: 'visitor@example.invalid' },
    consent: { accepted: true, version: 'r4-v1' },
    recaptchaToken: 'fixture-token',
    payload,
  };
}

describe('R4 contact request HTTP contract', () => {
  let app: INestApplication<App>;
  let captcha: jest.SpiedFunction<typeof fetch>;
  const prior = {
    RECAPTCHA_SECRET_KEY: process.env.RECAPTCHA_SECRET_KEY,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
  };

  beforeAll(async () => {
    process.env.RECAPTCHA_SECRET_KEY = 'fixture-secret';
    process.env.CORS_ORIGINS = 'https://example.invalid';
    const module = await Test.createTestingModule({
      controllers: [ContactController],
      providers: [
        ContactRequestService,
        { provide: ContactService, useValue: {} },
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
    await app.init();
  });

  beforeEach(() => {
    saved.clear();
    jest.clearAllMocks();
    captcha = jest
      .spyOn(global, 'fetch')
      .mockImplementation((_url, options) => {
        const token = (options?.body as URLSearchParams).get('response');
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: token !== 'bad-token',
              score: 0.9,
              hostname: 'example.invalid',
              action: 'contact_project',
            }),
          ),
        );
      });
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(async () => {
    await app.close();
    for (const [key, value] of Object.entries(prior)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const post = (body: object) =>
    request(app.getHttpServer()).post('/contact/requests').send(body);

  it('keeps five categories and nineteen approved category questions', () => {
    expect(Object.keys(R4_QUESTIONS)).toHaveLength(5);
    expect(
      Object.values(R4_QUESTIONS).reduce(
        (count, questions) => count + Object.keys(questions).length,
        0,
      ),
    ).toBe(19);
  });

  it.each(Object.keys(R4_QUESTIONS))(
    'accepts %s with a private-free receipt',
    async (categoryId) => {
      const result = await post(project(categoryId)).expect(202);
      expect(result.body).toEqual({ accepted: true, requestId: 'fixture-1' });
      expect(JSON.stringify(result.body)).not.toContain(
        'visitor@example.invalid',
      );
      expect(
        prisma.contact.create.mock.calls[0][0].data.notificationStatus,
      ).toBe('pending');
    },
  );

  it('preserves optional phone and an undefined budget choice without changing historical columns', async () => {
    const original = project('online_store');
    const body = {
      ...original,
      contact: { ...original.contact, phone: '+56912345678' },
      payload: { ...original.payload, budget: { mode: 'skip' } },
    };
    await post(body).expect(202);
    expect(
      prisma.contact.create.mock.calls[0][0].data.requestData,
    ).toMatchObject({
      contact: { phone: '+56912345678' },
      budget: { mode: 'skip' },
    });
  });

  it.each(Object.keys(R4_QUESTIONS))(
    'accepts both independent approved scales for %s',
    async (categoryId) => {
      for (const currency of ['CLP', 'USD']) {
        const original = project(categoryId);
        const body = {
          ...original,
          payload: {
            ...original.payload,
            budget: { mode: 'range', currency, rangeId: 'tier_3' },
          },
        };
        await post(body).expect(202);
        expect(
          prisma.contact.create.mock.calls.at(-1)?.[0].data.requestData,
        ).toMatchObject({
          budget: { mode: 'range', currency, rangeId: 'tier_3' },
        });
      }
    },
  );

  it('accepts a call with its own captcha action', async () => {
    captcha.mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            success: true,
            score: 0.9,
            hostname: 'example.invalid',
            action: 'contact_call',
          }),
        ),
      ),
    );
    const body = {
      ...project('other_need'),
      kind: 'call',
      payload: {
        reason: 'Discuss the project',
        availability: 'Weekday mornings',
        timezone: 'America/Santiago',
      },
    };
    await post(body).expect(202);
    expect(prisma.contact.create.mock.calls[0][0].data.kind).toBe('call');
  });

  it('requires the down condition for the fast path and excludes hidden answers', async () => {
    const body = project('audit_modernization');
    body.payload.path = 'fast';
    await post(body).expect(422);
    body.payload.answers.audit_urgency = 'down';
    delete body.payload.answers.audit_outcomes;
    delete body.payload.timeframeId;
    await post(body).expect(202);
    body.payload.answers.audit_outcomes = ['diagnosis'];
    await post(body).expect(422);
  });

  it('requires platform only when an existing store is indicated', async () => {
    const body = project('online_store');
    await post(body).expect(202);
    body.clientRequestId = randomUUID();
    body.payload.answers.store_goal = 'migrate';
    await post(body).expect(422);
    body.payload.answers.store_platform = 'shopify';
    await post(body).expect(202);
  });

  it('rejects unknown fields, options, categories, consent and unapproved ranges', async () => {
    const cases: object[] = [
      { ...project('other_need'), read: true },
      {
        ...project('other_need'),
        contact: {
          name: 'Fixture',
          email: 'fixture@example.invalid',
          id: 'forbidden',
        },
      },
      {
        ...project('other_need'),
        consent: { accepted: false, version: 'r4-v1' },
      },
      {
        ...project('other_need'),
        payload: { ...project('other_need').payload, categoryId: 'unknown' },
      },
      {
        ...project('other_need'),
        payload: {
          ...project('other_need').payload,
          answers: { other_topic: 'invented' },
        },
      },
      {
        ...project('other_need'),
        payload: {
          ...project('other_need').payload,
          budget: { mode: 'range', currency: 'USD', rangeId: 'unapproved' },
        },
      },
      ...[
        { mode: 'range', currency: 'EUR', rangeId: 'tier_1' },
        { mode: 'range', currency: 'CLP', rangeId: 'tier_6' },
        { mode: 'range', currency: 'CLP', rangeId: 'tier_1', amount: 500_000 },
        { mode: 'range', rangeId: 'tier_1' },
      ].map((budget) => ({
        ...project('online_store'),
        payload: { ...project('online_store').payload, budget },
      })),
    ];
    for (const body of cases)
      await post(body).expect((res) =>
        expect([400, 422]).toContain(res.status),
      );
    expect(prisma.contact.create).not.toHaveBeenCalled();
  });

  it('returns one receipt for equivalent retries and a conflict for different content', async () => {
    const body = project('other_need');
    const first = await post(body).expect(202);
    await post({
      ...body,
      recaptchaToken: 'fresh-token',
      contact: { ...body.contact, email: 'VISITOR@example.invalid' },
    }).expect(202, first.body);
    await post({
      ...body,
      payload: {
        ...body.payload,
        description: 'A different legitimate fixture description.',
      },
    }).expect(409);
    expect(prisma.contact.create).toHaveBeenCalledTimes(3);
    expect(saved).toHaveProperty('size', 1);
  });

  it('handles concurrent retries and storage failure without leaking data', async () => {
    const body = project('other_need');
    const [a, b] = await Promise.all([post(body), post(body)]);
    expect(a.status).toBe(202);
    expect(b.status).toBe(202);
    expect(a.body).toEqual(b.body);
    expect(saved.size).toBe(1);
    prisma.contact.create.mockRejectedValueOnce(
      new Error('visitor@example.invalid database unavailable'),
    );
    const failed = await post(project('other_need')).expect(503);
    expect(JSON.stringify(failed.body)).not.toContain(
      'visitor@example.invalid',
    );
  });

  it('rejects wrong captcha action and oversized contact bodies', async () => {
    await post({
      ...project('other_need'),
      recaptchaToken: 'bad-token',
    }).expect(400);
    captcha.mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            success: true,
            score: 0.9,
            hostname: 'example.invalid',
            action: 'contact_call',
          }),
        ),
      ),
    );
    await post(project('other_need')).expect(400);
    const body = project('other_need');
    body.payload.description = 'x'.repeat(17_000);
    await post(body).expect(413);
    expect(prisma.contact.create).not.toHaveBeenCalled();
  });

  it('enforces the request limit within one Nest instance', async () => {
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])],
      controllers: [ContactController],
      providers: [
        { provide: ContactService, useValue: {} },
        { provide: ContactRequestService, useValue: { create: jest.fn() } },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
      ],
    }).compile();
    const limited: INestApplication<App> = module.createNestApplication({
      logger: false,
    });
    await limited.init();
    try {
      for (let index = 0; index < 5; index++) {
        await request(limited.getHttpServer())
          .post('/contact/requests')
          .send({})
          .expect(400);
      }
      await request(limited.getHttpServer())
        .post('/contact/requests')
        .send({})
        .expect(429);
    } finally {
      await limited.close();
    }
  });
});
