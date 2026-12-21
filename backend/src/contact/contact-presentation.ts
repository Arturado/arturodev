import { R4_LABELS } from './contact-labels';
import { approvedBudgetRange } from './contact-budget';

type Locale = 'es' | 'en';
type Row = { label: string; value: string | string[] };
export type ContactPresentation = {
  kind: 'project' | 'call';
  kindLabel: string;
  categoryLabel?: string;
  rows: Row[];
};

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;
const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
const label = (value: { es: string; en: string }, locale: Locale) =>
  value[locale];

export function presentContact(
  contact: {
    kind: string | null;
    categoryId: string | null;
    requestData: unknown;
  },
  locale: Locale = 'es',
): ContactPresentation | null {
  if (contact.kind !== 'project' && contact.kind !== 'call') return null;
  const data = record(contact.requestData) ?? {};
  const rows: Row[] = [];
  const add = (name: string, value: unknown) => {
    const clean = text(value);
    if (clean) rows.push({ label: name, value: clean });
  };
  const details = record(data.contact);
  add(locale === 'es' ? 'Teléfono' : 'Phone', details?.phone);
  add(locale === 'es' ? 'País' : 'Country', details?.country);

  let categoryLabel: string | undefined;
  if (contact.kind === 'project') {
    const category = contact.categoryId;
    if (category && Object.hasOwn(R4_LABELS.categories, category)) {
      categoryLabel = label(
        R4_LABELS.categories[category as keyof typeof R4_LABELS.categories],
        locale,
      );
    }
    add(locale === 'es' ? 'Descripción' : 'Description', data.description);
    const timeframe = text(data.timeframeId);
    if (timeframe) {
      const options = R4_LABELS.questions.timeframe.options;
      add(
        locale === 'es' ? 'Plazo' : 'Timeframe',
        Object.hasOwn(options, timeframe)
          ? label(options[timeframe as keyof typeof options], locale)
          : timeframe,
      );
    }
    const budget = record(data.budget);
    if (budget?.mode === 'discuss') {
      const currency = text(budget.currency);
      const choice =
        locale === 'es' ? 'Prefiero conversarlo' : 'I would rather discuss it';
      add(
        locale === 'es' ? 'Presupuesto' : 'Budget',
        currency ? `${choice} (${currency})` : choice,
      );
    } else if (budget?.mode === 'skip') {
      add(
        locale === 'es' ? 'Presupuesto' : 'Budget',
        locale === 'es'
          ? 'No tengo un presupuesto definido'
          : 'I do not have a defined budget',
      );
    } else if (budget?.mode === 'range') {
      const currency = text(budget.currency);
      const rangeId = text(budget.rangeId);
      if (currency && rangeId) {
        const range = approvedBudgetRange(
          contact.categoryId ?? '',
          currency,
          rangeId,
        );
        add(
          locale === 'es' ? 'Presupuesto' : 'Budget',
          range ? `${range[locale]} (${currency})` : `${currency} · ${rangeId}`,
        );
      }
    }
    const answers = record(data.answers) ?? {};
    for (const [id, value] of Object.entries(answers)) {
      if (!Object.hasOwn(R4_LABELS.questions, id)) continue;
      const question =
        R4_LABELS.questions[id as keyof typeof R4_LABELS.questions];
      const options: Record<string, { es: string; en: string }> =
        question.options;
      const selected = Array.isArray(value) ? value : [value];
      const values = selected
        .filter((item): item is string => typeof item === 'string')
        .map((item) =>
          Object.hasOwn(options, item) ? label(options[item], locale) : item,
        );
      if (values.length)
        rows.push({
          label: label(question.label, locale),
          value: Array.isArray(value) ? values : values[0],
        });
    }
  } else {
    add(locale === 'es' ? 'Motivo' : 'Reason', data.reason);
    add(
      locale === 'es' ? 'Disponibilidad horaria' : 'Availability',
      data.availability,
    );
    add(locale === 'es' ? 'Zona horaria' : 'Time zone', data.timezone);
    add(locale === 'es' ? 'Mensaje' : 'Message', data.message);
  }
  return {
    kind: contact.kind,
    kindLabel:
      contact.kind === 'project'
        ? locale === 'es'
          ? 'Solicitud de proyecto'
          : 'Project request'
        : locale === 'es'
          ? 'Solicitud de llamada'
          : 'Call request',
    ...(categoryLabel ? { categoryLabel } : {}),
    rows,
  };
}
