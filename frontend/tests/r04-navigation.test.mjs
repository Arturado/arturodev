import test from 'node:test';
import assert from 'node:assert/strict';
import { visiblePublicLinks } from '../src/components/layout/publicNavigation.ts';

test('empty config keeps available sections and contact visible', () => {
  const links = visiblePublicLinks({}, { about: true, blog: true, work: true });
  assert.ok(links.some(link => link.href === '/#contacto'));
  assert.ok(links.some(link => link.href === '/#work'));
});

test('hidden or empty sections have no navigation link, independent routes remain', () => {
  const links = visiblePublicLinks({ show_portfolio: 'false', show_blog: 'false' }, { about: false, blog: true, work: true });
  assert.ok(!links.some(link => ['/#work', '/#blog', '/#about'].includes(link.href)));
  assert.ok(links.some(link => link.href === '/curriculum'));
  assert.ok(links.some(link => link.href === '/#contacto'));
});
