import { BadRequestException } from '@nestjs/common';
import { validateEditorialDocument } from './editorial-contract';
import { validateFeaturedProjectsJson } from './featured-projects-contract';
import { validateSeoDocument } from './seo-contract';

const textLimits: Record<string, number> = {
  site_name: 120,
  site_title: 160,
  site_description: 600,
  hero_role_es: 120,
  hero_role_en: 120,
  hero_description_es: 600,
  hero_description_en: 600,
  site_email: 254,
  site_domain: 255,
  admin_display_name: 120,
  admin_panel_name: 80,
  site_location: 160,
  footer_copyright: 180,
};
const urls = new Set(['social_github', 'social_linkedin', 'social_twitter']);
const flags = new Set([
  'site_available',
  'show_blog',
  'show_experience',
  'show_portfolio',
]);
const internalDestinations = new Set([
  '/',
  '/#work',
  '/#servicios',
  '/#colaboracion',
  '/#about',
  '/#blog',
  '/#contacto',
  '/blog',
  '/curriculum',
  '/privacidad',
]);
const footerKey = /^footer_link_[1-3]_(label_es|label_en|href)$/;
const footerLinkFields = ['labelEs', 'labelEn', 'href'];
const internalDestination = (value: string) =>
  internalDestinations.has(value) ||
  /^\/(portfolio|blog)\/[a-z0-9-]+$/.test(value);
const noMarkup = /[<>]/;
const unsafeText = (value: string, multiline = false) =>
  noMarkup.test(value) ||
  [...value].some(
    (char) =>
      char.charCodeAt(0) < 32 &&
      !(multiline && (char === '\n' || char === '\r')),
  );

function validFooterHref(value: string): boolean {
  if (internalDestination(value)) return true;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      value.length <= 500
    );
  } catch {
    return false;
  }
}

export function validateFooterLinksJson(value: string): void {
  if (value.length > 6000)
    throw new BadRequestException('Lista de enlaces demasiado larga');
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new BadRequestException('Lista de enlaces inválida');
  }
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !('version' in parsed) ||
    parsed.version !== 1 ||
    !('links' in parsed) ||
    !Array.isArray(parsed.links) ||
    Object.keys(parsed).sort().join(',') !== 'links,version' ||
    parsed.links.length > 8
  )
    throw new BadRequestException('Lista de enlaces inválida');
  const seen = new Set<string>();
  for (const item of parsed.links as unknown[]) {
    if (
      !item ||
      typeof item !== 'object' ||
      Array.isArray(item) ||
      Object.keys(item).sort().join(',') !==
        footerLinkFields.slice().sort().join(',')
    )
      throw new BadRequestException('Enlace inválido');
    const link = item as Record<string, unknown>;
    if (
      typeof link.labelEs !== 'string' ||
      typeof link.labelEn !== 'string' ||
      typeof link.href !== 'string' ||
      !link.labelEs.trim() ||
      !link.labelEn.trim() ||
      !link.href.trim() ||
      link.href !== link.href.trim() ||
      link.labelEs.length > 80 ||
      link.labelEn.length > 80 ||
      unsafeText(link.labelEs) ||
      unsafeText(link.labelEn) ||
      !validFooterHref(link.href)
    )
      throw new BadRequestException('Enlace inválido');
    const normalized = link.href.trim().toLowerCase();
    if (seen.has(normalized)) throw new BadRequestException('Enlace duplicado');
    seen.add(normalized);
  }
}

