import { test, expect } from '@playwright/test';
import { PAGES, model, LOCALE_CODES } from './helpers';
import { LOCALES } from '../src/data/registry.mjs';
import { tags, absoluteUrl, section, textOf } from './html';
import { SITE_BASE } from '../src/site.config.mjs';

// Search engine rules: self canonical, reciprocal absolute hreflang with x-default to German,
// a generated sitemap of exactly the published pages, a root page that forwards to /de.
const indexable = PAGES.filter((p) => !p.noindex);

test('every page: canonical, hreflang and language selector follow the content model', async ({ request }) => {
  const seen = new Map<string, Record<string, string>>();
  for (const p of PAGES) {
    const html = await (await request.get(p.url)).text();
    const links = tags(html, 'link');
    const canonical = links.filter((l) => l.rel === 'canonical').map((l) => l.href);
    // Regional codes and x-default; the language-only codes (en, de, tr, ru) repeat them (tests/seo-framework.spec.ts).
    const alternates = Object.fromEntries(links.filter((l) => l.rel === 'alternate' && l.hreflang && (l.hreflang.includes('-'))).map((l) => [l.hreflang, l.href]));
    const published = model.alternates(p.key).filter((a: any) => a.route);
    if (p.noindex) {
      expect(html, p.url).toMatch(/<meta name="robots" content="noindex, follow"/);
      expect(canonical, p.url).toEqual([]);
      expect(alternates, p.url).toEqual({});
    } else {
      expect(canonical, p.url).toEqual([absoluteUrl(p.url)]);
      const expected: Record<string, string> = Object.fromEntries(published.map((a: any) => [a.locale, absoluteUrl(a.route.url)]));
      const de = model.get(p.key, 'de-DE');
      if (de) expected['x-default'] = absoluteUrl(de.url);
      expect(alternates, p.url).toEqual(expected);
      for (const href of Object.values(alternates)) expect(href, p.url).toMatch(/^https:\/\//);
      seen.set(absoluteUrl(p.url), alternates);
    }
    // Language selector: Deutsch, English (UK), Türkçe, Русский; links go to the same record in the other locale.
    const list = section(html, /<ul class="sub-list" id="sub-language"[^>]*>/, '</ul>');
    const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    expect(items.map((i) => textOf(i.replace(/<span class="lang-note">[\s\S]*?<\/span>/, ''))), p.url).toEqual(LOCALES.map((l: any) => l.name));
    LOCALE_CODES.forEach((locale, i) => {
      const target = model.get(p.key, locale);
      if (locale === p.locale) expect(items[i], p.url).toContain('aria-current="true"');
      else if (target) expect(items[i], `${p.url} -> ${locale}`).toContain(`href="${SITE_BASE}${target.url}"`);
      else expect(items[i], `${p.url} -> ${locale}`).toContain('aria-disabled="true"');
    });
  }
  // Reciprocity: every page named as an alternate names this page back.
  for (const [url, alternates] of seen) {
    for (const [lang, href] of Object.entries(alternates)) {
      if (lang === 'x-default') continue;
      expect(seen.get(href)?.[lang], `${url} -> ${href}`).toBe(href);
      expect(Object.values(seen.get(href) || {}), `${href} names ${url}`).toContain(url);
    }
  }
});

test('an untranslated record: no alternate link, disabled option with "not yet available"', async ({ request }) => {
  const report = model.get('resource:mittelstand-report', 'de-DE');
  expect(report).toBeTruthy();
  expect(model.get('resource:mittelstand-report', 'tr-TR')).toBeUndefined();
  const html = await (await request.get(report.url)).text();
  expect(html).not.toContain('hreflang="tr-TR"');
  const list = section(html, /<ul class="sub-list" id="sub-language"[^>]*>/, '</ul>');
  expect(textOf(list)).toContain('Türkçe (Noch nicht verfügbar)');
  const en = await (await request.get(model.get('resource:mittelstand-report', 'en-GB').url)).text();
  expect(textOf(section(en, /<ul class="sub-list" id="sub-language"[^>]*>/, '</ul>'))).toContain('Türkçe (Not yet available)');
  // The Turkish listing does not show it either.
  const tr = await (await request.get(model.get('page:resources', 'tr-TR').url)).text();
  expect(tr).not.toContain('mittelstand');
});

test('sitemap.xml lists exactly the published, indexable pages and each one answers 200', async ({ request }) => {
  const xml = await (await request.get('sitemap.xml')).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(new Set(locs).size).toBe(locs.length);
  expect(locs.sort()).toEqual(indexable.map((p) => absoluteUrl(p.url)).sort());
  for (const loc of locs) {
    const local = loc.replace(new URL(SITE_BASE, loc).href, '');
    expect((await request.get(local)).status(), loc).toBe(200);
  }
  const robots = await (await request.get('robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${absoluteUrl('sitemap.xml')}`);
});

test('root page forwards to the German home page, is not indexed and has a visible link', async ({ request, page }) => {
  const res = await request.get('./');
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toMatch(/<meta name="robots" content="noindex, follow"/);
  expect(html).toMatch(new RegExp(`http-equiv="refresh" content="0; url=${SITE_BASE}de"`));
  expect(tags(html, 'link').find((l) => l.rel === 'canonical')?.href).toBe(absoluteUrl('de'));
  expect(html).toContain(`href="${SITE_BASE}de"`);
  await page.goto('./');
  await expect(page).toHaveURL(/\/de$/);
});

test('unknown address: status 404 with the page in every language', async ({ page }) => {
  const res = await page.goto('tr/olmayan-sayfa');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveCount(1);
  for (const lang of LOCALE_CODES) await expect(page.locator(`main [lang="${lang}"]`)).toHaveCount(1);
  await expect(page.locator('main a.btn')).toHaveCount(LOCALE_CODES.length);
  // Addresses with a trailing slash answer with an identical copy whose canonical has no slash.
  const copy = await page.request.get('de/produkte/');
  expect(copy.status()).toBe(200);
  expect(await copy.text()).toContain(`<link rel="canonical" href="${absoluteUrl('de/produkte')}"`);
});
