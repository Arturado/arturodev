import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { contact, curriculumContent } from "../src/components/curriculum/content.ts";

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
