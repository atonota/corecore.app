import type { APIRoute } from 'astro';
import { getModel, absolute, type Route } from '../../lib/site';
import { routeDates } from '../../lib/dates.mjs';
import { plain } from '../../lib/text.mjs';
import { t } from '../../i18n/index.mjs';
import { LOCALES } from '../../data/registry.mjs';
import { PRODUCT_NAME, SITE_URL, SITE_BASE, ATOM_NS } from '../../site.config.mjs';

// One Atom feed per language (/de/feed.xml, /en-gb/feed.xml, /tr/feed.xml, /ru/feed.xml; the Russian one is
// prepared for the coming Russia region): guides, news and the
// platform pages, newest change first. Feed readers and AI news collectors find new and changed pages
// here without crawling the whole site. Every page head links to its language's feed (Base.astro).
export function getStaticPaths() {
  return LOCALES.map((l: { code: string; prefix: string }) => ({ params: { lang: l.prefix }, props: { code: l.code, prefix: l.prefix } }));
}

const FEED_TYPES = ['resource', 'news_item', 'feature'];
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async ({ props }) => {
  const { code, prefix } = props as { code: string; prefix: string };
  const model = await getModel();
  const home = model.get('page:home', code) as Route;
  const entries = model.routes
    .filter((r: Route) => r.locale === code && !r.noindex && FEED_TYPES.includes(r.type))
    .map((r: Route) => ({ r, updated: routeDates(r).modified as string }))
    .sort((a, b) => b.updated.localeCompare(a.updated) || a.r.url.localeCompare(b.r.url));
  const newest = entries[0]?.updated ?? routeDates(home).modified;
  const self = new URL(`${SITE_BASE}${prefix}/feed.xml`, SITE_URL).href;
  const xml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<feed xmlns="${ATOM_NS}" xml:lang="${code}">`,
    `  <title>${esc(t(code, 'feed.title', { product: PRODUCT_NAME }))}</title>`,
    `  <subtitle>${esc(plain(home.tr.summary))}</subtitle>`,
    `  <id>${self}</id>`,
    `  <link rel="self" type="application/atom+xml" href="${self}"/>`,
    `  <link rel="alternate" type="text/html" href="${absolute(home)}"/>`,
    `  <updated>${newest}T00:00:00Z</updated>`,
    `  <author><name>${esc(PRODUCT_NAME)}</name></author>`,
    ...entries.map(({ r, updated }) =>
      [
        '  <entry>',
        `    <title>${esc(plain(r.tr.title))}</title>`,
        `    <link rel="alternate" type="text/html" href="${absolute(r)}"/>`,
        `    <id>${absolute(r)}</id>`,
        `    <updated>${updated}T00:00:00Z</updated>`,
        `    <summary>${esc(plain(r.tr.summary))}</summary>`,
        '  </entry>',
      ].join('\n'),
    ),
    '</feed>',
    '',
  ].join('\n');
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
