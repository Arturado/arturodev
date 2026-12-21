import { ContactNotificationProcessor } from './contact-notification.processor';
import {
  ContactNotificationRepository,
  ClaimedContact,
  NotificationClaim,
} from './contact-notification.repository';
import { NotificationSendError } from './contact-notification.adapter';

const claim: NotificationClaim = {
  id: 'fixture-id',
  leaseId: 'fixture-lease',
  attempts: 1,
};
const contact: ClaimedContact = {
  id: claim.id,
  name: 'Fixture',
  email: 'fixture@example.invalid',
  kind: 'project',
  locale: 'es',
  categoryId: 'online_store',
  requestData: { description: 'Fixture request' },
};

function doubles(
  overrides: {
    claim?: NotificationClaim[];
    send?: () => Promise<string>;
    configured?: boolean;
  } = {},
) {
  const repository = {
    claim: jest.fn(() => Promise.resolve(overrides.claim ?? [claim])),
    loadClaim: jest.fn(() => Promise.resolve(contact as ClaimedContact | null)),
    markSent: jest.fn(() => Promise.resolve(true)),
    recordFailure: jest.fn(() => Promise.resolve(true)),
  };
  const sender = {
    isConfigured: jest.fn(() => overrides.configured ?? true),
    send: jest.fn(overrides.send ?? (() => Promise.resolve('provider-id'))),
  };
  const processor = new ContactNotificationProcessor(
    repository as unknown as ContactNotificationRepository,
    sender,
  );
  return { repository, sender, processor };
}

describe('R4 notification processor', () => {
  it('marks provider acceptance and reports only aggregate metrics', async () => {
    const { processor, repository, sender } = doubles();
    expect(await processor.run()).toEqual({
      claimed: 1,
      sent: 1,
      retry: 0,
      failed: 0,
      skipped: 0,
      stale: 0,
    });
    expect(sender.send).toHaveBeenCalledWith(contact);
    expect(repository.markSent).toHaveBeenCalledWith(claim, 'provider-id');
  });

  it('requeues transient errors and makes permanent errors terminal', async () => {
    const transient = doubles({
      send: () =>
        Promise.reject(new NotificationSendError('provider_timeout', false)),
    });
    expect((await transient.processor.run()).retry).toBe(1);
    expect(transient.repository.recordFailure).toHaveBeenCalledWith(
      claim,
      'provider_timeout',
      false,
    );
    const permanent = doubles({
      send: () =>
        Promise.reject(new NotificationSendError('provider_rejected', true)),
    });
    expect((await permanent.processor.run()).failed).toBe(1);
  });

  it('marks a fifth failed attempt terminal', async () => {
    const fifth = { ...claim, attempts: 5 };
    const { processor } = doubles({
      claim: [fifth],
      send: () =>
        Promise.reject(new NotificationSendError('provider_transient', false)),
    });
    expect((await processor.run()).failed).toBe(1);
  });

  it('does not claim work without sender configuration', async () => {
    const { processor, repository } = doubles({ configured: false });
    await expect(processor.run()).rejects.toMatchObject({ status: 503 });
    expect(repository.claim).not.toHaveBeenCalled();
  });

  it('skips a cancelled claim and counts a stale completion', async () => {
    const cancelled = doubles();
    cancelled.repository.loadClaim.mockResolvedValueOnce(null);
    expect((await cancelled.processor.run()).skipped).toBe(1);
    expect(cancelled.sender.send).not.toHaveBeenCalled();
    const stale = doubles();
    stale.repository.markSent.mockResolvedValueOnce(false);
    expect((await stale.processor.run()).stale).toBe(1);
  });

  it('two concurrent runs share the repository claim and send once', async () => {
    let used = false;
    const { processor, repository, sender } = doubles();
    repository.claim.mockImplementation(() =>
      Promise.resolve(used ? [] : ((used = true), [claim])),
    );
    const [first, second] = await Promise.all([
      processor.run(),
      processor.run(),
    ]);
    expect(first.claimed + second.claimed).toBe(1);
    expect(sender.send).toHaveBeenCalledTimes(1);
  });
});
