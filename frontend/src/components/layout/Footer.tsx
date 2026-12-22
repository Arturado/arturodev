"use client";

import Link from "next/link";
import { getPublicContactEmail, type SiteConfig } from "@/data/config";
import { useLanguage } from "@/contexts/LanguageContext";
import { trackEvent, type ProfileKind } from "@/lib/analytics";

const navLinks = [
  { key: "nav.work", href: "/#work" },
  { key: "nav.stack", href: "/#servicios" },
  { key: "nav.about", href: "/#about" },
  { key: "nav.journal", href: "/#blog" },
  { key: "nav.resume", href: "/curriculum" },
  { key: "nav.contact", href: "/#contacto" },
] as const;

export default function Footer({ config }: { config: SiteConfig }) {
  const { t, locale } = useLanguage();
  const year = new Date().getFullYear();

  const email = getPublicContactEmail(config);
  const socials = [
    {
      label: "LinkedIn",
      profile: 'linkedin' as ProfileKind,
      href: config.social_linkedin || "https://www.linkedin.com/in/arturo-vasquez/",
      external: true,
    },
    {
      label: "GitHub",
      profile: 'github' as ProfileKind,
      href: config.social_github || "https://github.com/Arturado",
      external: true,
    },
    { label: email, href: `mailto:${email}`, external: false, profile: null },
  ];

  if (config.social_twitter) {
    socials.splice(2, 0, {
      label: "Twitter / X",
      profile: 'x' as ProfileKind,
      href: config.social_twitter,
      external: true,
    });
  }

  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-col">
          <div className="footer-name">Arturo Vasquez</div>
          <span className="footer-copy">© {year} — {t("footer.credit")}</span>
        </div>

        <nav className="footer-col" aria-label="Footer">
          {navLinks.map((link) => (
            <Link key={link.key} href={link.href}>
              {t(link.key)}
            </Link>
          ))}
          <Link href={locale === 'en' ? '/privacidad?lang=en' : '/privacidad'}>
            {locale === 'en' ? 'Privacy policy' : 'Política de privacidad'}
          </Link>
        </nav>

        <div className="footer-col">
          {socials.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target={social.external ? "_blank" : undefined}
              rel={social.external ? "noopener noreferrer" : undefined}
              onClick={() => { if (social.profile) trackEvent({ event: 'external_profile_click', profile: social.profile }); }}
            >
              {social.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
