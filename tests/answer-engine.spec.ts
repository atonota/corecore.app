// Answer engines and search engines (owner's brief, 26 December 2026): structured data that repeats only
// what the page shows, one date per page from the record's Git history, enough real text in the HTML and
// one entity (product, company, description) in every language. These checks read the built site (dist).
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { PAGES, model, LOCALE_CODES } from './helpers';
import { absoluteUrl, mainOf, section, textOf } from './html';
import { COMPANY, PRODUCT_NAME, GITHUB_ORG_URL } from '../src/site.config.mjs';
import { formatPrice } from '../src/i18n/format.mjs';
import { fill, plain } from '../src/lib/text.mjs';
import { COLLECTION } from '../src/lib/dates.mjs';
import { fileDates, recordFile } from '../src/lib/git-dates.mjs';
import { REPOSITORIES, LICENSE_URLS } from '../src/data/repositories.mjs';
import { pageProblems, knowledgeBase, howToSections } from '../scripts/answer-engine-check.mjs';

const DIST = 'dist';
const INDEXABLE = PAGES.filter((p) => !p.noindex);
const html = (url: string) => readFileSync(join(DIST, `${url}.html`), 'utf8');
const graphOf = (doc: string) => JSON.parse(doc.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? '{}')['@graph'] ?? [];
const nodesOf = (n: any, out: any[] = []): any[] => {
  if (Array.isArray(n)) n.forEach((x) => nodesOf(x, out));
  else if (n && typeof n === 'object') {
    if (n['@type']) out.push(n);
    Object.values(n).forEach((v) => nodesOf(v, out));
  }
  return out;
};
const ofType = (doc: string, type: string) => nodesOf(graphOf(doc)).filter((n) => [n['@type']].flat().includes(type));
/** Text with every kind of space folded into one plain space (Intl puts a no-break space between code and number). */
const flat = (s: string) => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const words = (s: string) => flat(s).split(' ').filter(Boolean);
const home = (locale: string) => model.get('page:home', locale);
const messages = (locale: string) => JSON.parse(readFileSync(`src/i18n/${locale}.json`, 'utf8'));
const t = (locale: string, key: string, vars: Record<string, string>) => String(messages(locale)[key] ?? '').replace(/\{(\w+)\}/g, (_, k) => vars[k]);

test('one organisation: the real company name, legal name, address and the code host profile on every page', () => {
  const problems: string[] = [];
  for (const p of INDEXABLE) {
    const [org] = ofType(html(p.url), 'Organization');
    if (org?.name !== COMPANY.legal_company_name) problems.push(`${p.url}: name ${org?.name}`);
    if (org?.legalName !== COMPANY.legal_company_name) problems.push(`${p.url}: legalName ${org?.legalName}`);
    if (org?.sameAs?.[0] !== GITHUB_ORG_URL) problems.push(`${p.url}: sameAs ${org?.sameAs}`);
    if (org?.address?.['@type'] !== 'PostalAddress') problems.push(`${p.url}: address is not a PostalAddress`);
    const parts = [org?.address?.streetAddress, org?.address?.postalCode, org?.address?.addressLocality, org?.address?.addressRegion, org?.address?.addressCountry];
    for (const part of parts) if (!part || !COMPANY.registered_address.includes(part)) problems.push(`${p.url}: address part ${part} is not in the registered address`);
  }
  expect(problems).toEqual([]);
});

test('entity: one product name and one sentence per language, the same in the data and on the home page', () => {
  const sentences = new Set<string>();
  for (const locale of LOCALE_CODES) {
    const sentence = t(locale, 'entity.description', { product: PRODUCT_NAME });
    sentences.add(sentence);
    expect(sentence.startsWith(PRODUCT_NAME), locale).toBe(true);
    expect(sentence.match(/[.!?]/g), `${locale}: one sentence`).toHaveLength(1);
    expect(flat(textOf(mainOf(html(home(locale).url)))), locale).toContain(sentence);
    for (const p of INDEXABLE.filter((x) => x.locale === locale)) {
      const [site] = ofType(html(p.url), 'WebSite');
      expect(site?.name, p.url).toBe(PRODUCT_NAME);
      expect(site?.description, p.url).toBe(sentence);
    }
  }
  expect(sentences.size).toBe(LOCALE_CODES.length);
});

