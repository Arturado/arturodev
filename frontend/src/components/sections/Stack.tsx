"use client";

import { useLanguage } from "@/contexts/LanguageContext";

const groups = [
  { key: "frontend", techs: ["React", "TypeScript", "JavaScript", "HTML5", "CSS3", "Tailwind CSS"] },
  { key: "backend", techs: ["PHP", "Node.js", "NestJS", "GraphQL", "Python", "REST APIs"] },
  { key: "cms", techs: ["WordPress", "WooCommerce", "Magento", "Shopify"] },
  { key: "devops", techs: ["Docker", "Git", "GitHub", "Cloudflare", "AWS", "GCP"] },
] as const;

export default function Stack() {
  const { t } = useLanguage();
  return (
    <section id="stack" className="section-light">
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-num">{t("stack.pre")}</div>
            <h2 className="section-title">{t("stack.title")} <em>{t("stack.title.em")}</em></h2>
          </div>
          <p className="section-lede">{t("stack.lede")}</p>
        </div>
        <div className="editorial-capabilities">
          {groups.map((group, index) => (
            <article className="editorial-capability" key={group.key}>
              <span className="editorial-capability-number">0{index + 1}</span>
              <div>
                <h3>{t(`stack.cat.${group.key}`)}</h3>
                <p>{t(`stack.desc.${group.key}`)}</p>
                <div className="editorial-capability-techs">{group.techs.join(" · ")}</div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
