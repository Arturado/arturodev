import { applicableAnswers, categories, validateAll, type ContactAnswer, type FlowState, type Locale } from './flow';

export const CONSENT_VERSION = 'r4-v1';
export const DEFAULT_WHATSAPP_NUMBER = '56920145138';

export function requestIdentity(previous: { id: string; content: string } | null, content: string, generate: () => string) {
  return previous?.content === content ? previous : { id: generate(), content };
}

export function projectRequest(state: FlowState, locale: Locale, clientRequestId: string, recaptchaToken: string) {
  if (!state.categoryId || !categories.some(category => category.id === state.categoryId) || Object.keys(validateAll(state)).length) throw new Error('Invalid project');
  const applicable = applicableAnswers(state);
  const contact = applicable.contact as ContactAnswer;
  const answers = Object.fromEntries(categories.find(category => category.id === state.categoryId)!.questions
    .filter(question => applicable[question.id] !== undefined)
    .map(question => [question.id, applicable[question.id]]));
  const fast = state.categoryId === 'audit_modernization' && state.urgencyMode === 'fast';
  const budget = applicable.budget;
  return {
    schemaVersion: 1, kind: 'project' as const, clientRequestId, locale,
    contact: { name: contact.name.trim(), email: contact.email.trim(), ...(contact.country?.trim() ? { country: contact.country.trim() } : {}), ...(contact.phone?.trim() ? { phone: contact.phone.trim() } : {}) },
    consent: { accepted: true, version: CONSENT_VERSION }, recaptchaToken,
    payload: {
      categoryId: state.categoryId, path: fast ? 'fast' : 'full', answers,
      description: String(applicable.description).trim(),
      ...(!fast ? { timeframeId: applicable.timeframe } : {}),
      ...(!fast && budget && typeof budget === 'object' && !Array.isArray(budget) && 'mode' in budget && (budget.mode === 'discuss' || budget.mode === 'skip' || budget.mode === 'range')
        ? { budget: budget.mode === 'discuss' ? { mode: 'discuss', ...(budget.currency ? { currency: budget.currency } : {}) } : budget.mode === 'range' ? { mode: 'range', currency: budget.currency, rangeId: budget.rangeId } : { mode: 'skip' } } : {}),
    },
  };
}

export type CallFields = { name: string; email: string; reason: string; availability: string; timezone: string; message: string };
export function callRequest(fields: CallFields, locale: Locale, clientRequestId: string, recaptchaToken: string) {
  return {
    schemaVersion: 1, kind: 'call' as const, clientRequestId, locale,
    contact: { name: fields.name.trim(), email: fields.email.trim() },
    consent: { accepted: true, version: CONSENT_VERSION }, recaptchaToken,
    payload: { reason: fields.reason.trim(), availability: fields.availability.trim(), timezone: fields.timezone.trim(), ...(fields.message.trim() ? { message: fields.message.trim() } : {}) },
  };
}

export function whatsappUrl(number: string | undefined, locale: Locale): string | null {
  const resolved = number?.trim() || DEFAULT_WHATSAPP_NUMBER;
  if (!/^\+?[1-9]\d{7,14}$/.test(resolved)) return null;
  const message = locale === 'es' ? 'Hola Arturo, envié una solicitud desde arturodev.info.' : 'Hi Arturo, I sent a request through arturodev.info.';
  return `https://wa.me/${resolved.replace('+', '')}?text=${encodeURIComponent(message)}`;
}
