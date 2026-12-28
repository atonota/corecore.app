import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { PAGES, GERMAN_PAGES, LOCALE_CODES, model, open, frame } from './helpers';
import { COMPANY, CONTACT_CHANNELS } from '../src/site.config.mjs';
import { demoItems } from '../scripts/content-data.mjs';

// Fixes from the independent QA (qa/DUZELTME-app.md), one test group per item.
const messages = Object.fromEntries(LOCALE_CODES.map((l) => [l, JSON.parse(readFileSync(`src/i18n/${l}.json`, 'utf8'))]));
const htmlFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? htmlFiles(full) : name.endsWith('.html') ? [full] : [];
  });

test('1. no built page shows raw Markdown markers', () => {
  const bad: string[] = [];
  for (const file of htmlFiles('dist')) {
    const html = readFileSync(file, 'utf8');
    const m = html.match(/<p>\s*(#|- |\* |\d+\. )[^<]{0,40}/);
    if (m) bad.push(`${file}: ${m[0]}`);
  }
  expect(bad).toEqual([]);
});

const LISTINGS: Record<string, string> = {
  products: 'product',
  services: 'service',
  solutions: 'solution',
  customers: 'customer_story',
  resources: 'resource',
  news: 'news_item',
  careers: 'job',
};
const listingPages = PAGES.filter((p) => p.type === 'page' && LISTINGS[p.id]);

for (const p of listingPages) {
  test(`3. /${p.url}: plain count above the cards, page head and cards one section gap apart`, async ({ page }) => {
    const n = model.children(LISTINGS[p.id], p.locale).length;
    const category = new Intl.PluralRules(p.locale).select(n);
    const key = `count.${LISTINGS[p.id]}.${category}`;
    const expected = (messages[p.locale][key] ?? messages[p.locale][`count.${LISTINGS[p.id]}.other`]).replace('{count}', String(n));
    for (const width of [320, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, p.url);
      await expect(page.locator('.listing-count')).toHaveCount(0);
      const count = page.locator('main p.count').first();
      await expect(count).toHaveText(expected);
      const gap = await page.evaluate(() => {
        // Below 60rem the photo follows the text, so the head ends with the photo there.
        const narrow = !matchMedia('(min-width: 60rem)').matches;
        const head = ((narrow && document.querySelector('.page-head-media')) || document.querySelector('.page-head .lead-block')!).getBoundingClientRect().bottom;
        const card = document.querySelector('main :is(.chips, .card, table.jobs, .list-empty)')!.getBoundingClientRect().top;
        const probe = document.createElement('div');
        probe.style.paddingTop = matchMedia('(min-width: 60rem)').matches ? 'var(--sp-9)' : 'var(--sp-7)';
        document.body.append(probe);
        const token = parseFloat(getComputedStyle(probe).paddingTop);
        probe.remove();
        return { gap: card - head, token };
      });
      expect(gap.gap, `gap at ${width}`).toBeLessThanOrEqual(gap.token);
      // The count sits directly above the first card list.
      const order = await page.evaluate(() => {
        const c = document.querySelector('main p.count')!;
        const list = document.querySelector('main :is(.cards, table.jobs, .list-empty)')!;
        return !!(c.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(order).toBe(true);
    }
  });
}

test('4. German pages at 320: no word of 10 letters or fewer is hyphenated', async ({ page, browserName }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const found: string[] = [];
  for (const p of GERMAN_PAGES) {
    await open(page, p.url);
    const broken = await page.evaluate(() => {
      const out: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const el = node.parentElement;
        if (!el || el.closest('[hidden], .visually-hidden, script, style') || getComputedStyle(el).display === 'none') continue;
        const text = node.textContent || '';
        for (const m of text.matchAll(/\p{L}+/gu)) {
          if (m[0].length > 10) continue;
          const range = document.createRange();
          range.setStart(node, m.index!);
          range.setEnd(node, m.index! + m[0].length);
          const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0);
          if (rects.length > 1 && Math.abs(rects[0].top - rects[rects.length - 1].top) > 2) out.push(m[0]);
        }
      }
      return out;
    });
    for (const w of broken) found.push(`${p.url}: ${w}`);
  }
  if (browserName === 'webkit') {
    // WebKit has no minimum word length; it is reported, not failed.
    testInfo.annotations.push({ type: 'webkit-hyphenation', description: `${found.length} short words broken: ${found.slice(0, 10).join(', ')}` });
    return;
  }
  expect(found).toEqual([]);
});

test.describe('5. 404 page', () => {
  test('puts the visitor language first and has only neutral navigation', async ({ page }) => {
    const res = await page.goto('tr/olmayan-sayfa');
    expect(res?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr-TR');
    await expect(page).toHaveTitle(messages['tr-TR']['notfound.title'] + ' | corecore');
    await expect(page.locator('main [lang]').first()).toHaveAttribute('lang', 'tr-TR');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(messages['tr-TR']['notfound.title']);
    const header = page.locator('body > header');
    await expect(header.locator('#site-menu, .site-nav')).toHaveCount(0);
    for (const l of LOCALE_CODES) {
      await expect(header.locator(`a[hreflang="${l}"]`)).toHaveCount(1);
    }
    await expect(page.locator('body > footer')).toHaveCount(1);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('shows the three language blocks in the owner order', async ({ page }) => {
      await page.goto('en-gb/missing');
      const langs = await page.locator('main [lang]').evaluateAll((els) => els.map((e) => e.getAttribute('lang')));
      expect(langs).toEqual(['de-DE', 'en-GB', 'tr-TR']);
      await expect(page.locator('h1')).toHaveCount(1);
    });
  });
});

test('6. every X.html whose folder X/ exists has an identical X/index.html, left out of the sitemap', async ({ request }) => {
  const copies: string[] = [];
  for (const file of htmlFiles('dist')) {
    if (file.endsWith('index.html')) continue;
    const folder = file.slice(0, -'.html'.length);
    if (existsSync(folder) && statSync(folder).isDirectory()) {
      const copy = join(folder, 'index.html');
      expect(existsSync(copy), copy).toBe(true);
      expect(readFileSync(copy).equals(readFileSync(file)), copy).toBe(true);
      copies.push(copy);
    }
  }
  expect(copies.length).toBeGreaterThan(20);
  const xml = await (await request.get('sitemap.xml')).text();
  expect(xml).not.toMatch(/\/<\/loc>|index\.html/);
  // A trailing-slash address now answers with the same page.
  expect((await request.get('de/produkte/')).status()).toBe(200);
});

test('7. demo report count equals the number of demo items in the content, photos and settings', () => {
  spawnSync(process.execPath, ['scripts/demo-report.mjs'], { encoding: 'utf8' });
  const report = readFileSync('DEMO-ICERIK-LISTESI.md', 'utf8');
  const listed = Number(report.match(/Toplam: (\d+)/)![1]);
  const items = report.split('\n').filter((l) => l.startsWith('- ')).length;
  expect(items).toBe(listed);
  expect(listed).toBe(demoItems(COMPANY, CONTACT_CHANNELS).length);
});

test('8. the built site has no hidden files (Pages upload would drop them)', () => {
  const hidden: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      // .well-known (security.txt, tdmrep.json) is the one intended hidden folder; the upload keeps it.
      if (name.startsWith('.') && join(dir, name) !== join('dist', '.well-known')) hidden.push(join(dir, name));
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
    }
  };
  walk('dist');
  expect(hidden).toEqual([]);
  expect(readFileSync('.github/workflows/deploy.yml', 'utf8')).toContain('include-hidden-files: true');
});

test('9 and 10. shared status labels and demo name suffix', () => {
  expect(messages['de-DE']['status.ready']).toBe('Verfügbar');
  expect(messages['en-GB']['status.ready']).toBe('Available');
  expect(messages['tr-TR']['status.ready']).toBe('Hazır');
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (readFileSync(full, 'utf8').includes('(Muster)')) offenders.push(full);
    }
  };
  walk('src/content');
  expect(offenders).toEqual([]);
});

