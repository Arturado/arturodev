import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ContactNotificationRepository,
  NotificationClaim,
} from './contact-notification.repository';
import {
  NotificationSendError,
  R4_NOTIFICATION_SENDER,
} from './contact-notification.adapter';
import type { NotificationSender } from './contact-notification.adapter';

export type ProcessingMetrics = {
  claimed: number;
  sent: number;
  retry: number;
  failed: number;
  skipped: number;
  stale: number;
};

const BATCH_SIZE = 3;
const RUN_BUDGET_MS = 20_000;

@Injectable()
export class ContactNotificationProcessor {
  constructor(
    private readonly repository: ContactNotificationRepository,
    @Inject(R4_NOTIFICATION_SENDER) private readonly sender: NotificationSender,
  ) {}

  async run(): Promise<ProcessingMetrics> {
    if (!this.sender.isConfigured()) {
      throw new ServiceUnavailableException(
        'Notification processing unavailable',
      );
    }
    const metrics: ProcessingMetrics = {
      claimed: 0,
      sent: 0,
      retry: 0,
      failed: 0,
      skipped: 0,
      stale: 0,
    };
    const deadline = Date.now() + RUN_BUDGET_MS;
    try {
      const claims = await this.repository.claim(BATCH_SIZE);
      metrics.claimed = claims.length;
      for (const claim of claims) {
        await this.processClaim(claim, deadline, metrics);
      }
    } catch {
      // Database and provider exceptions can contain visitor data or credentials.
      throw new ServiceUnavailableException(
        'Notification processing unavailable',
      );
    }
    return metrics;
  }

  private async processClaim(
    claim: NotificationClaim,
    deadline: number,
    metrics: ProcessingMetrics,
  ): Promise<void> {
    const contact = await this.repository.loadClaim(claim);
    if (!contact) {
      metrics.skipped++;
      return;
    }
    if (Date.now() >= deadline) {
      const updated = await this.repository.recordFailure(
        claim,
        'processor_deadline',
      );
      metrics[updated ? (claim.attempts >= 5 ? 'failed' : 'retry') : 'stale']++;
      return;
    }
    let providerId: string;
    try {
      providerId = await this.sender.send(contact);
    } catch (error) {
      const failure =
        error instanceof NotificationSendError
          ? error
          : new NotificationSendError('provider_unavailable', false);
      const updated = await this.repository.recordFailure(
        claim,
        failure.code,
        failure.permanent,
      );
      metrics[
        updated
          ? failure.permanent || claim.attempts >= 5
            ? 'failed'
            : 'retry'
          : 'stale'
      ]++;
      return;
    }
    const updated = await this.repository.markSent(claim, providerId);
    metrics[updated ? 'sent' : 'stale']++;
  }
}
