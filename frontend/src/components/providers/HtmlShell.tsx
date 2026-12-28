'use client';

import { usePathname } from 'next/navigation';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { localeFromPath } from '@/lib/publicRoutes';
import AnalyticsConsent from './AnalyticsConsent';

export default function HtmlShell({ children, fontClasses }: { children: React.ReactNode; fontClasses: string }) {
  const locale = localeFromPath(usePathname());
  return <html suppressHydrationWarning lang={locale} className={fontClasses}>
    <body><script dangerouslySetInnerHTML={{ __html: `try { if (location.pathname.startsWith('/admin')) { var choice = localStorage.getItem('admin_theme'); document.documentElement.dataset.adminTheme = choice === 'light' || choice === 'dark' ? choice : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } } catch (_) { document.documentElement.dataset.adminTheme = 'light'; }` }} /><LanguageProvider initialLocale={locale}>{children}<AnalyticsConsent /></LanguageProvider></body>
  </html>;
}
