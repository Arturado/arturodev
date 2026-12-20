"use client";

import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/data/projects";
import type { SiteConfig } from "@/data/config";
import { useLanguage } from "@/contexts/LanguageContext";
import { pick } from "@/utils/i18n";

const featuredSlugs = [
  "skitotal",
  "joyeria-bizarro-mexico",
  "enex-chile",
  "upa-chile",
  "unoexpress-panama",
];

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const { t, locale } = useLanguage();
  const name = pick(project.name, project.nameEn, locale);
  const description = pick(project.description, project.descriptionEn, locale);

  return (
    <article className={`editorial-project ${index === 0 ? "editorial-project-lead" : ""}`}>
      <Link href={`/portfolio/${project.slug}`} className="editorial-project-link">
        <div className="editorial-project-image">
          {project.image ? (
            <Image
              src={project.image}
              alt=""
              fill
              quality={90}
              sizes={index === 0 ? "(max-width: 800px) 100vw, 60vw" : "(max-width: 800px) 100vw, 50vw"}
              className="object-cover"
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
  if (config?.show_portfolio === "false") return null;

  const published = projects.filter((project) => project.published);
  const featured = featuredSlugs
    .map((slug) => published.find((project) => project.slug === slug))
    .filter((project): project is Project => Boolean(project));
  const selection = featured.length ? featured : published.slice(0, 5);
  const remaining = published.filter((project) => !selection.some((selected) => selected.id === project.id));

  return (
    <section id="work" className="editorial-work" aria-labelledby="work-title">
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-num">{t("work.pre")}</div>
            <h2 id="work-title" className="section-title">{t("work.title")} <em>{t("work.title.em")}</em></h2>
          </div>
          <p className="section-lede">{t("work.lede")}</p>
        </div>

        {selection.length === 0 ? (
          <p>{t("work.empty")}</p>
        ) : (
          <div className="editorial-project-grid">
            {selection.map((project, index) => <ProjectCard key={project.id} project={project} index={index} />)}
          </div>
        )}

        {remaining.length > 0 && (
          <details className="editorial-all-projects">
            <summary>
              <span className="when-closed">{t("work.viewall")}</span>
              <span className="when-open">{t("work.showless")}</span>
              <span aria-hidden="true">↘</span>
            </summary>
            <div className="editorial-project-grid editorial-project-grid-more">
              {remaining.map((project, index) => (
                <ProjectCard key={project.id} project={project} index={selection.length + index} />
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
