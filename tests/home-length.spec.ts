// Home page on a phone (approved findings, 27 December 2026). Before: about 44 screens at 320 x 640 and a
// screenshot above the headline. The details live on their own pages; the home page leads there.
import { expect, test } from '@playwright/test';
import { LOCALES, pagePath } from './form-state';
import { PAGES, model, open, pageOverflow, setRootFontSize } from './helpers';

for (const [width, height, screens] of [[320, 640, 21], [390, 844, 15], [640, 320, 30]]) {
  test(`the home page stays under ${screens} screens at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const locale of LOCALES) {
      await open(page, pagePath('home', locale));
      expect(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight), locale).toBeLessThanOrEqual(screens);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    }
  });
}

test('what left the home page stands on the platform page, and the home page leads to every detail page', async ({ page }) => {
  const moved = ['panel-alltag', 'ablauf', 'sicherheit', 'vergleich', 'zahlen', 'stimmen'];
  for (const locale of LOCALES) {
    const home = model.get('page:home', locale).tr.sections.map((s: any) => s.id);
    await open(page, pagePath('home', locale));
    for (const id of ['platform', 'products', 'solutions', 'customers', 'resources', 'trust', 'news'])
      expect(await page.locator(`main a[href^="/${pagePath(id, locale)}"]`).count(), `${locale} ${id}`).toBeGreaterThan(0);
    await expect(page.locator(`main a[href="/${pagePath('products', locale)}#preise"]`)).toBeVisible();
    // Shortened lists lead to the complete list, not only to single entries.
    for (const id of ['solutions', 'customers', 'resources'])
      await expect(page.locator(`main a[href="/${pagePath(id, locale)}"]`).first(), `${locale} ${id} list`).toBeVisible();
    await open(page, pagePath('platform', locale));
    for (const id of moved) {
      expect(home).not.toContain(id);
      await expect(page.locator(`main section#${id}`), `${locale} #${id}`).toBeVisible();
    }
  }
});

test('a phone shows no small screenshot on the cards of the home page and does not download one', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, pagePath('home', 'tr-TR'));
  const media = page.locator('main .card-media');
  expect(await media.count()).toBeGreaterThan(6);
  await page.locator('main .card').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await expect(page.locator('main .card-media:visible')).toHaveCount(0);
  expect(await media.locator('img').evaluateAll((els) => els.filter((el) => (el as HTMLImageElement).naturalWidth > 0).length)).toBe(0);
});

const headRecord = (p: (typeof PAGES)[number]) => model.get(p.key, p.locale).record;
const WITH_PHOTO = PAGES.filter((p) => p.type === 'page' && headRecord(p).image && !headRecord(p).image_wide_only);
const WIDE_ONLY = PAGES.filter((p) => headRecord(p).image_wide_only);
test('a head photo for wide screens only is neither shown nor downloaded on a phone and an upright tablet', async ({ page }) => {
  expect([...new Set(WIDE_ONLY.map((p) => p.key))].sort()).toEqual(['page:contact']);
  const photo = page.locator('main .page-head-media img');
  for (const [width, height, shown] of [[320, 640, false], [768, 1024, false], [1280, 800, true]] as const) {
    await page.setViewportSize({ width, height });
    for (const p of WIDE_ONLY) {
      await open(page, p.url);
      await page.waitForLoadState('networkidle');
      await expect(photo).toBeVisible({ visible: shown });
      await expect.poll(() => photo.evaluate((el) => (el as HTMLImageElement).naturalWidth > 0), `${p.url} ${width}`).toBe(shown);
    }
  }
});

test('phone and upright tablet: heading and lead come before the screenshot on every page', async ({ page }) => {
  for (const [width, height] of [[320, 640], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    for (const p of WITH_PHOTO) {
      await open(page, p.url);
      const lead = (await page.locator('main .lead').first().boundingBox())!;
      const photo = (await page.locator('main img[fetchpriority="high"]').boundingBox())!;
      const frame = (await page.locator('main :is(.hero-media, .page-head-media)').boundingBox())!;
      expect(frame.y, `${p.url} ${width}`).toBeGreaterThanOrEqual(lead.y + lead.height);
      // The panel text is 16 px in the file (1600 px wide): at 11 px or more it can be read.
      expect((photo.width / 1600) * 16, `${p.url} ${width}: size of the panel text`).toBeGreaterThanOrEqual(10.9);
      // The enlarged screenshot always fills its frame.
      expect(photo.x, p.url).toBeLessThanOrEqual(frame.x + 0.5);
      expect(photo.y, p.url).toBeLessThanOrEqual(frame.y + 0.5);
      expect(photo.x + photo.width, p.url).toBeGreaterThanOrEqual(frame.x + frame.width - 0.5);
      expect(photo.y + photo.height, p.url).toBeGreaterThanOrEqual(frame.y + frame.height - 0.5);
    }
  }
});

test('home: the approval proposal in the screenshot is inside its frame', async ({ page }) => {
  // Buttons "Approve" and "Cancel" of the proposal, in pixels of the file.
  const box = { left: 573, top: 612, right: 755, bottom: 658 };
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    await open(page, pagePath('home', 'de-DE'));
    const photo = (await page.locator('.hero-media img').boundingBox())!;
    const frame = (await page.locator('.hero-media').boundingBox())!;
    const s = photo.width / 1600;
    expect(photo.x + box.left * s).toBeGreaterThanOrEqual(frame.x);
    expect(photo.x + box.right * s).toBeLessThanOrEqual(frame.x + frame.width);
    expect(photo.y + box.top * s).toBeGreaterThanOrEqual(frame.y);
    expect(photo.y + box.bottom * s).toBeLessThanOrEqual(frame.y + frame.height);
  }
});

