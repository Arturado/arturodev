"use client";

import Link from "next/link";
import { getPublicContactEmail, publicIdentity, type SiteConfig } from "@/data/config";
import { useLanguage } from "@/contexts/LanguageContext";
import { trackEvent, type ProfileKind } from "@/lib/analytics";
import { publicLinks, visiblePublicLinks, type PublicAvailability } from './publicNavigation';
import { readFooterLinks } from '@/data/footerLinks';
import { publicHref } from '@/lib/publicRoutes';

export default function Footer({ config, available }: { config: SiteConfig; available: PublicAvailability }) {
  const { t, locale } = useLanguage();
  const year = new Date().getFullYear();
  const identity = publicIdentity(config);
  const navLinks = visiblePublicLinks(config, available);
  const extraLinks = readFooterLinks(config).map(link => ({ href: link.href, label: locale === 'en' ? link.labelEn || link.labelEs : link.labelEs }))
    .filter(link => !publicLinks.some(nav => nav.href === link.href) || navLinks.some(nav => nav.href === link.href));

  const email = getPublicContactEmail(config);
  const socials = [
    {
      label: "LinkedIn",
      profile: 'linkedin' as ProfileKind,
      href: config.social_linkedin,
      external: true,
    },
    {
      label: "GitHub",
      profile: 'github' as ProfileKind,
      href: config.social_github,
      external: true,
    },
    ...(email ? [{ label: email, href: `mailto:${email}`, external: false, profile: null }] : []),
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
      <div className={`footer-grid ${extraLinks.length ? 'footer-grid-extra' : ''}`}>
        <div className="footer-col">
          <div className="footer-name">{identity.name}</div>
          <span className="footer-copy">© {year} — {config.footer_copyright?.trim() || t('footer.credit').replace('{name}', identity.name)}</span>
        </div>

        <nav className="footer-col" aria-label="Footer">
          {navLinks.map((link) => (
            <Link key={link.key} href={publicHref(link.href, locale)}>
              {t(link.key)}
            </Link>
          ))}
          <Link href={publicHref('/privacidad', locale)}>
            {locale === 'en' ? 'Privacy policy' : 'Política de privacidad'}
          </Link>
        </nav>

        {extraLinks.length > 0 && <nav className="footer-col footer-extra" aria-label={locale === 'en' ? 'Additional links' : 'Enlaces adicionales'}>
          {extraLinks.map(link => link.href.startsWith('/') ? <Link key={link.href} href={publicHref(link.href, locale)}>{link.label}</Link> : <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent({ event: 'outbound_click', destination: 'footer_link' })}>{link.label}</a>)}
        </nav>}

        <div className="footer-col footer-socials">
          {socials.filter(social => social.href).map((social) => (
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
