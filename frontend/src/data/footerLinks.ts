import type { SiteConfig } from './config';

export type FooterLink = { labelEs: string; labelEn: string; href: string };
const internal = new Set(['/', '/#work', '/#servicios', '/#colaboracion', '/#about', '/#blog', '/#contacto', '/blog', '/curriculum', '/privacidad']);

export function validFooterHref(href: string): boolean {
  if (internal.has(href) || /^\/(portfolio|blog)\/[a-z0-9-]+$/.test(href)) return true;
  try { const url = new URL(href); return url.protocol === 'https:' && !url.username && !url.password && href.length <= 500; }
  catch { return false; }
}

export function validateFooterLinks(links: FooterLink[]): string | null {
  if (links.length > 8) return 'Máximo 8 enlaces.';
  const seen = new Set<string>();
  for (const link of links) {
    if (!link.labelEs.trim() || !link.labelEn.trim() || !link.href.trim()) return 'Completa ambos textos y el destino de cada enlace.';
    if (link.labelEs.length > 80 || link.labelEn.length > 80 || /[<>\r\n]/.test(link.labelEs + link.labelEn)) return 'Cada texto debe tener hasta 80 caracteres y no contener HTML.';
    if (!validFooterHref(link.href.trim())) return 'Usa una URL HTTPS o un destino interno permitido.';
    const normalized = link.href.trim().toLowerCase();
    if (seen.has(normalized)) return 'No repitas destinos.';
    seen.add(normalized);
  }
  return null;
}

export function readFooterLinks(config: Partial<SiteConfig>): FooterLink[] {
  if (config.footer_links_v1) {
    try {
      const parsed: unknown = JSON.parse(config.footer_links_v1);
      if (parsed && typeof parsed === 'object' && 'version' in parsed && parsed.version === 1 && 'links' in parsed && Array.isArray(parsed.links)) {
        const links = parsed.links as FooterLink[];
        if (links.length <= 8 && !validateFooterLinks(links)) return links;
      }
    } catch { /* Use legacy values when stored JSON is invalid. */ }
  }
  return ([1, 2, 3] as const).map(index => ({
    labelEs: config[`footer_link_${index}_label_es`]?.trim() || '',
    labelEn: config[`footer_link_${index}_label_en`]?.trim() || '',
    href: config[`footer_link_${index}_href`]?.trim() || '',
  })).filter(link => link.labelEs && link.href && validFooterHref(link.href));
}

export function encodeFooterLinks(links: FooterLink[]): string {
  return JSON.stringify({ version: 1, links: links.map(link => ({ labelEs: link.labelEs.trim(), labelEn: link.labelEn.trim(), href: link.href.trim() })) });
}
