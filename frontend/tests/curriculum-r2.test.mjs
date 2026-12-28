import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { contact, curriculumContent } from "../src/components/curriculum/content.ts";
import { getPublicContactEmail, PUBLIC_CONTACT_EMAIL } from "../src/data/config.ts";
import { curriculumLocaleFromQuery, curriculumMetadata } from "../src/components/curriculum/seo.ts";

test("public contact email falls back to the professional address", () => {
  assert.equal(PUBLIC_CONTACT_EMAIL, "hola@arturodev.info");
  assert.equal(getPublicContactEmail({ site_email: "" }), PUBLIC_CONTACT_EMAIL);
  assert.equal(getPublicContactEmail({ site_email: "  " }), PUBLIC_CONTACT_EMAIL);
  assert.equal(getPublicContactEmail({ site_email: "contacto@example.com" }), "contacto@example.com");
  const footer = readFileSync(new URL("../src/components/layout/Footer.tsx", import.meta.url), "utf8");
  const contactSection = readFileSync(new URL("../src/components/sections/Contact.tsx", import.meta.url), "utf8");
  assert.match(footer, /getPublicContactEmail\(config\)/);
  assert.match(contactSection, /getPublicContactEmail\(config\)/);
  assert.doesNotMatch(footer + contactSection, /gmail\.com/i);
});

const approved = {
  es: { file: "Arturo-Vasquez-CV-R2-ES.pdf", alias: "Arturo-Vasquez-CV.pdf", sha256: "544419ef24f79b5735e7146182559d2edef5382b3e109e72fb2848ead2f0951b" },
  en: { file: "Arturo-Vasquez-CV-R2-EN.pdf", alias: "Arturo-Vasquez-Resume.pdf", sha256: "8df720fbd0cb4c8db39b1d705787e4c305c4a37d2356a0bad6df17ac20a1d611" },
};

for (const locale of ["es", "en"]) {
  test(`${locale} curriculum uses approved contact, experience and education`, () => {
    const content = curriculumContent[locale];
    const serialized = JSON.stringify({ contact, content });
    assert.equal(content.experience.length, 4);
    assert.deepEqual(content.experience.map((job) => job.company.includes("VentaTalk") ? "VentaTalk" : job.company), ["VentaTalk", "Acid Labs", "Touchsmart Electronics", "Chilexplora"]);
    assert.match(content.experience[1].role, /Software Engineer/);
    assert.match(content.experience[1].role, locale === "es" ? /Analista de Sistemas/ : /Systems Analyst/);
    assert.match(content.education, /Universidad de Carabobo/);
    assert.match(content.languages, locale === "es" ? /italiano intermedio/ : /Italian intermediate/);
    assert.doesNotMatch(serialized, /gmail\.com|2227\s*8143|6\+ years|6 años/i);
    assert.equal(contact.email, "hola@arturodev.info");
    assert.equal(contact.phone, "+56 9 2014 5138");
  });

  test(`${locale} downloadable PDF and legacy URL are byte-identical to the approved R2 PDF`, () => {
    const { file, alias, sha256 } = approved[locale];
    for (const name of [file, alias]) {
      const bytes = readFileSync(new URL(`../public/${name}`, import.meta.url));
      assert.equal(bytes.subarray(0, 4).toString(), "%PDF");
      assert.equal(createHash("sha256").update(bytes).digest("hex"), sha256);
    }
  });
}

test("curriculum exposes both approved PDF download links", () => {
  const page = readFileSync(new URL("../src/components/curriculum/CurriculumContent.tsx", import.meta.url), "utf8");
  const fallback = readFileSync(new URL("../src/data/curriculum.ts", import.meta.url), "utf8");
  for (const { file } of Object.values(approved)) {
    assert.match(fallback, new RegExp(`/${file.replaceAll(".", "\\.")}`));
  }
  assert.match(page, /href=\{document\.pdfEs\}/);
  assert.match(page, /href=\{document\.pdfEn\}/);
});

test("initial CMS import preserves the approved bilingual CV", async () => {
  const { contact, curriculumContent } = await import('../src/components/curriculum/content.ts');
  const seed = JSON.parse(readFileSync(new URL('../../backend/prisma/curriculum-initial.json', import.meta.url), 'utf8'));
  assert.deepEqual(seed.es, curriculumContent.es);
  assert.deepEqual(seed.en, curriculumContent.en);
  assert.equal(seed.contact.name, contact.name);
  assert.equal(seed.pdfEs, '/Arturo-Vasquez-CV-R2-ES.pdf');
  assert.equal(seed.pdfEn, '/Arturo-Vasquez-CV-R2-EN.pdf');
});

test("legacy curriculum query parsing remains compatible", () => {
  assert.equal(curriculumLocaleFromQuery(undefined), "es");
  assert.equal(curriculumLocaleFromQuery("es"), "es");
  assert.equal(curriculumLocaleFromQuery("en"), "en");
  assert.equal(curriculumLocaleFromQuery(["en", "es"]), "es");
});

test("curriculum metadata has localized descriptions and distinct canonical URLs", () => {
  const es = curriculumMetadata("es");
  const en = curriculumMetadata("en");
  assert.match(es.description, /más de 10 años/);
  assert.match(en.description, /over 10 years/);
  assert.equal(es.alternates.canonical, "/curriculum");
  assert.equal(en.alternates.canonical, "/en/curriculum");
  assert.equal(es.alternates.languages["en-US"], "/en/curriculum");
  assert.match(en.title.absolute, /Resume/);
  assert.equal(en.openGraph.description, en.description);
  assert.equal(en.twitter.description, en.description);
  assert.notEqual(es.description, en.description);
});
