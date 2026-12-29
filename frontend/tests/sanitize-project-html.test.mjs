import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { sanitizeProjectHtml } from '../src/lib/sanitize-project-html.mjs';
import { safeProjectLink } from '../src/lib/safe-project-link.ts';

test('project descriptions preserve editor formatting', () => {
  const html = '<h2 style="text-align: center">Título</h2><p>Texto <strong>importante</strong> <em>emphasis</em></p><ul><li>Uno</li></ul><img src="https://res.cloudinary.com/demo/image/upload/a.png" alt="Demo"><a href="https://example.com">Link</a>';
  const clean = sanitizeProjectHtml(html);
  assert.match(clean, /<h2 style="text-align: center">Título<\/h2>/);
  assert.match(clean, /<strong>importante<\/strong> <em>emphasis<\/em>/);
  assert.match(clean, /<ul><li>Uno<\/li><\/ul>/);
  assert.match(clean, /<img src="https:\/\/res\.cloudinary\.com\/demo\/image\/upload\/a\.png" alt="Demo">/);
  assert.match(clean, /<a href="https:\/\/example\.com" rel="noopener noreferrer">Link<\/a>/);
});

test('project links fail closed for script, data and credential URLs', () => {
  assert.equal(safeProjectLink('https://example.com/path'), 'https://example.com/path');
  for (const url of ['javascript:alert(1)', 'data:text/html,hi', 'https://user:pass@example.com', '//example.com', '/local', 'https://example.com\\@evil.test']) {
    assert.equal(safeProjectLink(url), null);
  }
});

test('project descriptions strip active HTML and dangerous URLs', () => {
  const html = '<script>alert(1)</script><svg onload="alert(2)"></svg><p onclick="alert(3)">Safe</p><a href="javascript:alert(4)">bad</a><img src="data:image/svg+xml,<svg onload=alert(5)>" onerror="alert(6)">';
  const clean = sanitizeProjectHtml(html);
  assert.doesNotMatch(clean, /<script|<svg|onclick|onerror|javascript:|data:/i);
  assert.match(clean, /<p>Safe<\/p>/);
  assert.equal(sanitizeProjectHtml(clean), clean);
});

test('project detail sanitizes historical content before HTML insertion', () => {
  const source = readFileSync(new URL('../src/components/sections/ProjectDetail.tsx', import.meta.url), 'utf8');
  assert.match(source, /const longDescription = sanitizeProjectHtml\(pick\(/);
  assert.match(source, /dangerouslySetInnerHTML=\{\{ __html: longDescription \}\}/);
});
