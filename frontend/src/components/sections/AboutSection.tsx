"use client";

import { useRef } from "react";
import Image from "next/image";
import type { AboutData } from "@/data/about";
import { useLanguage } from "@/contexts/LanguageContext";
import { pick } from "@/utils/i18n";
import { resolveAboutPhoto } from "./resolveAboutPhoto";
import { useEditorialReveal } from "./editorialMotion";

export default function AboutSection({ about, name }: { about: AboutData | null; name?: string }) {
  const { t, locale } = useLanguage();
  const sectionRef = useRef<HTMLElement>(null);
  useEditorialReveal(sectionRef, { selector: ".editorial-about-visual, .editorial-about-copy" });

  const bio = about ? pick(about.bio, about.bioEn, locale) : "";
  if (!about || !bio.trim()) return null;

  const paragraphs = bio.split("\n\n").filter((p) => p.trim() !== "");
  const photoSrc = resolveAboutPhoto(about.photoUrl);

  return (
    <section ref={sectionRef} id="about">
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-num">{t("about.pre")}</div>
            <h2 className="section-title">{t("about.title")}</h2>
          </div>
        </div>
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="editorial-about-visual lg:col-span-5">
            {photoSrc ? (
              <div className="editorial-about-photo" style={{ aspectRatio: "3 / 4" }}>
                <Image
                  src={photoSrc}
                  alt={name?.trim() || (locale === 'es' ? 'Fotografía de presentación' : 'Profile photograph')}
                  fill
                  quality={90}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  style={{ objectFit: "contain" }}
                />
              </div>
            ) : (
              <div
                className="relative flex items-center justify-center"
                style={{
                  aspectRatio: "3/4",
                  borderRadius: "var(--radius-card)",
                  border: "1px solid var(--line)",
                  background: "var(--bg-elev)",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 800,
                    fontSize: 64,
                    color: "var(--fg-faint)",
                  }}
                >
                  {(name?.trim() || 'P').slice(0, 2).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          <div className="editorial-about-copy lg:col-span-7">
            <div style={{ color: "var(--fg-mute)", fontSize: 16, lineHeight: 1.75, maxWidth: "60ch" }}>
              {paragraphs.map((p, i) => (
                <p key={i} className={i > 0 ? "mt-4" : ""}>
                  {p}
                </p>
              ))}
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
