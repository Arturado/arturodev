export type PublicLocale = 'es' | 'en';

export function localeFromPath(pathname: string): PublicLocale {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'es';
}

export function publicPath(pathname: string, locale: PublicLocale): string {
  const spanishPath = pathname === '/en' ? '/' : pathname.startsWith('/en/') ? pathname.slice(3) : pathname;
  return locale === 'en' ? `/en${spanishPath === '/' ? '' : spanishPath}` : spanishPath;
}

export function publicHref(href: string, locale: PublicLocale): string {
  if (locale === 'es' || !href.startsWith('/')) return href;
  const url = new URL(href, 'https://www.arturodev.info');
  if (!/^\/(?:$|blog(?:\/|$)|portfolio(?:\/|$)|curriculum$|privacidad$)/.test(url.pathname)) return href;
  return `${publicPath(url.pathname, locale)}${url.search}${url.hash}`;
}
