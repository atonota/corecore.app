// Answer-engine check of the built site (owner's brief, 26 December 2026). Runs in the build job right after
// the findability check of the bulunabilirlik package and before the Pages artifact upload, so a failure stops
// the deploy. It checks what the package cannot know about this site:
// - every JSON-LD block parses, passes the package's schema.org check and has the properties this site requires;
// - an offer repeats only a price and a plan name shown on the page, and claims no stock or availability;
// - DCTERMS.modified, JSON-LD dateModified and sitemap lastmod are one date: the last Git change of the record file;
// - the main element of every indexable page has an h1 and at least 60 words in the HTML;
// - one entity: the same organisation on every page, and the product sentence of each language in the data
//   and on that language's home page;
// - no sample record (demo: true) is indexable or listed in the sitemap or llms.txt, and once the build leaves
//   sample content out (withoutDemo in src/lib/model.mjs) no sample page is built at all.
// Usage: node scripts/answer-engine-check.mjs [dist]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { validateJsonLd } from 'bulunabilirlik';
import { readContent } from './content-data.mjs';
import * as modelLib from '../src/lib/model.mjs';
import { COLLECTION } from '../src/lib/dates.mjs';
import { recordFile } from '../src/lib/git-dates.mjs';
import { formatPrice } from '../src/i18n/format.mjs';
import { LOCALE_CODES } from '../src/data/registry.mjs';
import { COMPANY, PRODUCT_NAME, SITE_BASE, SITE_URL } from '../src/site.config.mjs';

/** Properties this site requires per schema.org type, on top of the package check. */
export const REQUIRED = {
  Organization: ['name', 'legalName', 'url', 'logo', 'sameAs', 'address'],
  WebSite: ['name', 'description', 'url', 'publisher', 'inLanguage'],
  BreadcrumbList: ['itemListElement'],
  SoftwareApplication: ['name', 'description', 'url', 'applicationCategory', 'operatingSystem'],
  SoftwareSourceCode: ['name', 'description', 'codeRepository', 'license'],
  Product: ['name', 'url', 'brand', 'offers'],
  Offer: ['name', 'price', 'priceCurrency', 'url'],
  TechArticle: ['headline', 'dateModified', 'author', 'publisher', 'inLanguage'],
  Article: ['headline', 'dateModified', 'author', 'publisher', 'inLanguage'],
  NewsArticle: ['headline', 'datePublished', 'dateModified', 'author', 'publisher'],
  HowTo: ['name', 'step'],
  HowToStep: ['name', 'text', 'position'],
  FAQPage: ['mainEntity'],
  Question: ['name', 'acceptedAnswer'],
};
const MIN_WORDS = 60;

const flat = (s) => String(s).replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
const textOf = (html) => flat(decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')));
const mainOf = (html) => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
const blocksOf = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const nodesOf = (n, out = []) => {
  if (Array.isArray(n)) n.forEach((x) => nodesOf(x, out));
  else if (n && typeof n === 'object') {
    if (n['@type']) out.push(n);
    Object.values(n).forEach((v) => nodesOf(v, out));
  }
  return out;
};
const typesOf = (n) => [n['@type']].flat();
const empty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/**
 * Problems of one built page.
 * @param {{ url: string, locale: string, html: string, lastmod?: string, gitModified?: string }} page
 */
export function pageProblems({ url, locale, html, lastmod, gitModified }) {
  const problems = [];
  const main = mainOf(html);
  const text = textOf(main);
  if (!/<h1[\s>]/.test(main) || text.split(' ').filter(Boolean).length < MIN_WORDS) problems.push(`${url}: main content is thin (needs an h1 and ${MIN_WORDS} words in the HTML)`);

  let blocks;
  try {
    blocks = blocksOf(html);
  } catch {
    return [...problems, `${url}: JSON-LD does not parse`];
  }
  for (const block of blocks) for (const e of validateJsonLd(block)) problems.push(`${url}: ${e}`);
  const nodes = nodesOf(blocks);
  for (const n of nodes) for (const type of typesOf(n)) for (const key of REQUIRED[type] ?? []) if (empty(n[key])) problems.push(`${url}: ${type} needs ${key}`);

  // One date.
  const dc = html.match(/<meta name="DCTERMS\.modified" content="([^"]+)"/)?.[1];
  const page = nodes.find((n) => String(n['@id'] ?? '').endsWith('#webpage'));
  if (!dc || page?.dateModified !== dc || (gitModified !== undefined && dc !== gitModified)) {
    problems.push(`${url}: date mismatch: DCTERMS.modified ${dc}, JSON-LD dateModified ${page?.dateModified}, last Git change ${gitModified}`);
  }
  if (lastmod !== undefined && lastmod !== dc) problems.push(`${url}: sitemap lastmod ${lastmod}, DCTERMS.modified ${dc}`);

  // Offers repeat what the page shows.
  for (const o of nodes.filter((n) => typesOf(n).includes('Offer'))) {
    if (o.availability !== undefined) problems.push(`${url}: offer "${o.name}" claims availability ${o.availability}; the environments are not installed`);
    const price = Number(o.price);
    if (!Number.isFinite(price) || !text.includes(flat(formatPrice(locale, price)))) problems.push(`${url}: offer price ${o.price} is not shown on the page`);
    if (o.name && !text.includes(flat(o.name))) problems.push(`${url}: offer "${o.name}" is not shown on the page`);
  }
  return problems;
}

