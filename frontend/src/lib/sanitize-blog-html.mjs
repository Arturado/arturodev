import { fromHtml } from 'hast-util-from-html';
import { sanitize } from 'hast-util-sanitize';
import { toHtml } from 'hast-util-to-html';

// Keep the formatting supported by the rich-text editor. CSS is restricted
// to text alignment; all other attributes and elements require an explicit rule.
/** @type {import('hast-util-sanitize').Schema} */
const schema = {
  tagNames: [
    'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'em', 'i',
    's', 'strike', 'del', 'u', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
    'hr', 'br', 'img', 'a', 'div', 'span', 'table', 'thead', 'tbody', 'tfoot',
    'tr', 'th', 'td',
  ],
  attributes: {
    '*': [['style', /^text-align:\s*(?:left|center|right|justify);?$/]],
    a: ['href', 'title', ['target', '_blank', '_self']],
    img: ['src', 'alt', 'title', 'width', 'height', ['className', 'rounded-xl', 'max-w-full', 'my-4']],
    code: [['className', /^language-[\w-]+$/]],
    ol: ['start'],
    th: ['colSpan', 'rowSpan'],
    td: ['colSpan', 'rowSpan'],
  },
  protocols: { href: ['http', 'https', 'mailto', 'tel'], src: ['http', 'https'] },
  required: { a: { rel: ['noopener', 'noreferrer'] } },
  strip: ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'noscript'],
};

/** @param {string} html */
export function sanitizeBlogHtml(html) {
  return toHtml(sanitize(fromHtml(html, { fragment: true }), schema));
}
