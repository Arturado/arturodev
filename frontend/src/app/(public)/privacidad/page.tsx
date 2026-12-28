import type { Metadata } from 'next';
import PrivacyContent from '@/components/privacy/PrivacyContent';
import { privacyMetadata } from '@/components/privacy/seo';

export const metadata: Metadata = privacyMetadata('es');

export default function PrivacyPage() {
  return <PrivacyContent locale="es" />;
}
