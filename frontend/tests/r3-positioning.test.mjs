import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const messages = {
  es: JSON.parse(source("messages/es.json")),
  en: JSON.parse(source("messages/en.json")),
};

test("R3 editorial content has five bilingual services, two modes and four steps", () => {
  for (const [locale, copy] of Object.entries(messages)) {
    const serviceKeys = Object.keys(copy).filter((key) => /^services\.[^.]+\.title$/.test(key));
    assert.equal(serviceKeys.length, 5, locale);
    for (const key of serviceKeys) assert.ok(copy[key.replace(".title", ".description")], key);
    assert.deepEqual(
      ["project", "embedded"].map((mode) => Boolean(copy[`collaboration.${mode}.title`] && copy[`collaboration.${mode}.description`])),
      [true, true],
    );
    assert.deepEqual(
      ["diagnosis", "proposal", "implementation", "evolution"].map((step) => Boolean(copy[`method.${step}`])),
      [true, true, true, true],
    );
    assert.ok(copy["hero.identity.r3"]);
    assert.doesNotMatch(copy["hero.description"], /6 (años|years)/);
    assert.doesNotMatch(JSON.stringify(copy), /Q3 2026|< 24 (horas|hours)/);
  }
  assert.deepEqual(Object.keys(messages.es).sort(), Object.keys(messages.en).sort());
});

test("R3 home keeps project, recruiter and client routes and section order", () => {
  const page = source("app/(public)/page.tsx");
  const order = ["<Hero config={config} />", "<Work ", "<Services ", "<Collaboration ", "<AboutSection ", "<Blog ", "<ConversationDemo "];
  assert.ok(order.every((part, index) => page.indexOf(part) > (index ? page.indexOf(order[index - 1]) : -1)));
  const hero = source("components/sections/Hero.tsx");
  assert.match(hero, /href="#contacto"/);
  assert.match(hero, /href=\{publicHref\('\/curriculum', locale\)\}/);
  assert.match(hero, /href="#work"/);
  const services = source("components/sections/Services.tsx");
  assert.match(services, /id="servicios"/);
  assert.match(services, /id="stack"[^>]+aria-hidden="true"/);
  for (const component of ["Navbar", "Footer"]) {
    const layout = source(`components/layout/${component}.tsx`);
    assert.match(layout, /visiblePublicLinks\(config, available\)/);
  }
  const navigation = source('components/layout/publicNavigation.ts');
  assert.match(navigation, /href: '\/#servicios'/);
  assert.match(navigation, /href: '\/curriculum'/);
  const navbar = source("components/layout/Navbar.tsx");
  assert.doesNotMatch(navbar, /0\{i \+ 1\}/);
  for (const locale of ["es", "en"]) {
    assert.equal(messages[locale]["about.pre"].slice(0, 2), "04");
    assert.equal(messages[locale]["blog.pre"].slice(0, 2), "05");
    assert.equal(messages[locale]["contact.pre"].slice(0, 2), "06");
  }
});

test("R3 social identity follows configured metadata and image routes", () => {
  const layout = source("app/layout.tsx");
  const generatedImage = source("app/opengraph-image.tsx");
  for (const value of [layout, generatedImage]) assert.doesNotMatch(value, /Arturo Vasquez — Full Stack Developer/);
  assert.match(layout, /publicIdentity\(config\)/);
  assert.match(generatedImage, /publicIdentity\(config\)/);
  for (const locale of ["es", "en"]) assert.doesNotMatch(messages[locale]["hero.identity.full"], /Arturo/);
});

test("R3 public contact has no stale availability or response promise", () => {
  const contact = source("components/sections/Contact.tsx");
  const about = source("components/sections/AboutSection.tsx");
  assert.doesNotMatch(contact, /site_available|contact\.response|Q3 2026|GMT-4/);
  assert.doesNotMatch(about, /about\.available|contact\.available/);
});
