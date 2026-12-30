import { cache } from 'react';
const API = process.env.API_URL || 'http://127.0.0.1:4000/api';

export type SiteConfig = {
  site_name: string;
  site_title: string;
  site_description: string;
  seo_v1?: string;
  hero_role_es?: string;
  hero_role_en?: string;
  hero_description_es?: string;
  hero_description_en?: string;
  site_email: string;
  site_domain: string;
  admin_display_name: string;
  admin_panel_name: string;
  site_location: string;
  site_available: string;
  social_github: string;
  social_linkedin: string;
  social_twitter: string;
  primary_color: string;
  show_blog: string;
  show_experience: string;
  show_portfolio: string;
  footer_copyright?: string;
  footer_links_v1?: string;
  services_editorial_v1?: string;
  collaboration_editorial_v1?: string;
  featured_projects_v1?: string;
  appearance_palette?: string;
  appearance_typography?: string;
  analytics_v1?: string;
  footer_link_1_label_es?: string; footer_link_1_label_en?: string; footer_link_1_href?: string;
  footer_link_2_label_es?: string; footer_link_2_label_en?: string; footer_link_2_href?: string;
  footer_link_3_label_es?: string; footer_link_3_label_en?: string; footer_link_3_href?: string;
};

export const PUBLIC_IDENTITY = { name: 'Portafolio', title: '' };
export function publicIdentity(config?: Partial<SiteConfig>) {
  return { name: config?.site_name?.trim() || PUBLIC_IDENTITY.name, title: config?.site_title?.trim() || PUBLIC_IDENTITY.title };
}

export const PUBLIC_CONTACT_EMAIL = '';

export function getPublicContactEmail(config: Pick<SiteConfig, 'site_email'>): string {
  return config.site_email?.trim() || PUBLIC_CONTACT_EMAIL;
}

export function siteOrigin(config?: Partial<SiteConfig>): string {
  const value = config?.site_domain?.trim();
  if (!value) return '';
  try {
    const url = new URL(value);
    return url.origin === value && (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) ? value : '';
  } catch { return ''; }
}

export function adminIdentity(config?: Partial<SiteConfig>) {
  return {
    displayName: config?.admin_display_name?.trim() || 'Administrador',
    panelName: config?.admin_panel_name?.trim() || 'Panel',
  };
}

export const getConfig = cache(async (): Promise<SiteConfig> => {
  try {
    const res = await fetch(`${API}/config`, { cache: 'no-store' });
    if (!res.ok) return {} as SiteConfig;
    return res.json();
  } catch {
    return {} as SiteConfig;
  }
});
