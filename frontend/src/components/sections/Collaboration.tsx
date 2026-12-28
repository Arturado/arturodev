"use client";

import { useRef } from 'react';
import { useLanguage, type Locale } from '@/contexts/LanguageContext';
import { publicHref } from '@/lib/publicRoutes';
import { orderedVisible, type CollaborationDocument } from '@/data/editorialContent';
import { useEditorialReveal } from './editorialMotion';

export default function Collaboration({ document, previewLocale }: { document: CollaborationDocument; previewLocale?: Locale }) {
  const { locale: siteLocale } = useLanguage();
  const locale = previewLocale ?? siteLocale;
  const sectionRef = useRef<HTMLElement>(null);
  useEditorialReveal(sectionRef, { selector: '.editorial-collaboration-modes article, .editorial-method' });
  const modes = orderedVisible(document.modes);
  const steps = orderedVisible(document.method.steps);
  if (!modes.length && !steps.length) return null;
  const text = (value: { es: string; en: string }) => value[locale] || value.es;
  return <section ref={sectionRef} id="colaboracion" className="editorial-collaboration" aria-labelledby="collaboration-title"><div className="container">
    <div className="section-head"><div><div className="section-num">{text(document.heading.eyebrow)}</div><h2 id="collaboration-title" className="section-title">{text(document.heading.title)}</h2></div>{text(document.heading.description) && <p className="section-lede">{text(document.heading.description)}</p>}</div>
    {modes.length > 0 && <div className="editorial-collaboration-modes">{modes.map(mode => <article key={mode.id}><h3>{text(mode.title)}</h3><p>{text(mode.description)}</p></article>)}</div>}
    {steps.length > 0 && <div className="editorial-method"><h3>{text(document.method.title)}</h3><ol aria-label={text(document.method.title)}>{steps.map((step, index) => <li key={step.id}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{text(step.text)}</li>)}</ol></div>}
    {document.cta.href && <a className="editorial-content-cta" href={publicHref(document.cta.href, locale)} target={document.cta.href.startsWith('https://') ? '_blank' : undefined} rel={document.cta.href.startsWith('https://') ? 'noopener noreferrer' : undefined}>{text(document.cta.label)} <span aria-hidden="true">↗</span></a>}
  </div></section>;
}
