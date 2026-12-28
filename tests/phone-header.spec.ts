// Phone header (owner's approved finding, 27 December 2026): one row with logo and menu button. The
// conversation button sits in the menu and in the first section of the home page.
import { expect, test } from '@playwright/test';
import { LOCALES, pagePath } from './form-state';
import { blockMeasurement, open, pageOverflow, setRootFontSize } from './helpers';
import { LANGUAGE_ANSWERED_STATE } from '../playwright.config';

const SIZES = [{ width: 320, height: 640 }, { width: 360, height: 740 }, { width: 390, height: 844 }, { width: 640, height: 320 }, { width: 768, height: 1024 }];

test('the closed header is one row and shows no conversation button', async ({ page }) => {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const locale of LOCALES) {
      await open(page, pagePath('home', locale));
      const header = (await page.locator('.site-header').boundingBox())!;
      expect(header.height, `${size.width} ${locale}`).toBeLessThanOrEqual(72);
      const brand = (await page.locator('.brand').boundingBox())!;
      const toggle = (await page.locator('#menu-button').boundingBox())!;
      expect(Math.abs(brand.y + brand.height / 2 - toggle.y - toggle.height / 2)).toBeLessThanOrEqual(2);
      await expect(page.locator('.site-header a.btn:visible')).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    }
  }
});

test('the open menu starts with the conversation button, for thumb and keyboard', async ({ page, browserName }) => {
  for (const locale of LOCALES) {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, pagePath('products', locale));
    await page.locator('#menu-button').focus();
    await page.keyboard.press('Enter');
    const cta = page.locator('.site-header a.btn:visible');
    await expect(cta).toHaveCount(1);
    expect(await cta.getAttribute('href')).toContain(`/${pagePath('contact', locale)}?intent=sales`);
    const box = (await cta.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.y + box.height).toBeLessThanOrEqual(640);
    // WebKit moves to links with Alt+Tab unless the platform setting says otherwise.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(cta).toBeFocused();
    expect(await cta.evaluate((el) => ({ bar: /inset/.test(getComputedStyle(el).boxShadow), ring: getComputedStyle(el).outlineStyle }))).toEqual({ bar: true, ring: 'none' });
  }
});

test('wide screens keep one conversation button in the header row', async ({ page }) => {
  // German labels do not fit in one row at 1280 px, so the menu button stands there; the button stays beside it.
  for (const width of [1280, 1366, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const locale of LOCALES) {
      await open(page, pagePath('home', locale));
      const cta = page.locator('.site-header a.btn:visible');
      const check = async (state: string) => {
        await expect(cta, `${locale} ${width} ${state}`).toHaveCount(1);
        const box = (await cta.boundingBox())!;
        expect(box.y, `${locale} ${width} ${state}`).toBeLessThan(40);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      };
      await check('closed');
      expect((await page.locator('.site-header').boundingBox())!.height, `${locale} ${width}`).toBeLessThanOrEqual(72);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const menu = page.locator('#menu-button');
      if (await menu.isVisible()) {
        await menu.click();
        await expect(page.locator('#site-menu')).toBeVisible();
        await check('open');
      }
    }
  }
});

test('the first section of the home page offers the conversation, in the first view at 320 x 640', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const locale of LOCALES) {
    await open(page, pagePath('home', locale));
    const talk = page.locator(`.hero a.btn[href*="/${pagePath('contact', locale)}?intent="]`);
    await expect(talk).toBeVisible();
    const box = (await talk.boundingBox())!;
    expect(box.y + box.height, locale).toBeLessThanOrEqual(640);
  }
});

