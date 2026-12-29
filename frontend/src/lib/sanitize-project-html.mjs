import { sanitizeBlogHtml } from './sanitize-blog-html.mjs';

// Reuse the editorial allowlist for project HTML, including legacy records.
export const sanitizeProjectHtml = sanitizeBlogHtml;
