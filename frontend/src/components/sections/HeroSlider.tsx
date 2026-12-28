"use client";

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { HeroSlide } from '@/data/heroSlides';
import { useLanguage } from '@/contexts/LanguageContext';
import { publicHref } from '@/lib/publicRoutes';
import { publishedHeroSlides, heroText, shouldRotateHero, safeHeroHref } from './hero-state';
import { useHeroEntrance } from './editorialMotion';

export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const { locale } = useLanguage();
  const active = publishedHeroSlides(slides);
  const [index, setIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync(); media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    if (!shouldRotateHero(active.length, paused, interacting, reduced) || document.visibilityState !== 'visible') return;
    const timer = window.setInterval(() => {
      setPreviousIndex(index);
      setIndex(current => (current + 1) % active.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [active.length, index, paused, interacting, reduced]);
  const slide = active[index] ?? active[0];
  const copyRef = useRef<HTMLDivElement>(null);
  useHeroEntrance(copyRef, slide?.id ?? '');
  if (!slide) return null;
  const pick = (es: string, en?: string) => heroText(es, en, locale);
  const background = /^#[0-9a-fA-F]{6}$/.test(slide.backgroundColor ?? '') ? slide.backgroundColor : '#F7F6F2';
  const color = /^#[0-9a-fA-F]{6}$/.test(slide.textColor ?? '') ? slide.textColor : '#191919';
  const cta = safeHeroHref(slide.ctaUrl, slide.linkTarget);
  const secondary = safeHeroHref(slide.secondaryCtaUrl, slide.secondaryLinkTarget);
  const go = (offset: number) => {
    setPaused(true);
    setPreviousIndex(index);
    setIndex(current => (current + offset + active.length) % active.length);
  };
  const imageIndices = [...new Set([previousIndex, index, (index + 1) % active.length])]
    .filter((imageIndex): imageIndex is number => imageIndex !== null && Boolean(active[imageIndex]?.imageUrl));

  return (
    <section className="editorial-hero editorial-slide" aria-label={locale === 'es' ? 'Presentación' : 'Introduction'} aria-roledescription={active.length > 1 ? 'carousel' : undefined}
      style={{ backgroundColor: background, color }} onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}
      onTouchStart={() => setInteracting(true)} onTouchEnd={() => setInteracting(false)}>
      {imageIndices.map(imageIndex => {
        const imageSlide = active[imageIndex]!;
        return <div key={imageSlide.id} className={`editorial-slide-image ${imageIndex === index ? 'is-active' : ''}`} aria-hidden="true">
          <Image src={imageSlide.imageUrl!} alt="" fill priority={imageIndex === 0} loading={imageIndex === 0 ? undefined : 'eager'} sizes="100vw" quality={75} className="object-cover" />
        </div>;
      })}
      {slide.imageUrl && <div className="editorial-slide-overlay" aria-hidden="true" style={{ background: `linear-gradient(90deg, ${background}f2 0%, ${background}cc 55%, ${background}55 100%)` }} />}
      <div className="container editorial-slide-inner" key={slide.id}>
        <div ref={copyRef} className="hero-copy">
          {pick(slide.subtitle, slide.subtitleEn) && <p className="hero-eyebrow">{pick(slide.subtitle, slide.subtitleEn)}</p>}
          <h1>{pick(slide.title, slide.titleEn)}</h1>
          <p className="hero-description">{pick(slide.description, slide.descriptionEn)}</p>
          <div className="hero-actions">
            {cta && <a className="editorial-button editorial-button-primary" href={publicHref(cta, locale)} target={slide.linkTarget === 'external' ? '_blank' : undefined} rel={slide.linkTarget === 'external' ? 'noopener noreferrer' : undefined}>{pick(slide.ctaText, slide.ctaTextEn)} <span aria-hidden="true">↗</span></a>}
            {secondary && slide.secondaryCtaText && <a className="editorial-button editorial-button-secondary" href={publicHref(secondary, locale)} target={slide.secondaryLinkTarget === 'external' ? '_blank' : undefined} rel={slide.secondaryLinkTarget === 'external' ? 'noopener noreferrer' : undefined}>{pick(slide.secondaryCtaText, slide.secondaryCtaTextEn)} <span aria-hidden="true">↗</span></a>}
          </div>
        </div>
        {active.length > 1 && <div className="editorial-slide-controls" role="group" aria-label={locale === 'es' ? 'Controles del hero' : 'Hero controls'}>
          <button type="button" onClick={() => go(-1)} aria-label={locale === 'es' ? 'Slide anterior' : 'Previous slide'}>←</button>
          <span aria-live="polite">{index + 1} / {active.length}</span>
          <button type="button" onClick={() => setPaused(value => !value)} aria-label={paused ? (locale === 'es' ? 'Reproducir' : 'Play') : (locale === 'es' ? 'Pausar' : 'Pause')} aria-pressed={paused}>{paused ? '▶' : 'Ⅱ'}</button>
          <button type="button" onClick={() => go(1)} aria-label={locale === 'es' ? 'Slide siguiente' : 'Next slide'}>→</button>
        </div>}
      </div>
    </section>
  );
}
