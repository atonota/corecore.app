import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PAGES, model, open } from './helpers';
import { readContent } from '../scripts/content-data.mjs';
import { DETAILS } from '../src/data/registry.mjs';
import { prefixOf } from '../src/lib/model.mjs';
import { SITE_BASE } from '../src/site.config.mjs';
import { findBanned } from '../scripts/white-label-guard.mjs';
import { FORM_ON, NEEDS_FORM } from './form-state';

// Batch 2 (owner's feedback, 1 December 2026): branded checkbox, one radius and spacing scale for
// cards and controls, levelled job titles with redirects, question headings in the reader's voice.

const url = (key: string, locale: string) => model.get(key, locale).url as string;

// ---------- Branded checkbox ----------
test.describe('checkbox', { tag: '@form' }, () => {
  test.skip(!FORM_ON, NEEDS_FORM);
  for (const scheme of ['light', 'dark'] as const) {
    test(`consent checkbox: token box, drawn check, clear gap, aligned to the first line, space before the link (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, 'de/kontakt');
      const row = page.locator('[data-field="consent"] .check');
      const box = row.locator('.check-box');
      const label = row.locator('.check-label');
      const geo = await row.evaluate((el) => {
        const b = el.querySelector('.check-box')!.getBoundingClientRect();
        const l = el.querySelector('.check-label')!.getBoundingClientRect();
        const lh = parseFloat(getComputedStyle(el.querySelector('.check-label')!).lineHeight);
        const r = el.getBoundingClientRect();
        const link = el.parentElement!.querySelector('.check-link')!.getBoundingClientRect();
        const s = getComputedStyle(el.querySelector('.check-box')!);
        return { gap: l.left - b.right, boxH: b.height, boxW: b.width, firstLineMid: l.top + lh / 2, boxMid: b.top + b.height / 2, rowH: r.height, linkGap: link.top - r.bottom, radius: parseFloat(s.borderTopLeftRadius), border: parseFloat(s.borderTopWidth) };
      });
      expect(geo.boxW).toBeCloseTo(20, 0);
      expect(geo.boxH).toBeCloseTo(20, 0);
      expect(geo.gap).toBeGreaterThanOrEqual(11);
      expect(Math.abs(geo.firstLineMid - geo.boxMid)).toBeLessThanOrEqual(1.5);
      expect(geo.rowH).toBeGreaterThanOrEqual(44);
      expect(geo.linkGap).toBeGreaterThanOrEqual(4);
      expect(geo.radius).toBeGreaterThan(0);
      expect(geo.radius).toBeLessThanOrEqual(6);
      expect(geo.border).toBe(2);
      // States: unchecked shows no check; clicking the label text checks it and draws the mark.
      const before = await box.evaluate((el) => getComputedStyle(el).backgroundColor);
      await label.click();
      await expect(row.locator('input')).toBeChecked();
      // The colour and the check mark change through a short transition. On a busy runner WebKit can report the
      // start value for longer than a fixed wait, so wait for the settled state instead.
      await expect.poll(() => box.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(before);
      await expect.poll(() => box.evaluate((el) => parseFloat(getComputedStyle(el.querySelector('svg')!).strokeDashoffset))).toBe(0);
      // Hover changes the border colour; it reverses.
      // Uncheck, move the pointer away and read the border once it has stopped changing.
      await label.click();
      await expect(row.locator('input')).not.toBeChecked();
      await page.mouse.move(0, 0);
      const border = () => box.evaluate((el) => getComputedStyle(el).borderTopColor);
      let idle = await border();
      await expect
        .poll(async () => {
          const previous = idle;
          await page.waitForTimeout(100);
          idle = await border();
          return idle === previous;
        })
        .toBe(true);
      await row.hover();
      await expect.poll(border).not.toBe(idle);
    });
  }

  test('invalid state: an unticked required box gets the danger border and the error text', async ({ page }) => {
    await open(page, 'de/kontakt');
    await page.locator('form[data-form="contact"] button[type="submit"]').click();
    const box = page.locator('[data-field="consent"] .check-box');
    const danger = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-danger').trim());
    const probe = await page.evaluate((c) => {
      const d = document.createElement('div');
      d.style.color = c;
      document.body.append(d);
      const v = getComputedStyle(d).color;
      d.remove();
      return v;
    }, danger);
    // The border colour fades in with the motion tokens; wait for the settled state.
    await expect.poll(() => box.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(probe);
  });

  test('focus: a bar under the row, never a ring around the box', async ({ page, browserName }) => {
    await open(page, 'de/kontakt');
    const input = page.locator('[data-field="consent"] input');
    await input.focus();
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(input).toBeFocused();
    const style = await page.locator('[data-field="consent"] .check').evaluate((el) => getComputedStyle(el).boxShadow);
    expect(style).toMatch(/inset/);
    const ring = await page.locator('[data-field="consent"] .check-box').evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(ring).toBe('none');
  });

  test('without JavaScript the native checkbox still works', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('de/kontakt');
    await page.locator('[data-field="consent"] .check-label').click();
    await expect(page.locator('[data-field="consent"] input')).toBeChecked();
    await context.close();
  });
});

// ---------- One radius and spacing scale ----------
test('cards share one radius and padding', async ({ page }) => {
  const tokens = readFileSync('src/styles/tokens.css', 'utf8');
  expect(tokens).toMatch(/--card-radius:/);
  expect(tokens).toMatch(/--control-radius:/);
  const radii = new Set<string>();
  const pads = new Set<string>();
  for (const path of ['de', 'de/trust-center', 'de/unternehmen/investor-relations', 'de/sitemap', 'de/loesungen']) {
    await open(page, path);
    const r = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main :is(.card, .feature, .plan, .step, .quote, .status-tile, .cert, .sitemap-group, .bento-item:not(.bento-item--lead), .faq details)')).map((el) => getComputedStyle(el).borderTopLeftRadius),
    );
    r.forEach((v) => radii.add(v));
    const p = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main :is(.card:not(.card--span3, .card--featured) .card-body, .feature, .step, .quote, .status-tile, .cert, .sitemap-group, .bento-item:not(.bento-item--lead))')).map((el) => getComputedStyle(el).paddingTop),
    );
    p.forEach((v) => pads.add(v));
  }
  expect([...radii]).toEqual([[...radii][0]]);
  expect([...pads]).toEqual([[...pads][0]]);
});

test('form controls share one control radius', { tag: '@form' }, async ({ page }) => {
  test.skip(!FORM_ON, NEEDS_FORM);
  await open(page, 'de/kontakt');
  const controls = await page.evaluate(() =>
    Array.from(document.querySelectorAll('form :is(input:not([type="radio"], [type="checkbox"], [type="hidden"]), textarea, [role="combobox"])')).map((el) => getComputedStyle(el).borderTopLeftRadius),
  );
  expect(new Set(controls).size).toBe(1);
});

// ---------- Job titles ----------
const LEVELS: Record<string, RegExp> = {
  'de-DE': /^(Junior|Mid-Level|Senior|Lead) .+\(m\/w\/d\)$/,
  'en-GB': /^(Junior|Mid-level|Senior|Lead) /,
  'tr-TR': /^(Junior|Mid-Level|Kıdemli|Lead) /,
};
// Every job record, published or draft: a draft is the next ad, so its title follows the same rule.
const JOB_RECORDS: any[] = readContent().collections.jobs;

test('job titles name level, stack and role; no framework name in a title', () => {
  expect(JOB_RECORDS.length).toBeGreaterThan(0);
  for (const locale of Object.keys(LEVELS)) {
    for (const record of JOB_RECORDS) {
      const title = record.translations[locale].title;
      expect(title, title).toMatch(LEVELS[locale]);
      expect(findBanned(title), title).toEqual([]);
    }
  }
});

test('no invented role is published; while no role is open, the careers page says so instead of a table', async ({ browser }) => {
  // Owner's decision (26 December 2026): no approved open position exists, so every sample job stays a draft.
  for (const record of JOB_RECORDS) {
    if (!record.demo) continue;
    for (const locale of Object.keys(LEVELS)) expect(record.translations[locale].status, `${record.id} ${locale}`).toBe('draft');
  }
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const locale of Object.keys(LEVELS)) {
    const jobs = model.children('job', locale);
    await page.goto(url('page:careers', locale));
    if (jobs.length === 0) {
      await expect(page.locator('table.jobs')).toHaveCount(0);
      await expect(page.locator('main .chips .chip-choice')).toHaveCount(0);
      const section = model.get('page:careers', locale).tr.sections.find((s: any) => s.layout === 'jobs');
      await expect(page.locator('main .list-empty')).toHaveText(section.empty);
      continue;
    }
    // With open roles: the table shows the level and filters by level without JavaScript.
    await expect(page.locator('table.jobs thead th')).toHaveCount(5);
    const rows = await page.locator('table.jobs tbody tr').count();
    await page.locator('.chips .chip-choice').nth(1).click();
    const shown = await page.locator('table.jobs tbody tr').evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none').length);
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThanOrEqual(rows);
  }
  await context.close();
});

test('former job addresses forward to the new ones and stay out of the sitemap', async ({ request }) => {
  const sitemap = await (await request.get('sitemap.xml')).text();
  for (const p of PAGES.filter((p) => p.type === 'job')) {
    const r = model.get(p.key, p.locale);
    for (const slug of (r.tr as any).former_slugs ?? []) {
      const old = p.url.replace(/[^/]+$/, slug);
      const html = await (await request.get(old)).text();
      expect(html, old).toContain(`http-equiv="refresh" content="0; url=${SITE_BASE}${p.url}"`);
      expect(html, old).toMatch(/noindex/);
      expect(sitemap).not.toContain(`/${old}<`);
    }
  }
});

test('an unpublished role has no page: its address and its former addresses are gone, not forwarded', async ({ request }) => {
  const sitemap = await (await request.get('sitemap.xml')).text();
  for (const record of JOB_RECORDS) {
    for (const locale of Object.keys(LEVELS)) {
      const tr = record.translations[locale];
      if (tr.status === 'published') continue;
      const path = (slug: string) => `${prefixOf(locale)}${(DETAILS as any).job.paths[locale].replace('{slug}', slug)}`;
      for (const slug of [tr.slug, ...(tr.former_slugs ?? [])]) {
        const response = await request.get(path(slug));
        expect(response.status(), path(slug)).toBe(404);
        expect(sitemap, path(slug)).not.toContain(`/${path(slug)}<`);
      }
    }
  }
});

// ---------- Question headings in the reader's voice (METIN-DUZELTMELERI.md) ----------
test('Turkish question headings about what the reader does use the first person; no "katkı vermek"', async ({ request }) => {
  for (const p of PAGES.filter((p) => p.locale === 'tr-TR')) {
    const html = await (await request.get(p.url)).text();
    expect(html, p.url).not.toMatch(/katkı ver/i);
    for (const m of html.matchAll(/<(h[1-4]|summary)[^>]*>([\s\S]*?)<\/\1>/g)) {
      const text = m[2].replace(/<[^>]+>/g, '').trim();
      expect(text, p.url).not.toMatch(/(nasıl|nereden|neleri|ne) [^?]*(ırsınız|irsiniz|ursunuz|ürsünüz|arsınız|ersiniz|acaksınız|eceksiniz)\?$/i);
    }
  }
});

// ---------- Form field surface (TUR4.md section 9) ----------
for (const scheme of ['light', 'dark'] as const) {
  test(`form fields have their own surface, never the page or card colour, with a 3:1 border (${scheme})`, { tag: '@form' }, async ({ page }) => {
    test.skip(!FORM_ON, NEEDS_FORM);
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await open(page, 'de/kontakt');
    const read = await page.evaluate(() => {
      const bg = (el: Element) => getComputedStyle(el).backgroundColor;
      const probe = (v: string) => {
        const d = document.createElement('div');
        d.style.background = `var(${v})`;
        document.body.append(d);
        const c = getComputedStyle(d).backgroundColor;
        d.remove();
        return c;
      };
      const fields = Array.from(document.querySelectorAll('form :is(input[type="text"], input[type="email"], textarea, [role="combobox"], .check-box)')).map((el) => ({ bg: bg(el), border: getComputedStyle(el).borderTopColor }));
      return { fields, page: probe('--c-bg'), card: probe('--c-surface') };
    });
    const lum = (c: string) => {
      const [r, g, b] = c.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: string, b: string) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    expect(read.fields.length).toBeGreaterThanOrEqual(5);
    for (const f of read.fields) {
      expect(f.bg).not.toBe(read.page);
      expect(f.bg).not.toBe(read.card);
      expect(ratio(f.border, f.bg), `border on field ${f.border} ${f.bg}`).toBeGreaterThanOrEqual(3);
      expect(ratio(f.border, read.card), 'border on card').toBeGreaterThanOrEqual(3);
    }
  });
}
