import { getConfig } from '@/data/config';
import PrivacyContent from '@/components/privacy/PrivacyContent';
import { privacyMetadata } from '@/components/privacy/seo';

export async function generateMetadata() { return privacyMetadata('es'); }

export default async function PrivacyPage() {
  return <PrivacyContent locale="es" config={await getConfig()} />;
}
