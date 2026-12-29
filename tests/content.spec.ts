import { test, expect } from '@playwright/test';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { PAGES, model, LOCALE_CODES } from './helpers';
import { tags, textOf, mainOf, section } from './html';
import { HEADER, FOOTER } from '../src/data/registry.mjs';
import { SITE_BASE, CONTACT_CHANNELS } from '../src/site.config.mjs';
import { readContent } from '../scripts/content-data.mjs';
import { MAIL } from './form-state';

const messages = Object.fromEntries(LOCALE_CODES.map((l) => [l, JSON.parse(readFileSync(`src/i18n/${l}.json`, 'utf8'))]));
const published = new Set(PAGES.map((p) => `${SITE_BASE}${p.url}`));

test('every internal link resolves to a published page; anchors exist; no trailing slashes', async ({ request }) => {
  const checked = new Map<string, number>();
  const targets = new Map<string, string>();
  for (const p of PAGES) {
    const html = await (await request.get(p.url)).text();
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const a of tags(html, 'a')) {
      const href = a.href;
      if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
      if (href.startsWith('#')) {
        expect(ids.has(href.slice(1)), `${p.url} ${href}`).toBe(true);
        continue;
      }
      const [path, rest] = href.split('#');
      const clean = path.split('?')[0];
      expect(clean.endsWith('/') && clean !== SITE_BASE, `trailing slash on ${p.url}: ${href}`).toBe(false);
      expect(published.has(clean), `${p.url} links to unpublished ${href}`).toBe(true);
      if (!checked.has(clean)) checked.set(clean, (await request.get(clean.slice(SITE_BASE.length))).status());
      expect(checked.get(clean), href).toBe(200);
      if (rest) {
        // Each target page is read once; the platform section added many anchored links.
        if (!targets.has(clean)) targets.set(clean, await (await request.get(clean.slice(SITE_BASE.length))).text());
        expect(targets.get(clean), `${p.url} -> ${href}`).toContain(`id="${rest}"`);
      }
    }
  }
});

test('header and footer: only published registry pages, in spec order, empty groups removed', async ({ request }) => {
  for (const locale of LOCALE_CODES) {
    const home = model.get('page:home', locale);
    const html = await (await request.get(home.url)).text();
    const nav = section(html, /<nav class="site-nav"[^>]*>/, '</nav>');
    const expected: string[] = [];
    for (const entry of HEADER.navigation as any[]) {
      const ids = entry.type === 'link' ? [entry.page] : entry.pages;
      const live = ids.filter((id: string) => model.get(`page:${id}`, locale));
      if (!live.length) continue;
      if (entry.type === 'dropdown') expected.push(messages[locale][entry.label]);
      for (const id of live) expected.push(messages[locale][`page.${id}`]);
    }
    const labels = [...nav.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => textOf(m[2]));
    expect(labels, locale).toEqual(expected);
    expect(textOf(html), locale).toContain(messages[locale]['header.primary_action']);
    const footer = section(html, /<footer class="site-footer">/, '</footer>');
    for (const column of FOOTER.columns) {
      const live = column.pages.filter((id) => model.get(`page:${id}`, locale));
      if (live.length) expect(textOf(footer), `${locale} ${column.id}`).toContain(messages[locale][column.label]);
      else expect(textOf(footer), `${locale} ${column.id}`).not.toContain(messages[locale][column.label]);
      for (const id of live) expect(footer, `${locale} ${id}`).toContain(`href="${SITE_BASE}${model.get(`page:${id}`, locale).url}"`);
    }
    for (const id of FOOTER.bottom_links) {
      const r = model.get(`page:${id}`, locale);
      if (r) expect(footer, `${locale} ${id}`).toContain(`href="${SITE_BASE}${r.url}"`);
    }
    // Round 4: the footer reopens the consent banner; without JavaScript it leads to the cookie settings section.
    expect(textOf(footer)).toContain(messages[locale]['footer.cookie_settings']);
    expect(footer).toContain(`href="${SITE_BASE}${model.get('page:cookies', locale).url}#settings" data-consent-open`);
  }
});

test('detail pages link back to their listing; relations show on both sides', async ({ request }) => {
  for (const p of PAGES.filter((x) => x.type !== 'page')) {
    const html = await (await request.get(p.url)).text();
    const route = model.get(p.key, p.locale);
    const parent = model.get(route.parentKey, p.locale);
    // Round 4: the back link sits in the closing photo band.
    expect(html, `${p.url} back link`).toContain(`back-link" href="${SITE_BASE}${parent.url}"`);
    const rel = model.related(route);
    for (const list of Object.values(rel) as any[]) {
      for (const other of list) expect(html, `${p.url} -> ${other.url}`).toContain(`href="${SITE_BASE}${other.url}"`);
    }
  }
  // Example in both directions: the leave solution names HRMS TR, and the HRMS TR page names the solution.
  for (const locale of LOCALE_CODES) {
    const solution = model.get('solution:leave-approval', locale);
    const product = model.get('product:hrms-tr', locale);
    expect(await (await request.get(solution.url)).text()).toContain(`href="${SITE_BASE}${product.url}"`);
    expect(await (await request.get(product.url)).text()).toContain(`href="${SITE_BASE}${solution.url}"`);
  }
});

