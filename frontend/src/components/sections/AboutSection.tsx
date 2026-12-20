"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import type { AboutData } from "@/data/about";
import { useLanguage } from "@/contexts/LanguageContext";
import { pick } from "@/utils/i18n";
import { resolveAboutPhoto } from "./resolveAboutPhoto";

const EASE = [0.2, 0.8, 0.2, 1] as const;

export default function AboutSection({ about }: { about: AboutData | null }) {
  const { t, locale } = useLanguage();
  const [photoAspectRatio, setPhotoAspectRatio] = useState(1);

  const bio = about ? pick(about.bio, about.bioEn, locale) : "";
  if (!about || !bio.trim()) return null;

  const paragraphs = bio.split("\n\n").filter((p) => p.trim() !== "");
  const photoSrc = resolveAboutPhoto(about.photoUrl);

  return (
    <section id="about">
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-num">{t("about.pre")}</div>
            <h2 className="section-title">{t("about.title")}</h2>
          </div>
        </div>
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            {photoSrc ? (
              <div className="editorial-about-photo" style={{ aspectRatio: photoAspectRatio }}>
                <Image
                  src={photoSrc}
                  alt="Arturo Vasquez"
                  fill
                  quality={90}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  style={{ objectFit: "contain" }}
                  onLoad={(event) => {
                    const { naturalWidth, naturalHeight } = event.currentTarget;
                    if (naturalWidth && naturalHeight) setPhotoAspectRatio(naturalWidth / naturalHeight);
                  }}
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
                  AV
                </span>
              </div>
            )}
          </motion.div>

          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
          >
            <div style={{ color: "var(--fg-mute)", fontSize: 16, lineHeight: 1.75, maxWidth: "60ch" }}>
              {paragraphs.map((p, i) => (
                <p key={i} className={i > 0 ? "mt-4" : ""}>
                  {p}
                </p>
              ))}
            </div>

            {about.available && (
              <div className="editorial-availability">
                <span aria-hidden="true" />
                {t("contact.available")}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
