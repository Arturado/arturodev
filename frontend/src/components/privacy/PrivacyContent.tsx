'use client';

import { resolvedPrivacyContent, type PrivacyLocale } from './content';
import type { SiteConfig } from '@/data/config';
import styles from './privacy.module.css';

export default function PrivacyContent({ locale, config }: { locale: PrivacyLocale; config: SiteConfig }) {
  const content = resolvedPrivacyContent(locale, config);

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
          {section.id === 'rights' && config.site_email && <a className={styles.contact} href={`mailto:${config.site_email}`}>{content.contact}</a>}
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
