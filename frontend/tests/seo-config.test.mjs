import assert from 'node:assert/strict';
import test from 'node:test';
import { emptySeoConfig, encodeSeoConfig, readSeoConfig } from '../src/data/seoConfig.ts';

test('clean installation has blank localized SEO entries', () => {
  const config = readSeoConfig();
  for (const page of Object.values(config.pages)) for (const entry of Object.values(page)) {
    assert.equal(entry.title, '');
    assert.equal(entry.description, '');
    assert.deepEqual(entry.keywords, []);
    assert.equal(entry.image, '');
  }
});

test('configured localized SEO round trips without mixing languages', () => {
  const config = emptySeoConfig();
  config.pages.home.es.title = 'Sitio ejemplo';
  config.pages.home.en.title = 'Example site';
  config.pages.curriculum.en.description = 'English resume';
  config.pages.home.es.keywords = ['web', 'software'];
  config.pages.home.es.image = '/opengraph-image';
  assert.deepEqual(readSeoConfig(encodeSeoConfig(config)), config);
});

test('invalid or active SEO input fails closed', () => {
  const invalid = emptySeoConfig();
  invalid.pages.home.es.image = 'javascript:alert(1)';
  assert.deepEqual(readSeoConfig(encodeSeoConfig(invalid)), emptySeoConfig());
  invalid.pages.home.es.image = '';
  invalid.pages.home.en.title = '<script>x</script>';
  assert.deepEqual(readSeoConfig(encodeSeoConfig(invalid)), emptySeoConfig());
});
