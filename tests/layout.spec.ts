import { test, expect } from '@playwright/test';
import { PAGES, VIEWPORTS, SHORT_VIEWPORTS, open, pageOverflow, smallText, overlaps, setRootFontSize } from './helpers';

// Layout acceptance: 320 first, then wider. No page-level horizontal scroll,
// no readable text under 14px, one h1, no overlapping controls.
for (const p of PAGES) {
  test.describe(`layout /${p.path}`, () => {
    for (const vp of VIEWPORTS) {
      test(`no overflow, text >= 14px, no overlap at ${vp.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const res = await open(page, p.path);
        expect(res?.status()).toBe(200);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
        expect(await smallText(page, 14)).toEqual([]);
        expect(await overlaps(page)).toEqual([]);
      });
    }

    test('exactly one h1 and a main landmark', async ({ page }) => {
      await open(page, p.path);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main#main')).toHaveCount(1);
      await expect(page.locator('header')).toHaveCount(1);
      await expect(page.locator('footer')).toHaveCount(1);
      await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    });

    test('words are not split inside the line at 320', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await open(page, p.path);
      // No forced break rules anywhere.
      const forced = await page.evaluate(() =>
        Array.from(document.querySelectorAll('body *'))
          .filter((el) => {
            const s = getComputedStyle(el);
            return s.wordBreak === 'break-all' || s.overflowWrap === 'anywhere';
          })
          .map((el) => el.tagName),
      );
      expect(forced).toEqual([]);
    });
  });
}

// Short heights, landscape phones and enlarged root text.
for (const p of PAGES.filter((x) => ['', 'fiyatlandirma/', 'sss/', 'guvenlik-ve-uyum/'].includes(x.path))) {
  for (const vp of SHORT_VIEWPORTS) {
    test(`/${p.path} short or landscape ${vp.name}: no overflow, no overlap`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await open(page, p.path);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
      expect(await overlaps(page)).toEqual([]);
    });
  }
}

for (const p of PAGES) {
  for (const percent of [125, 200]) {
    for (const width of [320, 1366]) {
      test(`/${p.path} root text ${percent}% at ${width}: no overflow, no overlap`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
        await open(page, p.path);
        await setRootFontSize(page, percent);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(true))));
        expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
        expect(await overlaps(page)).toEqual([]);
        // Text grows with the root size; nothing drops under the enlarged 14px floor.
        expect(await smallText(page, (14 * percent) / 100)).toEqual([]);
      });
    }
  }
}

test('rotation keeps the open menu and focus on the menu button', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, '');
  const button = page.locator('#menu-button');
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({ width: 812, height: 375 });
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#site-nav')).toBeVisible();
  await expect(button).toBeFocused();
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator('#site-nav')).toBeVisible();
});
