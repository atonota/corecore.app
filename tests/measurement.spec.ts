import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, blockMeasurement, dataLayer } from './helpers';
import { GTM_ID, GTM_SCRIPT_URL } from '../src/site.config.mjs';
import { BASE_URL, LANGUAGE_ANSWERED_STATE } from '../playwright.config';

// Owner's decision, 26 December 2026: the site is measured with Google Analytics 4, Yandex Metrica and
// Microsoft Clarity, all loaded through Google Tag Manager, and only after consent. Every request to a
// measurement host is answered inside the test (blockMeasurement), so nothing reaches the network.

const GTM_URL = `${GTM_SCRIPT_URL}?id=${GTM_ID}`;
const de = JSON.parse(readFileSync('src/i18n/de-DE.json', 'utf8'));
const origin = new URL(BASE_URL).origin;
const MEASUREMENT_COOKIES = ['_ga', '_ga_TEST123', '_gid', '_ym_uid', '_ym_d', '_ym_isad', '_clck', '_clsk'];

// Version 2 of the stored choice: a choice made before the tools existed (version 1) is asked again.
const stored = (analytics: boolean, marketing: boolean, v = 2) => ({
  cookies: [],
  origins: [{ origin, localStorage: [{ name: 'site-consent', value: JSON.stringify({ v, analytics, marketing, date: new Date().toISOString() }) }, { name: 'site-language', value: 'closed' }] }],
});

/** The lazily loaded tag manager loader of this site (dist/_astro/measurement.<hash>.js). */
const LOADER_CHUNK = /\/_astro\/measurement[.-](?!cookies)[\w-]+\.js$/;

/** Every request that leaves the site's own origin, plus any request for the loader chunk. */
function foreign(page: Page) {
  const seen: string[] = [];
  page.on('request', (r) => {
    const u = r.url();
    if ((!u.startsWith(origin) && !u.startsWith('data:')) || LOADER_CHUNK.test(new URL(u).pathname)) seen.push(u);
  });
  return seen;
}
const offOrigin = (urls: string[]) => urls.filter((u) => !u.startsWith(origin));

const tagScripts = (page: Page) => page.locator('script[src*="googletagmanager"]');
const consentCalls = (layer: any[], kind: 'default' | 'update') => layer.filter((e) => Array.isArray(e) && e[0] === 'consent' && e[1] === kind).map((e) => e[2]);
const consentEvents = (layer: any[]) => layer.filter((e) => e && !Array.isArray(e) && e.event === 'consent_update');

async function nothingLoaded(page: Page, requests: string[]) {
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
  expect(await page.evaluate(() => document.cookie)).toBe('');
  await expect(tagScripts(page)).toHaveCount(0);
  expect(await dataLayer(page)).toBeNull();
}

test.describe('measurement: nothing before consent', () => {
  test.use({ storageState: LANGUAGE_ANSWERED_STATE });

  test('undecided: no request to another host, no cookie, no tag manager', async ({ page }) => {
    await blockMeasurement(page);
    const requests = foreign(page);
    await open(page, 'de');
    await expect(page.locator('[data-consent][data-open]')).toBeVisible();
    await nothingLoaded(page, requests);
  });

  test('reject all: no request to another host, no cookie, no tag manager, also after a reload', async ({ page }) => {
    await blockMeasurement(page);
    const requests = foreign(page);
    await open(page, 'en-gb');
    await page.getByRole('button', { name: JSON.parse(readFileSync('src/i18n/en-GB.json', 'utf8'))['consent.reject'] }).click();
    await nothingLoaded(page, requests);
    await page.reload();
    await nothingLoaded(page, requests);
  });
});

