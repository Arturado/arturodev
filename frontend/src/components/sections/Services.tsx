"use client";

import { useRef } from 'react';
import { useLanguage, type Locale } from '@/contexts/LanguageContext';
import { publicHref } from '@/lib/publicRoutes';
import { iconGlyph, orderedVisible, type ServicesDocument } from '@/data/editorialContent';
import { useEditorialReveal } from './editorialMotion';

export default function Services({ document, previewLocale }: { document: ServicesDocument; previewLocale?: Locale }) {
  const { locale: siteLocale } = useLanguage();
  const locale = previewLocale ?? siteLocale;
  const sectionRef = useRef<HTMLElement>(null);
  useEditorialReveal(sectionRef, { selector: '.editorial-capability', threshold: 0.08 });
  const items = orderedVisible(document.items);
  if (items.length === 0) return null;
  const text = (value: { es: string; en: string }) => value[locale] || value.es;
  return <section ref={sectionRef} id="servicios" className="editorial-services section-light" aria-labelledby="services-title">
    <span id="stack" className="legacy-anchor" aria-hidden="true" />
    <div className="container">
      <div className="section-head"><div><div className="section-num">{text(document.heading.eyebrow)}</div><h2 id="services-title" className="section-title">{text(document.heading.title)}</h2></div><p className="section-lede">{text(document.heading.description)}</p></div>
      <div className="editorial-capabilities">{items.map((item, index) => <article className="editorial-capability" key={item.id}>
        <span className="editorial-capability-number">{String(index + 1).padStart(2, '0')}<span className="editorial-capability-icon" aria-hidden="true">{iconGlyph[item.icon]}</span></span>
        <div><h3>{text(item.title)}</h3><p>{text(item.description)}</p>{text(item.detail) && <p className="editorial-capability-techs">{text(item.detail)}</p>}{item.cta.href && <a className="editorial-content-cta" href={publicHref(item.cta.href, locale)} target={item.cta.href.startsWith('https://') ? '_blank' : undefined} rel={item.cta.href.startsWith('https://') ? 'noopener noreferrer' : undefined}>{text(item.cta.label)} <span aria-hidden="true">↗</span></a>}</div>
      </article>)}</div>
    </div>
  </section>;
}
