import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PAGES, LOCALE_CODES, open, frame, pageOverflow, overlaps, spilled } from './helpers';
import { mainOf, textOf, tags } from './html';
import { formatDate, formatPrice } from '../src/i18n/format.mjs';

// GILT: message files, glossary, locale formats, language purity, glyph coverage,
// logical CSS properties and the pseudo-localised build.
const messages = Object.fromEntries(LOCALE_CODES.map((l) => [l, JSON.parse(readFileSync(`src/i18n/${l}.json`, 'utf8'))]));

test('message files have identical, non-empty keys', () => {
  // Plural messages ("<key>.one", "<key>.other") follow each language's Intl.PluralRules categories: German,
  // English and Turkish need one and other, Russian needs one, few, many and other. So the category part is
  // compared as "<plural>", and each language must hold every category it needs.
  const CATEGORY = /\.(zero|one|two|few|many|other)$/;
  const pluralBases = (l: string) => new Set(Object.keys(messages[l]).filter((k) => k.endsWith('.one')).map((k) => k.slice(0, -'.one'.length)));
  const sourcePlurals = pluralBases('de-DE');
  const baseOf = (k: string) => k.replace(CATEGORY, '');
  const shape = (l: string) => [...new Set(Object.keys(messages[l]).map((k) => (sourcePlurals.has(baseOf(k)) ? `${baseOf(k)}.<plural>` : k)))].sort();
  const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const l of LOCALE_CODES) {
    expect(shape(l), l).toEqual(shape('de-DE'));
    for (const [k, v] of Object.entries(messages[l])) expect(String(v).trim(), `${l} ${k}`).not.toBe('');
    const needed = new Intl.PluralRules(l).resolvedOptions().pluralCategories;
    for (const base of sourcePlurals) {
      for (const c of needed) expect(messages[l], `${l} ${base}.${c}`).toHaveProperty([`${base}.${c}`]);
      // No category the language does not use.
      const extra = Object.keys(messages[l]).filter((k) => baseOf(k) === base && !needed.includes(k.slice(base.length + 1) as Intl.LDMLPluralRule));
      expect(extra, `${l} ${base}`).toEqual([]);
    }
    // Named placeholders match the source locale (a plural form matches the source's "other" form).
    for (const k of Object.keys(messages[l])) {
      const source = sourcePlurals.has(baseOf(k)) ? `${baseOf(k)}.other` : k;
      expect(names(messages[l][k]), `${l} ${k}`).toEqual(names(messages['de-DE'][source]));
    }
  }
});

test('glossary has every term in every site language', () => {
  const glossary = JSON.parse(readFileSync('src/i18n/glossary.json', 'utf8'));
  expect(glossary.terms.length).toBeGreaterThan(10);
  for (const term of glossary.terms) for (const l of LOCALE_CODES) expect(String(term[l] || '').trim(), `${term.id} ${l}`).not.toBe('');
});

const STOPWORDS: Record<string, RegExp> = {
  'de-DE': /(?<!\p{L})(und|der|die|das|nicht|mit|für|ist|eine|oder|Sie)(?!\p{L})/u,
  'en-GB': /(?<!\p{L})(the|The|and|with|your|you|You|are|this|This|that|from|which|our|Our)(?!\p{L})/u,
  'tr-TR': /(?<!\p{L})(ve|bir|bu|Bu|için|ile|değil|olarak|gibi|daha)(?!\p{L})/u,
  'ru-RU': /(?<!\p{L})(и|не|что|для|это|Это|как|или|если|Если)(?!\p{L})/u,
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
