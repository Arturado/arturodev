import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../package.json', import.meta.url));
const ts = require('typescript');

function loadRoute(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const loaded = { exports: {} };
  new Function('require', 'module', 'exports', compiled)((id) => dependencies[id] ?? require(id), loaded, loaded.exports);
  return loaded.exports.default;
}

test('robots advertises the configured sitemap', async () => {
  const robots = loadRoute('../src/app/robots.ts', { '@/data/config': { getConfig: async () => ({ site_domain: 'https://example.com' }), siteOrigin: config => config.site_domain } });
  assert.equal((await robots()).sitemap, 'https://example.com/sitemap.xml');
});

test('sitemap uses configured domain and includes only published content', async () => {
  const sitemap = loadRoute('../src/app/sitemap.ts', {
    '@/data/config': { getConfig: async () => ({ site_domain: 'https://example.com' }), siteOrigin: config => config.site_domain },
    '@/data/posts': { getPosts: async () => [
      { slug: 'public-post', published: true, titleEn: 'Public post', contentEn: 'Content', updatedAt: '2026-12-01' },
      { slug: 'spanish-post', published: true, updatedAt: '2026-12-01' },
      { slug: 'draft-post', published: false, updatedAt: '2026-12-01' },
    ] },
    '@/data/projects': { getProjects: async () => [
      { slug: 'public-project', published: true, nameEn: 'Project', descriptionEn: 'Description', longDescriptionEn: 'Details', updatedAt: '2026-12-02' },
      { slug: 'draft-project', published: false, updatedAt: '2026-12-02' },
    ] },
    '@/lib/publicSeo': {
      absolutePublicUrl: path => `https://example.com${path === '/' ? '' : path}`,
      hasEnglishPost: post => Boolean(post.titleEn && post.contentEn),
      hasEnglishProject: project => Boolean(project.nameEn && project.descriptionEn && project.longDescriptionEn),
    },
    '@/lib/publicRoutes': { publicPath: (path, locale) => locale === 'en' ? `/en${path === '/' ? '' : path}` : path },
  });
  const urls = (await sitemap()).map(item => item.url);
  assert.deepEqual(urls, [
    'https://example.com',
    'https://example.com/en',
    'https://example.com/blog',
    'https://example.com/en/blog',
    'https://example.com/curriculum',
    'https://example.com/en/curriculum',
    'https://example.com/privacidad',
    'https://example.com/en/privacidad',
    'https://example.com/blog/public-post',
    'https://example.com/en/blog/public-post',
    'https://example.com/blog/spanish-post',
    'https://example.com/portfolio/public-project',
    'https://example.com/en/portfolio/public-project',
  ]);
});