// Verdana is as wide as the fallback font of the Linux machines in CI, so a name that breaks there breaks here too.
for (const font of ['Outfit', 'the fallback font', 'a wide fallback font']) {
  test(`the names of the standards stand in full rows and never break inside a word, with ${font}`, async ({ page, browserName }) => {
    if (font !== 'Outfit') await page.route(/\.woff2/, (route) => route.abort());
    for (const width of [320, 360, 390, 414, 430, 540, 640, 767, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const size of [100, 200]) {
        await open(page, pagePath('home', 'de-DE'));
        if (size !== 100) await setRootFontSize(page, size);
        if (font === 'a wide fallback font') await page.addStyleTag({ content: ':root { --font-sans: Verdana, "DejaVu Sans", sans-serif }' });
        // At twice the text size in a fallback font, a name may use two lines, but only after its hyphen.
        const hyphen = size === 200 && font !== 'Outfit';
        const words = await page.locator('main .logo-word').evaluateAll((els, hyphen) =>
          els.map((el) => {
            const text = el.firstChild as Text;
            const broken = [...text.data.matchAll(hyphen ? /[^\s-]+-?/g : /\S+/g)].filter((m) => {
              const range = document.createRange();
              range.setStart(text, m.index);
              range.setEnd(text, m.index + m[0].length);
              return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1;
            });
            const { top, height } = el.getBoundingClientRect();
            return { broken: broken.map((m) => m[0]), top: Math.round(top), height: Math.round(height) };
          }), hyphen,
        );
        expect(words.flatMap((w) => w.broken), `${width} ${size}%`).toEqual([]);
        const rows = new Map<number, number[]>();
        for (const w of words) rows.set(w.top, [...(rows.get(w.top) ?? []), w.height]);
        const lengths = [...rows.values()].map((r) => r.length);
        expect(new Set(lengths).size, `${width} ${size}%: rows ${lengths}`).toBe(1);
        for (const row of rows.values()) expect(new Set(row).size).toBe(1);
        // Known and older than this list: in WebKit, at 320 px and twice the text size, the German headline is wider than
        // the page in a wide fallback font. Only there the list is measured alone; every other case measures the page.
        const knownHeadline = hyphen && width === 320 && browserName === 'webkit';
        const overflow = knownHeadline ? await page.locator('main .logos').evaluate((el) => el.scrollWidth - el.clientWidth) : await pageOverflow(page);
        expect(overflow, `${width} ${size}%`).toBeLessThanOrEqual(0);
      }
    }
  });
}

test('the ten names on the examples page fill their rows at every width and text size', async ({ page }) => {
  for (const width of [320, 414, 540, 767, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const size of [100, 200]) {
      await open(page, pagePath('customers', 'tr-TR'));
      if (size !== 100) await setRootFontSize(page, size);
      const tops = await page.locator('main .logo-word').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
      expect(tops).toHaveLength(10);
      const rows = [...new Set(tops)].map((top) => tops.filter((t) => t === top).length);
      expect(new Set(rows).size, `${width} ${size}%: rows ${rows}`).toBe(1);
      const wide = await page.locator('main .logo-word').evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent));
      expect(wide, `${width} ${size}%`).toEqual([]);
    }
  }
});

test('the twelve names on the home page need at most four rows on a large phone', async ({ page }) => {
  for (const width of [540, 640, 767]) {
    await page.setViewportSize({ width, height: 320 });
    await open(page, pagePath('home', 'de-DE'));
    const tops = await page.locator('main .logo-word').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(tops).toHaveLength(12);
    expect(new Set(tops).size, String(width)).toBeLessThanOrEqual(4);
  }
});

test('the short footer of the 404 page has the same spacing on a phone and on a tablet', async ({ page }) => {
  const space = async (width: number) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('tr/olmayan-sayfa');
    return page.locator('.site-footer').evaluate((el) => {
      const line = el.querySelector('.footer-bottom')!;
      return [getComputedStyle(el).paddingTop, getComputedStyle(el).paddingBottom, getComputedStyle(line).marginTop];
    });
  };
  const tablet = await space(768);
  expect(tablet[2]).toBe('32px');
  expect(await space(320)).toEqual(tablet);
});
