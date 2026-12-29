// Findability framework (owner's order, 25 December 2026): search engines and AI answer engines must
// find, read and understand every page. These checks read the built site (dist) and fail the pipeline
// when one rule breaks. The rules are explained for the owner in SEO-CERCEVESI.md.
import { expect, test } from '@playwright/test';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { PAGES, model, LOCALE_CODES } from './helpers';
import { absoluteUrl, mainOf, textOf } from './html';
import { SITE_URL, SITE_BASE, GITHUB_ORG_URL, SEARCH_INDEXING } from '../src/site.config.mjs';
import { LOCALES } from '../src/data/registry.mjs';
import { routeDates } from '../src/lib/dates.mjs';

const DIST = 'dist';
const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const html = (url: string) => readFileSync(join(DIST, `${url}.html`), 'utf8');
const INDEXABLE = PAGES.filter((p) => !p.noindex);
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const headOf = (doc: string) => doc.slice(doc.indexOf('<head>') + 6, doc.indexOf('</head>'));
const graphOf = (doc: string) => JSON.parse(doc.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? '{}')['@graph'] ?? [];
const ROBOTS_OPEN = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

test('the site build is open to search engines by default', () => {
  expect(SEARCH_INDEXING).toBe(true);
});

test('the head holds only elements that belong there, so no crawler closes it early', () => {
  const allowed = new Set(['title', 'meta', 'link', 'script', 'style', 'base', 'noscript', 'template']);
  const problems: string[] = [];
  for (const file of walk(DIST).filter((f) => f.endsWith('.html'))) {
    const head = headOf(readFileSync(file, 'utf8'))
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/<style[\s\S]*?<\/style>/g, '')
      .replace(/<template[\s\S]*?<\/template>/g, '')
      .replace(/<noscript[\s\S]*?<\/noscript>/g, '');
    for (const m of head.matchAll(/<([a-z][a-z0-9-]*)\b/g)) if (!allowed.has(m[1])) problems.push(`${relative(DIST, file)}: <${m[1]}> in head`);
  }
  expect(problems).toEqual([]);
});

test('indexable pages say index and follow with full snippets; system pages say noindex, follow', () => {
  const problems: string[] = [];
  for (const p of PAGES) {
    const doc = html(p.url);
    const expected = p.noindex ? 'noindex, follow' : ROBOTS_OPEN;
    for (const name of ['robots', 'googlebot']) {
      const value = doc.match(new RegExp(`<meta name="${name}" content="([^"]+)">`))?.[1];
      if (value !== expected) problems.push(`${p.url}: ${name} "${value}"`);
    }
  }
  for (const file of ['404.html', 'index.html']) {
    if (!/<meta name="robots" content="noindex, follow">/.test(readFileSync(join(DIST, file), 'utf8'))) problems.push(`${file}: not noindex, follow`);
  }
  expect(INDEXABLE.length).toBeGreaterThan(150);
  expect(problems).toEqual([]);
});

test('canonical, og:url and the JSON-LD page address are one and the same', () => {
  const problems: string[] = [];
  for (const p of INDEXABLE) {
    const doc = html(p.url);
    const expected = absoluteUrl(p.url);
    const canonical = attr(doc.match(/<link rel="canonical"[^>]*>/)?.[0] ?? '', 'href');
    const og = attr(doc.match(/<meta property="og:url"[^>]*>/)?.[0] ?? '', 'content');
    if (canonical !== expected) problems.push(`${p.url}: canonical ${canonical}`);
    if (og !== expected) problems.push(`${p.url}: og:url ${og}`);
    const page = graphOf(doc).find((n: any) => n['@id'] === `${expected}#webpage`);
    if (!page) problems.push(`${p.url}: no WebPage node with the canonical address`);
    else if (page.inLanguage !== p.locale) problems.push(`${p.url}: WebPage inLanguage ${page.inLanguage}`);
  }
  expect(problems).toEqual([]);
});

