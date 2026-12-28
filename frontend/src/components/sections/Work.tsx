"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/data/projects";
import type { SiteConfig } from "@/data/config";
import { useLanguage } from "@/contexts/LanguageContext";
import { publicHref } from '@/lib/publicRoutes';
import { hasEnglishProject } from '@/lib/publicSeo';
import { pick } from "@/utils/i18n";
import { FALLBACK_FEATURED_SLUGS, selectConfiguredFeaturedProjects, selectFeaturedProjects } from "./selectFeaturedProjects";
import { readFeaturedProjectIds } from "@/data/featuredProjects";
import { useEditorialReveal } from "./editorialMotion";

function ProjectCard({ project, index, lead = false }: { project: Project; index: number; lead?: boolean }) {
  const { t, locale } = useLanguage();
  const name = pick(project.name, project.nameEn, locale);
  const description = pick(project.description, project.descriptionEn, locale);

  return (
    <article className={`editorial-project ${lead ? "editorial-project-lead" : ""}`}>
      <Link href={publicHref(`/portfolio/${project.slug}`, locale === 'en' && !hasEnglishProject(project) ? 'es' : locale)} className="editorial-project-link">
        <div className="editorial-project-image">
          {project.image ? (
            <Image
              src={project.image}
              alt=""
              fill
              quality={90}
              sizes={lead ? "(max-width: 800px) 100vw, 60vw" : "(max-width: 800px) 100vw, 50vw"}
              className="object-contain"
            />
          ) : (
            <span className="editorial-project-placeholder" aria-hidden="true">{name}</span>
          )}
        </div>
        <div className="editorial-project-copy">
          <div className="editorial-project-meta">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <span>{project.year}</span>
          </div>
          <h3>{name}</h3>
          <p>{description}</p>
          <div className="editorial-project-bottom">
            <div className="editorial-project-techs">
              {project.techs.slice(0, 3).map((tech) => <span key={tech}>{tech}</span>)}
            </div>
            <span className="editorial-project-view">{t("work.view")} <span aria-hidden="true">↗</span></span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export default function Work({ projects, config }: { projects: Project[]; config?: SiteConfig }) {
  const { t } = useLanguage();
  const [active, setActive] = useState(0);
  const [interacting, setInteracting] = useState(false);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  useEditorialReveal(sectionRef, { selector: ".section-head, .editorial-featured-carousel, .editorial-all-projects" });
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const configuredIds = readFeaturedProjectIds(config?.featured_projects_v1);
  const { selection, remaining } = configuredIds === null
    ? selectFeaturedProjects(projects, FALLBACK_FEATURED_SLUGS)
    : selectConfiguredFeaturedProjects(projects, configuredIds);
  useEffect(() => {
    if (interacting || pausedByUser || reducedMotion || selection.length < 2) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % selection.length), 6000);
    return () => window.clearInterval(timer);
  }, [interacting, pausedByUser, reducedMotion, selection.length]);
  const show = (offset: number) => setActive((current) => (current + offset + selection.length) % selection.length);
  if (config?.show_portfolio === "false") return null;

  return (
    <section ref={sectionRef} id="work" className="editorial-work" aria-labelledby="work-title">
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-num">{t("work.pre")}</div>
            <h2 id="work-title" className="section-title">{t("work.title")} <em>{t("work.title.em")}</em></h2>
          </div>
          <p className="section-lede">{t("work.lede")}</p>
        </div>

        {selection.length === 0 && remaining.length === 0 ? (
          <p>{t("work.empty")}</p>
        ) : selection.length > 0 ? (
          <div
            className="editorial-featured-carousel"
            role="region"
            aria-roledescription="carousel"
            aria-label={t("work.title")}
            onMouseEnter={() => setInteracting(true)}
            onMouseLeave={() => setInteracting(false)}
            onFocusCapture={() => setInteracting(true)}
            onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}
            onTouchStart={() => setInteracting(true)}
            onTouchEnd={() => setInteracting(false)}
          >
            <div className="editorial-featured-frame" aria-live="off">
              <ProjectCard project={selection[active] ?? selection[0]} index={active} lead />
            </div>
            <div className="editorial-carousel-controls">
              <span aria-live="off">{String(active + 1).padStart(2, "0")} / {String(selection.length).padStart(2, "0")}</span>
              <div>
                <button type="button" aria-label={t("work.previous")} onClick={() => show(-1)}>←</button>
                <button type="button" aria-label={pausedByUser ? t("work.play") : t("work.pause")} aria-pressed={pausedByUser} onClick={() => setPausedByUser((paused) => !paused)}>{pausedByUser ? "▶" : "Ⅱ"}</button>
                <button type="button" aria-label={t("work.next")} onClick={() => show(1)}>→</button>
              </div>
            </div>
          </div>
        ) : null}

        {(selection.length > 0 || remaining.length > 0) && (
          <details className="editorial-all-projects">
            <summary>
              <span className="when-closed">{t("work.viewall")}</span>
              <span className="when-open">{t("work.showless")}</span>
              <span aria-hidden="true">↘</span>
            </summary>
            <div className="editorial-project-grid editorial-project-grid-more">
              {[...selection, ...remaining].map((project, index) => (
                <ProjectCard key={project.id} project={project} index={index} />
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
