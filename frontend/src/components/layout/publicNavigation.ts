import type { SiteConfig } from '@/data/config';

export const publicLinks = [
  { key: 'nav.work', href: '/#work', section: 'work' },
  { key: 'nav.stack', href: '/#servicios', section: 'services' },
  { key: 'nav.about', href: '/#about', section: 'about' },
  { key: 'nav.journal', href: '/#blog', section: 'blog' },
  { key: 'nav.resume', href: '/curriculum', section: 'resume' },
  { key: 'nav.contact', href: '/#contacto', section: 'contact' },
] as const;

export type PublicAvailability = { about: boolean; blog: boolean; work: boolean; services?: boolean; collaboration?: boolean };
export function visiblePublicLinks(config: Partial<SiteConfig>, available: PublicAvailability) {
  return publicLinks.filter(link => {
    if (link.section === 'work') return config.show_portfolio !== 'false' && available.work;
    if (link.section === 'blog') return config.show_blog !== 'false' && available.blog;
    if (link.section === 'about') return available.about;
    if (link.section === 'services') return available.services !== false;
    return true;
  });
}
