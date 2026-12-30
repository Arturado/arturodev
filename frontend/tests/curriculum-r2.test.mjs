import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { contact, curriculumContent } from "../src/components/curriculum/content.ts";
import { getPublicContactEmail, PUBLIC_CONTACT_EMAIL } from "../src/data/config.ts";

const require = createRequire(new URL('../package.json', import.meta.url));
const ts = require('typescript');
function loadCurriculumSeo(config, document) {
  const source = readFileSync(new URL('../src/components/curriculum/seo.ts', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const loaded = { exports: {} };
  const dependencies = {
    '@/data/config': { getConfig: async () => config, publicIdentity: value => ({ name: value.site_name?.trim() || 'Portafolio', title: value.site_title?.trim() || '' }) },
    '@/data/curriculum': { getCurriculum: async () => document },
    '@/lib/publicSeo': { publicMetadata: value => value },
  };
  new Function('require', 'module', 'exports', compiled)(id => dependencies[id] ?? require(id), loaded, loaded.exports);
  return loaded.exports;
}

test("public contact email is empty until configured", () => {
  assert.equal(PUBLIC_CONTACT_EMAIL, "");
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

test("curriculum uses published CMS PDF links and has no personal distribution fallback", () => {
  const page = readFileSync(new URL("../src/components/curriculum/CurriculumContent.tsx", import.meta.url), "utf8");
  const data = readFileSync(new URL("../src/data/curriculum.ts", import.meta.url), "utf8");
  assert.doesNotMatch(data, /Arturo-Vasquez-CV/);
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
  const { curriculumLocaleFromQuery } = loadCurriculumSeo({}, null);
  assert.equal(curriculumLocaleFromQuery(undefined), 'es');
  assert.equal(curriculumLocaleFromQuery('en'), 'en');
  assert.equal(curriculumLocaleFromQuery(['en', 'es']), 'es');
});

test("curriculum metadata uses published content and configured identity", async () => {
  const configured = { site_name: 'Estudio Ejemplo', site_title: 'Consultoría', site_description: 'Descripción' };
  const document = { contact: { name: '' }, es: { profile: 'Perfil publicado' }, en: { profile: 'Published profile' } };
  const { curriculumMetadata } = loadCurriculumSeo(configured, document);
  const es = await curriculumMetadata('es');
  const en = await curriculumMetadata('en');
  assert.equal(es.title, 'Estudio Ejemplo | Currículum');
  assert.equal(en.title, 'Estudio Ejemplo | Resume');
  assert.equal(es.description, 'Perfil publicado');
  assert.equal(en.description, 'Published profile');
  assert.equal(es.config, configured);
  const absent = await loadCurriculumSeo({}, null).curriculumMetadata('es');
  assert.deepEqual(absent.robots, { index: false, follow: false });
});
