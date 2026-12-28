type FeaturedProject = { id: string; slug: string; published: boolean };

export const FALLBACK_FEATURED_SLUGS = [
  'skitotal', 'joyeria-bizarro-mexico', 'enex-chile', 'upa-chile', 'unoexpress-panama',
] as const;

export function selectFeaturedProjects<T extends FeaturedProject>(
  projects: T[],
  preferredSlugs: readonly string[],
  limit = 5,
): { selection: T[]; remaining: T[] } {
  const published = projects.filter((project) => project.published);
  const preferred = preferredSlugs
    .map((slug) => published.find((project) => project.slug === slug))
    .filter((project): project is T => Boolean(project));
  const selection = [
    ...preferred,
    ...published.filter((project) => !preferred.some((selected) => selected.id === project.id)),
  ].slice(0, limit);
  const selectedIds = new Set(selection.map((project) => project.id));
  return { selection, remaining: published.filter((project) => !selectedIds.has(project.id)) };
}

export function selectConfiguredFeaturedProjects<T extends FeaturedProject>(
  projects: T[],
  ids: readonly string[],
): { selection: T[]; remaining: T[] } {
  const published = projects.filter((project) => project.published);
  const byId = new Map(published.map((project) => [project.id, project]));
  const selection = ids.flatMap((id) => {
    const project = byId.get(id);
    return project ? [project] : [];
  });
  const selectedIds = new Set(selection.map((project) => project.id));
  return { selection, remaining: published.filter((project) => !selectedIds.has(project.id)) };
}
