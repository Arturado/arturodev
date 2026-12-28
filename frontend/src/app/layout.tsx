import type { Metadata } from "next";
import { Sora, Inter, JetBrains_Mono, DM_Sans, Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/contexts/LanguageContext";
import AnalyticsConsent from "@/components/providers/AnalyticsConsent";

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

export const metadata: Metadata = {
  metadataBase: new URL("https://www.arturodev.info"),
  title: {
    default: "Arturo Vásquez — Senior Full-Stack Developer",
    template: "%s | Arturo Vasquez",
  },
  description:
    "Senior Full-Stack Developer con más de 10 años de experiencia en desarrollo web, con foco en e-commerce, integraciones y software a medida.",
  keywords: [
    "full stack developer",
    "wordpress developer",
    "react developer",
    "nestjs",
    "magento",
    "woocommerce",
    "freelance developer chile",
  ],
  authors: [{ name: "Arturo Vasquez", url: "https://www.arturodev.info" }],
  creator: "Arturo Vasquez",
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: "https://www.arturodev.info",
    siteName: "Arturo Vásquez — Senior Full-Stack Developer",
    title: "Arturo Vásquez — Senior Full-Stack Developer",
    description:
      "Senior Full-Stack Developer con más de 10 años de experiencia en desarrollo web, con foco en e-commerce, integraciones y software a medida.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Arturo Vásquez — Senior Full-Stack Developer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Arturo Vásquez — Senior Full-Stack Developer",
    description: "Senior Full-Stack Developer con más de 10 años de experiencia en desarrollo web.",
    images: ["/og-image.png"],
    creator: "@arturado",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning
      lang="es"
      className={`${sora.variable} ${inter.variable} ${mono.variable} ${dmSans.variable} ${instrumentSerif.variable} ${manrope.variable}`}
    >
      <head><script dangerouslySetInnerHTML={{ __html: `try { if (location.pathname.startsWith('/admin')) { var choice = localStorage.getItem('admin_theme'); document.documentElement.dataset.adminTheme = choice === 'light' || choice === 'dark' ? choice : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } } catch (_) { document.documentElement.dataset.adminTheme = 'light'; }` }} /></head>
      <body>
        <LanguageProvider>{children}<AnalyticsConsent /></LanguageProvider>
      </body>
    </html>
  );
}
