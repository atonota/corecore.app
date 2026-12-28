// The keyboard focus stays visible after the cookie decision and after the link to the content: one straight bar, no
// ring. Measured in real screenshots, because a style on the element says nothing about what covers it.
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { LANGUAGE_ANSWERED_STATE } from '../playwright.config';
import { blockMeasurement } from './helpers';

test.use({ storageState: LANGUAGE_ANSWERED_STATE });

const BANNER = '[data-consent]';
const pixels = async (page: Page) => sharp(await page.screenshot({ animations: 'disabled' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });

/** Rows and side edges that change when the focus leaves: what the focus draws on the screen. */
async function mark(page: Page) {
  const a = await pixels(page);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.waitForTimeout(150);
  const b = await pixels(page);
  const { width, height } = a.info;
  const differs = (x: number, y: number) => {
    const i = (y * width + x) * 3;
    return Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 60;
  };
  let changed = 0;
  let full = 0;
  let side = 0;
  let solid = 0;
  for (let y = 0; y < height; y++) {
    let hits = 0;
    for (let x = 0; x < width; x++) if (differs(x, y)) hits++;
    changed += hits;
    if (hits >= width * 0.97) full++;
    if (differs(0, y)) side++;
    // One colour from edge to edge that was not there before; text under the line may have the same colour.
    const same = (x: number) => [0, 1, 2].every((i) => Math.abs(a.data[(y * width + x) * 3 + i] - a.data[y * width * 3 + i]) <= 6);
    if (differs(0, y) && Array.from({ length: width }, (_, x) => x).every(same)) solid++;
  }
  return { changed, full, solid, side: side / height };
}

async function arrive(page: Page, path: string) {
  await blockMeasurement(page);
  await page.goto(path);
  await expect(page.locator(BANNER)).toHaveAttribute('data-open', '');
}
const reject = (page: Page) => page.locator(`${BANNER} [data-consent-action="reject"]`);
const tab = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

for (const [width, height] of [[320, 640], [1280, 800]] as const) {
  for (const path of ['tr', 'tr/iletisim']) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`${path} ${width} x ${height}, ${scheme}: a decision by keyboard shows one bar on the screen, by pointer none`, async ({ page, browserName }) => {
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
        for (const y of [0, 700]) {
          for (const by of ['keyboard', 'pointer']) {
            await arrive(page, path);
            await page.keyboard.press(tab(browserName));
            if (by === 'keyboard') await reject(page).focus();
            await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
            if (by === 'keyboard') await page.keyboard.press('Enter');
            else await reject(page).click();
            await expect(page.locator(BANNER)).toBeHidden();
            // Safari does not focus a clicked button, so by pointer there may be no focus to pass on.
            if (by === 'keyboard') await expect(page.locator('main')).toBeFocused();
            expect(await page.evaluate(() => Math.round(scrollY)), 'the page stays').toBe(y);
            await page.mouse.move(0, 0);
            await page.waitForTimeout(400);
            const m = await mark(page);
            if (by === 'keyboard') {
              expect(m.full, `${y}: rows of the bar`).toBeGreaterThanOrEqual(3);
              expect(m.full, `${y}: rows of the bar`).toBeLessThanOrEqual(6);
              expect(m.side, `${y}: no ring`).toBeLessThan(0.1);
            } else expect(m.changed, `${y}: no mark by pointer`).toBe(0);
            await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.includes('consent')) localStorage.removeItem(key); });
          }
        }
      });
    }
  }

  test(`${width} x ${height}: the link to the content shows the bar`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await arrive(page, 'tr');
    await reject(page).click();
    await expect(page.locator(BANNER)).toBeHidden();
    await page.keyboard.press('Tab');
    await page.locator('.skip-link').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    await page.waitForTimeout(400);
    expect((await mark(page)).full).toBeGreaterThanOrEqual(3);
  });
}

// A visitor who walks the whole page with Tab meets the banner at the end of the document. The main content is out of
// view there, so its bar could not be seen: the focus goes to the link that reopens the banner.
for (const [width, height] of [[320, 640], [640, 320], [1280, 800]] as const) {
  test(`end of the page, ${width} x ${height}: a decision by keyboard keeps a visible focus on the screen`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await arrive(page, 'tr');
    const link = page.locator('footer [data-consent-open]');
    await page.keyboard.press(tab(browserName));
    await link.focus();
    for (let i = 0; i < 20 && !(await reject(page).evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press(tab(browserName));
    await expect(reject(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator(BANNER)).toBeHidden();
    await page.waitForTimeout(400);
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport({ ratio: 1 });
    expect((await mark(page)).changed, 'pixels of the mark').toBeGreaterThan(100);
  });
}

// High contrast (forced colours): the system replaces the bar's colour and shadow. Chromium only: WebKit has no such mode.
for (const [width, height] of [[320, 640], [1280, 800]] as const) {
  test(`forced colours, ${width} x ${height}: a decision by keyboard shows a line across the screen`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'forced colours exist in Chromium only');
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    for (const y of [0, 700]) {
      await arrive(page, 'tr');
      await page.keyboard.press('Tab');
      await reject(page).focus();
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
      await page.keyboard.press('Enter');
      await expect(page.locator(BANNER)).toBeHidden();
      await expect(page.locator('main')).toBeFocused();
      await page.waitForTimeout(400);
      expect((await mark(page)).solid, `${y}: rows of the line`).toBeGreaterThanOrEqual(2);
      await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.includes('consent')) localStorage.removeItem(key); });
    }
  });
}
