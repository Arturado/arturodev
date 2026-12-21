import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { ContactNotificationRepository } from './contact-notification.repository';
import { PrismaService } from '../prisma/prisma.service';
import { ContactRequestService } from './contact-request.service';
import { CreateContactRequestDto } from './dto/create-contact-request.dto';
import { ContactService } from './contact.service';

const isolatedUrl = process.env.R4_ISOLATED_DATABASE_URL;
const isolated = isolatedUrl ? new URL(isolatedUrl) : null;
const safe =
  isolated?.hostname === '127.0.0.1' && isolated.pathname === '/arturodev_r4';
const describeDatabase = safe ? describe : describe.skip;

describeDatabase(
  'R4 isolated PostgreSQL migration and notification claims',
  () => {
    let db: PrismaClient;
    let queue: ContactNotificationRepository;
    const ids: string[] = [];

    beforeAll(() => {
      db = new PrismaClient({ datasources: { db: { url: isolatedUrl! } } });
      queue = new ContactNotificationRepository(db as unknown as PrismaService);
    });

    async function fixture(overrides: Record<string, unknown> = {}) {
      const row = await db.contact.create({
        data: {
          name: 'R4 DB fixture',
          email: 'fixture@example.invalid',
          message: 'Fixture request',
          clientRequestId: randomUUID(),
          contentHash: 'fixture-hash',
          kind: 'project',
          schemaVersion: 1,
          locale: 'es',
          consentVersion: 'r4-v1',
          consentAcceptedAt: new Date(),
          notificationStatus: 'pending',
          notificationNextAt: new Date(Date.now() - 1000),
          ...overrides,
        },
      });
      ids.push(row.id);
      return row;
    }

    afterAll(async () => {
      await db.contact.deleteMany({ where: { id: { in: ids } } });
      await db.$disconnect();
    });

    it('preserves a historical message with null R4 fields', async () => {
      const legacy = await db.contact.findUnique({
        where: { id: 'legacy-fixture' },
      });
      expect(legacy).toMatchObject({
        name: 'Legacy Fixture',
        message: 'Historical message',
        kind: null,
        notificationStatus: null,
      });
    });

    it('enforces a unique client UUID while allowing historical nulls', async () => {
      const row = await fixture();
      await expect(
        fixture({ clientRequestId: row.clientRequestId }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });

    it('returns one persisted receipt for concurrent equivalent submissions', async () => {
      const priorFetch = global.fetch;
      const priorSecret = process.env.RECAPTCHA_SECRET_KEY;
      const priorOrigins = process.env.CORS_ORIGINS;
      process.env.RECAPTCHA_SECRET_KEY = 'fixture-secret';
      process.env.CORS_ORIGINS = 'https://example.invalid';
      global.fetch = jest.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              score: 0.9,
              hostname: 'example.invalid',
              action: 'contact_project',
            }),
          ),
        ),
      );
      try {
        const service = new ContactRequestService(
          db as unknown as PrismaService,
        );
        const body = {
          schemaVersion: 1,
          kind: 'project',
          clientRequestId: randomUUID(),
          locale: 'es',
          contact: { name: 'R4 DB fixture', email: 'fixture@example.invalid' },
          consent: { accepted: true, version: 'r4-v1' },
          recaptchaToken: 'fixture-token',
          payload: {
            categoryId: 'other_need',
            path: 'full',
            answers: {
              other_topic: 'consulting',
              other_help: 'project',
              other_stage: 'exploring',
            },
            description: 'A real database fixture description.',
            timeframeId: 'month',
          },
        } as CreateContactRequestDto;
        const [first, second] = await Promise.all([
          service.create(body),
          service.create(body),
        ]);
        expect(first).toEqual(second);
        ids.push(first.requestId);
        expect(
          await db.contact.count({
            where: { clientRequestId: body.clientRequestId },
          }),
        ).toBe(1);
        await expect(
          service.create({
            ...body,
            payload: {
              ...body.payload,
              description: 'A different real database fixture description.',
            },
          }),
        ).rejects.toMatchObject({ status: 409 });
      } finally {
        global.fetch = priorFetch;
        if (priorSecret === undefined) delete process.env.RECAPTCHA_SECRET_KEY;
        else process.env.RECAPTCHA_SECRET_KEY = priorSecret;
        if (priorOrigins === undefined) delete process.env.CORS_ORIGINS;
        else process.env.CORS_ORIGINS = priorOrigins;
      }
    });

    it('claims each pending notification at most once under concurrency', async () => {
      const row = await fixture();
      const [first, second] = await Promise.all([
        queue.claim(1),
        queue.claim(1),
      ]);
      const claims = [...first, ...second].filter(
        (claim) => claim.id === row.id,
      );
      expect(claims).toHaveLength(1);
      expect(claims[0].attempts).toBe(1);
      expect(await queue.markSent(claims[0], 'provider-fixture')).toBe(true);
      expect(await queue.markSent(claims[0], 'provider-fixture')).toBe(false);
      const saved = await db.contact.findUniqueOrThrow({
        where: { id: row.id },
      });
      expect(saved.notificationStatus).toBe('sent');
    });

    it('retries transient failures and recovers an expired lease', async () => {
      const row = await fixture();
      const claim = (await queue.claim(10)).find((item) => item.id === row.id)!;
      expect(
        await queue.recordFailure(claim, 'provider_timeout', false, new Date()),
      ).toBe(true);
      const retry = await db.contact.findUniqueOrThrow({
        where: { id: row.id },
      });
      expect(retry.notificationStatus).toBe('retry');
      expect(retry.notificationNextAt!.getTime()).toBeGreaterThan(Date.now());
      await db.contact.update({
        where: { id: row.id },
        data: { notificationNextAt: new Date(Date.now() - 1000) },
      });
      const second = (await queue.claim(10)).find(
        (item) => item.id === row.id,
      )!;
      expect(second.attempts).toBe(2);
      expect(await queue.markSent(claim, 'stale-provider-fixture')).toBe(false);
      await db.contact.update({
        where: { id: row.id },
        data: { notificationLeaseUntil: new Date(Date.now() - 1000) },
      });
      const recovered = (await queue.claim(10)).find(
        (item) => item.id === row.id,
      )!;
      expect(recovered.attempts).toBe(3);
      expect(recovered.leaseId).not.toBe(second.leaseId);
    });

    it('marks exhausted expired leases and permanent failures terminal', async () => {
      const exhausted = await fixture({
        notificationStatus: 'leased',
        notificationAttempts: 5,
        notificationLeaseId: randomUUID(),
        notificationLeaseUntil: new Date(Date.now() - 1000),
      });
      await queue.claim(10);
      expect(
        (await db.contact.findUniqueOrThrow({ where: { id: exhausted.id } }))
          .notificationStatus,
      ).toBe('failed');
      const row = await fixture();
      const claim = (await queue.claim(10)).find((item) => item.id === row.id)!;
      expect(await queue.recordFailure(claim, 'invalid_recipient', true)).toBe(
        true,
      );
      expect(
        (await db.contact.findUniqueOrThrow({ where: { id: row.id } }))
          .notificationStatus,
      ).toBe('failed');
    });

    it('administrative cancellation prevents a claimed R4 message from being processed', async () => {
      const row = await fixture();
      const claim = (await queue.claim(10)).find((item) => item.id === row.id)!;
      const service = new ContactService(db as unknown as PrismaService);
      await service.remove(row.id);
      expect(await queue.loadClaim(claim)).toBeNull();
      expect(await queue.markSent(claim, 'late-provider-fixture')).toBe(false);
      const cancelled = await db.contact.findUniqueOrThrow({
        where: { id: row.id },
      });
      expect(cancelled).toMatchObject({ notificationStatus: 'cancelled' });
      expect(cancelled.deletedAt).toBeInstanceOf(Date);
      expect(
        (await service.findAll()).some((message) => message.id === row.id),
      ).toBe(false);
    });
  },
);
