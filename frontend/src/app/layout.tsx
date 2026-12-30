import type { Metadata } from "next";
import { Sora, Inter, JetBrains_Mono, DM_Sans, Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";
import HtmlShell from '@/components/providers/HtmlShell';
import { getConfig, publicIdentity, siteOrigin } from '@/data/config';
import { seoEntry } from '@/data/seoConfig';

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-sora",
});
const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-editorial-body", display: "swap" });
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-editorial-accent", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-hero", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const config = await getConfig();
  const identity = publicIdentity(config);
  const origin = siteOrigin(config);
  const seo = seoEntry(config.seo_v1, 'home', 'es');
  const title = seo.title || [identity.name, identity.title].filter(Boolean).join(' — ');
  const description = seo.description || config.site_description?.trim() || identity.title || identity.name;
  const image = seo.image ? seo.image.startsWith('/') ? `${origin}${seo.image}` : seo.image : origin ? `${origin}/opengraph-image` : '';
  return {
    ...(origin ? { metadataBase: new URL(origin) } : {}),
    title: { default: title, template: `%s | ${identity.name}` },
    description,
    ...(seo.keywords.length ? { keywords: seo.keywords } : {}),
    ...(config.site_name?.trim() ? { authors: [{ name: identity.name, ...(origin ? { url: origin } : {}) }], creator: identity.name } : {}),
    openGraph: {
      type: 'website', locale: 'es_CL', siteName: seo.ogTitle || identity.name, title: seo.ogTitle || title, description: seo.ogDescription || description,
      ...(origin ? { url: origin, ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: title }] } : {}) } : {}),
    },
    twitter: { card: 'summary_large_image', title: seo.twitterTitle || title, description: seo.twitterDescription || description, ...(origin && image ? { images: [image] } : {}) },
    robots: { index: Boolean(origin), follow: Boolean(origin) },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <HtmlShell fontClasses={`${sora.variable} ${inter.variable} ${mono.variable} ${dmSans.variable} ${instrumentSerif.variable} ${manrope.variable}`}>{children}</HtmlShell>;
}