test('invented content sits inside demo-marked areas; e-mails only on example domains, apart from the contact address; prices only in US dollars', async ({ page }) => {
  // The real plan prices are US dollars (the product stores no other currency). A euro amount is
  // invented and must sit in a demo-marked block. A bare "$" that does not say which dollar never appears.
  for (const p of PAGES) {
    await page.goto(p.url);
    const report = await page.evaluate((mail) => {
      const bad: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = node.textContent || '';
        if (!/€|@|Muster|\+49/.test(text)) continue;
        const el = node.parentElement!;
        if (el.closest(`a[href^="mailto:${mail}"]`)) continue;
        if (!el.closest('[data-demo]')) bad.push(text.trim().slice(0, 60));
      }
      return { bad, text: document.body.innerText };
    }, MAIL);
    expect(report.bad, p.url).toEqual([]);
    for (const email of report.text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || []) if (email !== MAIL) expect(email, p.url).toMatch(/@example\.(com|org|net)$/);
    // Euro amounts appear only in invented, demo-marked blocks (investor figures); every other currency never.
    expect(report.text, p.url).not.toMatch(/\$\s?\d|£|₺|\bTL\b|\bTRY\b/);
    // Only the two published plan prices appear as amounts: 400 and 750 US dollars a month.
    for (const m of report.text.matchAll(/(\d[\d.,]*)\s?(?:USD|US-Dollar|US dollars|ABD doları)|USD\s?(\d[\d.,]*)/g)) {
      expect(['400', '750'], `${p.url}: ${m[0]}`).toContain((m[1] || m[2]).replace(/[.,]/g, ''));
    }
  }
});

// The owner reported the lawyer's approval of the privacy and cookie texts on 27 December 2026, of the legal notice on 28 December 2026 and of the other four legal texts on 29 December 2026.
const REVIEWED = ['privacy', 'cookies', 'impressum', 'terms', 'data_processing', 'subprocessors', 'accessibility'];
const DRAFT_WORDS = /Entwurf|rechtliche Prüfung|juristische Prüfung|\bdraft\b|legal review|lawyers?\b|taslak|hukukçu|hukuki inceleme/i;

test('legal texts carry the draft notice, reviewed ones only their date; status badges use the three labels of the locale', async ({ request }) => {
  for (const p of PAGES) {
    const html = await (await request.get(p.url)).text();
    const record = model.get(p.key, p.locale).record;
    if (record.legal) {
      const reviewed = REVIEWED.includes(record.id);
      expect(record.legal_draft === false, `${p.url} is marked as reviewed`).toBe(reviewed);
      expect(html, p.url).toContain(messages[p.locale][reviewed ? 'legal.date_title' : 'legal.draft_title']);
      const main = html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<[^>]+>/g, ' ').replace(/&shy;|[\u00ad\u2060\u200b]/g, '');
      if (reviewed) expect(main, p.url).not.toMatch(DRAFT_WORDS);
    }
    const allowed = ['ready', 'progress', 'planned'].map((k) => messages[p.locale][`status.${k}`]);
    for (const m of html.matchAll(/<span class="status status--\w+">([^<]+)<\/span>/g)) expect(allowed, p.url).toContain(m[1]);
  }
});

// Both sites make the same promise about a personal data breach (lawyer's request, 29 December 2026).
test('the agreement explains a personal data breach in detail', async ({ request }) => {
  const claims: Record<string, string[]> = {
    'de-DE': ['unverzüglich', 'ungefähre Zahl', 'wahrscheinlichen Folgen', 'Ursache', '72 Stunden', 'schriftlichen Ablauf'],
    'en-GB': ['without undue delay', 'approximate number', 'likely consequences', 'the cause', '72 hours', 'written process'],
    'tr-TR': ['gecikmeden haber veririz', 'yaklaşık sayısını', 'olası sonuçlarını', 'nedenini araştırırız', '72 saattir', 'yazılı sürecini'],
  };
  const pages = PAGES.filter((p) => model.get(p.key, p.locale).record.id === 'data_processing');
  expect(pages).toHaveLength(3);
  for (const p of pages) {
    const html = await (await request.get(p.url)).text();
    const text = html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<[^>]+>/g, ' ').replace(/&shy;|[\u00ad\u2060\u200b]/g, '');
    for (const c of claims[p.locale]) expect(text, `${p.locale}: ${c}`).toContain(c);
  }
});

