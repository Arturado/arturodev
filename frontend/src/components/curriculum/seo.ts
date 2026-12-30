import type { Metadata } from 'next';
import type { CurriculumLocale } from './content';
import { getConfig, publicIdentity } from '@/data/config';
import { getCurriculum } from '@/data/curriculum';
import { publicMetadata } from '@/lib/publicSeo';

export function curriculumLocaleFromQuery(lang: string | string[] | undefined): CurriculumLocale {
  return lang === 'en' ? 'en' : 'es';
}

export async function curriculumMetadata(locale: CurriculumLocale): Promise<Metadata> {
  const [config, document] = await Promise.all([getConfig(), getCurriculum()]);
  if (!document) return { title: locale === 'en' ? 'Resume' : 'Currículum', robots: { index: false, follow: false } };
  const identity = publicIdentity(config);
  const title = `${document.contact.name || identity.name} | ${locale === 'en' ? 'Resume' : 'Currículum'}`;
  const description = document[locale].profile || config.site_description || identity.title || identity.name;
  return publicMetadata({ locale, path: '/curriculum', page: 'curriculum', title, description, config });
}
