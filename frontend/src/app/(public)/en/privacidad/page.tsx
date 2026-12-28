import PrivacyContent from '@/components/privacy/PrivacyContent';
import { privacyMetadata } from '@/components/privacy/seo';

export const metadata = privacyMetadata('en');

export default function EnglishPrivacyPage() {
  return <PrivacyContent locale="en" />;
}
