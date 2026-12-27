import test from 'node:test';
import assert from 'node:assert/strict';
import { readFooterLinks, encodeFooterLinks, validateFooterLinks } from '../src/data/footerLinks.ts';

const link = (index) => ({ labelEs: `Enlace ${index}`, labelEn: `Link ${index}`, href: `/portfolio/p-${index}` });

test('reads A01 links without changing their storage', () => {
  const config = { footer_link_1_label_es: 'Trabajo', footer_link_1_label_en: 'Work', footer_link_1_href: '/#work' };
  assert.deepEqual(readFooterLinks(config), [{ labelEs: 'Trabajo', labelEn: 'Work', href: '/#work' }]);
  assert.equal(config.footer_links_v1, undefined);
});

test('versioned list wins over legacy; empty list stays empty', () => {
  const legacy = { footer_link_1_label_es: 'Trabajo', footer_link_1_label_en: 'Work', footer_link_1_href: '/#work' };
  assert.deepEqual(readFooterLinks({ ...legacy, footer_links_v1: encodeFooterLinks([link(1), link(0)]) }), [link(1), link(0)]);
  assert.deepEqual(readFooterLinks({ ...legacy, footer_links_v1: encodeFooterLinks([]) }), []);
});

test('validates add, edit, delete, order and maximum', () => {
  const eight = Array.from({ length: 8 }, (_, index) => link(index));
  assert.equal(validateFooterLinks(eight), null);
  assert.equal(validateFooterLinks([...eight, link(8)]), 'Máximo 8 enlaces.');
  assert.equal(validateFooterLinks([link(0), link(0)]), 'No repitas destinos.');
  assert.equal(validateFooterLinks([{ ...link(0), labelEn: '' }]), 'Completa ambos textos y el destino de cada enlace.');
  assert.equal(validateFooterLinks([{ ...link(0), href: 'http://example.com' }]), 'Usa una URL HTTPS o un destino interno permitido.');
  assert.deepEqual(readFooterLinks({ footer_links_v1: encodeFooterLinks(eight.slice(1).reverse()) }), eight.slice(1).reverse());
});
