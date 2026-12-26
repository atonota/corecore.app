import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import { PAGES, model, LOCALE_CODES } from './helpers';
import { tags, absoluteUrl, decode } from './html';
import { SITE_URL, SITE_BASE, COMPANY, PRODUCT_NAME } from '../src/site.config.mjs';
import { BRAND_COLORS } from '../src/data/brand-colors.mjs';
import { LOCALES } from '../src/data/registry.mjs';

// Search and social metadata (YAYIN.md phase B): basic meta, Open Graph and X, schema.org JSON-LD,
// Dublin Core, link attributes, web app manifest, llms.txt and the sitemap's lastmod.
const indexable = PAGES.filter((p) => !p.noindex);
const fileOf = (url: string) => `dist/${url}.html`;
const html = (url: string) => readFileSync(fileOf(url), 'utf8');
const meta = (source: string, key: 'name' | 'property', value: string) => tags(source, 'meta').filter((m) => m[key] === value).map((m) => m.content);
const one = (source: string, key: 'name' | 'property', value: string) => {
  const found = meta(source, key, value);
  expect(found, value).toHaveLength(1);
  return found[0];
};
const localFile = (url: string) => {
  const u = new URL(url);
  expect(u.origin, url).toBe(new URL(SITE_URL).origin);
  return `dist/${decodeURIComponent(u.pathname).slice(SITE_BASE.length)}`;
};
const jsonLd = (source: string) => [...source.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('brand colours for meta and icons match the design tokens', () => {
  const tokens = readFileSync('src/styles/tokens.css', 'utf8');
  const value = (name: string, dark: boolean) => {
    const blocks = tokens.split(/@media \(prefers-color-scheme: dark\)/);
    const block = dark ? blocks[1] : blocks[0];
    return block.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))![1].toLowerCase();
  };
  const set = (dark: boolean) => ({ bg: value('c-bg', dark), ink: value('c-ink', dark), accent: value('c-accent', dark), primary: value('c-primary', dark) });
  expect(BRAND_COLORS.light).toEqual(set(false));
  expect(BRAND_COLORS.dark).toEqual(set(true));
});

test('round 4 colour: turquoise-green primary near #1DB992 with AA-safe shades in both themes', () => {
  const tokens = readFileSync('src/styles/tokens.css', 'utf8');
  const blocks = tokens.split(/@media \(prefers-color-scheme: dark\)/);
  const get = (name: string, dark: boolean) => (dark ? blocks[1] : blocks[0]).match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))![1];
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  expect(get('c-primary', false).toLowerCase()).toBe('#1db992');
  for (const dark of [false, true]) {
    const g = (n: string) => get(n, dark);
    // Text on the primary fill, links on every surface, the focus bar against the page.
    for (const fill of ['c-primary', 'c-primary-hover', 'c-primary-press']) expect(ratio(g(fill), g('c-on-primary')), `${dark} ${fill}`).toBeGreaterThanOrEqual(4.5);
    for (const surface of ['c-bg', 'c-surface', 'c-surface-2', 'c-accent-soft']) expect(ratio(g('c-accent'), g(surface)), `${dark} accent on ${surface}`).toBeGreaterThanOrEqual(4.5);
    expect(ratio(g('c-focus'), g('c-bg'))).toBeGreaterThanOrEqual(3);
    // Inverse theme (consent banner, bands): text and links on the inverse ground.
    expect(ratio(g('c-inverse-ink'), g('c-inverse-bg'))).toBeGreaterThanOrEqual(7);
    expect(ratio(g('c-inverse-ink-2'), g('c-inverse-bg'))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(g('c-inverse-accent'), g('c-inverse-bg'))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(g('c-inverse-focus'), g('c-inverse-bg'))).toBeGreaterThanOrEqual(3);
  }
});

