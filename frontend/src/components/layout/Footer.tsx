"use client";

import Link from "next/link";
import { getPublicContactEmail, publicIdentity, type SiteConfig } from "@/data/config";
import { useLanguage } from "@/contexts/LanguageContext";
import { trackEvent, type ProfileKind } from "@/lib/analytics";
import { publicLinks, visiblePublicLinks, type PublicAvailability } from './publicNavigation';

export default function Footer({ config, available }: { config: SiteConfig; available: PublicAvailability }) {
  const { t, locale } = useLanguage();
  const year = new Date().getFullYear();
  const identity = publicIdentity(config);
  const navLinks = visiblePublicLinks(config, available);
  const extraLinks = ([1, 2, 3] as const).map(index => ({
    href: config[`footer_link_${index}_href`]?.trim() || '',
    label: (locale === 'en' ? config[`footer_link_${index}_label_en`] || config[`footer_link_${index}_label_es`] : config[`footer_link_${index}_label_es`])?.trim() || '',
  })).filter(link => link.href && link.label && (!publicLinks.some(nav => nav.href === link.href) || navLinks.some(nav => nav.href === link.href)));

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
          <div className="footer-name">{identity.name}</div>
          <span className="footer-copy">© {year} — {config.footer_copyright?.trim() || t("footer.credit")}</span>
        </div>

        <nav className="footer-col" aria-label="Footer">
          {navLinks.map((link) => (
            <Link key={link.key} href={link.href}>
              {t(link.key)}
            </Link>
          ))}
          {extraLinks.map(link => link.href.startsWith('/') ? <Link key={link.href} href={link.href}>{link.label}</Link> : <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>)}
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
