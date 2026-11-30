// Small, safe text renderer for content records. Supports a deliberate subset of Markdown:
// paragraphs (blank line), "- " lists, "1. " lists, "### " sub-headings, **bold** and [label](target).
// Everything else is escaped. Placeholders like {{PRODUCT_NAME}} come from src/site.config.mjs.
import { NAMES, URLS } from '../site.config.mjs';

const VALUES = { ...NAMES, ...URLS };

/** Replace {{PLACEHOLDER}} with configured names and addresses. Unknown placeholders fail the build. */
export function fill(text) {
  return String(text ?? '').replace(/\{\{([A-Z_]+)\}\}/g, (_, name) => {
    if (!(name in VALUES)) throw new Error(`Unknown placeholder {{${name}}}`);
    return VALUES[name];
  });
}

export function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Text without markup, for meta descriptions and accessible names. */
export function plain(text) {
  return fill(text)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^(###\s+|-\s+|\d+\.\s+)/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Inline markup. `resolve(target)` turns a link target ("page:trust#kvkk", "product:platform",
 * or an absolute https address after placeholder filling) into an href.
 */
export function renderInline(text, resolve) {
  let html = escapeHtml(fill(text));
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, target) => {
    const href = resolve(target.replace(/&amp;/g, '&'));
    return `<a href="${escapeHtml(href)}">${label}</a>`;
  });
  return html;
}

/** Block markup: paragraphs, lists and sub-headings. */
export function renderRich(text, resolve, { headingLevel = 3 } = {}) {
  if (!text) return '';
  const blocks = String(text).trim().split(/\n\s*\n/);
  return blocks
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.every((l) => l.startsWith('- '))) {
        return `<ul>${lines.map((l) => `<li>${renderInline(l.slice(2), resolve)}</li>`).join('')}</ul>`;
      }
      if (lines.every((l) => /^\d+\.\s/.test(l))) {
        return `<ol>${lines.map((l) => `<li>${renderInline(l.replace(/^\d+\.\s+/, ''), resolve)}</li>`).join('')}</ol>`;
      }
      if (lines.length === 1 && lines[0].startsWith('### ')) {
        return `<h${headingLevel}>${renderInline(lines[0].slice(4), resolve)}</h${headingLevel}>`;
      }
      return `<p>${renderInline(lines.join(' '), resolve)}</p>`;
    })
    .join('');
}