test('basic meta: unique title and description, theme colours, icons and manifest on every page', async () => {
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  for (const p of PAGES) {
    const page = html(p.url);
    const title = decode(page.match(/<title>([^<]+)<\/title>/)![1]);
    const description = one(page, 'name', 'description');
    // Unique within each language; the same word may name a page in two languages ("Sitemap").
    expect(titles.get(`${p.locale} ${title}`), `duplicate title ${title}`).toBeUndefined();
    expect(descriptions.get(`${p.locale} ${description}`), `duplicate description on ${p.url}`).toBeUndefined();
    titles.set(`${p.locale} ${title}`, p.url);
    descriptions.set(`${p.locale} ${description}`, p.url);
    // Bing and Google show about 70 to 160 characters.
    expect(description.length, p.url).toBeGreaterThanOrEqual(70);
    expect(description.length, p.url).toBeLessThanOrEqual(160);
    expect(meta(page, 'name', 'theme-color'), p.url).toEqual([BRAND_COLORS.light.bg, BRAND_COLORS.dark.bg]);
    const links = tags(page, 'link');
    for (const rel of ['icon', 'apple-touch-icon', 'manifest']) expect(links.some((l) => l.rel === rel), `${p.url} ${rel}`).toBe(true);
    for (const l of links.filter((x) => ['icon', 'apple-touch-icon', 'manifest'].includes(x.rel))) expect(existsSync(`dist/${l.href.slice(SITE_BASE.length)}`), l.href).toBe(true);
  }
  const manifest = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
  expect(manifest.name).toBe(PRODUCT_NAME);
  expect(manifest.start_url).toBe(`${SITE_BASE}de`);
  expect(manifest.theme_color).toBe(BRAND_COLORS.light.bg);
  for (const icon of manifest.icons) expect(existsSync(`dist/${icon.src.slice(SITE_BASE.length)}`), icon.src).toBe(true);
  for (const size of [192, 512]) {
    const icon = manifest.icons.find((i: any) => i.sizes === `${size}x${size}` && !i.purpose);
    const info = await sharp(`dist/${icon.src.slice(SITE_BASE.length)}`).metadata();
    expect([info.width, info.height]).toEqual([size, size]);
  }
});

test('Open Graph and X cards on every page; every social image exists at 1200x630', async () => {
  const checked = new Map<string, boolean>();
  for (const p of PAGES) {
    const page = html(p.url);
    const record = model.get(p.key, p.locale).record;
    expect(one(page, 'property', 'og:type'), p.url).toBe(['resource', 'news_item', 'customer_story', 'feature'].includes(p.type) ? 'article' : 'website');
    expect(one(page, 'property', 'og:title'), p.url).toBe(decode(page.match(/<title>([^<]+)<\/title>/)![1]));
    expect(one(page, 'property', 'og:description'), p.url).toBe(one(page, 'name', 'description'));
    expect(one(page, 'property', 'og:site_name'), p.url).toBe(PRODUCT_NAME);
    expect(one(page, 'property', 'og:locale'), p.url).toBe(p.locale.replace('-', '_'));
    const others = model.alternates(p.key).filter((a: any) => a.route && a.locale !== p.locale).map((a: any) => a.locale.replace('-', '_'));
    expect(meta(page, 'property', 'og:locale:alternate'), p.url).toEqual(others);
    if (!p.noindex) expect(one(page, 'property', 'og:url'), p.url).toBe(absoluteUrl(p.url));
    const image = one(page, 'property', 'og:image');
    expect(one(page, 'property', 'og:image:width')).toBe('1200');
    expect(one(page, 'property', 'og:image:height')).toBe('630');
    expect(one(page, 'property', 'og:image:alt').length, p.url).toBeGreaterThan(10);
    if (record.image) expect(image, p.url).toMatch(new RegExp(`/_astro/${record.image}-[\\w-]+\\.jpg$`));
    else expect(image, p.url).toBe(`${SITE_URL}${SITE_BASE}og-default.png`);
    expect(one(page, 'name', 'twitter:card')).toBe('summary_large_image');
    expect(one(page, 'name', 'twitter:image')).toBe(image);
    expect(one(page, 'name', 'twitter:image:alt')).toBe(one(page, 'property', 'og:image:alt'));
    if (!checked.has(image)) {
      const info = await sharp(localFile(image)).metadata();
      expect([info.width, info.height], image).toEqual([1200, 630]);
      checked.set(image, true);
    }
  }
});

