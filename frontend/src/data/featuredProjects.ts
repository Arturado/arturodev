export const FEATURED_PROJECTS_KEY = 'featured_projects_v1';
export const MAX_FEATURED_PROJECTS = 5;

export type FeaturedProjectsDocument = { version: 1; ids: string[] };

export function validateFeaturedProjectsDocument(value: unknown): value is FeaturedProjectsDocument {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const document = value as Record<string, unknown>;
  if (Object.keys(document).sort().join(',') !== 'ids,version' || document.version !== 1 || !Array.isArray(document.ids) || document.ids.length > MAX_FEATURED_PROJECTS) return false;
  return document.ids.every((id: unknown) => typeof id === 'string' && /^[a-z0-9_-]{2,64}$/.test(id)) && new Set(document.ids).size === document.ids.length;
}

export function readFeaturedProjectIds(raw?: string): string[] | null {
  if (!raw) return null;
  if (raw.length > 512) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return validateFeaturedProjectsDocument(value) ? value.ids : null;
  } catch {
    return null;
  }
}

export function encodeFeaturedProjectIds(ids: string[]): string {
  const document = { version: 1, ids };
  if (!validateFeaturedProjectsDocument(document)) throw new Error('Selecciona hasta cinco proyectos distintos.');
  return JSON.stringify(document);
}