test('11. breadcrumb separator is a CSS-drawn "›"', async ({ page }) => {
  await open(page, 'de/produkte/plattform');
  const sep = await page.evaluate(() => getComputedStyle(document.querySelectorAll('.breadcrumbs li')[1], '::before').content);
  expect(sep.startsWith('"›"')).toBe(true);
  await expect(page.locator('.breadcrumbs')).not.toContainText('›');
});

test('12. theme button lives in the menu at narrow widths and in the header on wide screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, 'de');
  const theme = page.locator('#theme-button');
  await expect(theme).toBeHidden();
  await page.locator('#menu-button').click();
  await expect(theme).toBeVisible();
  expect(await theme.evaluate((el) => !!el.closest('#site-menu'))).toBe(true);
  await expect(theme).toContainText(messages['de-DE']['theme.to_light']);
  // Logo, menu button and the conversation button in the open menu keep their room.
  const boxes = await page.evaluate(() =>
    ['.brand', '.menu-cta', '#menu-button'].map((s) => document.querySelector(s)!.getBoundingClientRect().width),
  );
  for (const w of boxes) expect(w).toBeGreaterThan(40);
  await page.setViewportSize({ width: 1366, height: 900 });
  await frame(page);
  await expect(page.locator('#menu-button')).toBeHidden();
  await expect(theme).toBeVisible();
});

