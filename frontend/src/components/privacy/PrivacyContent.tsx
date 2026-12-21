'use client';

import { useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { privacyContent, type PrivacyLocale } from './content';
import styles from './privacy.module.css';

export default function PrivacyContent({ locale }: { locale: PrivacyLocale }) {
  const { setLocale } = useLanguage();
  const content = privacyContent[locale];
  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) setLocale(locale); });
    document.documentElement.lang = locale;
    return () => { active = false; document.documentElement.lang = 'es'; };
  }, [locale, setLocale]);

  return <div className={`page-light ${styles.page}`}>
    <article className={styles.article} aria-labelledby="privacy-title" lang={locale}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>{content.eyebrow}</p>
        <h1 id="privacy-title">{content.title}</h1>
        <p className={styles.intro}>{content.intro}</p>
        <p className={styles.updated}>{content.updated}</p>
      </header>
      <div className={styles.sections}>
        {content.sections.map(section => <section key={section.id} aria-labelledby={`privacy-${section.id}`} className={styles.section}>
          <h2 id={`privacy-${section.id}`}>{section.title}</h2>
          {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {section.id === 'rights' && <a className={styles.contact} href="mailto:hola@arturodev.info">{content.contact}</a>}
        </section>)}
        <div className={styles.providers}>
          <h2>{content.providers}</h2>
          <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Resend</a>
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google</a>
        </div>
      </div>
    </article>
  </div>;
}
