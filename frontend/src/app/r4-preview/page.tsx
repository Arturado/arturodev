import { notFound } from 'next/navigation';
import ConversationDemo from '@/components/contact-r4/ConversationDemo';
import RecaptchaProvider from '@/components/providers/RecaptchaProvider';
import { r4PreviewAllowed } from '@/lib/r4-preview-access.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'R4 contact demo', robots: { index: false, follow: false } };

export default function R4PreviewPage() {
  if (!r4PreviewAllowed(process.env)) notFound();
  return <RecaptchaProvider><ConversationDemo /></RecaptchaProvider>;
}
