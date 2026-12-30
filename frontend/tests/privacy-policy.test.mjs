import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { privacyContent, privacyLocaleFromQuery, resolvedPrivacyContent } from '../src/components/privacy/content.ts';

test('legacy privacy query parsing remains compatible', () => {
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
    for (const term of ['Resend', 'reCAPTCHA', '12', 'r4-v1']) assert.ok(all.includes(term), `${locale}: ${term}`);
    const configured = resolvedPrivacyContent(locale, { site_name: 'Ejemplo', site_email: 'contacto@example.com', site_domain: 'https://example.com' });
    assert.match(JSON.stringify(configured), /contacto@example.com/);
    assert.doesNotMatch(JSON.stringify(resolvedPrivacyContent(locale, {})), /arturodev\.info/i);
  }
});

test('R4 consent links both language routes while preserving the S2 form', () => {
  const r4 = readFileSync(new URL('../src/components/contact-r4/ConversationDemo.tsx', import.meta.url), 'utf8');
  assert.match(r4, /href=\{locale === 'en' \? '\/en\/privacidad' : '\/privacidad'\}/);
  assert.match(r4, /<ConsentField locale=\{locale\}/g);
  assert.match(r4, /target="_blank"/);
  assert.ok(existsSync(new URL('../src/app/(public)/en/privacidad/page.tsx', import.meta.url)));
  const policy = readFileSync(new URL('../src/components/privacy/seo.ts', import.meta.url), 'utf8');
  assert.match(policy, /path: '\/privacidad'/);
  const s2 = readFileSync(new URL('../src/components/sections/Contact.tsx', import.meta.url), 'utf8');
  assert.match(s2, /fetch\("\/api\/contact"/);
  const nav = readFileSync(new URL('../src/components/layout/Navbar.tsx', import.meta.url), 'utf8');
  assert.match(nav, /publicPath\(targetPath\.split\('#'\)\[0\], nextLocale\)/);
  const component = readFileSync(new URL('../src/components/privacy/PrivacyContent.tsx', import.meta.url), 'utf8');
  assert.match(component, /lang=\{locale\}/);
  const css = readFileSync(new URL('../src/components/privacy/privacy.module.css', import.meta.url), 'utf8');
  assert.match(css, /@media\(max-width:600px\)/);
});
