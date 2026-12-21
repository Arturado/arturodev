import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { privacyContent, privacyLocaleFromQuery } from '../src/components/privacy/content.ts';

test('privacy page selects Spanish by default and English through ?lang=en', () => {
  assert.equal(privacyLocaleFromQuery(undefined), 'es');
  assert.equal(privacyLocaleFromQuery('en'), 'en');
  assert.equal(privacyLocaleFromQuery(['en']), 'es');
});

test('both privacy versions disclose contact data, providers, proposed retention and deletion contact', () => {
  for (const locale of ['es', 'en']) {
    const content = privacyContent[locale];
    assert.ok(content.title && content.intro);
    assert.deepEqual(content.sections.map(section => section.id), ['data', 'purpose', 'providers', 'retention', 'rights']);
    const all = content.sections.flatMap(section => section.paragraphs).join(' ');
    for (const term of ['Resend', 'reCAPTCHA', '12', 'hola@arturodev.info', 'r4-v1']) assert.ok(all.includes(term), `${locale}: ${term}`);
  }
});

test('R4 consent links both language variants while preserving the S2 form', () => {
  const r4 = readFileSync(new URL('../src/components/contact-r4/ConversationDemo.tsx', import.meta.url), 'utf8');
  assert.match(r4, /href=\{locale === 'en' \? '\/privacidad\?lang=en' : '\/privacidad'\}/);
  assert.match(r4, /<ConsentField locale=\{locale\}/g);
  assert.match(r4, /target="_blank"/);
  const policy = readFileSync(new URL('../src/app/(public)/privacidad/page.tsx', import.meta.url), 'utf8');
  assert.match(policy, /canonical: url/);
  assert.match(policy, /'en-US': '\/privacidad\?lang=en'/);
  const s2 = readFileSync(new URL('../src/components/sections/Contact.tsx', import.meta.url), 'utf8');
  assert.match(s2, /fetch\("\/api\/contact"/);
  const nav = readFileSync(new URL('../src/components/layout/Navbar.tsx', import.meta.url), 'utf8');
  assert.match(nav, /pathname === "\/privacidad"/);
  const component = readFileSync(new URL('../src/components/privacy/PrivacyContent.tsx', import.meta.url), 'utf8');
  assert.match(component, /lang=\{locale\}/);
  const css = readFileSync(new URL('../src/components/privacy/privacy.module.css', import.meta.url), 'utf8');
  assert.match(css, /@media\(max-width:600px\)/);
});
