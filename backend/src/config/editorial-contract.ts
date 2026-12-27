import { BadRequestException } from '@nestjs/common';

type RecordValue = Record<string, unknown>;
const icons = new Set([
  'commerce',
  'integrations',
  'software',
  'modernization',
  'consulting',
  'spark',
]);
const internal = new Set([
  '/',
  '/#work',
  '/#servicios',
  '/#colaboracion',
  '/#about',
  '/#blog',
  '/#contacto',
  '/blog',
  '/curriculum',
  '/privacidad',
]);
const fail = (): never => {
  throw new BadRequestException('Documento editorial inválido');
};
const object = (value: unknown, keys: string[]): RecordValue => {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).sort().join(',') !== [...keys].sort().join(',')
  )
    return fail();
  return value as RecordValue;
};
const text = (value: unknown, max: number, required = true): void => {
  if (
    typeof value !== 'string' ||
    value.length > max ||
    (required && !value.trim()) ||
    /[<>]/.test(value) ||
    [...value].some(
      (char) => char.charCodeAt(0) < 32 && char !== '\n' && char !== '\r',
    )
  )
    fail();
};
const localized = (value: unknown, max: number, required = true): void => {
  const pair = object(value, ['es', 'en']);
  text(pair.es, max, required);
  text(pair.en, max, required);
};
const href = (value: unknown): void => {
  if (typeof value !== 'string')
    throw new BadRequestException('Destino inválido');
  if (value.length > 500 || value !== value.trim()) fail();
  if (value === '') return;
  if (internal.has(value) || /^\/(portfolio|blog)\/[a-z0-9-]+$/.test(value))
    return;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return;
  } catch {
    /* Invalid URL. */
  }
  fail();
};
const cta = (value: unknown): void => {
  const item = object(value, ['label', 'href']);
  localized(item.label, 80, false);
  href(item.href);
  const label = item.label as { es: string; en: string };
  if (
    Boolean(item.href) !== Boolean(label.es.trim()) ||
    Boolean(item.href) !== Boolean(label.en.trim())
  )
    fail();
};
const header = (value: unknown, descriptionRequired: boolean): void => {
  const item = object(value, ['eyebrow', 'title', 'description']);
  localized(item.eyebrow, 80);
  localized(item.title, 160);
  localized(item.description, 600, descriptionRequired);
};
const ordered = (
  value: unknown,
  max: number,
  keys: string[],
  check: (item: RecordValue) => void,
): void => {
  if (!Array.isArray(value))
    throw new BadRequestException('Lista editorial inválida');
  if (value.length > max) fail();
  const ids = new Set<string>();
  const positions = new Set<number>();
  for (const raw of value) {
    const item = object(raw, keys);
    if (typeof item.id !== 'string' || typeof item.order !== 'number')
      throw new BadRequestException('ID u orden inválido');
    if (
      !/^[a-z][a-z0-9_-]{1,63}$/.test(item.id) ||
      ids.has(item.id) ||
      !Number.isInteger(item.order) ||
      item.order < 0 ||
      item.order > 99 ||
      positions.has(item.order) ||
      typeof item.visible !== 'boolean'
    )
      fail();
    ids.add(item.id);
    positions.add(item.order);
    check(item);
  }
};
export function validateEditorialDocument(
  key: 'services_editorial_v1' | 'collaboration_editorial_v1',
  raw: string,
): void {
  if (raw.length > 16000) fail();
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    fail();
  }
  if (key === 'services_editorial_v1') {
    const doc = object(value, ['version', 'heading', 'items']);
    if (doc.version !== 1) fail();
    header(doc.heading, true);
    ordered(
      doc.items,
      12,
      [
        'id',
        'order',
        'visible',
        'icon',
        'title',
        'description',
        'detail',
        'cta',
      ],
      (item) => {
        if (!icons.has(String(item.icon))) fail();
        localized(item.title, 120);
        localized(item.description, 600);
        localized(item.detail, 800, false);
        cta(item.cta);
      },
    );
  } else {
    const doc = object(value, ['version', 'heading', 'modes', 'method', 'cta']);
    if (doc.version !== 1) fail();
    header(doc.heading, false);
    cta(doc.cta);
    ordered(
      doc.modes,
      6,
      ['id', 'order', 'visible', 'title', 'description'],
      (item) => {
        localized(item.title, 120);
        localized(item.description, 600);
      },
    );
    const method = object(doc.method, ['title', 'steps']);
    localized(method.title, 120);
    ordered(method.steps, 8, ['id', 'order', 'visible', 'text'], (item) => {
      localized(item.text, 180);
    });
  }
}