test('13. copyright line from the company setting and the year; no line while the company data is a placeholder', async ({ page }) => {
  await open(page, 'en-gb');
  const line = page.locator('footer', { hasText: '©' }).locator('p', { hasText: '©' });
  // Placeholder company data (COMPANY.demo) never reaches the build (owner's decision, 26 December 2026).
  if (COMPANY.demo) await expect(line).toHaveCount(0);
  else await expect(line).toHaveText(`© ${new Date().getUTCFullYear()} ${COMPANY.legal_company_name}`);
});

// Round 2 (qa/DUZELTME-tur2.md). Item A, 200 % root text on every published page in every
// language at 320 px, is covered by layout.spec.ts ("200% root text at 320 and 1366"), which runs
// over all PAGES in Chromium and WebKit.

test('B. no built file name contains ".."', () => {
  const bad: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (name.includes('..')) bad.push(full);
      if (statSync(full).isDirectory()) walk(full);
    }
  };
  for (const dir of ['dist', 'dist-pseudo']) if (existsSync(dir)) walk(dir);
  expect(bad).toEqual([]);
});

test('C. theme button wording matches corecore.dev in all three languages', () => {
  const expected: Record<string, [string, string, string]> = {
    'de-DE': ['Helles Design verwenden', 'Dunkles Design verwenden', 'Systemeinstellung verwenden'],
    'en-GB': ['Use the light theme', 'Use the dark theme', 'Use the system theme'],
    'tr-TR': ['Açık temayı kullan', 'Koyu temayı kullan', 'Sistem temasını kullan'],
  };
  for (const [l, [light, dark, auto]] of Object.entries(expected)) {
    expect(messages[l]['theme.to_light'], l).toBe(light);
    expect(messages[l]['theme.to_dark'], l).toBe(dark);
    expect(messages[l]['theme.to_auto'], l).toBe(auto);
  }
});

