import type { HeroSlide } from '@/data/heroSlides';

export function publishedHeroSlides(slides: HeroSlide[]): HeroSlide[] {
  return slides.filter(slide => slide.isActive).sort((a, b) => a.order - b.order);
}
export function heroText(es: string, en: string | undefined, locale: 'es' | 'en') {
  return locale === 'en' && en?.trim() ? en : es;
}
export function shouldRotateHero(count: number, paused: boolean, interacting: boolean, reducedMotion: boolean) {
  return count > 1 && !paused && !interacting && !reducedMotion;
}
export function safeHeroHref(url: string | undefined, target: string | undefined): string | null {
  if (!url) return null;
  if (target === 'external') {
    try { const parsed = new URL(url); return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? url : null; }
    catch { return null; }
  }
  return (url.startsWith('/') && !url.startsWith('//') && !/[\\\s]/.test(url)) || /^#[a-zA-Z][\w-]*$/.test(url) ? url : null;
}