test('one organisation entity everywhere, linked to its public profiles', () => {
  const ids = new Set<string>();
  for (const p of INDEXABLE) {
    const org = graphOf(html(p.url)).find((n: any) => n['@type'] === 'Organization');
    ids.add(`${org?.['@id']} ${(org?.sameAs ?? []).join(',')}`);
  }
  expect([...ids]).toEqual([`${absoluteUrl('')}#organization ${GITHUB_ORG_URL},https://www.linkedin.com/company/atonota/,https://www.youtube.com/@atonota`]);
});

test('titles and meta descriptions are unique within each language; descriptions are 70 to 160 characters', () => {
  const problems: string[] = [];
  for (const code of LOCALE_CODES) {
    const titles = new Map<string, string>();
    const descriptions = new Map<string, string>();
    for (const p of INDEXABLE.filter((x) => x.locale === code)) {
      const doc = html(p.url);
      const title = doc.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
      const d = doc.match(/<meta name="description" content="([^"]*)">/)?.[1] ?? '';
      if (d.length < 70 || d.length > 160) problems.push(`${p.url}: description is ${d.length} characters`);
      if (descriptions.has(d)) problems.push(`${p.url}: same description as ${descriptions.get(d)}`);
      if (titles.has(title)) problems.push(`${p.url}: same title as ${titles.get(title)}`);
      descriptions.set(d, p.url);
      titles.set(title, p.url);
    }
  }
  expect(problems).toEqual([]);
});

test('no tags that search engines ignore: keywords, rel next and prev', () => {
  for (const file of walk(DIST).filter((f) => f.endsWith('.html'))) {
    expect(headOf(readFileSync(file, 'utf8')), relative(DIST, file)).not.toMatch(/<meta name="keywords"|rel="(next|prev)"/);
  }
});

test('hreflang links are reciprocal: every language version names all the others and itself', () => {
  const problems: string[] = [];
  const links = (doc: string) => [...doc.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]);
  for (const p of INDEXABLE) {
    const own = links(html(p.url));
    const self = own.find(([l]) => l === p.locale);
    if (!self || self[1] !== absoluteUrl(p.url)) problems.push(`${p.url}: no self hreflang`);
    for (const [lang, href] of own) {
      if (lang === 'x-default') continue;
      const other = INDEXABLE.find((x) => absoluteUrl(x.url) === href);
      if (!other) {
        problems.push(`${p.url}: hreflang ${lang} points to an unknown page`);
        continue;
      }
      if (!links(html(other.url)).some(([, h]) => h === absoluteUrl(p.url))) problems.push(`${p.url}: ${other.url} does not link back`);
    }
  }
  expect(problems).toEqual([]);
});

