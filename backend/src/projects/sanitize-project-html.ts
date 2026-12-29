import { FilterXSS, safeAttrValue } from 'xss';

const tags = [
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  's',
  'strike',
  'del',
  'u',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'hr',
  'br',
  'img',
  'a',
  'div',
  'span',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
];

const whiteList: Record<string, string[]> = Object.fromEntries(
  tags.map((tag) => [tag, []]),
);
for (const tag of ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'span']) {
  whiteList[tag] = ['style'];
}
whiteList.a = ['href', 'title'];
whiteList.img = ['src', 'alt', 'title', 'width', 'height', 'class'];
whiteList.code = ['class'];
whiteList.ol = ['start'];
whiteList.th = ['colspan', 'rowspan'];
whiteList.td = ['colspan', 'rowspan'];

const filter = new FilterXSS({
  whiteList,
  stripIgnoreTag: true,
  stripIgnoreTagBody: [
    'script',
    'style',
    'iframe',
    'object',
    'embed',
    'svg',
    'math',
    'template',
    'textarea',
    'noscript',
  ],
  stripBlankChar: true,
  css: { whiteList: { 'text-align': /^(?:left|center|right|justify)$/ } },
  safeAttrValue(tag, name, value, cssFilter) {
    const safe = safeAttrValue(tag, name, value, cssFilter);
    if (name === 'href' || name === 'src') {
      const relative = /^\/(?!\/|\\)/.test(safe) && !safe.includes('\\');
      const external = /^https?:\/\//i.test(safe);
      const contact = name === 'href' && /^(?:mailto:|tel:)/i.test(safe);
      const fragment = name === 'href' && /^#[a-zA-Z][\w-]*$/.test(safe);
      if (!relative && !external && !contact && !fragment) return '';
    }
    if (name === 'class') {
      if (tag === 'code' && /^language-[\w-]+$/.test(safe)) return safe;
      if (tag === 'img')
        return safe
          .split(/\s+/)
          .filter((part) => ['rounded-xl', 'max-w-full', 'my-4'].includes(part))
          .join(' ');
      return '';
    }
    return safe;
  },
});

export function sanitizeProjectHtml(html: string): string {
  return filter.process(html);
}