test('the agreement gives the approved deletion periods and no page gives the old one', async ({ request }) => {
  const claims: Record<string, string[]> = {
    'de-DE': ['32 Tagen', 'weiteren 180 Tagen', 'E-Mail', 'gesetzlich aufbewahren'],
    'en-GB': ['32 days', 'a further 180 days', 'email', 'the law requires us to keep'],
    'tr-TR': ['32 gün içinde vazgeç', 'bundan sonraki en geç 180 gün içinde sileriz', 'e-posta göndeririz', 'Yasanın saklamamızı istediği'],
  };
  const old = /mindestens 6 Monate|at least 6 months|en az 6 ay/;
  for (const p of PAGES) {
    const id = model.get(p.key, p.locale).record.id;
    const html = await (await request.get(p.url)).text();
    const text = html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<[^>]+>/g, ' ').replace(/&shy;|[\u00ad\u2060\u200b]/g, '');
    expect(text, p.url).not.toMatch(old);
    if (id === 'data_processing') for (const c of claims[p.locale]) expect(text, `${p.locale}: ${c}`).toContain(c);
  }
});

test('no page says that a legal text is a draft or still waits for a lawyer', async ({ request }) => {
  const waiting = /Entwurf des Auftrags|rechtliche Prüfung|juristische Prüfung|draft data processing|legal review|lawyer has not|sözleşmesinin taslağı|hukuki inceleme|hukukçu onayı/i;
  for (const p of PAGES) {
    const html = await (await request.get(p.url)).text();
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<[^>]+>/g, ' ').replace(/&shy;|[\u00ad\u2060\u200b]/g, '');
    expect(main, p.url).not.toMatch(waiting);
  }
});

test('collections are filled like a complete template', () => {
  const count = (type: string) => new Set(PAGES.filter((p) => p.type === type).map((p) => p.key)).size;
  expect(count('product')).toBeGreaterThanOrEqual(4);
  expect(count('service')).toBeGreaterThanOrEqual(4);
  expect(count('solution')).toBeGreaterThanOrEqual(4);
  expect(count('customer_story')).toBeGreaterThanOrEqual(3);
  expect(count('resource')).toBeGreaterThanOrEqual(6);
  expect(count('news_item')).toBeGreaterThanOrEqual(4);
  // Jobs may be empty: no approved open position exists (owner's decision, 26 December 2026).
  // The careers page then says so in words (see batch2.spec.ts).
  // Every registry page is built in the default locale.
  for (const key of PAGES.filter((p) => p.type === 'page' && p.locale === 'en-GB').map((p) => p.key)) {
    expect(model.get(key, 'de-DE'), key).toBeTruthy();
  }
});

test('the demo report lists the demo items; demo markers are a checklist, not a publish lock', () => {
  // Every record that is still demo (or holds a demo section) is on the owner's list.
  const demoFiles = readContent()
    .files.filter(({ data }: any) => data.demo || Object.values(data.translations || {}).some((tr: any) => (tr.sections || []).some((s: any) => s.demo)))
    .map(({ path }: any) => path);
  // Owner's decision (1 December 2026): the publish lock is removed; nothing blocks a deploy.
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  expect(pkg.scripts['check:publish']).toBeUndefined();
  expect(existsSync('scripts/check-publish.mjs')).toBe(false);
  expect(readFileSync('.github/workflows/deploy.yml', 'utf8')).not.toContain('check:publish');
  execFileSync(process.execPath, ['scripts/demo-report.mjs'], { encoding: 'utf8' });
  const report = readFileSync('DEMO-ICERIK-LISTESI.md', 'utf8');
  for (const l of LOCALE_CODES) expect(report).toContain(`## Örnek bölümler: ${l}`);
  for (const path of demoFiles) expect(report, path).toContain(path);
});

test('brand values and addresses live only in src/site.config.mjs', () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(astro|ts|mjs|js|yaml|json)$/.test(name) && !full.endsWith('site.config.mjs')) files.push(full);
    }
  };
  walk('src');
  const bad: string[] = [];
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/http:\/\/www\.w3\.org\/2000\/svg|http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9/g, '')
      .replace(/corecore-theme/g, '')
      // The shared status file names its products by id; its texts hold no name.
      .replace(file.endsWith('product-status.json') ? /"(corecore|idp-pass)": \{/g : /$^/, '')
      .replace(/https?:\/\/[\w.-]*example\.(com|org|net)/g, '');
    for (const pattern of [/https?:\/\//, /corecore/i, /idp pass/i, /HRMS TR/, /atonota/i, /github\.com/i]) {
      if (pattern.test(source)) bad.push(`${file}: ${pattern}`);
    }
  }
  expect(bad).toEqual([]);
});
