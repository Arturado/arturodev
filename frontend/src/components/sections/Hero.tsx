"use client";

import { useLanguage } from "@/contexts/LanguageContext";

export default function Hero() {
  const { t } = useLanguage();

  return (
    <section className="editorial-hero" aria-labelledby="hero-title">
      <div className="container">
        <div className="hero-copy">
          <p className="hero-eyebrow">{t("hero.eyebrow")}</p>
          <h1 id="hero-title">{t("hero.headline")}</h1>
          <p className="hero-description">{t("hero.description")}</p>
          <div className="hero-actions">
            <a className="editorial-button editorial-button-primary" href="#work">
              {t("hero.cta.projects")} <span aria-hidden="true">↗</span>
            </a>
            <a className="editorial-button editorial-button-secondary" href="#contacto">
              {t("hero.cta.contactNew")} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