export { howToSections, knowledgeBase } from '../src/lib/howto.mjs';

function gitModified(file) {
  try {
    return execFileSync('git', ['log', '-1', '--follow', '--format=%cs', '--', file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

/** Every problem of the built site in `dist`. Returns { problems, warnings, pages }. */
export function checkSite(dist = 'dist') {
  const model = modelLib.buildModel(readContent().collections);
  const indexable = model.routes.filter((r) => !r.noindex);
  const fileOf = (route) => join(dist, `${route.url}.html`);
  const address = (route) => new URL(`${SITE_BASE}${route.url}`, SITE_URL).href;
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const lastmods = new Map([...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
  const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
  const messages = Object.fromEntries(LOCALE_CODES.map((l) => [l, JSON.parse(readFileSync(join('src', 'i18n', `${l}.json`), 'utf8'))]));
  const problems = [];
  const warnings = [];

  const orgNames = new Set();
  for (const route of indexable) {
    if (!existsSync(fileOf(route))) {
      problems.push(`${route.url}: page is not built`);
      continue;
    }
    const html = readFileSync(fileOf(route), 'utf8');
    const file = recordFile(COLLECTION[route.type], route.id);
    const git = gitModified(file);
    if (!git) problems.push(`${route.url}: ${file} has no Git history; commit the record before the build`);
    problems.push(...pageProblems({ url: route.url, locale: route.locale, html, lastmod: lastmods.get(address(route)), gitModified: git }));

    // Entity: one organisation, one product sentence per language.
    let nodes = [];
    try {
      nodes = nodesOf(blocksOf(html));
    } catch {
      continue;
    }
    for (const org of nodes.filter((n) => typesOf(n).includes('Organization'))) orgNames.add(`${org.name}|${org.legalName}`);
    const sentence = messages[route.locale]['entity.description']?.replace('{product}', PRODUCT_NAME);
    const site = nodes.find((n) => typesOf(n).includes('WebSite'));
    if (site && (site.name !== PRODUCT_NAME || site.description !== sentence)) problems.push(`${route.url}: WebSite is "${site.name}: ${site.description}", expected "${PRODUCT_NAME}: ${sentence}"`);
    if (route.key === 'page:home' && !textOf(mainOf(html)).includes(sentence)) problems.push(`${route.url}: the product sentence "${sentence}" is not on the home page`);
  }
  const company = `${COMPANY.legal_company_name}|${COMPANY.legal_company_name}`;
  if (orgNames.size !== 1 || !orgNames.has(company)) problems.push(`organisation names differ: ${[...orgNames].join(', ')}`);

  // Sample content.
  const strict = typeof modelLib.withoutDemo === 'function';
  for (const route of model.routes.filter((r) => r.record.demo)) {
    if (!route.noindex) problems.push(`${route.url}: sample record is indexable`);
    if (lastmods.has(address(route))) problems.push(`${route.url}: sample record is in the sitemap`);
    if (new RegExp(`${address(route).replace(/[.?]/g, '\\$&')}[)\\s]`).test(llms)) problems.push(`${route.url}: sample record is in llms.txt`);
    if (existsSync(fileOf(route))) (strict ? problems : warnings).push(`${route.url}: sample record is built`);
  }
  for (const route of indexable) {
    for (const s of (route.tr.sections ?? []).filter((x) => x.demo && x.layout !== 'form')) {
      if (existsSync(fileOf(route)) && new RegExp(`<section[^>]*\\sid="${s.id}"`).test(readFileSync(fileOf(route), 'utf8'))) problems.push(`${route.url}#${s.id}: sample section is rendered`);
    }
  }
  if (!strict && warnings.length) warnings.push('Sample pages are still built: PR #7 ("Örnek içerik yayından çekildi") leaves them out; after it this check fails on them.');
  return { problems, warnings, pages: indexable.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = process.argv[2] ?? 'dist';
  const { problems, warnings, pages } = checkSite(dist);
  for (const w of warnings) console.warn(`warning: ${w}`);
  if (problems.length) {
    console.error(`Answer-engine check failed: ${problems.length} problem(s).`);
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`Answer-engine check passed: ${pages} pages.`);
}
