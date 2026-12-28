import type { Metadata } from "next";
import AdminAnalyticsBoundary from '@/components/providers/AdminAnalyticsBoundary';

export const metadata: Metadata = {
  title: "Admin | arturodev.info",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminAnalyticsBoundary>{children}</AdminAnalyticsBoundary>;
}
