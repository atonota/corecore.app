import { test, expect } from '@playwright/test';
import { PAGES, open } from './helpers';

// Internal links resolve, no invented prices or contact channels,
// honest status badges and draft notices on legal pages.

const checked = new Map<string, number>();

for (const p of PAGES) {
  test(`internal links on /${p.path} resolve`, async ({ page, request, baseURL }) => {
    await open(page, p.path);
    const origin = new URL(baseURL!).origin;
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).href));
    const internal = [...new Set(hrefs.filter((h) => h.startsWith(origin)).map((h) => h.split('#')[0]))];
    expect(internal.length).toBeGreaterThan(5);
    for (const href of internal) {
      let status = checked.get(href);
      if (status === undefined) {
        status = (await request.get(href)).status();
        checked.set(href, status);
      }
      expect(status, href).toBe(200);
      expect(href.endsWith('/') || /\.[a-z0-9]+$/i.test(href), `trailing slash: ${href}`).toBe(true);
    }
    // In-page anchors point at existing ids.
    const missing = await page.$$eval('a[href^="#"]', (as) =>
      as.map((a) => a.getAttribute('href')!.slice(1)).filter((id) => id && !document.getElementById(id)),
    );
    expect(missing).toEqual([]);
  });

  test(`no price figures, no invented contact on /${p.path}`, async ({ page }) => {
    await open(page, p.path);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/(₺|\bTL\b|\bTRY\b\s*\d|\d[\d.,]*\s*(TL|₺|USD|EUR|€|\$)|[$€]\s*\d)/);
    expect(await page.locator('a[href^="mailto:"], a[href^="tel:"], form').count()).toBe(0);
    // Every page shows the product status notice in the footer.
    await expect(page.locator('footer')).toContainText('henüz kullanıma açık değil');
  });
}

test('pricing page says prices are not announced', async ({ page }) => {
  await open(page, 'fiyatlandirma/');
  await expect(page.locator('main')).toContainText('Fiyatlar henüz açıklanmadı');
  for (const plan of ['Başlangıç', 'Büyüme', 'Kurumsal', 'Deneme']) {
    await expect(page.locator('main h2, main h3').filter({ hasText: plan }).first()).toBeVisible();
  }
});

test('legal pages carry the draft notice', async ({ page }) => {
  for (const path of ['yasal/gizlilik/', 'yasal/cerez/', 'yasal/kullanim-kosullari/', 'yasal/kvkk-aydinlatma/']) {
    await open(page, path);
    await expect(page.locator('main')).toContainText('Taslak: hukukçu onayı bekliyor');
  }
});

test('status badges use only the three documented labels', async ({ page }) => {
  for (const path of ['', 'uygulamalar/', 'ozellikler/', 'guvenlik-ve-uyum/', 'kurumsal/']) {
    await open(page, path);
    const labels = await page.locator('.status').allInnerTexts();
    expect(labels.length, path).toBeGreaterThan(0);
    for (const label of labels) expect(['Hazır', 'Geliştiriliyor', 'Planlandı']).toContain(label.trim());
  }
});

test('FAQ has at least ten questions', async ({ page }) => {
  await open(page, 'sss/');
  expect(await page.locator('main details > summary').count()).toBeGreaterThanOrEqual(10);
});

test('robots.txt and sitemap exist', async ({ request }) => {
  const robots = await request.get('robots.txt');
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain('Sitemap:');
  const sitemap = await request.get('sitemap-index.xml');
  expect(sitemap.status()).toBe(200);
});

test('unknown address shows the custom 404 page', async ({ page }) => {
  const res = await page.goto('olmayan-sayfa/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toContainText('bulunamadı');
  await expect(page.locator('main a[href$="/corecore.app/"], main a.btn').first()).toBeVisible();
});
