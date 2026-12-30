export const seoPages = ['home', 'blog', 'curriculum', 'privacy'] as const;
export const seoLocales = ['es', 'en'] as const;
export type SeoPage = typeof seoPages[number];
export type SeoLocale = typeof seoLocales[number];
export type SeoEntry = {
  title: string; description: string; keywords: string[]; image: string;
  ogTitle: string; ogDescription: string; twitterTitle: string; twitterDescription: string;
};
export type SeoConfig = { version: 1; pages: Record<SeoPage, Record<SeoLocale, SeoEntry>> };

const blank = (): SeoEntry => ({ title: '', description: '', keywords: [], image: '', ogTitle: '', ogDescription: '', twitterTitle: '', twitterDescription: '' });
export function emptySeoConfig(): SeoConfig {
  return { version: 1, pages: Object.fromEntries(seoPages.map(page => [page, { es: blank(), en: blank() }])) as SeoConfig['pages'] };
}

const safeText = (value: unknown, limit: number): value is string => typeof value === 'string' && value.length <= limit && !/[<>\u0000-\u001f\u007f]/.test(value);
const limits: Record<string, number> = { title: 200, description: 600, ogTitle: 200, ogDescription: 600, twitterTitle: 200, twitterDescription: 600 };
const textFields = Object.keys(limits);
const entryFields = [...textFields, 'keywords', 'image'].sort().join(',');
function safeImage(value: unknown): boolean {
  if (!safeText(value, 500)) return false;
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//')) return /^\/[A-Za-z0-9/_.,%?=&-]+$/.test(value) && !value.includes('..');
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
}

export function readSeoConfig(value?: string): SeoConfig {
  if (!value) return emptySeoConfig();
  try {
    const document: unknown = JSON.parse(value);
    if (!document || typeof document !== 'object' || Array.isArray(document)) throw new Error();
    const root = document as Record<string, unknown>;
    if (Object.keys(root).sort().join(',') !== 'pages,version' || root.version !== 1 || !root.pages || typeof root.pages !== 'object' || Array.isArray(root.pages)) throw new Error();
    const pages = root.pages as Record<string, unknown>;
    if (Object.keys(pages).sort().join(',') !== seoPages.slice().sort().join(',')) throw new Error();
    for (const page of seoPages) {
      const translations = pages[page];
      if (!translations || typeof translations !== 'object' || Array.isArray(translations)) throw new Error();
      const locales = translations as Record<string, unknown>;
      if (Object.keys(locales).sort().join(',') !== 'en,es') throw new Error();
      for (const locale of seoLocales) {
        const entry = locales[locale];
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error();
        const data = entry as Record<string, unknown>;
        if (Object.keys(data).sort().join(',') !== entryFields || textFields.some(key => !safeText(data[key], limits[key])) || !safeImage(data.image)) throw new Error();
        if (!Array.isArray(data.keywords) || data.keywords.length > 20 || data.keywords.some((keyword: unknown) => !safeText(keyword, 80) || !keyword.trim())) throw new Error();
      }
    }
    return root as SeoConfig;
  } catch { return emptySeoConfig(); }
}

export const encodeSeoConfig = (value: SeoConfig): string => JSON.stringify(value);
export function seoEntry(value: string | undefined, page: SeoPage, locale: SeoLocale): SeoEntry {
  return readSeoConfig(value).pages[page][locale];
}