test.describe('measurement: after consent', () => {
  test.use({ storageState: LANGUAGE_ANSWERED_STATE });

  test('analytics only: one tag manager request, consent default before update, analytics granted, marketing denied', async ({ page }) => {
    const answered = await blockMeasurement(page);
    const requests = foreign(page);
    await open(page, 'de');
    await page.getByRole('button', { name: de['consent.settings'] }).click();
    await page.getByRole('checkbox', { name: new RegExp(de['consent.analytics']) }).check();
    await page.getByRole('button', { name: de['consent.save'] }).click();
    await expect(tagScripts(page)).toHaveCount(1);
    await page.waitForTimeout(300);
    expect(offOrigin(requests)).toEqual([GTM_URL]);
    expect(answered).toEqual([GTM_URL]);
    expect(await tagScripts(page).evaluate((s: HTMLScriptElement) => s.async)).toBe(true);

    const layer = (await dataLayer(page))!;
    const firstDefault = layer.findIndex((e) => Array.isArray(e) && e[0] === 'consent' && e[1] === 'default');
    const firstUpdate = layer.findIndex((e) => Array.isArray(e) && e[0] === 'consent' && e[1] === 'update');
    const gtmStart = layer.findIndex((e) => e && !Array.isArray(e) && e.event === 'gtm.js');
    expect(firstDefault).toBe(0);
    expect(firstUpdate).toBeGreaterThan(firstDefault);
    expect(gtmStart).toBeGreaterThan(firstUpdate);
    expect(consentCalls(layer, 'default')).toEqual([
      {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        functionality_storage: 'granted',
        security_storage: 'granted',
        wait_for_update: 500,
      },
    ]);
    expect(consentCalls(layer, 'update')).toEqual([{ analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }]);
    expect(consentEvents(layer)).toEqual([{ event: 'consent_update', consent_analytics: true, consent_marketing: false }]);
  });

  test('accept all, then reject: denied update, no second load, measurement cookies removed, no reload', async ({ page }) => {
    const answered = await blockMeasurement(page);
    await open(page, 'de');
    await page.getByRole('button', { name: de['consent.accept'] }).click();
    await expect(tagScripts(page)).toHaveCount(1);
    let layer = (await dataLayer(page))!;
    expect(consentCalls(layer, 'update').at(-1)).toEqual({ analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });

    // Stand-ins for the cookies the tools would set, plus one cookie that is not theirs.
    await page.evaluate((names) => {
      for (const name of [...names, 'keep_me']) document.cookie = `${name}=1; path=/`;
      (window as any).__sameDocument = true;
    }, MEASUREMENT_COOKIES);

    await page.locator('footer [data-consent-open]').click();
    await page.getByRole('button', { name: de['consent.reject'] }).click();
    await page.waitForTimeout(300);

    layer = (await dataLayer(page))!;
    expect(consentCalls(layer, 'default')).toHaveLength(1);
    expect(consentCalls(layer, 'update').at(-1)).toEqual({ analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    expect(consentEvents(layer).at(-1)).toEqual({ event: 'consent_update', consent_analytics: false, consent_marketing: false });
    expect(answered).toEqual([GTM_URL]);
    await expect(tagScripts(page)).toHaveCount(1);
    expect(await page.evaluate(() => (window as any).__sameDocument)).toBe(true);
    const left = (await page.context().cookies()).map((c) => c.name);
    expect(left).toEqual(['keep_me']);
  });
});

test.describe('measurement: more choices', () => {
  test.use({ storageState: LANGUAGE_ANSWERED_STATE });

  test('analytics only, then accept all: a second update and event, no second load', async ({ page }) => {
    const answered = await blockMeasurement(page);
    await open(page, 'de');
    await page.getByRole('button', { name: de['consent.settings'] }).click();
    await page.getByRole('checkbox', { name: new RegExp(de['consent.analytics']) }).check();
    await page.getByRole('button', { name: de['consent.save'] }).click();
    await expect(tagScripts(page)).toHaveCount(1);
    await page.locator('footer [data-consent-open]').click();
    await page.getByRole('button', { name: de['consent.accept'] }).click();
    await page.waitForTimeout(300);
    const layer = (await dataLayer(page))!;
    expect(consentCalls(layer, 'default')).toHaveLength(1);
    expect(consentCalls(layer, 'update')).toEqual([
      { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' },
      { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' },
    ]);
    expect(consentEvents(layer).map((e) => [e.consent_analytics, e.consent_marketing])).toEqual([
      [true, false],
      [true, true],
    ]);
    expect(answered).toEqual([GTM_URL]);
  });

  test('marketing only: the tag manager loads with analytics denied; leftover analytics cookies go', async ({ page, context }) => {
    const answered = await blockMeasurement(page);
    await context.addCookies([{ name: '_ga', value: 'old', url: origin }]);
    await open(page, 'en-gb');
    const en = JSON.parse(readFileSync('src/i18n/en-GB.json', 'utf8'));
    await page.getByRole('button', { name: en['consent.settings'] }).click();
    await page.getByRole('checkbox', { name: new RegExp(en['consent.marketing']) }).check();
    await page.getByRole('button', { name: en['consent.save'] }).click();
    await expect(tagScripts(page)).toHaveCount(1);
    const layer = (await dataLayer(page))!;
    expect(consentCalls(layer, 'update')).toEqual([{ analytics_storage: 'denied', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' }]);
    expect(answered).toEqual([GTM_URL]);
    expect(await context.cookies()).toEqual([]);
  });

  test('reject removes cookies left from an earlier consent without loading anything', async ({ page, context }) => {
    await blockMeasurement(page);
    await context.addCookies(MEASUREMENT_COOKIES.map((name) => ({ name, value: 'old', url: origin })));
    const requests = foreign(page);
    await open(page, 'de');
    await page.getByRole('button', { name: de['consent.reject'] }).click();
    await nothingLoaded(page, requests);
  });

  test('a withdrawal in another tab reaches the open page', async ({ page, context }) => {
    await blockMeasurement(page);
    await open(page, 'de');
    await page.getByRole('button', { name: de['consent.accept'] }).click();
    await expect(tagScripts(page)).toHaveCount(1);
    await page.evaluate(() => (document.cookie = '_ga=1; path=/'));

    const other = await context.newPage();
    await blockMeasurement(other);
    await open(other, 'de');
    await other.locator('footer [data-consent-open]').click();
    await other.getByRole('button', { name: de['consent.reject'] }).click();

    await expect
      .poll(async () => consentCalls((await dataLayer(page))!, 'update').at(-1))
      .toEqual({ analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    expect(await page.evaluate(() => (window as any).consent)).toMatchObject({ analytics: false, marketing: false });
    expect(await context.cookies()).toEqual([]);
    await expect(tagScripts(page)).toHaveCount(1);
  });
});

test.describe('measurement: stored consent', () => {
  test.use({ storageState: stored(true, false) });

  test('a stored analytics consent loads the tag manager once per page view', async ({ page }) => {
    const answered = await blockMeasurement(page);
    await open(page, 'tr');
    await expect(tagScripts(page)).toHaveCount(1);
    await page.waitForTimeout(300);
    expect(answered).toEqual([GTM_URL]);
    const layer = (await dataLayer(page))!;
    expect(consentCalls(layer, 'update')).toEqual([{ analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }]);
    expect(consentEvents(layer)).toHaveLength(1);
  });

  test('the 404 page never loads the tag manager, even with stored consent', async ({ page }) => {
    await blockMeasurement(page);
    const requests = foreign(page);
    const response = await page.goto('this-page-does-not-exist');
    expect(response!.status()).toBe(404);
    await page.waitForTimeout(500);
    expect(requests).toEqual([]);
    await expect(tagScripts(page)).toHaveCount(0);
    expect(await dataLayer(page)).toBeNull();
  });
});

test.describe('measurement: a choice from before the tools existed', () => {
  test.use({ storageState: stored(true, true, 1) });

  test('an old version 1 "accept all" does not load the tag manager; the banner asks again', async ({ page }) => {
    await blockMeasurement(page);
    const requests = foreign(page);
    await open(page, 'de');
    await expect(page.locator('[data-consent][data-open]')).toBeVisible();
    expect(await page.evaluate(() => (window as any).consent)).toMatchObject({ decided: false, analytics: false, marketing: false });
    await nothingLoaded(page, requests);
  });
});

test('the banner names the three tools in every language and says they load only after consent', () => {
  for (const locale of ['de-DE', 'en-GB', 'tr-TR']) {
    const m = JSON.parse(readFileSync(`src/i18n/${locale}.json`, 'utf8'));
    for (const tool of ['Google Analytics', 'Yandex Metrica', 'Microsoft Clarity']) expect(m['consent.text'], `${locale} ${tool}`).toContain(tool);
    expect(m['consent.text'], locale).not.toMatch(/today|heute|bugün/i);
    expect(m['footer.no_cookies'], locale).not.toMatch(/loads no|lädt keine|yüklemez/i);
  }
});

test('no built page carries the tag manager in its HTML; the loader lives only in its own script file', () => {
  const html: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) html.push(full);
    }
  };
  walk('dist');
  expect(html).toContain(join('dist', '404.html'));
  for (const file of html) expect(readFileSync(file, 'utf8'), file).not.toMatch(/googletagmanager|gtag\(|GTM-[A-Z0-9]+\.js|metrika/i);
  const chunks = readdirSync('dist/_astro').filter((f) => f.endsWith('.js') && readFileSync(join('dist/_astro', f), 'utf8').includes(GTM_SCRIPT_URL));
  expect(chunks.length).toBe(1);
  expect(chunks[0]).toMatch(/^measurement[.-](?!cookies)/);
  expect(readFileSync('dist/404.html', 'utf8')).not.toContain('data-gtm');
});
