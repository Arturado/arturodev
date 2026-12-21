"use client";

import { useLanguage } from "@/contexts/LanguageContext";

const services = ["commerce", "integrations", "software", "modernization", "consulting"] as const;

export default function Services() {
  const { t } = useLanguage();

  return (
    <section id="servicios" className="editorial-services section-light" aria-labelledby="services-title">
      <span id="stack" className="legacy-anchor" aria-hidden="true" />
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-num">{t("services.pre")}</div>
            <h2 id="services-title" className="section-title">{t("services.title")}</h2>
          </div>
          <p className="section-lede">{t("services.intro")}</p>
        </div>
        <div className="editorial-capabilities">
          {services.map((service, index) => (
            <article className="editorial-capability" key={service}>
              <span className="editorial-capability-number">0{index + 1}</span>
              <div>
                <h3>{t(`services.${service}.title`)}</h3>
                <p>{t(`services.${service}.description`)}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