test('Dublin Core on every page', () => {
  for (const p of PAGES) {
    const page = html(p.url);
    const links = tags(page, 'link');
    expect(links.find((l) => l.rel === 'schema.DC')?.href).toBe('http://purl.org/dc/elements/1.1/');
    expect(links.find((l) => l.rel === 'schema.DCTERMS')?.href).toBe('http://purl.org/dc/terms/');
    for (const field of ['title', 'description', 'creator', 'publisher', 'subject', 'date', 'type', 'format', 'language', 'rights']) {
      expect(one(page, 'name', `DC.${field}`).trim().length, `${p.url} DC.${field}`).toBeGreaterThan(0);
    }
    expect(one(page, 'name', 'DC.language')).toBe(p.locale);
    // Placeholder company data (COMPANY.demo) never reaches machine-readable data; the product name stands in.
    expect(one(page, 'name', 'DC.creator')).toBe(COMPANY.demo ? PRODUCT_NAME : COMPANY.legal_company_name || PRODUCT_NAME);
    expect(one(page, 'name', 'DC.date')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(one(page, 'name', 'DC.identifier')).toBe(absoluteUrl(p.url));
    const record = model.get(p.key, p.locale).record;
    const own = record.date ?? record.written;
    if (own) expect(one(page, 'name', 'DC.date'), p.url).toBe(own);
    expect(one(page, 'name', 'DCTERMS.modified') >= one(page, 'name', 'DC.date'), p.url).toBe(true);
  }
});

test('schema.org JSON-LD: parses, carries the required properties per type, no invented ratings', () => {
  const required: Record<string, string[]> = {
    Organization: ['name', 'url', 'logo'],
    WebSite: ['url', 'name', 'inLanguage', 'publisher'],
    BreadcrumbList: ['itemListElement'],
    SoftwareApplication: ['name', 'description', 'url', 'applicationCategory', 'operatingSystem'],
    Service: ['name', 'description', 'url', 'provider'],
    Article: ['headline', 'description', 'url', 'image', 'author', 'publisher'],
    NewsArticle: ['headline', 'description', 'url', 'image', 'author', 'publisher', 'datePublished'],
    TechArticle: ['headline', 'description', 'url', 'image', 'author', 'publisher', 'datePublished', 'dateModified'],
    JobPosting: ['title', 'description', 'datePosted', 'hiringOrganization', 'jobLocation'],
  };
  const pageTypes = ['WebPage', 'FAQPage', 'ContactPage', 'AboutPage'];
  for (const p of PAGES) {
    const page = html(p.url);
    const blocks = jsonLd(page);
    if (p.noindex) {
      expect(blocks, p.url).toEqual([]);
      continue;
    }
    expect(blocks, p.url).toHaveLength(1);
    expect(blocks[0]['@context']).toBe('https://schema.org');
    const graph: any[] = blocks[0]['@graph'];
    const byType = (type: string) => graph.filter((n) => n['@type'] === type);
    for (const [type, props] of Object.entries(required)) for (const n of byType(type)) for (const prop of props) expect(n[prop], `${p.url} ${type}.${prop}`).toBeTruthy();
    // Offers appear only where a price is shown (tests/answer-engine.spec.ts); never ratings or reviews.
    expect(JSON.stringify(blocks)).not.toMatch(/AggregateRating|"Review"|"Rating"/);
    expect(byType('Organization')).toHaveLength(1);
    expect(byType('WebSite')).toHaveLength(1);
    const webpage = graph.find((n) => pageTypes.includes(n['@type']));
    expect(webpage?.url, p.url).toBe(absoluteUrl(p.url));
    expect(webpage?.inLanguage).toBe(p.locale);
    const record = model.get(p.key, p.locale).record;
    const tr = record.translations[p.locale];
    const hasFaq = (tr.sections || []).some((s: any) => s.layout === 'faq');
    const expectedPage = hasFaq ? 'FAQPage' : p.id === 'contact' && p.type === 'page' ? 'ContactPage' : p.id === 'company' && p.type === 'page' ? 'AboutPage' : 'WebPage';
    expect(webpage['@type'], p.url).toBe(expectedPage);
    if (hasFaq) {
      const count = (tr.sections || []).filter((s: any) => s.layout === 'faq').reduce((n: number, s: any) => n + s.items.length, 0);
      expect(webpage.mainEntity, p.url).toHaveLength(count);
      for (const q of webpage.mainEntity) expect(q.acceptedAnswer.text.length).toBeGreaterThan(10);
    }
    const crumbs = byType('BreadcrumbList')[0].itemListElement;
    const trail = model.trail(model.get(p.key, p.locale));
    expect(crumbs.map((c: any) => c.item), p.url).toEqual(trail.map((r: any) => absoluteUrl(r.url)));
    expect(crumbs.map((c: any) => c.position)).toEqual(trail.map((_: unknown, i: number) => i + 1));
    const specific: Record<string, string> = { product: 'SoftwareApplication', service: 'Service', resource: 'Article', customer_story: 'Article', news_item: 'NewsArticle', feature: 'TechArticle', job: 'JobPosting' };
    // Demo roles carry no JobPosting markup (owner's rule, IS-ILANI-ADLARI.md); real roles carry exactly one.
    const demoJob = p.type === 'job' && model.get(p.key, p.locale).record.demo;
    if (specific[p.type]) expect(byType(specific[p.type]), p.url).toHaveLength(demoJob ? 0 : 1);
    if (p.type === 'job' && !demoJob) expect(byType('JobPosting')[0].jobLocation.address.addressLocality, p.url).toBe(tr.location);
  }
});

test('link attributes: links that open a new tab carry noopener noreferrer; no ugc or sponsored links today', () => {
  for (const p of PAGES) {
    for (const a of tags(html(p.url), 'a')) {
      if (a.target === '_blank') expect(a.rel?.split(/\s+/), `${p.url} ${a.href}`).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
      if (a.href?.startsWith(SITE_BASE)) expect(a.rel ?? '', `${p.url} ${a.href}`).not.toMatch(/nofollow|ugc|sponsored/);
    }
  }
});

test('llms.txt lists every published page; llms-full.txt carries the text of each; the sitemap has lastmod', () => {
  const llms = readFileSync('dist/llms.txt', 'utf8');
  const full = readFileSync('dist/llms-full.txt', 'utf8');
  expect(llms).toMatch(/^# /);
  for (const l of LOCALE_CODES) expect(llms).toContain('## ');
  for (const p of indexable) {
    expect(llms, p.url).toContain(`](${absoluteUrl(p.url)}):`);
    expect(full, p.url).toContain(`URL: ${absoluteUrl(p.url)}\n`);
  }
  for (const p of PAGES.filter((x) => x.noindex)) expect(llms, p.url).not.toContain(absoluteUrl(p.url));
  const xml = readFileSync('dist/sitemap.xml', 'utf8');
  // The bulunabilirlik package writes one element per line; the order inside each entry is fixed.
  const entries = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>((?:\s*<xhtml:link [^>]+\/>)+)(?:\s*<image:image><image:loc>([^<]+)<\/image:loc><\/image:image>)?\s*<\/url>/g)];
  expect(entries).toHaveLength(indexable.length);
  for (const [, loc, , , image] of entries) {
    const p = indexable.find((x) => absoluteUrl(x.url) === loc)!;
    const record = model.get(p.key, p.locale).record;
    if (record.image) expect(image, loc).toMatch(new RegExp(`/_astro/${record.image}-[\\w-]+\\.jpg$`));
    else expect(image, loc).toBeUndefined();
  }
});

