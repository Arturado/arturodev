"use client";

import { useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { contact, curriculumContent, type CurriculumLocale } from "./content";
import { trackEvent } from "@/lib/analytics";

function SectionHeading({ children, id }: { children: React.ReactNode; id: string }) {
  return <h2 id={id} className="cv-r2-section-heading">{children}</h2>;
}

export default function CurriculumContent({ locale }: { locale: CurriculumLocale }) {
  const { setLocale } = useLanguage();
  const content = curriculumContent[locale];

  useEffect(() => {
    let active = true;
    // Run after the provider restores its saved preference; this URL takes precedence here.
    queueMicrotask(() => { if (active) setLocale(locale); });
    document.documentElement.lang = locale;
    return () => {
      active = false;
      document.documentElement.lang = "es";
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
            <span>{contact.location}</span>
            <a href={contact.phoneHref}>{contact.phone}</a>
            <a href={contact.emailHref}>{contact.email}</a>
            <a href={contact.githubHref} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent({ event: 'external_profile_click', profile: 'github' })}>{contact.github}</a>
            <a href={contact.websiteHref} target="_blank" rel="noopener noreferrer">{contact.website}</a>
            <a href={contact.linkedinHref} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent({ event: 'external_profile_click', profile: 'linkedin' })}>{contact.linkedin}</a>
          </address>
          <div className="cv-r2-downloads">
            <a href="/Arturo-Vasquez-CV-R2-ES.pdf" download="Arturo-Vasquez-CV-R2-ES.pdf" lang="es" onClick={() => trackEvent({ event: 'cv_download', language: 'es' })}>{content.downloadEs} <span aria-hidden="true">↓</span></a>
            <a href="/Arturo-Vasquez-CV-R2-EN.pdf" download="Arturo-Vasquez-CV-R2-EN.pdf" lang="en" onClick={() => trackEvent({ event: 'cv_download', language: 'en' })}>{content.downloadEn} <span aria-hidden="true">↓</span></a>
          </div>
        </header>

        <article className="cv-r2-body">
          <div className="cv-r2-overview">
            <section aria-labelledby="cv-profile">
              <SectionHeading id="cv-profile">{content.labels.profile}</SectionHeading>
              <p>{content.profile}</p>
            </section>
            <section aria-labelledby="cv-skills">
              <SectionHeading id="cv-skills">{content.labels.skills}</SectionHeading>
              <dl className="cv-r2-skills">
                {content.skills.map((skill) => (
                  <div key={skill.label}>
                    <dt>{skill.label}</dt>
                    <dd>{skill.detail}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <section className="cv-r2-experience" aria-labelledby="cv-experience">
            <SectionHeading id="cv-experience">{content.labels.experience}</SectionHeading>
            <div className="cv-r2-job-list">
              {content.experience.map((job) => (
                <article className="cv-r2-job" key={job.company}>
                  <div className="cv-r2-job-header">
                    <div>
                      <h3>{job.company}</h3>
                      <p className="cv-r2-role">{job.role}</p>
                    </div>
                    <p className="cv-r2-period">{job.period}</p>
                  </div>
                  <ul>
                    {job.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                  {job.note && <p className="cv-r2-note">{job.note}</p>}
                </article>
              ))}
            </div>
          </section>

          <div className="cv-r2-bottom">
            <section aria-labelledby="cv-earlier">
              <SectionHeading id="cv-earlier">{content.labels.earlier}</SectionHeading>
              <ul className="cv-r2-earlier">
                {content.earlier.map((item) => <li key={item.title}><strong>{item.title}</strong> — {item.detail}</li>)}
              </ul>
            </section>
            <div>
              <section aria-labelledby="cv-education">
                <SectionHeading id="cv-education">{content.labels.education}</SectionHeading>
                <p>{content.education}</p>
              </section>
              <section aria-labelledby="cv-languages">
                <SectionHeading id="cv-languages">{content.labels.languages}</SectionHeading>
                <p>{content.languages}</p>
              </section>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
