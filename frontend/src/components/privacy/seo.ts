import { privacyContent, type PrivacyLocale } from './content';
import { publicMetadata } from '@/lib/publicSeo';

export function privacyMetadata(locale: PrivacyLocale) {
  const content = privacyContent[locale];
  return publicMetadata({ locale, path: '/privacidad', title: content.title, description: content.intro });
}
