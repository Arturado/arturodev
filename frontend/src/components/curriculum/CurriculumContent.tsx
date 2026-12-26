"use client";

import { useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { type CurriculumLocale } from "./content";
import type { CurriculumDocument } from '@/data/curriculum';
import { trackEvent } from "@/lib/analytics";

function SectionHeading({ children, id }: { children: React.ReactNode; id: string }) {
  return <h2 id={id} className="cv-r2-section-heading">{children}</h2>;
}

export default function CurriculumContent({ locale, document }: { locale: CurriculumLocale; document: CurriculumDocument }) {
  const { setLocale } = useLanguage();
  const content = document[locale];
  const { contact } = document;
  const phoneHref = `tel:${contact.phone.replace(/[^+\d]/g, '')}`;
  const emailHref = `mailto:${contact.email}`;

  useEffect(() => {
    let active = true;
    // Run after the provider restores its saved preference; this URL takes precedence here.
    queueMicrotask(() => { if (active) setLocale(locale); });
    globalThis.document.documentElement.lang = locale;
    return () => {
      active = false;
      globalThis.document.documentElement.lang = "es";
    };
  }, [locale, setLocale]);

  return (
    <div className="page-light cv-r2" lang={locale}>
      <style>{"@page { size: A4; margin: 12mm; }"}</style>
      <div className="container cv-r2-container">
        <header className="cv-r2-intro">
          <p className="cv-r2-eyebrow">{content.pageTitle}</p>
          <h1>{contact.name}</h1>
          <p className="cv-r2-headline">{content.headline}</p>
          <address className="cv-r2-contact">
            {contact.location && <span>{contact.location}</span>}
            {contact.phone && <a href={phoneHref}>{contact.phone}</a>}
            {contact.email && <a href={emailHref}>{contact.email}</a>}
            {contact.github && contact.githubHref && <a href={contact.githubHref} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent({ event: 'external_profile_click', profile: 'github' })}>{contact.github}</a>}
            {contact.website && contact.websiteHref && <a href={contact.websiteHref} target="_blank" rel="noopener noreferrer">{contact.website}</a>}
            {contact.linkedin && contact.linkedinHref && <a href={contact.linkedinHref} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent({ event: 'external_profile_click', profile: 'linkedin' })}>{contact.linkedin}</a>}
          </address>
          <div className="cv-r2-downloads">
            {document.pdfEs && <a href={document.pdfEs} download lang="es" onClick={() => trackEvent({ event: 'cv_download', language: 'es' })}>{content.downloadEs} <span aria-hidden="true">↓</span></a>}
            {document.pdfEn && <a href={document.pdfEn} download lang="en" onClick={() => trackEvent({ event: 'cv_download', language: 'en' })}>{content.downloadEn} <span aria-hidden="true">↓</span></a>}
          </div>
        </header>

        <article className="cv-r2-body">
          <div className="cv-r2-overview">
            {content.profile && <section aria-labelledby="cv-profile">
              <SectionHeading id="cv-profile">{content.labels.profile}</SectionHeading>
              <p>{content.profile}</p>
            </section>}
            {content.skills.some(skill => skill.label && skill.detail) && <section aria-labelledby="cv-skills">
              <SectionHeading id="cv-skills">{content.labels.skills}</SectionHeading>
              <dl className="cv-r2-skills">
                {content.skills.filter(skill => skill.label && skill.detail).map((skill) => (
                  <div key={skill.label}>
                    <dt>{skill.label}</dt>
                    <dd>{skill.detail}</dd>
                  </div>
                ))}
              </dl>
            </section>}
          </div>

          {content.experience.some(job => job.company && job.role) && <section className="cv-r2-experience" aria-labelledby="cv-experience">
            <SectionHeading id="cv-experience">{content.labels.experience}</SectionHeading>
            <div className="cv-r2-job-list">
              {content.experience.filter(job => job.company && job.role).map((job) => (
                <article className="cv-r2-job" key={job.company}>
                  <div className="cv-r2-job-header">
                    <div>
                      <h3>{job.company}</h3>
                      <p className="cv-r2-role">{job.role}</p>
                    </div>
                    <p className="cv-r2-period">{job.period}</p>
                  </div>
                  {job.points.some(Boolean) && <ul>
                    {job.points.filter(Boolean).map((point) => <li key={point}>{point}</li>)}
                  </ul>}
                  {job.note && <p className="cv-r2-note">{job.note}</p>}
                </article>
              ))}
            </div>
          </section>}

          <div className="cv-r2-bottom">
            {content.earlier.some(item => item.title && item.detail) && <section aria-labelledby="cv-earlier">
              <SectionHeading id="cv-earlier">{content.labels.earlier}</SectionHeading>
              <ul className="cv-r2-earlier">
                {content.earlier.filter(item => item.title && item.detail).map((item) => <li key={item.title}><strong>{item.title}</strong> — {item.detail}</li>)}
              </ul>
            </section>}
            <div>
              {(content.educationItems ? content.educationItems.some(item => item.institution || item.qualification || item.period || item.description) : !!content.education) && <section aria-labelledby="cv-education">
                <SectionHeading id="cv-education">{content.labels.education}</SectionHeading>
                {content.educationItems ? content.educationItems.filter(item => item.institution || item.qualification || item.period || item.description).map((item, index) => <p key={index}>{[item.institution, item.qualification, item.period, item.description].filter(Boolean).join(' — ')}</p>) : <p>{content.education}</p>}
              </section>}
              {content.languages && <section aria-labelledby="cv-languages">
                <SectionHeading id="cv-languages">{content.labels.languages}</SectionHeading>
                <p>{content.languages}</p>
              </section>}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
