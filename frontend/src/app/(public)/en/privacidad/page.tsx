import { getConfig } from '@/data/config';
import PrivacyContent from '@/components/privacy/PrivacyContent';
import { privacyMetadata } from '@/components/privacy/seo';

export async function generateMetadata() { return privacyMetadata('en'); }

export default async function EnglishPrivacyPage() {
  return <PrivacyContent locale="en" config={await getConfig()} />;
}
