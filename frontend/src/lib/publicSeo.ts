import type { Metadata } from 'next';
import { publicPath, type PublicLocale } from './publicRoutes';

export const SITE_URL = 'https://www.arturodev.info';
export const socialImage = `${SITE_URL}/og-image.png`;

export function absolutePublicUrl(path: string): string {
  return `${SITE_URL}${path === '/' ? '' : path}`;
}

export function hasEnglishPost(post: { titleEn?: string; contentEn?: string }): boolean {
  return Boolean(post.titleEn?.trim() && post.contentEn?.trim());
}

export function hasEnglishProject(project: { nameEn?: string; descriptionEn?: string; longDescriptionEn?: string }): boolean {
  return Boolean(project.nameEn?.trim() && project.descriptionEn?.trim() && project.longDescriptionEn?.trim());
}

export function publicMetadata({ locale, path, title, description, image = socialImage, translated = true, type = 'website', publishedTime }: {
  locale: PublicLocale;
  path: string;
  title: string;
  description: string;
  image?: string;
  translated?: boolean;
  type?: 'website' | 'article';
  publishedTime?: string;
}): Metadata {
  const url = absolutePublicUrl(publicPath(path, locale));
  const languages = translated ? {
    'es-CL': absolutePublicUrl(publicPath(path, 'es')),
    'en-US': absolutePublicUrl(publicPath(path, 'en')),
  } : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, ...(languages ? { languages } : {}) },
    openGraph: { title, description, url, locale: locale === 'en' ? 'en_US' : 'es_CL', type, ...(type === 'article' ? { publishedTime } : {}), images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