test('no orphan pages: every indexable page is linked from another page with a real <a href>', () => {
  const linked = new Set<string>();
  for (const p of INDEXABLE) {
    const body = html(p.url).split('<body')[1] ?? '';
    for (const m of body.matchAll(/<a\b[^>]*\shref="([^"#?]+)[^"]*"/g)) if (m[1] !== `${SITE_BASE}${p.url}`) linked.add(m[1]);
  }
  const orphans = INDEXABLE.filter((p) => p.id !== 'home' && !linked.has(`${SITE_BASE}${p.url}`)).map((p) => p.url);
  expect(orphans).toEqual([]);
});

test('the platform section: a listing page, one page per capability, each linked from at least three pages', () => {
  const features = INDEXABLE.filter((p) => p.type === 'feature');
  expect(features.length).toBeGreaterThanOrEqual(3 * 8);
  for (const f of features) {
    const listing = INDEXABLE.find((p) => p.id === 'platform' && p.locale === f.locale)!;
    expect(listing, `${f.locale} platform page`).toBeTruthy();
    const target = `href="${SITE_BASE}${f.url}"`;
    expect(html(listing.url), `${f.url} on the platform page`).toContain(target);
    const from = INDEXABLE.filter((p) => p.url !== f.url && html(p.url).split('<body')[1].includes(target));
    expect(from.length, `${f.url}: linked from ${from.length} pages`).toBeGreaterThanOrEqual(3);
  }
  // The header menu leads to the platform page in every language.
  for (const code of LOCALE_CODES) {
    const listing = model.get('page:platform', code);
    const home = html(model.get('page:home', code).url);
    expect(home.match(/<header[\s\S]*?<\/header>/)?.[0], code).toContain(`href="${SITE_BASE}${listing.url}"`);
  }
});

test('one h1 per page and no skipped heading levels inside the main content', () => {
  const problems: string[] = [];
  for (const p of INDEXABLE) {
    const levels = [...mainOf(html(p.url)).matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    const h1 = levels.filter((l) => l === 1).length;
    if (h1 !== 1) problems.push(`${p.url}: ${h1} h1`);
    for (let i = 1; i < levels.length; i++) if (levels[i] > levels[i - 1] + 1) problems.push(`${p.url}: h${levels[i - 1]} then h${levels[i]}`);
  }
  expect(problems).toEqual([]);
});

test('every page stays far below the crawler size limit (200 KB of HTML)', () => {
  for (const p of INDEXABLE) expect(statSync(join(DIST, `${p.url}.html`)).size, p.url).toBeLessThan(200 * 1024);
});

test('consent banner and footer notes are kept out of snippets and AI answers (data-nosnippet)', () => {
  for (const code of LOCALE_CODES) {
    const doc = html(model.get('page:home', code).url);
    for (const marker of ['class="consent"', 'class="footer-notes"', 'class="footer-bottom"']) {
      const tag = doc.match(new RegExp(`<[a-z]+[^>]*${marker}[^>]*>`))?.[0] ?? '';
      expect(tag, `${code} ${marker}`).toContain('data-nosnippet');
    }
  }
});

test('each language has an Atom feed of guides, news and platform pages, announced in every head', () => {
  for (const { code, prefix } of LOCALES) {
    const file = join(DIST, prefix, 'feed.xml');
    expect(existsSync(file), file).toBe(true);
    const xml = readFileSync(file, 'utf8');
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="utf-8"\?>\s*<feed xmlns="http:\/\/www.w3.org\/2005\/Atom" xml:lang="/);
    const entries = [...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map((m) => m[0]);
    const expected = INDEXABLE.filter((p) => p.locale === code && ['resource', 'news_item', 'feature'].includes(p.type));
    expect(entries.length, code).toBe(expected.length);
    for (const e of entries) expect(e).toMatch(/<id>https:[^<]+<\/id>[\s\S]*<updated>\d{4}-\d{2}-\d{2}T00:00:00Z<\/updated>/);
    const feed = `<link rel="alternate" type="application/atom+xml" href="${absoluteUrl(`${prefix}/feed.xml`)}"`;
    for (const p of INDEXABLE.filter((x) => x.locale === code)) expect(html(p.url), p.url).toContain(feed);
  }
});

test('llms.txt leads with the platform, lists every page and states the real product status', () => {
  const txt = readFileSync(join(DIST, 'llms.txt'), 'utf8');
  for (const p of INDEXABLE) expect(txt).toContain(`(${absoluteUrl(p.url)})`);
  expect(txt).not.toMatch(/sample content|not available yet|MIT-licensed\./i);
  expect(txt).toContain('AGPL-3.0');
  expect(txt).toMatch(/not installed yet/);
  const platform = absoluteUrl(model.get('page:platform', 'en-GB').url);
  expect(txt.indexOf(platform)).toBeLessThan(txt.indexOf(absoluteUrl(model.get('page:company', 'en-GB').url)));
});

test('dates match: visible update date, JSON-LD dateModified, DCTERMS.modified and sitemap lastmod', () => {
  const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  const problems: string[] = [];
  for (const p of INDEXABLE) {
    const doc = html(p.url);
    const route = model.get(p.key, p.locale);
    const { modified } = routeDates(route);
    const dc = attr(doc.match(/<meta name="DCTERMS\.modified"[^>]*>/)?.[0] ?? '', 'content');
    const page = graphOf(doc).find((n: any) => n['@id']?.endsWith('#webpage'));
    const lastmod = sitemap.match(new RegExp(`<loc>${absoluteUrl(p.url).replace(/[.?]/g, '\\$&')}</loc>\\s*<lastmod>([^<]+)</lastmod>`))?.[1];
    if (dc !== modified) problems.push(`${p.url}: DC ${dc} vs ${modified}`);
    if (page?.dateModified !== modified) problems.push(`${p.url}: JSON-LD ${page?.dateModified} vs ${modified}`);
    if (lastmod !== modified) problems.push(`${p.url}: sitemap ${lastmod} vs ${modified}`);
    if (['resource', 'news_item', 'customer_story', 'feature'].includes(p.type)) {
      const visible = doc.match(/<p class="notice-row byline">[\s\S]*?<\/p>/)?.[0] ?? '';
      if (!visible.includes(`datetime="${modified}"`)) problems.push(`${p.url}: visible date is not ${modified}`);
    }
  }
  expect(problems).toEqual([]);
});

test('FAQ structured data only where the questions are visible on the page', () => {
  const problems: string[] = [];
  for (const p of INDEXABLE) {
    const doc = html(p.url);
    const faq = graphOf(doc).find((n: any) => n['@type'] === 'FAQPage');
    const visible = mainOf(doc).match(/<details\b[\s\S]*?<\/details>/g) ?? [];
    if (faq) {
      for (const q of faq.mainEntity) if (!textOf(mainOf(doc)).includes(q.name)) problems.push(`${p.url}: "${q.name}" is not visible`);
      if (visible.length < faq.mainEntity.length) problems.push(`${p.url}: ${faq.mainEntity.length} questions in data, ${visible.length} on the page`);
    }
  }
  expect(problems).toEqual([]);
});

// Records still flagged demo (legal drafts with placeholder company data, waiting for the owner) may show
// the "(Demo)" marker on invented names; every other page must be real.
test('no published page shows the old demo or "not available" statements', () => {
  const stale =
    /\(Demo\)|noch nicht verfügbar\.|is not available yet|henüz kullanıma hazır değil|Pilotunternehmen|pilot companies|pilot şirket|Finnland|Finland|Finlandiya|unter der MIT-Lizenz\. Anforderungen/i;
  const real = INDEXABLE.filter((p) => !model.get(p.key, p.locale).record.demo);
  // CRM and Webshop are planned, and the site says so (owner's decision, 28 December 2026). The sentence before must
  // name one of the two.
  const planned = /CRM und Webshop sind geplant und noch nicht verfügbar\.|(?<=\b(?:CRM|Webshop)\b[^.]*\.\s*)(?:Die Anwendung ist|Beide Anwendungen sind) noch nicht verfügbar\./g;
  const words = (p: (typeof real)[number]) => textOf(html(p.url).split('<body')[1] ?? '').replace(planned, '');
  const hits = real.filter((p) => stale.test(words(p))).map((p) => `${p.url}: ${words(p).match(stale)?.[0]}`);
  expect(hits).toEqual([]);
});

// Target markets (26 December 2026): the USA, Canada and Australia read English, Switzerland and
// Austria German. A language-only hreflang ("en", "de", "tr") next to the regional one lets search
// engines serve the right version there too.
test('every language version also carries a language-only hreflang to the same address', () => {
  const problems: string[] = [];
  for (const p of INDEXABLE) {
    const links = [...html(p.url).matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]);
    for (const [lang, href] of links.filter(([l]) => /^[a-z]{2}-[A-Z]{2}$/.test(l))) {
      if (!links.some(([l, h]) => l === lang.slice(0, 2) && h === href)) problems.push(`${p.url}: no hreflang ${lang.slice(0, 2)} for ${href}`);
    }
  }
  expect(problems).toEqual([]);
});
