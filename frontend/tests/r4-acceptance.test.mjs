import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../package.json', import.meta.url));
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const source = readFileSync(new URL('../src/components/contact-r4/Acceptance.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
const module = { exports: {} };
const moduleRequire = id => id === './conversation.module.css' ? { acceptance: 'acceptance', primaryButton: 'primaryButton', acceptanceNote: 'acceptanceNote', reset: 'reset' } : id === '@/lib/analytics' ? { trackEvent: () => {} } : require(id);
new Function('require', 'module', 'exports', compiled)(moduleRequire, module, module.exports);
const Acceptance = module.exports.default;

test('accepted project confirmation shows approved bilingual copy and only a generic WhatsApp link', () => {
  const url = 'https://wa.me/56920145138?text=Hola%20Arturo';
  const es = renderToStaticMarkup(React.createElement(Acceptance, { locale: 'es', whatsappHref: url, contactType: 'project', onReset: () => {} }));
  assert.match(es, /¡Recibí tu solicitud!/);
  assert.match(es, /Continuar por WhatsApp/);
  assert.match(es, /Opcional\. Tu solicitud ya fue enviada correctamente\./);
  assert.match(es, /Nueva conversación/);
  assert.match(es, /https:\/\/wa\.me\/56920145138/);
  assert.doesNotMatch(es, /visitor@example|nombre del visitante/);
  const en = renderToStaticMarkup(React.createElement(Acceptance, { locale: 'en', whatsappHref: url, contactType: 'project' }));
  assert.match(en, /I received your request!/);
  assert.match(en, /Continue on WhatsApp/);
});

test('confirmation without a WhatsApp URL shows no link', () => {
  const html = renderToStaticMarkup(React.createElement(Acceptance, { locale: 'es', whatsappHref: null, contactType: 'project' }));
  assert.doesNotMatch(html, /wa\.me|Continuar por WhatsApp/);
});
