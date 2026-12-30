import type { Metadata } from "next";
import AdminAnalyticsBoundary from '@/components/providers/AdminAnalyticsBoundary';
import { getConfig } from '@/data/config';
import { adminIdentity } from '@/data/config';
import { AdminConfigProvider } from '@/contexts/AdminConfigContext';

export async function generateMetadata(): Promise<Metadata> {
  return { title: `Admin | ${adminIdentity(await getConfig()).panelName}`, robots: { index: false, follow: false } };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const config = await getConfig();
  return <AdminConfigProvider config={config}><AdminAnalyticsBoundary>{children}</AdminAnalyticsBoundary></AdminConfigProvider>;
}
