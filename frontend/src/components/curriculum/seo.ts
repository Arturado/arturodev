import type { Metadata } from "next";
import type { CurriculumLocale } from "./content";

export function curriculumLocaleFromQuery(lang: string | string[] | undefined): CurriculumLocale {
  return lang === "en" ? "en" : "es";
}

export function curriculumMetadata(locale: CurriculumLocale): Metadata {
  const title = locale === 'en' ? 'Arturo Vásquez — Senior Full-Stack Developer | Resume' : 'Arturo Vásquez — Senior Full-Stack Developer | Currículum';
  const description = locale === "en"
    ? "Resume of Arturo Vásquez, Senior Full-Stack Developer specializing in e-commerce and integrations, with over 10 years of web development experience."
    : "Currículum de Arturo Vásquez, Senior Full-Stack Developer especializado en e-commerce e integraciones, con más de 10 años en desarrollo web.";
  const url = locale === "en" ? "/en/curriculum" : "/curriculum";

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: { "es-CL": "/curriculum", "en-US": "/en/curriculum" },
    },
    openGraph: { title, description, locale: locale === "en" ? "en_US" : "es_CL", url, images: ["/og-image.png"] },
    twitter: { title, description, images: ["/og-image.png"] },
  };
}
