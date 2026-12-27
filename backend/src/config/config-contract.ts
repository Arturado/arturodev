import { BadRequestException } from '@nestjs/common';

const textLimits: Record<string, number> = {
  site_name: 120,
  site_title: 160,
  site_description: 600,
  site_email: 254,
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

export function validateConfigUpdate(input: unknown): Record<string, string> {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new BadRequestException('Configuración inválida');
  const entries = Object.entries(input);
  if (entries.length > 40) throw new BadRequestException('Demasiadas claves');
  const result: Record<string, string> = {};
  for (const [key, value] of entries) {
    if (typeof value !== 'string' || value.length > 2048)
      throw new BadRequestException(`Valor inválido: ${key}`);
    const textLimit = textLimits[key];
    if (textLimit) {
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
