import type { MetadataRoute } from 'next';
import { getPosts } from '@/data/posts';
import { getProjects } from '@/data/projects';
import { absolutePublicUrl, hasEnglishPost, hasEnglishProject } from '@/lib/publicSeo';
import { publicPath } from '@/lib/publicRoutes';
import { getConfig, siteOrigin, type SiteConfig } from '@/data/config';

function entries(path: string, options: { lastModified?: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number; translated: boolean }, config: SiteConfig): MetadataRoute.Sitemap {
  const es = absolutePublicUrl(publicPath(path, 'es'), config);
  const en = absolutePublicUrl(publicPath(path, 'en'), config);
  const alternates = options.translated ? { languages: { 'es-CL': es, 'en-US': en } } : undefined;
  const common = { lastModified: options.lastModified, changeFrequency: options.changeFrequency, priority: options.priority, ...(alternates ? { alternates } : {}) };
  return options.translated ? [{ url: es, ...common }, { url: en, ...common }] : [{ url: es, ...common }];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, projects, config] = await Promise.all([getPosts(), getProjects(), getConfig()]);
  if (!siteOrigin(config)) return [];
  return [
    ...entries('/', { changeFrequency: 'weekly', priority: 1, translated: true }, config),
    ...entries('/blog', { changeFrequency: 'weekly', priority: 0.8, translated: true }, config),
    ...entries('/curriculum', { changeFrequency: 'monthly', priority: 0.6, translated: true }, config),
    ...entries('/privacidad', { changeFrequency: 'yearly', priority: 0.3, translated: true }, config),
    ...posts.filter(post => post.published).flatMap(post => entries(`/blog/${post.slug}`, { lastModified: post.updatedAt, changeFrequency: 'weekly', priority: 0.7, translated: hasEnglishPost(post) }, config)),
    ...projects.filter(project => project.published).flatMap(project => entries(`/portfolio/${project.slug}`, { lastModified: project.updatedAt, changeFrequency: 'monthly', priority: 0.8, translated: hasEnglishProject(project) }, config)),
  ];
}
