import type { Metadata } from 'next';
import { getPost } from '@/data/posts';
import { getProject } from '@/data/projects';
import { hasEnglishPost, hasEnglishProject, publicMetadata } from './publicSeo';
import type { PublicLocale } from './publicRoutes';

export function homeMetadata(locale: PublicLocale): Metadata {
  return publicMetadata({ locale, path: '/', title: 'Arturo Vásquez — Senior Full-Stack Developer', description: locale === 'en'
    ? 'Senior Full-Stack Developer with over 10 years of web development experience, focused on e-commerce, integrations, and custom software.'
    : 'Senior Full-Stack Developer con más de 10 años de experiencia en desarrollo web, con foco en e-commerce, integraciones y software a medida.' });
}

export function blogMetadata(locale: PublicLocale): Metadata {
  return publicMetadata({ locale, path: '/blog', title: 'Blog | Arturo Vasquez', description: locale === 'en'
    ? 'Notes on web development, WordPress, e-commerce, and automation.'
    : 'Notas sobre desarrollo web, WordPress, e-commerce y automatización.' });
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function postMetadata(slug: string, locale: PublicLocale): Promise<Metadata> {
  const post = await getPost(slug);
  if (!post || !post.published || (locale === 'en' && !hasEnglishPost(post))) return { title: 'Post no encontrado' };
  const title = locale === 'en' ? post.titleEn!.trim() : post.title;
  const content = locale === 'en' ? post.contentEn! : post.content;
  const description = (locale === 'en' ? post.excerptEn : post.excerpt)?.trim() || stripHtml(content).slice(0, 160);
  return publicMetadata({ locale, path: `/blog/${slug}`, title, description, image: post.imageUrl || undefined, translated: hasEnglishPost(post), type: 'article', publishedTime: post.createdAt });
}

export async function projectMetadata(slug: string, locale: PublicLocale): Promise<Metadata> {
  const project = await getProject(slug);
  if (!project || !project.published || (locale === 'en' && !hasEnglishProject(project))) return { title: 'Proyecto no encontrado' };
  return publicMetadata({ locale, path: `/portfolio/${slug}`, title: locale === 'en' ? project.nameEn!.trim() : project.name, description: locale === 'en' ? project.descriptionEn!.trim() : project.description, image: project.image || undefined, translated: hasEnglishProject(project) });
}
