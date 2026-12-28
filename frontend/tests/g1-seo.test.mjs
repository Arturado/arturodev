import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../package.json', import.meta.url));
const ts = require('typescript');

function loadRoute(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled)((id) => dependencies[id] ?? require(id), module, module.exports);
  return module.exports.default;
}

test('robots advertises the canonical sitemap', () => {
  const robots = loadRoute('../src/app/robots.ts');
  assert.equal(robots().sitemap, 'https://www.arturodev.info/sitemap.xml');
});

test('sitemap uses www and includes only published content', async () => {
  const sitemap = loadRoute('../src/app/sitemap.ts', {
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
      absolutePublicUrl: path => `https://www.arturodev.info${path === '/' ? '' : path}`,
      hasEnglishPost: post => Boolean(post.titleEn && post.contentEn),
      hasEnglishProject: project => Boolean(project.nameEn && project.descriptionEn && project.longDescriptionEn),
    },
    '@/lib/publicRoutes': { publicPath: (path, locale) => locale === 'en' ? `/en${path === '/' ? '' : path}` : path },
  });
  const urls = (await sitemap()).map(item => item.url);
  assert.deepEqual(urls, [
    'https://www.arturodev.info',
    'https://www.arturodev.info/en',
    'https://www.arturodev.info/blog',
    'https://www.arturodev.info/en/blog',
    'https://www.arturodev.info/curriculum',
    'https://www.arturodev.info/en/curriculum',
    'https://www.arturodev.info/privacidad',
    'https://www.arturodev.info/en/privacidad',
    'https://www.arturodev.info/blog/public-post',
    'https://www.arturodev.info/en/blog/public-post',
    'https://www.arturodev.info/blog/spanish-post',
    'https://www.arturodev.info/portfolio/public-project',
    'https://www.arturodev.info/en/portfolio/public-project',
  ]);
});
