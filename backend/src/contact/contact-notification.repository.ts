import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

export type NotificationClaim = {
  id: string;
  leaseId: string;
  attempts: number;
};

export type ClaimedContact = {
  id: string;
  name: string;
  email: string;
  kind: string | null;
  locale: string | null;
  categoryId: string | null;
  requestData: unknown;
};

const MAX_ATTEMPTS = 5;
const LEASE_MS = 90_000;

@Injectable()
export class ContactNotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  // One PostgreSQL statement claims a bounded batch. No provider call occurs in a transaction.
  async claim(limit = 10, now = new Date()): Promise<NotificationClaim[]> {
    if (!Number.isInteger(limit) || limit < 1 || limit > 25)
      throw new RangeError('Invalid claim limit');
    await this.prisma.contact.updateMany({
      where: {
        notificationStatus: 'leased',
        notificationAttempts: { gte: MAX_ATTEMPTS },
        notificationLeaseUntil: { lte: now },
      },
      data: {
        notificationStatus: 'failed',
        notificationLeaseId: null,
        notificationLeaseUntil: null,
        notificationLastCode: 'lease_expired',
      },
    });
    const leaseId = randomUUID();
    const leaseUntil = new Date(now.getTime() + LEASE_MS);
    const rows = await this.prisma.$queryRaw<
      Array<{ id: string; notificationAttempts: number }>
    >`
      WITH candidates AS (
        SELECT "id" FROM "Contact"
        WHERE "deletedAt" IS NULL
          AND "notificationAttempts" < ${MAX_ATTEMPTS}
          AND (
            ("notificationStatus" IN ('pending', 'retry') AND "notificationNextAt" <= ${now})
            OR ("notificationStatus" = 'leased' AND "notificationLeaseUntil" <= ${now})
          )
        ORDER BY "notificationNextAt" ASC NULLS LAST, "createdAt" ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      )
      UPDATE "Contact" AS c
      SET "notificationStatus" = 'leased',
          "notificationLeaseId" = ${leaseId},
          "notificationLeaseUntil" = ${leaseUntil},
          "notificationNextAt" = NULL,
          "notificationAttempts" = c."notificationAttempts" + 1
      FROM candidates
      WHERE c."id" = candidates."id"
      RETURNING c."id", c."notificationAttempts"
    `;
    return rows.map((row) => ({
      id: row.id,
      leaseId,
      attempts: row.notificationAttempts,
    }));
  }

  async markSent(
    claim: NotificationClaim,
    providerId: string,
  ): Promise<boolean> {
    const result = await this.prisma.contact.updateMany({
      where: {
        id: claim.id,
        notificationStatus: 'leased',
        notificationLeaseId: claim.leaseId,
        deletedAt: null,
      },
      data: {
        notificationStatus: 'sent',
        notificationProviderId: providerId,
        notificationLeaseId: null,
        notificationLeaseUntil: null,
        notificationNextAt: null,
        notificationLastCode: null,
      },
    });
    return result.count === 1;
  }

  async loadClaim(claim: NotificationClaim): Promise<ClaimedContact | null> {
    return this.prisma.contact.findFirst({
      where: {
        id: claim.id,
        kind: { in: ['project', 'call'] },
        notificationStatus: 'leased',
        notificationLeaseId: claim.leaseId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        kind: true,
        locale: true,
        categoryId: true,
        requestData: true,
      },
    });
  }

  async recordFailure(
    claim: NotificationClaim,
    code: string,
    permanent = false,
    now = new Date(),
  ): Promise<boolean> {
    if (!/^[a-z_]{1,40}$/.test(code))
      throw new RangeError('Invalid failure code');
    const terminal = permanent || claim.attempts >= MAX_ATTEMPTS;
    const delay = Math.min(
      60_000 * 2 ** Math.max(0, claim.attempts - 1),
      3_600_000,
    );
    const result = await this.prisma.contact.updateMany({
      where: {
        id: claim.id,
        notificationStatus: 'leased',
        notificationLeaseId: claim.leaseId,
        deletedAt: null,
      },
      data: {
        notificationStatus: terminal ? 'failed' : 'retry',
        notificationNextAt: terminal ? null : new Date(now.getTime() + delay),
        notificationLeaseId: null,
        notificationLeaseUntil: null,
        notificationLastCode: code,
      },
    });
    return result.count === 1;
  }
}