test('2. 404: skip link and logo link follow the path prefix', async ({ page }) => {
  await page.goto('tr/olmayan-sayfa');
  await expect(page.locator('.skip-link')).toHaveText(messages['tr-TR']['skip.link']);
  await expect(page.locator('.site-header .brand')).toHaveAttribute('href', /\/tr$/);
  await expect(page.locator('.site-header .brand')).toHaveAccessibleName(messages['tr-TR']['header.home_link'].replace('{product}', 'corecore'));
  await page.goto('en-gb/missing');
  await expect(page.locator('.skip-link')).toHaveText(messages['en-GB']['skip.link']);
  await expect(page.locator('.site-header .brand')).toHaveAttribute('href', /\/en-gb$/);
});

// Detail pages: the page head and the first body block are one section gap apart, not two.
for (const p of PAGES.filter((x) => x.type !== 'page')) {
  test(`detail /${p.url}: page head and first body block are at most one section gap apart`, async ({ page }) => {
    for (const width of [320, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, p.url);
      const gap = await page.evaluate(() => {
        const head = document.querySelector('.page-head')!;
        // Below 60rem the photo follows the text, so the head ends with the photo there, if the photo is shown.
        const narrow = !matchMedia('(min-width: 60rem)').matches;
        const media = head.querySelector<HTMLElement>('.page-head-media');
        const lead = ((narrow && media?.offsetHeight && media) || head.querySelector('.lead-block')!).getBoundingClientRect().bottom;
        let next = head.nextElementSibling as HTMLElement | null;
        while (next && !next.matches('section')) next = next.nextElementSibling as HTMLElement | null;
        const first = (next!.querySelector('.prose > *, .wrap > :not(.visually-hidden)') as HTMLElement).getBoundingClientRect().top;
        const probe = document.createElement('div');
        probe.style.paddingTop = matchMedia('(min-width: 60rem)').matches ? 'var(--sp-9)' : 'var(--sp-7)';
        document.body.append(probe);
        const token = parseFloat(getComputedStyle(probe).paddingTop);
        probe.remove();
        return { gap: first - lead, token };
      });
      expect(gap.gap, `gap at ${width}`).toBeLessThanOrEqual(gap.token);
    }
  });
}

// Round 3 (qa/DUZELTME-tur3.md).
// Voice cycle 1 (orchestrator's decision DUG-2): a button that names the reader's own action uses the bare form.
test('round 3, 1. Turkish theme button names the reader action in the bare form, identical on all sites', () => {
  expect(messages['tr-TR']['theme.to_light']).toBe('Açık temayı kullan');
  expect(messages['tr-TR']['theme.to_dark']).toBe('Koyu temayı kullan');
  expect(messages['tr-TR']['theme.to_auto']).toBe('Sistem temasını kullan');
});

test('round 3, 2. Turkish pages join no ideas with a middle dot, slash or arrow', () => {
  const bad: string[] = [];
  const files = htmlFiles('dist').filter((f) => /^dist\/tr(\/|\.html$)/.test(f) && !f.endsWith('/index.html'));
  expect(files.length).toBeGreaterThan(50);
  for (const file of files) {
    const html = readFileSync(file, 'utf8');
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const text = main
      .replace(/<(a|code|pre|script|style)\b[\s\S]*?<\/\1>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/https?:\/\/\S+/g, ' ')
      // "ISO/IEC" is the official name of a standard, not a join of two ideas.
      .replace(/ISO\/IEC/g, 'ISO-IEC')
      .replace(/&[a-z#0-9]+;/gi, ' ');
    for (const m of text.matchAll(/.{0,30}(·|→|\p{L}\s*\/\s*\p{L}).{0,30}/gu)) bad.push(`${file}: ${m[0].trim()}`);
  }
  // The Turkish message file follows the same rule (aria labels and form texts included).
  for (const [key, value] of Object.entries(messages['tr-TR'])) {
    const v = String(value).replace(/https?:\/\/\S+/g, ' ');
    if (/·|→|\p{L}\s*\/\s*\p{L}/u.test(v)) bad.push(`tr-TR.json ${key}: ${v}`);
  }
  expect(bad).toEqual([]);
});