test('IndexNow: key file at the root; the deploy job announces addresses only while indexing is on', async () => {
  const { INDEXNOW_KEY, SEARCH_INDEXING } = await import('../src/site.config.mjs');
  expect(INDEXNOW_KEY).toMatch(/^[0-9a-f]{32}$/);
  // The bulunabilirlik package writes the key file; the site keeps no copy of its own.
  expect(readFileSync(`dist/${INDEXNOW_KEY}.txt`, 'utf8')).toBe(INDEXNOW_KEY);
  expect(existsSync(`public/${INDEXNOW_KEY}.txt`)).toBe(false);
  const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
  expect(workflow).toMatch(/indexnow:\n\s+name: Notify IndexNow\n\s+needs: deploy/);
  expect(workflow).toContain('npx bulunabilirlik indexnow');
  expect(workflow).toContain('fetch-depth: 0');
  // Open since 25 December 2026; with the switch off the package sends nothing (checked without network).
  expect(SEARCH_INDEXING).toBe(true);
  const { spawnSync } = await import('node:child_process');
  const run = spawnSync(process.execPath, ['node_modules/.bin/bulunabilirlik', 'indexnow', '--config', 'bulunabilirlik.config.mjs'], { encoding: 'utf8', env: { ...process.env, SEARCH_INDEXING: 'false' } });
  expect(run.status).toBe(0);
  expect(run.stdout).toContain('IndexNow skipped');
});

