import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../package.json', import.meta.url));
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const source = readFileSync(new URL('../src/components/admin/ContactMessageDetails.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
const module = { exports: {} };
new Function('require', 'module', 'exports', compiled)(require, module, module.exports);
const Details = module.exports.default;

test('admin details preserve a legacy S2 message', () => {
  const html = renderToStaticMarkup(React.createElement(Details, { message: 'Legacy message' }));
  assert.match(html, /Legacy message/);
  assert.doesNotMatch(html, /<dl>/);
});

test('admin details show readable R4 category and multiple answers without JSON', () => {
  const html = renderToStaticMarkup(React.createElement(Details, { message: 'Raw legacy description', r4: {
    kind: 'project', kindLabel: 'Solicitud de proyecto', categoryLabel: 'Una tienda online.',
    rows: [{ label: 'Descripción', value: 'Nueva tienda' }, { label: 'Funciones', value: ['Pagos online.', 'Despachos y logística.'] }],
  } }));
  assert.match(html, /Solicitud de proyecto/);
  assert.match(html, /Una tienda online/);
  assert.match(html, /<li>Pagos online\.<\/li>/);
  assert.match(html, /<li>Despachos y logística\.<\/li>/);
  assert.doesNotMatch(html, /Raw legacy description|"answers"/);
});
