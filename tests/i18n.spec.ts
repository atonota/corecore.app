import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PAGES, LOCALE_CODES, open, frame, pageOverflow, overlaps, spilled } from './helpers';
import { mainOf, textOf, tags } from './html';
import { formatDate, formatPrice } from '../src/i18n/format.mjs';

// GILT: message files, glossary, locale formats, language purity, glyph coverage,
// logical CSS properties and the pseudo-localised build.
const messages = Object.fromEntries(LOCALE_CODES.map((l) => [l, JSON.parse(readFileSync(`src/i18n/${l}.json`, 'utf8'))]));

test('message files have identical, non-empty keys', () => {
  const keys = (l: string) => Object.keys(messages[l]).sort();
  for (const l of LOCALE_CODES) {
    expect(keys(l), l).toEqual(keys('de-DE'));
    for (const [k, v] of Object.entries(messages[l])) expect(String(v).trim(), `${l} ${k}`).not.toBe('');
    // Named placeholders match the source locale.
    for (const k of keys(l)) {
      const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(names(messages[l][k]), `${l} ${k}`).toEqual(names(messages['de-DE'][k]));
    }
  }
});

test('listing counts use the plural rules of the page locale', async ({ request }) => {
  const one: Record<string, string> = { 'de-DE': 'veröffentlichter Eintrag', 'en-GB': 'published entry', 'tr-TR': 'yayımlanmış kayıt' };
  for (const p of PAGES.filter((x) => ['page:products', 'page:careers', 'page:news'].includes(x.key))) {
    const html = await (await request.get(p.url)).text();
    const m = html.match(/<p class="listing-count">([^<]+)<\/p>/);
    expect(m, p.url).toBeTruthy();
    const n = Number(m![1].match(/\d+/)![0]);
    const category = new Intl.PluralRules(p.locale).select(n);
    expect(m![1], p.url).toBe(messages[p.locale][`listing.count.${category in { one: 1 } && messages[p.locale]['listing.count.one'] ? category : 'other'}`].replace('{count}', String(n)));
    if (n === 1) expect(m![1]).toContain(one[p.locale]);
  }
});

test('glossary has every term in all three languages', () => {
  const glossary = JSON.parse(readFileSync('src/i18n/glossary.json', 'utf8'));
  expect(glossary.terms.length).toBeGreaterThan(10);
  for (const term of glossary.terms) for (const l of LOCALE_CODES) expect(String(term[l] || '').trim(), `${term.id} ${l}`).not.toBe('');
});

const STOPWORDS: Record<string, RegExp> = {
  'de-DE': /(?<!\p{L})(und|der|die|das|nicht|mit|für|ist|eine|oder|Sie)(?!\p{L})/u,
  'en-GB': /(?<!\p{L})(the|The|and|with|your|you|You|are|this|This|that|from|which|our|Our)(?!\p{L})/u,
  'tr-TR': /(?<!\p{L})(ve|bir|bu|Bu|için|ile|değil|olarak|gibi|daha)(?!\p{L})/u,
};

test('every page: right lang, dates and prices in the page locale, no other language in the main text', async ({ request }) => {
  for (const p of PAGES) {
    const html = await (await request.get(p.url)).text();
    expect(html, p.url).toContain(`<html lang="${p.locale}"`);
    for (const m of html.matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">([^<]+)<\/time>/g)) {
      expect(m[2], `${p.url} ${m[1]}`).toBe(formatDate(p.locale, m[1]));
    }
    for (const m of html.matchAll(/<p class="plan-price">([^<]+)<\/p>/g)) {
      const value = Number(m[1].replace(/[^\d]/g, ''));
      expect(m[1], p.url).toBe(formatPrice(p.locale, value));
    }
    const text = textOf(mainOf(html));
    for (const [locale, words] of Object.entries(STOPWORDS)) {
      if (locale === p.locale) continue;
      const hit = text.match(words);
      expect(hit?.[0] ?? null, `${p.url} contains ${locale} word in: ${hit ? text.slice(Math.max(0, hit.index! - 40), hit.index! + 40) : ''}`).toBeNull();
    }
  }
});

test('every character on every page is covered by the self-hosted Outfit faces', async ({ request }) => {
  const home = await (await request.get('de')).text();
  const css = (await Promise.all(tags(home, 'link').filter((l) => l.rel === 'stylesheet').map(async (l) => (await request.get(l.href)).text()))).join('\n');
  const ranges: [number, number][] = [];
  for (const block of css.match(/@font-face\s*{[^}]*}/g) || []) {
    if (!/Outfit/.test(block)) continue;
    const range = block.match(/unicode-range:\s*([^;}]+)/)?.[1] || '';
    for (const part of range.split(',')) {
      const [a, b] = part.trim().replace(/^U\+/i, '').split('-');
      // "U+??" is a wildcard range (U+00 to U+FF).
      ranges.push([parseInt(a.replace(/\?/g, '0'), 16), parseInt((b || a).replace(/\?/g, 'F'), 16)]);
    }
  }
  expect(ranges.length).toBeGreaterThan(5);
  const missing = new Set<string>();
  for (const p of PAGES) {
    const text = textOf((await (await request.get(p.url)).text()).replace(/<svg[\s\S]*?<\/svg>/g, ''));
    for (const ch of text) {
      const cp = ch.codePointAt(0)!;
      if (cp < 0x20) continue;
      if (!ranges.some(([a, b]) => cp >= a && cp <= b)) missing.add(`${ch} U+${cp.toString(16)} on ${p.url}`);
    }
  }
  expect([...missing]).toEqual([]);
});

test('styles use logical properties only', () => {
  const css = readFileSync('src/styles/global.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const physical = css.match(/^\s*(margin|padding|border)-(left|right)\b.*|^\s*(left|right)\s*:.*|text-align:\s*(left|right)|float:\s*(left|right)|border-(top|bottom)-(left|right)-radius/gm);
  expect(physical).toBeNull();
});

// Pseudo-localised build: every interface string 40 percent longer with accents.
const PSEUDO_PAGES = ['de', 'de/produkte', 'de/produkte/plattform', 'de/kontakt', 'de/trust-center', 'de/sitemap', 'en-gb/company', 'tr/destek'];
for (const url of PSEUDO_PAGES) {
  test(`pseudo-localised /${url}: no overflow, no clipped text, no overlap @pseudo`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, url);
    // The pseudo build really is expanded.
    await expect(page.locator('.skip-link')).toHaveText(/^\[.*\]$/);
    for (const width of [320, 375, 768, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await frame(page);
      expect(await pageOverflow(page), `overflow at ${width}`).toBeLessThanOrEqual(0);
      expect(await spilled(page), `clipped at ${width}`).toEqual([]);
      expect(await overlaps(page), `overlap at ${width}`).toEqual([]);
    }
    await page.setViewportSize({ width: 320, height: 568 });
    await page.locator('#menu-button').click();
    for (const toggle of await page.locator('#site-menu .sub-toggle').all()) await toggle.click();
    await frame(page);
    expect(await spilled(page), 'menu open').toEqual([]);
    expect(await pageOverflow(page), 'menu open').toBeLessThanOrEqual(0);
  });
}