test('answer-first content: every product page opens with a short "what is it" section', () => {
  for (const p of PAGES.filter((x) => x.type === 'product')) {
    const page = html(p.url);
    const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
    const first = main.match(/<section[^>]*id="([^"]+)"/);
    expect(first?.[1], p.url).toBe('was-ist');
  }
});

test('articles show publication date, change date and author, the same as in the structured data', () => {
  for (const p of PAGES.filter((x) => ['resource', 'news_item', 'customer_story', 'feature'].includes(x.type))) {
    const page = html(p.url);
    const byline = page.match(/<p class="notice-row byline">([\s\S]*?)<\/p>/);
    expect(byline, p.url).not.toBeNull();
    const times = [...byline![1].matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">/g)].map((m) => m[1]);
    const article = jsonLd(page)[0]['@graph'].find((n: any) => ['Article', 'NewsArticle', 'TechArticle'].includes(n['@type']));
    expect(times[0], p.url).toBe(article.datePublished);
    expect(times.at(-1), p.url).toBe(article.dateModified);
    const record = model.get(p.key, p.locale).record;
    if (record.date) expect(article.datePublished, p.url).toBe(record.date);
    expect(byline![1], p.url).toContain(PRODUCT_NAME);
  }
});

test('sitemap: built from the real output, with hreflang alternates; sitemap.txt lists the same pages', () => {
  const xml = readFileSync('dist/sitemap.xml', 'utf8');
  const txt = readFileSync('dist/sitemap.txt', 'utf8').trim().split('\n');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(txt).toEqual(locs);
  expect(locs.sort()).toEqual(indexable.map((p) => absoluteUrl(p.url)).sort());
  for (const block of xml.match(/<url>[\s\S]*?<\/url>/g)!) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)![1];
    const p = indexable.find((x) => absoluteUrl(x.url) === loc)!;
    const alternates = Object.fromEntries([...block.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map((m) => [m[1], m[2]]));
    const fromPage = Object.fromEntries(tags(html(p.url), 'link').filter((l) => l.rel === 'alternate' && l.hreflang).map((l) => [l.hreflang, l.href]));
    expect(alternates, loc).toEqual(fromPage);
  }
});

test('the findability check finds no sitemap, canonical, hreflang, JSON-LD, content, consent, crawler or llms problem', async () => {
  // The bulunabilirlik package lists only complete, self-canonical pages that are not redirects; its own
  // tests cover that rule. Here its check runs on this build. The training-reservation check is left out
  // (other pull requests remove the old training wording).
  const { check, CHECKS } = await import('bulunabilirlik');
  const { default: findability } = await import('../bulunabilirlik.config.mjs');
  const result = check('dist', findability, { only: CHECKS.filter((c: string) => c !== 'training-reservation') });
  expect(result.failures).toEqual([]);
  expect(result.pages).toBe(indexable.length);
});

