import { test, expect } from '@playwright/test';
import {
  PAGES,
  TEMPLATE_PAGES,
  GERMAN_PAGES,
  VIEWPORTS,
  SHORT_VIEWPORTS,
  open,
  frame,
  pageOverflow,
  smallText,
  overlaps,
  spilled,
  setRootFontSize,
} from './helpers';

// Layout acceptance: 320 first, then wider. No page-level horizontal scroll,
// no readable text under 14px, no overlapping controls, one h1, correct language.
for (const p of PAGES) {
  test(`/${p.url}: every width, text >= 14px, one h1, landmarks, lang`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const res = await open(page, p.url);
    expect(res?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', p.locale);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main#main')).toHaveCount(1);
    await expect(page.locator('body > header')).toHaveCount(1);
    await expect(page.locator('body > footer')).toHaveCount(1);
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await frame(page);
      expect(await pageOverflow(page), `overflow at ${vp.name}`).toBeLessThanOrEqual(0);
      expect(await smallText(page, 14), `small text at ${vp.name}`).toEqual([]);
      expect(await overlaps(page), `overlap at ${vp.name}`).toEqual([]);
    }
    // No forced break rules anywhere (words break only at syllables or, as a last resort, unbreakable strings).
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

  test(`/${p.url}: 200% root text at 320 and 1366, no overflow or overlap`, async ({ page }) => {
    for (const width of [320, 1366]) {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
      await open(page, p.url);
      await setRootFontSize(page, 200);
      await frame(page);
      expect(await pageOverflow(page), `overflow at ${width}`).toBeLessThanOrEqual(0);
      expect(await overlaps(page), `overlap at ${width}`).toEqual([]);
      expect(await smallText(page, 28), `small text at ${width}`).toEqual([]);
    }
  });
}

// German is the longest language: nothing spills out of its box at 320 px.
for (const p of GERMAN_PAGES) {
  test(`German worst case /${p.url} at 320: no clipped or spilling text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, p.url);
    expect(await spilled(page)).toEqual([]);
    const menu = page.locator('#menu-button');
    await menu.click();
    await frame(page);
    expect(await spilled(page), 'menu open').toEqual([]);
  });
}

// Short heights, landscape phones, the open menu and 200% text, per template and locale.
for (const p of TEMPLATE_PAGES) {
  test(`/${p.url}: short and landscape heights, open menu, 200% text`, async ({ page }) => {
    await page.setViewportSize({ width: SHORT_VIEWPORTS[0].width, height: SHORT_VIEWPORTS[0].height });
    await open(page, p.url);
    for (const vp of SHORT_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await frame(page);
      expect(await pageOverflow(page), vp.name).toBeLessThanOrEqual(0);
      expect(await overlaps(page), vp.name).toEqual([]);
    }
    await page.setViewportSize({ width: 568, height: 320 });
    await page.locator('#menu-button').click();
    await expect(page.locator('#site-menu')).toBeVisible();
    for (const toggle of await page.locator('#site-menu .sub-toggle').all()) await toggle.click();
    await frame(page);
    expect(await pageOverflow(page), 'menu open').toBeLessThanOrEqual(0);
    expect(await overlaps(page), 'menu open').toEqual([]);
    await setRootFontSize(page, 200);
    await frame(page);
    expect(await pageOverflow(page), '200% with menu').toBeLessThanOrEqual(0);
    expect(await overlaps(page), '200% with menu').toEqual([]);
  });
}

test('rotation keeps the open menu and focus on the menu button', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, 'de');
  const button = page.locator('#menu-button');
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({ width: 812, height: 375 });
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#site-menu')).toBeVisible();
  await expect(button).toBeFocused();
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator('#site-menu')).toBeVisible();
});

test('header: German labels fit in one row at 1366, the menu disclosure takes over when they do not', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, 'de');
  await expect(page.locator('#menu-button')).toBeHidden();
  await expect(page.locator('#site-menu')).toBeVisible();
  expect(await overlaps(page)).toEqual([]);
  // Narrower than the German labels need: the content-driven switch shows the menu button.
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect(page.locator('#menu-button')).toBeVisible();
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
  // Larger text at the same width also switches back to the disclosure instead of overflowing.
  await page.setViewportSize({ width: 1366, height: 900 });
  await setRootFontSize(page, 150);
  await expect(page.locator('#menu-button')).toBeVisible();
  expect(await overlaps(page)).toEqual([]);
});