export function validateConfigUpdate(input: unknown): Record<string, string> {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new BadRequestException('Configuración inválida');
  const entries = Object.entries(input);
  if (entries.length > 40) throw new BadRequestException('Demasiadas claves');
  const result: Record<string, string> = {};
  for (const [key, value] of entries) {
    if (
      typeof value !== 'string' ||
      value.length >
        (key === 'seo_v1'
          ? 10000
          : key === 'analytics_v1'
            ? 128
            : key === 'featured_projects_v1'
              ? 512
              : key === 'footer_links_v1'
                ? 6000
                : key === 'services_editorial_v1' ||
                    key === 'collaboration_editorial_v1'
                  ? 16000
                  : 2048)
    )
      throw new BadRequestException(`Valor inválido: ${key}`);
    const textLimit = textLimits[key];
    if (key === 'seo_v1') {
      if (value) validateSeoDocument(value);
    } else if (key === 'analytics_v1') {
      let document: unknown;
      try {
        document = JSON.parse(value);
      } catch {
        throw new BadRequestException('Analítica inválida');
      }
      if (!document || typeof document !== 'object' || Array.isArray(document))
        throw new BadRequestException('Analítica inválida');
      const fields = document as Record<string, unknown>;
      if (
        Object.keys(fields).sort().join(',') !== 'enabled,gtmId,version' ||
        fields.version !== 1 ||
        typeof fields.enabled !== 'boolean' ||
        typeof fields.gtmId !== 'string' ||
        (!(fields.gtmId === '' && fields.enabled === false) &&
          !/^GTM-[A-Z0-9]{6,12}$/.test(fields.gtmId))
      ) {
        throw new BadRequestException('Analítica inválida');
      }
    } else if (key === 'appearance_palette') {
      if (!['editorial', 'neutral', 'warm'].includes(value))
        throw new BadRequestException('Paleta inválida');
    } else if (key === 'appearance_typography') {
      if (!['current', 'alternative'].includes(value))
        throw new BadRequestException('Tipografía inválida');
    } else if (key === 'featured_projects_v1') {
      if (value) validateFeaturedProjectsJson(value);
    } else if (
      key === 'services_editorial_v1' ||
      key === 'collaboration_editorial_v1'
    ) {
      if (value) validateEditorialDocument(key, value);
    } else if (key === 'footer_links_v1') {
      if (value) validateFooterLinksJson(value);
    } else if (key === 'site_domain') {
      if (value.length > textLimits.site_domain)
        throw new BadRequestException('Dominio inválido');
      if (value) {
        try {
          const url = new URL(value);
          if (
            url.origin !== value ||
            url.username ||
            url.password ||
            (url.protocol !== 'https:' &&
              !(
                url.protocol === 'http:' &&
                ['localhost', '127.0.0.1'].includes(url.hostname)
              ))
          )
            throw new Error();
        } catch {
          throw new BadRequestException('Dominio inválido');
        }
      }
    } else if (textLimit) {
      if (
        value.length > textLimit ||
        unsafeText(value, key === 'site_description')
      )
        throw new BadRequestException(`Texto inválido: ${key}`);
    } else if (flags.has(key)) {
      if (value !== 'true' && value !== 'false')
        throw new BadRequestException(`Bandera inválida: ${key}`);
    } else if (
      urls.has(key) ||
      (footerKey.test(key) && key.endsWith('_href'))
    ) {
      if (value && (urls.has(key) || !internalDestination(value))) {
        try {
          const url = new URL(value);
          if (url.protocol !== 'https:' || url.username || url.password)
            throw new Error();
        } catch {
          throw new BadRequestException(`Enlace inválido: ${key}`);
        }
      }
      if (value.length > 500)
        throw new BadRequestException(`Enlace demasiado largo: ${key}`);
    } else if (footerKey.test(key)) {
      if (value.length > 80 || unsafeText(value))
        throw new BadRequestException(`Etiqueta inválida: ${key}`);
    } else if (key === 'primary_color') {
      if (!/^#[0-9a-fA-F]{6}$/.test(value))
        throw new BadRequestException('Color inválido');
    } else {
      throw new BadRequestException(`Clave desconocida: ${key}`);
    }
    if (
      key === 'site_email' &&
      value &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    )
      throw new BadRequestException('Email inválido');
    result[key] = value;
  }
  return result;
}
