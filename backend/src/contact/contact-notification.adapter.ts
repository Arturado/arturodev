import { isEmail } from 'class-validator';
import { ClaimedContact } from './contact-notification.repository';
import { presentContact } from './contact-presentation';

export const R4_NOTIFICATION_SENDER = 'R4_NOTIFICATION_SENDER';

export interface NotificationSender {
  isConfigured(): boolean;
  send(contact: ClaimedContact): Promise<string>;
}

export class NotificationSendError extends Error {
  constructor(
    readonly code: string,
    readonly permanent: boolean,
  ) {
    super(code);
  }
}

type ResendConfig = { apiKey?: string; recipient?: string; sender?: string };

function validAddress(value: string | undefined): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 254 &&
    !/[\r\n]/.test(value) &&
    isEmail(value)
  );
}

function validSender(value: string | undefined): value is string {
  if (typeof value !== 'string' || value.length > 320) return false;
  const match = /^([^<>\r\n]{1,80}) <([^<>\r\n]+)>$/.exec(value);
  if (validAddress(value)) return true;
  if (!match || match[1] !== match[1].trim() || !validAddress(match[2]))
    return false;
  return !Array.from(match[1]).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

function render(contact: ClaimedContact): { subject: string; text: string } {
  if (
    !validAddress(contact.email) ||
    !contact.name.trim() ||
    (contact.locale !== 'es' && contact.locale !== 'en') ||
    (contact.kind !== 'project' && contact.kind !== 'call') ||
    !contact.requestData ||
    typeof contact.requestData !== 'object' ||
    Array.isArray(contact.requestData)
  ) {
    throw new NotificationSendError('invalid_record', true);
  }
  const locale = contact.locale;
  const presentation = presentContact(contact, locale);
  if (!presentation) throw new NotificationSendError('invalid_record', true);
  const title =
    contact.kind === 'project'
      ? locale === 'es'
        ? 'Nueva solicitud de proyecto'
        : 'New project request'
      : locale === 'es'
        ? 'Nueva solicitud de llamada'
        : 'New call request';
  const labels =
    locale === 'es'
      ? {
          name: 'Nombre',
          email: 'Correo',
          category: 'Categoría',
          details: 'Detalles de la solicitud',
        }
      : {
          name: 'Name',
          email: 'Email',
          category: 'Category',
          details: 'Request details',
        };
  const emailValue = (value: string | string[]) =>
    (Array.isArray(value) ? value : [value])
      .flatMap((item) => item.replace(/\r/g, '').split('\n'))
      .map((line) => `  ${line}`)
      .join('\n');
  const lines = [
    title,
    `${labels.name}:\n${emailValue(contact.name)}`,
    `${labels.email}:\n${emailValue(contact.email)}`,
    ...(presentation.categoryLabel
      ? [`${labels.category}:\n${emailValue(presentation.categoryLabel)}`]
      : []),
    '',
    `${labels.details}:`,
    ...presentation.rows.map(
      (row) => `${row.label}:\n${emailValue(row.value)}`,
    ),
  ];
  return { subject: title, text: lines.join('\n') };
}

/** Uses Resend's email API with an abortable request; no HTML is rendered. */
export class ResendNotificationAdapter implements NotificationSender {
  constructor(
    private readonly config: () => ResendConfig,
    private readonly http: typeof fetch,
  ) {}

  isConfigured(): boolean {
    const { apiKey, recipient, sender } = this.config();
    return Boolean(
      apiKey?.trim() && validAddress(recipient) && validSender(sender),
    );
  }

  async send(contact: ClaimedContact): Promise<string> {
    const { apiKey, recipient, sender } = this.config();
    if (!apiKey?.trim() || !validAddress(recipient) || !validSender(sender)) {
      throw new NotificationSendError('configuration_missing', true);
    }
    const rendered = render(contact);
    let response: Response;
    try {
      response = await this.http('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': `r4-contact/${contact.id}`,
        },
        body: JSON.stringify({
          from: sender,
          to: [recipient],
          reply_to: [contact.email],
          subject: rendered.subject,
          text: rendered.text,
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      });
    } catch (error) {
      const failure: unknown = error;
      const name =
        failure &&
        typeof failure === 'object' &&
        'name' in failure &&
        typeof failure.name === 'string'
          ? failure.name
          : '';
      throw new NotificationSendError(
        name === 'TimeoutError' || name === 'AbortError'
          ? 'provider_timeout'
          : 'provider_unavailable',
        false,
      );
    }
    let result: unknown;
    try {
      result = await response.json();
    } catch {
      result = null;
    }
    const object =
      result && typeof result === 'object'
        ? (result as Record<string, unknown>)
        : {};
    if (response.ok) {
      if (
        typeof object.id === 'string' &&
        object.id.length > 0 &&
        object.id.length <= 256
      )
        return object.id;
      throw new NotificationSendError('provider_response_invalid', false);
    }
    if (
      response.status === 409 &&
      object.name === 'concurrent_idempotent_requests'
    ) {
      throw new NotificationSendError('provider_concurrent', false);
    }
    if (
      response.status === 409 &&
      object.name === 'invalid_idempotent_request'
    ) {
      throw new NotificationSendError('provider_conflict', true);
    }
    if (
      response.status === 429 ||
      response.status === 408 ||
      response.status >= 500
    ) {
      throw new NotificationSendError('provider_transient', false);
    }
    throw new NotificationSendError('provider_rejected', true);
  }
}