test('machine files: security.txt, no TDM reservation, ai.txt allows training, humans.txt; no page reserves TDM or says noai', () => {
  const security = readFileSync('dist/.well-known/security.txt', 'utf8');
  expect(security).toMatch(/^Contact: https:\/\/github\.com\/atonota\/corecore\/security\/advisories\/new$/m);
  expect(security).toMatch(/^Contact: https:\/\/github\.com\/atonota\/idpass\/security\/advisories\/new$/m);
  const expires = new Date(security.match(/^Expires: (.+)$/m)![1]);
  expect(expires.getTime()).toBeGreaterThan(Date.now());
  expect(security).toContain(`Canonical: ${SITE_URL}${SITE_BASE}.well-known/security.txt`);
  // Owner decision, 26 December 2026: text and data mining rights are not reserved.
  expect(JSON.parse(readFileSync('dist/.well-known/tdmrep.json', 'utf8'))).toEqual([{ location: '/*', 'tdm-reservation': 0 }]);
  const ai = readFileSync('dist/ai.txt', 'utf8');
  expect(ai).toMatch(/^User-Agent: \*\nAllow: \/$/m);
  expect(ai).not.toMatch(/^Disallow:/m);
  expect(ai).not.toMatch(/may not|must not|reservation/i);
  // The permission covers only what the company owns; third-party photos keep their own licence.
  expect(ai).toMatch(/third-party photos[^\n]*keep their own licen[cs]e/i);
  const llms = readFileSync('dist/llms.txt', 'utf8');
  expect(llms).not.toMatch(/may not be used to train|must not be used to train/i);
  expect(llms).toMatch(/third-party photos[^\n]*keep their own licen[cs]e/i);
  const humans = readFileSync('dist/humans.txt', 'utf8');
  for (const part of ['/* TEAM */', '/* THANKS */', '/* SITE */', 'GORSEL-KAYNAKLARI.md', 'WCAG 2.2 AA']) expect(humans).toContain(part);
  for (const file of [...PAGES.map((p) => fileOf(p.url)), 'dist/index.html', 'dist/404.html']) {
    const page = readFileSync(file, 'utf8');
    expect(meta(page, 'name', 'tdm-reservation'), file).toEqual([]);
    for (const name of ['robots', 'googlebot']) for (const value of meta(page, 'name', name)) expect(value, `${file} ${name}`).not.toMatch(/noai|noimageai/i);
    for (const value of meta(page, 'name', 'DC.rights')) {
      expect(value, file).not.toMatch(/nicht zum Training|must not be used|eğitiminde kullanılamaz/i);
      expect(value, file).toMatch(/Fotos von Dritten|Third-party photos|Başkalarına ait fotoğraflar/);
    }
    // No page text forbids AI training any more (footer, principles, timeline).
    expect(page, file).not.toMatch(/No AI training|Kein KI-Training|yapay zekâ eğitimi yok|eğitiminde kullanılamaz|nicht zum Training|must not be used to train|stay shut out|bleiben ausgesperrt|sperrt diese Website aus|dışarıda kalır|içeri almaz|siteyi okuyamaz/i);
    if (!file.endsWith('dist/index.html')) expect(tags(page, 'link').some((l) => l.rel === 'author' && l.href === `${SITE_BASE}humans.txt`), file).toBe(true);
  }
  // No advertising files, no verification tags, no analytics.
  expect(existsSync('dist/ads.txt')).toBe(false);
  expect(existsSync('dist/app-ads.txt')).toBe(false);
  const home = html('de');
  expect(home).not.toMatch(/google-site-verification|msvalidate\.01|yandex-verification|gtag\(|googletagmanager|metrika/i);
});

test('llms.txt follows the llmstxt.org layout', () => {
  const llms = readFileSync('dist/llms.txt', 'utf8');
  const lines = llms.split('\n');
  expect(lines[0]).toMatch(/^# \S/);
  expect(lines[2]).toMatch(/^> \S/);
  const sections = lines.filter((l) => l.startsWith('## ')).map((l) => l.slice(3));
  expect(sections).toEqual([...LOCALE_CODES.map((code) => `${LOCALES.find((l) => l.code === code)!.name} (${code})`), 'Optional']);
  for (const l of lines.filter((x) => x.startsWith('- '))) expect(l).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)]+\)(: .+)?$/);
  expect(llms).toContain(`(${SITE_URL}${SITE_BASE}llms-full.txt)`);
});
