import {
  ResendNotificationAdapter,
  NotificationSendError,
} from './contact-notification.adapter';
import { ClaimedContact } from './contact-notification.repository';

const contact: ClaimedContact = {
  id: 'fixture-r4-id',
  name: 'Fixture Visitor',
  email: 'visitor@example.invalid',
  kind: 'project',
  locale: 'es',
  categoryId: 'online_store',
  requestData: {
    description: 'A fictional store request',
    answers: { store_goal: 'create' },
  },
};

function adapter(http: jest.Mock) {
  return new ResendNotificationAdapter(
    () => ({
      apiKey: 'fixture-only-key',
      recipient: 'fixture@example.invalid',
      sender: 'sender@example.invalid',
    }),
    http as typeof fetch,
  );
}

describe('R4 Resend notification adapter', () => {
  it.each(['es', 'en'])(
    'sends a %s plain-text template with a stable key and validated Reply-To',
    async (locale) => {
      const http = jest.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ id: 'provider-fixture-id' }), {
            status: 200,
          }),
        ),
      );
      const result = await adapter(http).send({ ...contact, locale });
      expect(result).toBe('provider-fixture-id');
      const [url, options] = http.mock.calls[0] as unknown as [
        string,
        RequestInit,
      ];
      expect(url).toBe('https://api.resend.com/emails');
      expect(options.signal).toBeInstanceOf(AbortSignal);
      expect(options.headers).toMatchObject({
        'Idempotency-Key': 'r4-contact/fixture-r4-id',
      });
      const body = JSON.parse(options.body as string) as Record<
        string,
        unknown
      >;
      expect(body).toMatchObject({
        reply_to: [contact.email],
        to: ['fixture@example.invalid'],
        from: 'sender@example.invalid',
      });
      expect(body).not.toHaveProperty('html');
      expect(body.subject).toContain(
        locale === 'es' ? 'Nueva solicitud' : 'New project',
      );
      expect(body.text).toContain('A fictional store request');
      expect(body.text).not.toContain('"answers"');
    },
  );

  it('identifies a call and rejects an invalid Reply-To before transport', async () => {
    const http = jest.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: 'provider-fixture-id' })),
      ),
    );
    await adapter(http).send({
      ...contact,
      kind: 'call',
      locale: 'en',
      categoryId: null,
      requestData: { reason: 'Project planning' },
    });
    const body = JSON.parse(
      (http.mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as string,
    ) as Record<string, unknown>;
    expect(body.subject).toContain('call request');
    await expect(
      adapter(http).send({ ...contact, email: 'bad\r\nBcc:example.invalid' }),
    ).rejects.toMatchObject({ code: 'invalid_record', permanent: true });
    expect(http).toHaveBeenCalledTimes(1);
  });

  it('uses readable labels, phone, timeframe and list items without rendering HTML', async () => {
    const http = jest.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: 'provider-fixture-id' }), {
          status: 200,
        }),
      ),
    );
    await adapter(http).send({
      ...contact,
      requestData: {
        description: '<script>Text is escaped by plain-text transport</script>',
        timeframeId: 'month',
        budget: { mode: 'range', currency: 'CLP', rangeId: 'tier_2' },
        contact: { phone: '+56912345678' },
        answers: { store_features: ['payments', 'shipping'] },
      },
    });
    const body = JSON.parse(
      (http.mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as string,
    ) as Record<string, unknown>;
    expect(body).not.toHaveProperty('html');
    expect(body.text).toContain('Teléfono:\n  +56912345678');
    expect(body.text).toContain('Plazo:\n  Durante el próximo mes.');
    expect(body.text).toContain('Presupuesto:\n  $500.000–$1.500.000 (CLP)');
    expect(body.text).toContain('Pagos online.\n  Despachos y logística.');
    expect(body.text).not.toContain('"store_features"');
  });

  it.each([
    [429, 'rate_limit_exceeded', 'provider_transient', false],
    [503, 'internal_server_error', 'provider_transient', false],
    [400, 'validation_error', 'provider_rejected', true],
    [409, 'concurrent_idempotent_requests', 'provider_concurrent', false],
    [409, 'invalid_idempotent_request', 'provider_conflict', true],
  ])('classifies provider %i %s', async (status, name, code, permanent) => {
    const http = jest.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ name }), { status })),
    );
    await expect(adapter(http).send(contact)).rejects.toMatchObject({
      code,
      permanent,
    });
  });

  it('classifies timeout and malformed success without exposing provider details', async () => {
    const timeout = jest.fn(() =>
      Promise.reject(new DOMException('fixture details', 'TimeoutError')),
    );
    await expect(adapter(timeout).send(contact)).rejects.toMatchObject({
      code: 'provider_timeout',
      permanent: false,
    });
    const malformed = jest.fn(() =>
      Promise.resolve(new Response('{}', { status: 200 })),
    );
    await expect(adapter(malformed).send(contact)).rejects.toMatchObject({
      code: 'provider_response_invalid',
      permanent: false,
    });
  });

  it('fails closed when configuration is absent', async () => {
    const http = jest.fn();
    const sender = new ResendNotificationAdapter(
      () => ({ recipient: 'contacto@example.com' }),
      http as typeof fetch,
    );
    expect(sender.isConfigured()).toBe(false);
    await expect(sender.send(contact)).rejects.toBeInstanceOf(
      NotificationSendError,
    );
    expect(http).not.toHaveBeenCalled();
  });

  it('accepts a validated sender display name and rejects injected sender headers', async () => {
    const http = jest.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: 'provider-fixture-id' }), {
          status: 200,
        }),
      ),
    );
    const named = new ResendNotificationAdapter(
      () => ({
        apiKey: 'fixture-only-key',
        recipient: 'fixture@example.invalid',
        sender: 'Example Team <sender@example.invalid>',
      }),
      http as typeof fetch,
    );
    expect(named.isConfigured()).toBe(true);
    await named.send(contact);
    const body = JSON.parse(
      (http.mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as string,
    ) as Record<string, unknown>;
    expect(body.from).toBe('Example Team <sender@example.invalid>');

    const invalid = new ResendNotificationAdapter(
      () => ({
        apiKey: 'fixture-only-key',
        recipient: 'fixture@example.invalid',
        sender:
          'Example Team\r\nBcc: other@example.invalid <sender@example.invalid>',
      }),
      http as typeof fetch,
    );
    expect(invalid.isConfigured()).toBe(false);
    await expect(invalid.send(contact)).rejects.toMatchObject({
      code: 'configuration_missing',
    });
    expect(http).toHaveBeenCalledTimes(1);
  });
});
