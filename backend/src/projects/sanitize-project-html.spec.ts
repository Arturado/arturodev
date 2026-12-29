import { sanitizeProjectHtml } from './sanitize-project-html';

describe('project HTML allowlist', () => {
  it('keeps editorial formatting used by the CMS', () => {
    const html =
      '<h2 style="text-align:center">Título</h2><p>Texto <strong>negrita</strong> <em>cursiva</em></p><ul><li>Uno</li></ul><blockquote>Cita</blockquote><pre><code class="language-js">sample</code></pre><img src="https://example.com/a.png" alt="Demo" class="rounded-xl my-4"><a href="https://example.com">Link</a>';
    const safe = sanitizeProjectHtml(html);
    expect(safe).toMatch(/<h2[^>]*text-align/);
    expect(safe).toContain('<strong>negrita</strong>');
    expect(safe).toContain('<ul><li>Uno</li></ul>');
    expect(safe).toContain('https://example.com/a.png');
    expect(safe).toContain('href="https://example.com"');
  });

  it.each([
    '<script>alert(1)</script><p onclick="alert(2)">Texto</p>',
    '<svg onload="alert(1)"><a href="javascript:alert(2)">x</a></svg>',
    '<a href="JaVaScRiPt:alert(1)">bad</a><img src="data:image/svg+xml,<svg onload=alert(2)>" onerror="alert(3)">',
    '<a href="jav&#x09;ascript:alert(1)">bad</a><p style="background:url(javascript:alert(2));text-align:center">safe</p>',
    '<iframe srcdoc="<script>alert(1)</script>"></iframe><object data="x"></object>',
  ])('removes active payloads: %s', (html) => {
    const safe = sanitizeProjectHtml(html);
    expect(safe).not.toMatch(
      /<script|<svg|<iframe|<object|onload|onclick|onerror|javascript:|data:/i,
    );
    expect(sanitizeProjectHtml(safe)).toBe(safe);
  });
});
