import assert from 'node:assert/strict';
import test from 'node:test';
import { localeFromPath, publicHref, publicPath } from '../src/lib/publicRoutes.ts';

test('explicit route selects language and switching preserves detail slugs', () => {
  assert.equal(localeFromPath('/blog'), 'es');
  assert.equal(localeFromPath('/en/blog/example'), 'en');
  assert.equal(publicPath('/blog/example', 'en'), '/en/blog/example');
  assert.equal(publicPath('/en/portfolio/example', 'es'), '/portfolio/example');
  assert.equal(publicPath('/', 'en'), '/en');
});

test('public links keep fragments and filters without rewriting API or external links', () => {
  assert.equal(publicHref('/#contacto', 'en'), '/en#contacto');
  assert.equal(publicHref('/blog?category=web&source=keep', 'en'), '/en/blog?category=web&source=keep');
  assert.equal(publicHref('/api/contact', 'en'), '/api/contact');
  assert.equal(publicHref('https://example.org', 'en'), 'https://example.org');
});