test('home page: one SoftwareSourceCode node per public repository, with its licence, as shown in the source code section', () => {
  for (const locale of LOCALE_CODES) {
    const doc = html(home(locale).url);
    const shown = section(mainOf(doc), /<section[^>]*id="quellcode"[^>]*>/, '</section>');
    expect(shown, `${locale}: source code section`).not.toBe('');
    const nodes = ofType(doc, 'SoftwareSourceCode');
    expect(nodes.map((n) => n.codeRepository), locale).toEqual(REPOSITORIES.map((r: any) => r.url));
    for (const [i, repo] of REPOSITORIES.entries()) {
      const n = nodes[i];
      expect(n.name).toBe(repo.name);
      expect(shown, `${locale}: link to ${repo.url}`).toContain(`href="${repo.url}"`);
      expect(textOf(shown)).toContain(repo.name);
      expect(n.license).toEqual(repo.licenses.map((l: string) => LICENSE_URLS[l]));
      for (const l of repo.licenses) expect(textOf(shown), `${locale}: licence ${l} shown`).toContain(l.replace(/-only$/, ''));
      expect(flat(textOf(shown))).toContain(n.description);
      expect(n.publisher?.['@id'] ?? n.author?.['@id']).toMatch(/#organization$/);
    }
  }
});

test('offers only where the page shows the price; no stock claim while the environments are not installed', () => {
  const problems: string[] = [];
  for (const p of INDEXABLE) {
    const doc = html(p.url);
    const tr = model.get(p.key, p.locale).tr;
    const priced = (tr.sections ?? []).filter((s: any) => s.layout === 'pricing').flatMap((s: any) => (s.items ?? []).filter((i: any) => typeof i.price === 'number'));
    const offers = ofType(doc, 'Offer');
    const text = flat(textOf(mainOf(doc)));
    if (offers.length !== priced.length) problems.push(`${p.url}: ${offers.length} offers, ${priced.length} prices shown`);
    for (const o of offers) {
      if (o.availability !== undefined) problems.push(`${p.url}: offer says ${o.availability}`);
      if (o.priceCurrency !== 'USD') problems.push(`${p.url}: currency ${o.priceCurrency}`);
      if (!text.includes(flat(formatPrice(p.locale, Number(o.price))))) problems.push(`${p.url}: price ${o.price} not shown`);
      if (!text.includes(o.name)) problems.push(`${p.url}: plan ${o.name} not shown`);
    }
    if (priced.length && ofType(doc, 'Product').length !== 1) problems.push(`${p.url}: no Product for the plans`);
  }
  expect(problems).toEqual([]);
  // The pages that do show prices: home, products and the platform product, in every language.
  expect(INDEXABLE.filter((p) => ofType(html(p.url), 'Offer').length).length).toBe(3 * LOCALE_CODES.length);
});

test('HowTo on knowledge base guides with numbered steps; every step is visible', () => {
  const guides = knowledgeBase(model);
  expect(guides.length).toBeGreaterThan(0);
  let total = 0;
  for (const r of guides) {
    const doc = html(r.url);
    const expected = howToSections(r.tr.body);
    const nodes = ofType(doc, 'HowTo');
    expect(nodes.map((n) => n.name), r.url).toEqual(expected.map((s: any) => plain(s.heading)));
    const text = flat(textOf(mainOf(doc)));
    for (const n of nodes) {
      expect(n.url.startsWith(`${absoluteUrl(r.url)}#abschnitt-`), r.url).toBe(true);
      for (const s of n.step) {
        expect(text, `${r.url}: step ${s.position}`).toContain(s.text);
        expect(s.text.startsWith(s.name), `${r.url}: step name is its first sentence`).toBe(true);
      }
    }
    total += nodes.length;
  }
  expect(total).toBeGreaterThan(0);
  // Pages that are not knowledge base guides carry no HowTo.
  const keys = new Set(guides.map((g: any) => `${g.key}|${g.locale}`));
  for (const p of INDEXABLE.filter((x) => !keys.has(`${x.key}|${x.locale}`))) expect(ofType(html(p.url), 'HowTo'), p.url).toEqual([]);
});

test('every indexable page: the main element has an h1 and at least 60 words in the HTML', () => {
  const thin = INDEXABLE.map((p) => ({ p, main: mainOf(html(p.url)) }))
    .filter(({ main }) => !/<h1[\s>]/.test(main) || words(textOf(main)).length < 60)
    .map(({ p, main }) => `${p.url}: ${words(textOf(main)).length} words`);
  expect(thin).toEqual([]);
});

test('dates: DCTERMS.modified, JSON-LD dateModified and sitemap lastmod are the last Git change of the record file', () => {
  const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  const problems: string[] = [];
  for (const p of INDEXABLE) {
    const file = recordFile(COLLECTION[p.type as keyof typeof COLLECTION], p.id);
    const git = execFileSync('git', ['log', '-1', '--follow', '--format=%cs', '--', file], { encoding: 'utf8' }).trim();
    const doc = html(p.url);
    const dc = doc.match(/<meta name="DCTERMS\.modified" content="([^"]+)"/)?.[1];
    const page = graphOf(doc).find((n: any) => n['@id']?.endsWith('#webpage'));
    const lastmod = sitemap.match(new RegExp(`<loc>${absoluteUrl(p.url).replace(/[.?]/g, '\\$&')}</loc>\\s*<lastmod>([^<]+)</lastmod>`))?.[1];
    if (!git) problems.push(`${p.url}: ${file} has no Git history`);
    if (dc !== git || page?.dateModified !== git || lastmod !== git) problems.push(`${p.url}: git ${git}, DC ${dc}, JSON-LD ${page?.dateModified}, sitemap ${lastmod}`);
  }
  expect(problems).toEqual([]);
});

