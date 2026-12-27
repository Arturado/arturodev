import es from '@/messages/es.json';
import en from '@/messages/en.json';
import type { SiteConfig } from './config';
import { validFooterHref } from './footerLinks';

export type Localized = { es: string; en: string };
export type EditorialCta = { label: Localized; href: string };
export type ServiceIcon = 'commerce' | 'integrations' | 'software' | 'modernization' | 'consulting' | 'spark';
export const serviceIcons: ServiceIcon[] = ['commerce', 'integrations', 'software', 'modernization', 'consulting', 'spark'];
export const iconGlyph: Record<ServiceIcon, string> = { commerce: '◇', integrations: '↔', software: '□', modernization: '↗', consulting: '○', spark: '✦' };
export type ServiceItem = { id: string; order: number; visible: boolean; icon: ServiceIcon; title: Localized; description: Localized; detail: Localized; cta: EditorialCta };
export type ServicesDocument = { version: 1; heading: { eyebrow: Localized; title: Localized; description: Localized }; items: ServiceItem[] };
export type CollaborationBlock = { id: string; order: number; visible: boolean; title: Localized; description: Localized };
export type CollaborationStep = { id: string; order: number; visible: boolean; text: Localized };
export type CollaborationDocument = { version: 1; heading: { eyebrow: Localized; title: Localized; description: Localized }; modes: CollaborationBlock[]; method: { title: Localized; steps: CollaborationStep[] }; cta: EditorialCta };
const pair = (key: keyof typeof es): Localized => ({ es: es[key], en: en[key] });
const blank = (): Localized => ({ es: '', en: '' });
const emptyCta = (): EditorialCta => ({ label: blank(), href: '' });
export const fallbackServices: ServicesDocument = {
  version: 1,
  heading: { eyebrow: pair('services.pre'), title: pair('services.title'), description: pair('services.intro') },
  items: (['commerce', 'integrations', 'software', 'modernization', 'consulting'] as const).map((id, order) => ({ id, order, visible: true, icon: id, title: pair(`services.${id}.title`), description: pair(`services.${id}.description`), detail: blank(), cta: emptyCta() })),
};
export const fallbackCollaboration: CollaborationDocument = {
  version: 1,
  heading: { eyebrow: pair('collaboration.pre'), title: pair('collaboration.title'), description: blank() },
  modes: (['project', 'embedded'] as const).map((id, order) => ({ id, order, visible: true, title: pair(`collaboration.${id}.title`), description: pair(`collaboration.${id}.description`) })),
  method: { title: pair('method.title'), steps: (['diagnosis', 'proposal', 'implementation', 'evolution'] as const).map((id, order) => ({ id, order, visible: true, text: pair(`method.${id}`) })) },
  cta: emptyCta(),
};
const exact = (value: unknown, keys: string[]) => Boolean(value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).sort().join(',') === [...keys].sort().join(','));
const isPair = (value: unknown): value is Localized => exact(value, ['es', 'en']) && typeof (value as Localized).es === 'string' && typeof (value as Localized).en === 'string';
const safeText = (value: string, max: number, required = true) => value.length <= max && (!required || Boolean(value.trim())) && !/[<>]/.test(value) && ![...value].some(char => char.charCodeAt(0) < 32 && char !== '\n' && char !== '\r');
const validPair = (value: unknown, max: number, required = true): value is Localized => isPair(value) && safeText(value.es, max, required) && safeText(value.en, max, required);
const validCta = (value: EditorialCta) => exact(value, ['label', 'href']) && validPair(value.label, 80, false) && typeof value.href === 'string' && value.href === value.href.trim() && (!value.href || validFooterHref(value.href)) && Boolean(value.href) === Boolean(value.label.es.trim()) && Boolean(value.href) === Boolean(value.label.en.trim());
const validOrdered = (items: { id: string; order: number; visible: boolean }[], max: number, keys: string[]) => Array.isArray(items) && items.length <= max && items.every(item => exact(item, keys) && typeof item.id === 'string' && /^[a-z][a-z0-9_-]{1,63}$/.test(item.id) && Number.isInteger(item.order) && item.order >= 0 && item.order <= 99 && typeof item.visible === 'boolean') && new Set(items.map(item => item.id)).size === items.length && new Set(items.map(item => item.order)).size === items.length;
export function validateServicesDocument(doc: ServicesDocument): string | null {
  if (!exact(doc, ['version', 'heading', 'items']) || doc.version !== 1 || !exact(doc.heading, ['eyebrow', 'title', 'description']) || !validPair(doc.heading?.eyebrow, 80) || !validPair(doc.heading?.title, 160) || !validPair(doc.heading?.description, 600) || !validOrdered(doc.items, 12, ['id', 'order', 'visible', 'icon', 'title', 'description', 'detail', 'cta'])) return 'Documento de Servicios inválido.';
  for (const item of doc.items) if (!serviceIcons.includes(item.icon) || !validPair(item.title, 120) || !validPair(item.description, 600) || !validPair(item.detail, 800, false) || !validCta(item.cta)) return 'Completa los textos ES/EN y revisa los enlaces de Servicios.';
  if (JSON.stringify(doc).length > 16000) return 'Reduce el contenido de Servicios.';
  return null;
}
export function validateCollaborationDocument(doc: CollaborationDocument): string | null {
  if (!exact(doc, ['version', 'heading', 'modes', 'method', 'cta']) || doc.version !== 1 || !exact(doc.heading, ['eyebrow', 'title', 'description']) || !validPair(doc.heading?.eyebrow, 80) || !validPair(doc.heading?.title, 160) || !validPair(doc.heading?.description, 600, false) || !validOrdered(doc.modes, 6, ['id', 'order', 'visible', 'title', 'description']) || !exact(doc.method, ['title', 'steps']) || !validPair(doc.method?.title, 120) || !validOrdered(doc.method?.steps, 8, ['id', 'order', 'visible', 'text']) || !validCta(doc.cta)) return 'Documento de Colaboración inválido.';
  for (const mode of doc.modes) if (!validPair(mode.title, 120) || !validPair(mode.description, 600)) return 'Completa los bloques ES/EN de Colaboración.';
  for (const step of doc.method.steps) if (!validPair(step.text, 180)) return 'Completa los pasos ES/EN.';
  if (JSON.stringify(doc).length > 16000) return 'Reduce el contenido de Colaboración.';
  return null;
}
function parse<T>(raw: string | undefined, fallback: T, valid: (value: T) => string | null): T {
  if (!raw || raw.length > 16000) return fallback;
  try { const value: unknown = JSON.parse(raw); if (value && typeof value === 'object' && !valid(value as T)) return value as T; }
  catch { /* Preserve the current public copy. */ }
  return fallback;
}
export const readServices = (config: Partial<SiteConfig>) => parse(config.services_editorial_v1, fallbackServices, validateServicesDocument);
export const readCollaboration = (config: Partial<SiteConfig>) => parse(config.collaboration_editorial_v1, fallbackCollaboration, validateCollaborationDocument);
export const orderedVisible = <T extends { order: number; visible: boolean }>(items: T[]) => items.filter(item => item.visible).sort((a, b) => a.order - b.order);
export const newId = () => `item-${crypto.randomUUID()}`;
