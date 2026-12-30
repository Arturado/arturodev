import { resolvedPrivacyContent, type PrivacyLocale } from './content';
import { publicMetadata } from '@/lib/publicSeo';
import { getConfig } from '@/data/config';

export async function privacyMetadata(locale: PrivacyLocale) {
  const config = await getConfig();
  const content = resolvedPrivacyContent(locale, config);
  return publicMetadata({ locale, path: '/privacidad', page: 'privacy', title: content.title, description: content.intro, config });
}
