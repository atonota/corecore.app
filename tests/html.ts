// Small helpers to read built HTML without a browser (fast structural checks over every page).
import { SITE_URL, SITE_BASE } from '../src/site.config.mjs';

export const absoluteUrl = (url: string) => new URL(`${SITE_BASE}${url}`, SITE_URL).href;

/** Attributes of every tag matching the name, for example links('link'). */
export function tags(html: string, name: string) {
  return [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'gi'))].map((m) => attrs(m[1]));
}

export function attrs(source: string) {
  const out: Record<string, string> = {};
  for (const m of source.matchAll(/([a-zA-Z_:-]+)(?:="([^"]*)")?/g)) out[m[1].toLowerCase()] = decode(m[2] ?? '');
  return out;
}

export function decode(text: string) {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

/** Visible text of an HTML fragment (scripts, styles and tags removed). */
export function textOf(html: string) {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

/** Inner HTML of the first element with the given opening-tag pattern (simple, non-nested use). */
export function section(html: string, open: RegExp, close: string) {
  const m = html.match(open);
  if (!m || m.index === undefined) return '';
  const start = m.index + m[0].length;
  const end = html.indexOf(close, start);
  return html.slice(start, end === -1 ? undefined : end);
}

export const mainOf = (html: string) => section(html, /<main\b[^>]*>/i, '</main>');
