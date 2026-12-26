import test from 'node:test';
import assert from 'node:assert/strict';
import { publishedHeroSlides, heroText, shouldRotateHero, safeHeroHref } from '../src/components/sections/hero-state.ts';

test('hero uses only published slides in configured order', () => {
  assert.deepEqual(publishedHeroSlides([]), []);
  assert.deepEqual(publishedHeroSlides([{ id: 'late', isActive: true, order: 5 }, { id: 'draft', isActive: false, order: 0 }, { id: 'first', isActive: true, order: 1 }]).map(s => s.id), ['first', 'late']);
});
test('hero does not rotate a single slide, while paused, or with reduced motion', () => {
  assert.equal(shouldRotateHero(0, false, false, false), false);
  assert.equal(shouldRotateHero(1, false, false, false), false);
  assert.equal(shouldRotateHero(2, false, false, false), true);
  assert.equal(shouldRotateHero(2, true, false, false), false);
  assert.equal(shouldRotateHero(2, false, true, false), false);
  assert.equal(shouldRotateHero(2, false, false, true), false);
});
test('hero falls back to Spanish and refuses unsafe links', () => {
  assert.equal(heroText('Hola', '', 'en'), 'Hola');
  assert.equal(heroText('Hola', 'Hello', 'en'), 'Hello');
  assert.equal(safeHeroHref('/#work', 'internal'), '/#work');
  assert.equal(safeHeroHref('https://example.com', 'external'), 'https://example.com');
  assert.equal(safeHeroHref('javascript:alert(1)', 'external'), null);
  assert.equal(safeHeroHref('//example.com', 'internal'), null);
});
