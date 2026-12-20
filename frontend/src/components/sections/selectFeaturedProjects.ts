type FeaturedProject = { id: string; slug: string; published: boolean };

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
