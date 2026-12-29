"use client";

import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/data/projects";
import { useLanguage } from "@/contexts/LanguageContext";
import { pick } from "@/utils/i18n";
import { publicHref } from '@/lib/publicRoutes';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent } from '@/lib/analytics';
import { sanitizeProjectHtml } from '@/lib/sanitize-project-html.mjs';
import { safeProjectLink } from '@/lib/safe-project-link';

export default function ProjectDetail({ project }: { project: Project }) {
  const { locale, t } = useLanguage();
  const name = pick(project.name, project.nameEn, locale);
  const description = pick(project.description, project.descriptionEn, locale);
  const longDescription = sanitizeProjectHtml(pick(project.longDescription, project.longDescriptionEn, locale));
  const liveUrl = safeProjectLink(project.liveUrl);
  const repoUrl = safeProjectLink(project.repoUrl);
  const pathname = usePathname();
  const lastViewedPath = useRef<string | null>(null);
  useEffect(() => {
    if (lastViewedPath.current === pathname) return;
    lastViewedPath.current = pathname;
    trackEvent({ event: 'project_view', project_id: project.id });
  }, [pathname, project.id]);

  return (
    <article className="container pb-24 pt-36">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-10 flex flex-wrap items-center gap-2"
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 12,
          letterSpacing: "0.06em",
          color: "var(--fg-faint)",
        }}
      >
        <Link href={publicHref('/', locale)} className="transition-colors hover:text-[var(--fg)]">
          {t("nav.home")}
        </Link>
        <span aria-hidden>/</span>
        <Link href={publicHref('/#work', locale)} className="transition-colors hover:text-[var(--fg)]">
          {t("nav.work")}
        </Link>
        <span aria-hidden>/</span>
        <span style={{ color: "var(--fg-mute)" }}>{name}</span>
      </nav>

      <header className="mb-12 grid items-end gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div
            className="mb-4"
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--primary-color)",
            }}
          >
            {project.year}
          </div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "clamp(40px, 6.5vw, 88px)",
              lineHeight: 0.98,
              letterSpacing: "-0.035em",
            }}
          >
            {name}
          </h1>
        </div>
        <p
          className="max-w-md text-base lg:col-span-4 lg:justify-self-end lg:text-right"
          style={{ color: "var(--fg-mute)" }}
        >
          {description}
        </p>
      </header>

      {project.image && (
        <div
          className="relative mb-14 aspect-[16/9] overflow-hidden rounded-[var(--radius-card)] border"
          style={{ borderColor: "var(--line)" }}
        >
          <Image
            src={project.image}
            alt={name}
            fill
            priority
            quality={90}
            sizes="100vw"
            className="object-cover"
          />
        </div>
      )}

      <div className="grid gap-12 lg:grid-cols-12">
        <div
          className="rich-text lg:col-span-8"
          dangerouslySetInnerHTML={{ __html: longDescription }}
        />

        <aside className="lg:col-span-4">
          <div
            className="flex flex-col gap-6 rounded-[var(--radius-card)] border p-7"
            style={{ borderColor: "var(--line)", background: "var(--bg-elev)" }}
          >
            <div>
              <h2
                className="mb-3"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--fg-faint)",
                }}
              >
                Stack
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {project.techs.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border px-2 py-1"
                    style={{
                      borderColor: "var(--line)",
                      fontFamily: "var(--font-mono)",
                      fontSize: 10,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "var(--fg-mute)",
                    }}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {(liveUrl || repoUrl) && (
              <div className="flex flex-wrap gap-3">
                {liveUrl && (
                  <a
                    href={liveUrl}
                    onClick={() => trackEvent({ event: 'outbound_click', destination: 'project_live' })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full px-5 py-2.5 text-sm font-medium"
                    style={{ background: "var(--fg)", color: "var(--bg)" }}
                  >
                    Live ↗
                  </a>
                )}
                {repoUrl && (
                  <a
                    href={repoUrl}
                    onClick={() => trackEvent({ event: 'outbound_click', destination: 'project_repository' })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border px-5 py-2.5 text-sm font-medium"
                    style={{ borderColor: "var(--line-strong)" }}
                  >
                    GitHub ↗
                  </a>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <div className="mt-16 border-t pt-8" style={{ borderColor: "var(--line)" }}>
        <Link href={publicHref('/#contacto', locale)} className="mr-8 inline-flex items-center gap-2 font-medium">
          {t("nav.cta")} →
        </Link>
        <Link
          href={publicHref('/#work', locale)}
          className="inline-flex items-center gap-2 transition-colors hover:text-[var(--fg)]"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 13,
            letterSpacing: "0.06em",
            color: "var(--fg-mute)",
          }}
        >
          ← {t("nav.work")}
        </Link>
      </div>
    </article>
  );
}
