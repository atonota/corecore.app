// Small, safe text renderer for content records. Supports a deliberate subset of Markdown:
// paragraphs, "- " and "1. " lists, "### " sub-headings, **bold** and [label](target), read line by line.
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
 * Meta description for search results (at most `max` characters): the summary as plain text,
 * shortened at a sentence end where possible, otherwise at a word with an ellipsis.
 */
export function metaDescription(text, max = 160) {
  const full = plain(text);
  if (full.length <= max) return full;
  const sentences = full.match(/[^.!?]+[.!?]+(\s|$)/g) || [];
  let out = '';
  for (const s of sentences) {
    if ((out + s).trim().length > max) break;
    out += s;
  }
  if (out.trim().length >= 70) return out.trim();
  const cut = full.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:–-]+$/, '')}…`;
}

/**
 * Technical strings (e-mail addresses, domains, cookie names with underscores) are wrapped in
 * <span class="token">, which never hyphenates them: a hyphen inside "info@example.com" or
 * "facebook.com" would change what the reader copies. Product-style names in camel case ("TypeScript")
 * are marked too: a hyphen inside them reads as a typo. Only text outside tags is touched.
 */
const TOKEN = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b[a-z0-9-]+(?:\.[a-z]{2,})+\b|\b\w+_\w+(?:_\w+)*(?:<[A-Z]+>)?|\b[A-Z][a-z]+[A-Z][a-z]+\b/g;
export function markTokens(html) {
  return String(html)
    .split(/(<[^>]+>)/)
    .map((part) => (part.startsWith('<') ? part : part.replace(TOKEN, (m) => `<span class="token">${m}</span>`)))
    .join('');
}

/** Plain text for a table cell or label: placeholders filled, HTML escaped, technical strings marked. */
export function cellHtml(text) {
  return markTokens(escapeHtml(fill(text)));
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
  return markTokens(html);
}

/**
 * Block markup, read line by line: "### " lines are sub-headings, runs of "- " or "1. " lines are lists,
 * other consecutive lines form one paragraph. Blank lines end a paragraph or list.
 */
export function renderRich(text, resolve, { headingLevel = 3, ids = null } = {}) {
  if (!text) return '';
  const out = [];
  let para = [];
  let list = null; // { tag: 'ul' | 'ol', items: [] }
  const flushPara = () => {
    if (para.length) out.push(`<p>${renderInline(para.join(' '), resolve)}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${renderInline(i, resolve)}</li>`).join('')}</${list.tag}>`);
    list = null;
  };
  for (const raw of String(text).split('\n')) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.match(/^[-*]\s+(.*)$/);
    const numbered = line.match(/^\d+\.\s+(.*)$/);
    if (heading) {
      flushPara();
      flushList();
      // ids: a list that collects { id, text } for a table of contents; headings get stable ids.
      const id = ids ? `abschnitt-${ids.length + 1}` : null;
      if (ids) ids.push({ id, text: plain(heading[1]) });
      out.push(`<h${headingLevel}${id ? ` id="${id}"` : ''}>${renderInline(heading[1], resolve)}</h${headingLevel}>`);
    } else if (bullet || numbered) {
      flushPara();
      const tag = bullet ? 'ul' : 'ol';
      if (list && list.tag !== tag) flushList();
      list ??= { tag, items: [] };
      list.items.push((bullet || numbered)[1]);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return out.join('');
}