test('a menu opened after scrolling stays on the screen and scrolls inside itself', async ({ page }) => {
  for (const size of [{ width: 320, height: 640 }, { width: 640, height: 320 }, { width: 768, height: 1024 }]) {
    await page.setViewportSize(size);
    for (const top of [12, 40]) {
      await open(page, pagePath('home', 'de-DE'));
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      // A part of the button can still be touched.
      await page.locator('#menu-button').dispatchEvent('click');
      await expect(page.locator('.site-header a.btn:visible')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#menu-button')).toBeInViewport({ ratio: 1 });
      const header = (await page.locator('.site-header').boundingBox())!;
      expect(header.y).toBeGreaterThanOrEqual(-1);
      expect(header.y + header.height, `${size.width} ${top}`).toBeLessThanOrEqual(size.height + 1);
      await page.locator('#theme-button').scrollIntoViewIfNeeded();
      await expect(page.locator('#theme-button')).toBeInViewport({ ratio: 0.9 });
    }
  }
});

test('200 % text at 320: the closed header and the open menu keep the page width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const locale of LOCALES) {
    await open(page, pagePath('home', locale));
    await setRootFontSize(page, 200);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    await page.locator('#menu-button').click();
    await expect(page.locator('.site-header a.btn:visible')).toHaveCount(1);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
  }
});

test('a wider window ends the open phone menu and shows the whole wide header', async ({ page }) => {
  for (const [locale, width, height] of [['tr-TR', 1024, 768], ['tr-TR', 1366, 900], ['en-GB', 1280, 800], ['de-DE', 1366, 900]] as const) {
    await page.setViewportSize({ width: 768, height: 1024 });
    await open(page, pagePath('home', locale));
    await page.locator('#menu-button').click();
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    if (await page.locator('#menu-button').isVisible()) {
      // Still the compact header (long labels): the menu stays open and inside the screen.
      await expect(page.locator('#site-menu')).toBeVisible();
      continue;
    }
    await expect(page.locator('.site-header')).not.toHaveAttribute('data-menu-open');
    await expect(page.locator('#menu-button')).toHaveAttribute('aria-expanded', 'false');
    expect((await page.locator('.site-header').boundingBox())!.height).toBeLessThanOrEqual(72);
    const toggle = page.locator('.nav-list .sub-toggle').first();
    await toggle.click();
    await expect(page.locator('.nav-list .sub-list').first().locator('a').last()).toBeInViewport({ ratio: 1 });
    // The focus never stays on a control that is gone.
    expect(await page.evaluate(() => document.activeElement!.getClientRects().length)).toBeGreaterThan(0);
  }
});

test('a resize that keeps the phone header, such as a moving address bar, keeps focus and place in the open menu', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  await open(page, pagePath('home', 'de-DE'));
  await page.locator('#menu-button').click();
  await page.locator('#theme-button').focus();
  const place = await page.locator('#site-menu').evaluate((el) => (el.scrollTop = 60, el.scrollTop));
  expect(place).toBeGreaterThan(0);
  await page.setViewportSize({ width: 320, height: 390 });
  await page.waitForTimeout(100);
  expect(await page.locator('#site-menu').evaluate((el) => el.scrollTop)).toBe(place);
  await expect(page.locator('#theme-button')).toBeFocused();
});

test.describe('before the cookie decision', () => {
  test.use({ storageState: LANGUAGE_ANSWERED_STATE });

  test('the open menu lies above the cookie banner and every entry can be reached', async ({ page, browserName }) => {
    await blockMeasurement(page);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await open(page, pagePath('home', 'tr-TR'));
      await expect(page.locator('[data-consent][data-open]')).toBeVisible();
      await page.locator('#menu-button').click();
      const last = page.locator('#theme-button');
      await last.focus();
      await last.scrollIntoViewIfNeeded();
      const onTop = await last.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      expect(onTop, `${size.width} x ${size.height}`).toBe(true);
      // Going on with the keyboard leaves the menu: it closes, so it hides neither the page nor the banner.
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      await expect(page.locator('#menu-button')).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('[data-consent]')).toBeVisible();
    }
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the conversation button keeps its own width on wide screens', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(pagePath('home', 'tr-TR'));
    const cta = page.locator('.site-header a.btn:visible');
    await expect(cta).toHaveCount(1);
    expect((await cta.boundingBox())!.width).toBeLessThan(400);
  });
});
