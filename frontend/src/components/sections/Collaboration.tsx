"use client";

import { useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useEditorialReveal } from "./editorialMotion";

const modes = ["project", "embedded"] as const;
const steps = ["diagnosis", "proposal", "implementation", "evolution"] as const;

export default function Collaboration() {
  const { t } = useLanguage();
  const sectionRef = useRef<HTMLElement>(null);
  useEditorialReveal(sectionRef, { selector: ".editorial-collaboration-modes article, .editorial-method" });

  return (
    <section ref={sectionRef} id="colaboracion" className="editorial-collaboration" aria-labelledby="collaboration-title">
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-num">{t("collaboration.pre")}</div>
            <h2 id="collaboration-title" className="section-title">{t("collaboration.title")}</h2>
          </div>
        </div>
        <div className="editorial-collaboration-modes">
          {modes.map((mode) => (
            <article key={mode}>
              <h3>{t(`collaboration.${mode}.title`)}</h3>
              <p>{t(`collaboration.${mode}.description`)}</p>
            </article>
          ))}
        </div>
        <div className="editorial-method">
          <h3>{t("method.title")}</h3>
          <ol aria-label={t("method.title")}>
            {steps.map((step, index) => <li key={step}><span aria-hidden="true">0{index + 1}</span>{t(`method.${step}`)}</li>)}
          </ol>
        </div>
      </div>
    </section>
  );
}
