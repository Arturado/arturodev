import type { Metadata } from 'next';
import { publicPath, type PublicLocale } from './publicRoutes';
import { siteOrigin, type SiteConfig } from '@/data/config';
import { seoEntry, type SeoPage } from '@/data/seoConfig';

export function absolutePublicUrl(path: string, config: Partial<SiteConfig>): string {
  const origin = siteOrigin(config);
  return origin ? `${origin}${path === '/' ? '' : path}` : '';
}

export function hasEnglishPost(post: { titleEn?: string; contentEn?: string }): boolean {
  return Boolean(post.titleEn?.trim() && post.contentEn?.trim());
}

export function hasEnglishProject(project: { nameEn?: string; descriptionEn?: string; longDescriptionEn?: string }): boolean {
  return Boolean(project.nameEn?.trim() && project.descriptionEn?.trim() && project.longDescriptionEn?.trim());
}

export function publicMetadata({ locale, path, title, description, image, page, translated = true, type = 'website', publishedTime, config }: {
  locale: PublicLocale;
  path: string;
  title: string;
  description: string;
  image?: string;
  page?: SeoPage;
  translated?: boolean;
  type?: 'website' | 'article';
  publishedTime?: string;
  config: Partial<SiteConfig>;
}): Metadata {
  const url = absolutePublicUrl(publicPath(path, locale), config);
  const defaultSeo = seoEntry(config.seo_v1, 'home', locale);
  const configured = page ? seoEntry(config.seo_v1, page, locale) : defaultSeo;
  const finalTitle = page ? configured.title || title : title;
  const finalDescription = page ? configured.description || description : description;
  const keywords = configured.keywords.length ? configured.keywords : defaultSeo.keywords;
  const languages = translated && url ? {
    'es-CL': absolutePublicUrl(publicPath(path, 'es'), config),
    'en-US': absolutePublicUrl(publicPath(path, 'en'), config),
  } : undefined;
  const configuredImage = configured.image || defaultSeo.image;
  const socialImage = image || (configuredImage ? configuredImage.startsWith('/') ? absolutePublicUrl(configuredImage, config) : configuredImage : url ? absolutePublicUrl('/opengraph-image', config) : undefined);
  const ogTitle = page ? configured.ogTitle || finalTitle : finalTitle;
  const ogDescription = page ? configured.ogDescription || finalDescription : finalDescription;
  const twitterTitle = page ? configured.twitterTitle || finalTitle : finalTitle;
  const twitterDescription = page ? configured.twitterDescription || finalDescription : finalDescription;
  return {
    title: { absolute: finalTitle },
    description: finalDescription,
    ...(keywords.length ? { keywords } : {}),
    robots: { index: Boolean(url), follow: Boolean(url) },
    ...(url ? { alternates: { canonical: url, ...(languages ? { languages } : {}) } } : {}),
    openGraph: { title: ogTitle, description: ogDescription, ...(url ? { url } : {}), locale: locale === 'en' ? 'en_US' : 'es_CL', type, ...(type === 'article' ? { publishedTime } : {}), ...(socialImage ? { images: [{ url: socialImage, width: 1200, height: 630 }] } : {}) },
    twitter: { card: 'summary_large_image', title: twitterTitle, description: twitterDescription, ...(socialImage ? { images: [socialImage] } : {}) },
  };
}
