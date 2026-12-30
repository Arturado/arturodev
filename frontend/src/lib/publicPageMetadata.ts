import type { Metadata } from 'next';
import { getPost } from '@/data/posts';
import { getProject } from '@/data/projects';
import { hasEnglishPost, hasEnglishProject, publicMetadata } from './publicSeo';
import type { PublicLocale } from './publicRoutes';
import { getConfig, publicIdentity } from '@/data/config';

export async function homeMetadata(locale: PublicLocale): Promise<Metadata> {
  const config = await getConfig();
  const identity = publicIdentity(config);
  return publicMetadata({ locale, path: '/', page: 'home', title: [identity.name, identity.title].filter(Boolean).join(' — '), description: config.site_description || identity.title || identity.name, config });
}

export async function blogMetadata(locale: PublicLocale): Promise<Metadata> {
  const config = await getConfig();
  return publicMetadata({ locale, path: '/blog', page: 'blog', title: `Blog | ${publicIdentity(config).name}`, description: config.site_description || (locale === 'en'
    ? 'Notes on web development, WordPress, e-commerce, and automation.'
    : 'Notas sobre desarrollo web, WordPress, e-commerce y automatización.'), config });
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function postMetadata(slug: string, locale: PublicLocale): Promise<Metadata> {
  const [post, config] = await Promise.all([getPost(slug), getConfig()]);
  if (!post || !post.published || (locale === 'en' && !hasEnglishPost(post))) return { title: 'Post no encontrado' };
  const title = locale === 'en' ? post.titleEn!.trim() : post.title;
  const content = locale === 'en' ? post.contentEn! : post.content;
  const description = (locale === 'en' ? post.excerptEn : post.excerpt)?.trim() || stripHtml(content).slice(0, 160);
  return publicMetadata({ locale, path: `/blog/${slug}`, title, description, image: post.imageUrl || undefined, translated: hasEnglishPost(post), type: 'article', publishedTime: post.createdAt, config });
}

export async function projectMetadata(slug: string, locale: PublicLocale): Promise<Metadata> {
  const [project, config] = await Promise.all([getProject(slug), getConfig()]);
  if (!project || !project.published || (locale === 'en' && !hasEnglishProject(project))) return { title: 'Proyecto no encontrado' };
  return publicMetadata({ locale, path: `/portfolio/${slug}`, title: locale === 'en' ? project.nameEn!.trim() : project.name, description: locale === 'en' ? project.descriptionEn!.trim() : project.description, image: project.image || undefined, translated: hasEnglishProject(project), config });
}
