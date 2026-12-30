import { BadRequestException } from '@nestjs/common';

const pages = ['home', 'blog', 'curriculum', 'privacy'];
const locales = ['es', 'en'];
const textFields = [
  'title',
  'description',
  'ogTitle',
  'ogDescription',
  'twitterTitle',
  'twitterDescription',
];
const limits: Record<string, number> = {
  title: 200,
  description: 600,
  ogTitle: 200,
  ogDescription: 600,
  twitterTitle: 200,
  twitterDescription: 600,
};
const fields = [...textFields, 'keywords', 'image'].sort().join(',');
const safeText = (value: unknown, limit: number): value is string =>
  typeof value === 'string' &&
  value.length <= limit &&
  !/[<>]/.test(value) &&
  !Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });

function safeImage(value: unknown): boolean {
  if (!safeText(value, 500)) return false;
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//'))
    return /^\/[A-Za-z0-9/_.,%?=&-]+$/.test(value) && !value.includes('..');
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateSeoDocument(value: string): void {
  try {
    const document: unknown = JSON.parse(value);
    if (!document || typeof document !== 'object' || Array.isArray(document))
      throw new Error();
    const root = document as Record<string, unknown>;
    if (
      Object.keys(root).sort().join(',') !== 'pages,version' ||
      root.version !== 1 ||
      !root.pages ||
      typeof root.pages !== 'object' ||
      Array.isArray(root.pages)
    )
      throw new Error();
    const entries = root.pages as Record<string, unknown>;
    if (
      Object.keys(entries).sort().join(',') !== pages.slice().sort().join(',')
    )
      throw new Error();
    for (const page of pages) {
      const translations = entries[page];
      if (
        !translations ||
        typeof translations !== 'object' ||
        Array.isArray(translations)
      )
        throw new Error();
      const byLocale = translations as Record<string, unknown>;
      if (Object.keys(byLocale).sort().join(',') !== 'en,es') throw new Error();
      for (const locale of locales) {
        const entry = byLocale[locale];
        if (!entry || typeof entry !== 'object' || Array.isArray(entry))
          throw new Error();
        const data = entry as Record<string, unknown>;
        if (Object.keys(data).sort().join(',') !== fields) throw new Error();
        if (textFields.some((key) => !safeText(data[key], limits[key])))
          throw new Error();
        if (
          !Array.isArray(data.keywords) ||
          data.keywords.length > 20 ||
          data.keywords.some(
            (keyword: unknown) => !safeText(keyword, 80) || !keyword.trim(),
          )
        )
          throw new Error();
        if (!safeImage(data.image)) throw new Error();
      }
    }
  } catch {
    throw new BadRequestException('SEO inválido');
  }
}