test('dates: a record without Git history stops a CI build instead of taking the build day', () => {
  expect(() => fileDates('src/content/pages/no-such-record.yaml', { strict: true })).toThrow(/no Git history/);
});

test('answer-engine gate: the built site passes, and broken pages are caught', () => {
  const run = spawnSync(process.execPath, ['scripts/answer-engine-check.mjs', DIST], { encoding: 'utf8' });
  expect(run.stderr + run.stdout).toContain('Answer-engine check passed');
  expect(run.status).toBe(0);

  const page = (head: string, main: string, jsonld: unknown) =>
    `<html><head>${head}<script type="application/ld+json">${typeof jsonld === 'string' ? jsonld : JSON.stringify(jsonld)}</script></head><body><main>${main}</main></body></html>`;
  const longText = `<h1>Title</h1><p>${'word '.repeat(80)}</p>`;
  const url = 'https://corecore.app/en-gb/x';
  const good = {
    '@context': 'https://schema.org',
    '@graph': [{ '@type': 'WebPage', '@id': `${url}#webpage`, url, dateModified: '2026-12-20' }],
  };
  const base = { url, locale: 'en-GB', lastmod: '2026-12-20', gitModified: '2026-12-20' };
  const dc = '<meta name="DCTERMS.modified" content="2026-12-20">';
  expect(pageProblems({ ...base, html: page(dc, longText, good) })).toEqual([]);
  expect(pageProblems({ ...base, html: page(dc, longText, '{not json') }).join()).toMatch(/does not parse/);
  expect(pageProblems({ ...base, html: page(dc, '<p>short</p>', good) }).join()).toMatch(/thin/);
  expect(pageProblems({ ...base, gitModified: '2026-12-21', html: page(dc, longText, good) }).join()).toMatch(/date/);
  expect(pageProblems({ ...base, lastmod: '2026-12-26', html: page(dc, longText, good) }).join()).toMatch(/sitemap/);
  const offer = (o: Record<string, unknown>) => ({ ...good, '@graph': [...good['@graph'], { '@type': 'Product', name: 'p', url, brand: { '@type': 'Brand', name: 'b' }, offers: [{ '@type': 'Offer', name: 'Starter', priceCurrency: 'USD', url, ...o }] }] });
  expect(pageProblems({ ...base, html: page(dc, `${longText}<p>Starter USD 400</p>`, offer({ price: '400' })) })).toEqual([]);
  expect(pageProblems({ ...base, html: page(dc, `${longText}<p>Starter USD 400</p>`, offer({ price: '999' })) }).join()).toMatch(/not shown/);
  expect(pageProblems({ ...base, html: page(dc, `${longText}<p>Starter USD 400</p>`, offer({ price: '400', availability: 'https://schema.org/InStock' })) }).join()).toMatch(/availability/);
  expect(pageProblems({ ...base, html: page(dc, longText, { ...good, '@graph': [...good['@graph'], { '@type': 'HowTo', name: 'x' }] }) }).join()).toMatch(/HowTo needs step/);
});

test('the knowledge base guide steps come from the visible ordered lists', () => {
  const body = '## First\nIntro line.\n\n1. Open the page. Then wait.\n2. Press save.\n\n## Second\n- a bullet\n\n## Third\n1. Only step.';
  const sections = howToSections(body);
  expect(sections.map((s: any) => [s.heading, s.id, s.steps])).toEqual([
    ['First', 'abschnitt-1', ['Open the page. Then wait.', 'Press save.']],
    ['Third', 'abschnitt-3', ['Only step.']],
  ]);
  expect(fill('{{PRODUCT_NAME}}')).toBe(PRODUCT_NAME);
});
