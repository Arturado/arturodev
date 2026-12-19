import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeBlogHtml } from '../src/lib/sanitize-blog-html.mjs';

test('preserves rich-text formatting, images, links, and code samples', () => {
  const html = '<h2 style="text-align: center;">Título</h2><p>Texto <strong>bold</strong> <em>italic</em> <s>strike</s></p><ol start="2"><li>Uno</li></ol><blockquote>Cita</blockquote><pre><code class="language-js">&lt;script&gt;example&lt;/script&gt;</code></pre><img src="https://example.com/a.png" alt="Demo" class="rounded-xl my-4"><a href="https://example.com" target="_blank">Link</a>';
  const safe = sanitizeBlogHtml(html);
  assert.match(safe, /<h2 style="text-align: center;">Título<\/h2>/);
  assert.match(safe, /<strong>bold<\/strong> <em>italic<\/em> <s>strike<\/s>/);
  assert.match(safe, /<ol start="2"><li>Uno<\/li><\/ol><blockquote>Cita<\/blockquote>/);
  assert.match(safe, /<pre><code class="language-js">&#x3C;script>example&#x3C;\/script><\/code><\/pre>/i);
  assert.match(safe, /<img src="https:\/\/example.com\/a.png" alt="Demo" class="rounded-xl my-4">/);
  assert.match(safe, /<a href="https:\/\/example.com" target="_blank" rel="noopener noreferrer">Link<\/a>/);
});

test('removes active elements, inline events, arbitrary CSS, and clobbering attributes', () => {
  const dirty = '<script>alert(1)</script><style>body{display:none}</style><iframe srcdoc="<script>alert(2)</script>"></iframe><object data="x"></object><embed src="x"><svg onload="alert(3)"><script>alert(4)</script></svg><math><mi>x</mi></math><p id="location" name="cookie" onclick="alert(5)" style="position:fixed;background:url(javascript:alert(6))">Safe</p><img src="/image.png" onerror="alert(7)"><form action="https://example.com"><input name="password"></form>';
  assert.equal(sanitizeBlogHtml(dirty), '<p>Safe</p><img src="/image.png">');
});

test('rejects javascript, data, encoded and control-character URLs in both languages', () => {
  for (const url of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'jav&#x09;ascript:alert(1)', '&#106;avascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'vbscript:alert(1)']) {
    assert.equal(sanitizeBlogHtml(`<a href="${url}">Texto / English</a><img src="${url}">`), '<a rel="noopener noreferrer">Texto / English</a><img>');
  }
});

test('handles malformed HTML and raw-text elements without making escaped markup executable', () => {
  const dirty = '<xmp><img src=x onerror=alert(1)></xmp><textarea>&lt;script&gt;alert(2)&lt;/script&gt;</textarea><svg><foreignObject><p onmouseover=alert(3)>Hi</p></foreignObject></svg><p><img src=x onerror=alert(4)><b>ok';
  const safe = sanitizeBlogHtml(dirty);
  assert.doesNotMatch(safe, /<(?:script|svg|textarea|xmp)\b|<img[^>]*onerror=/i);
  assert.match(safe, /<p><img src="x"><b>ok<\/b><\/p>/);
  assert.equal(sanitizeBlogHtml(safe), safe);
});

test('supports empty translations and relative URLs', () => {
  assert.equal(sanitizeBlogHtml(''), '');
  assert.equal(sanitizeBlogHtml('<a href="/blog/post">Artículo</a><img src="/local.png">'), '<a href="/blog/post" rel="noopener noreferrer">Artículo</a><img src="/local.png">');
});
