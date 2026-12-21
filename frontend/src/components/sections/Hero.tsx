"use client";

import { useLanguage } from "@/contexts/LanguageContext";

export default function Hero() {
  const { t } = useLanguage();

  return (
    <section className="editorial-hero" aria-labelledby="hero-title">
      <div className="container">
        <div className="hero-copy">
          <p className="hero-eyebrow">{t("hero.identity.r3")}</p>
          <h1 id="hero-title">{t("hero.headline")}</h1>
          <p className="hero-description">{t("hero.description")}</p>
          <div className="hero-actions">
            <a className="editorial-button editorial-button-primary" href="#contacto">
              {t("hero.cta.client")} <span aria-hidden="true">↗</span>
            </a>
            <a className="editorial-button editorial-button-secondary" href="/curriculum">
              {t("hero.cta.recruiter")} <span aria-hidden="true">↗</span>
            </a>
          </div>
          <a className="hero-project-link" href="#work">{t("hero.cta.explore")} <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}
