import type { Metadata } from 'next';
import PrivacyContent from '@/components/privacy/PrivacyContent';
import { privacyContent, privacyLocaleFromQuery } from '@/components/privacy/content';

type Props = { searchParams: Promise<{ lang?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const locale = privacyLocaleFromQuery((await searchParams).lang);
  const content = privacyContent[locale];
  const url = locale === 'en' ? '/privacidad?lang=en' : '/privacidad';
  return {
    title: content.title,
    description: content.intro,
    alternates: { canonical: url, languages: { 'es-CL': '/privacidad', 'en-US': '/privacidad?lang=en' } },
    openGraph: { title: content.title, description: content.intro, locale: locale === 'en' ? 'en_US' : 'es_CL', url },
  };
}

export default async function PrivacyPage({ searchParams }: Props) {
  const locale = privacyLocaleFromQuery((await searchParams).lang);
  return <PrivacyContent locale={locale} />;
}
