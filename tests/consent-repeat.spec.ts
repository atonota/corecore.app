import { expect, test, type Page } from '@playwright/test';
import { blockMeasurement, frame, open } from './helpers';
import { LANGUAGE_ANSWERED_STATE } from '../playwright.config';

// Repeated presses on the consent banner: a second press while it closes, a held Enter key, and the footer
// link pressed while the banner is already open.

test.use({ storageState: LANGUAGE_ANSWERED_STATE });

const BANNER = '[data-consent]';
const LINK = 'footer [data-consent-open]';
const FIRST_CHOICE = '[data-consent-category="analytics"]';
const button = (action: string) => `[data-consent-action="${action}"]`;

test.beforeEach(async ({ page }) => {
  await blockMeasurement(page);
  await page.addInitScript(() => {
    const w = window as any;
    w.__decisions = [];
    addEventListener('consentchange', (e) => (e as CustomEvent).detail.decided && w.__decisions.push((e as CustomEvent).detail));
    // The timers that take a closed banner out of the page, until they have run or were cancelled.
    const waiting = (w.__waiting = new Set<number>());
    const { setTimeout: set, clearTimeout: clear } = window;
    w.setTimeout = (fn: () => void, ms?: number, ...rest: unknown[]) => {
      if (ms !== 400) return (set as any)(fn, ms, ...rest);
      const id = set(() => { waiting.delete(id); fn(); }, ms);
      waiting.add(id);
      return id;
    };
    w.clearTimeout = (id?: number) => { waiting.delete(id!); clear(id); };
  });
});

/** The banner has come to rest: no slide runs and no timer waits to hide it. */
async function atRest(page: Page) {
  await expect.poll(() => page.locator(BANNER).evaluate((el) => (window as any).__waiting.size + el.getAnimations().length)).toBe(0);
}

async function start(page: Page, width = 390, height = 844, text = 100) {
  await page.setViewportSize({ width, height });
  await page.addInitScript((size) => document.addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = `${size}%`)), text);
  await open(page, 'de');
  await expect(page.locator(`${BANNER}[data-open]`)).toBeVisible();
  await atRest(page);
}

/** Opens the banner from the footer link by keyboard. */
async function openFromLink(page: Page) {
  await page.locator(LINK).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(`${BANNER}[data-open]`)).toBeVisible();
  await expect(page.locator(FIRST_CHOICE)).toBeFocused();
}

const decisions = (page: Page) => page.evaluate(() => (window as any).__decisions.map((d: any) => [d.analytics, d.marketing]));
const stored = (page: Page) => page.evaluate(() => { const c = JSON.parse(localStorage.getItem('site-consent')!); return [c.analytics, c.marketing]; });
const center = async (page: Page, selector: string) => {
  const box = (await page.locator(selector).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};

test.describe('a second press while the banner closes', () => {
  // The slide is part of this: only a moving banner can still be pressed.
  test.use({ reducedMotion: 'no-preference' });

  for (const [first, second, choice] of [['accept', 'accept', [true, true]], ['accept', 'reject', [true, true]], ['reject', 'accept', [false, false]]] as const) {
    test(`${first}, then ${second}: the first decision counts once and the focus stays on the link`, async ({ page }) => {
      await start(page);
      await openFromLink(page);
      await atRest(page);
      const [one, two] = [await center(page, button(first)), await center(page, button(second))];
      // A slow slide keeps the buttons under the pointer until the timer hides the banner.
      await page.evaluate(() => document.documentElement.style.setProperty('--dur', '5s'));
      await page.mouse.click(...one);
      await page.mouse.click(...two);
      await expect(page.locator(BANNER)).toBeHidden();
      expect(await decisions(page)).toEqual([choice]);
      expect(await stored(page)).toEqual(choice);
      await expect(page.locator(LINK)).toBeFocused();
    });
  }

  for (const presses of [1, 2]) {
    test(`reopened while it closes, after ${presses} press(es): the banner stays open`, async ({ page }) => {
      await start(page);
      const at = await center(page, button('reject'));
      await page.evaluate(() => document.documentElement.style.setProperty('--dur', '1s'));
      for (let i = 0; i < presses; i++) await page.mouse.click(...at);
      expect(await page.locator(BANNER).evaluate((el: HTMLElement) => el.hidden), 'still closing').toBe(false);
      await openFromLink(page);
      await atRest(page);
      await expect(page.locator(`${BANNER}[data-open]`)).toBeVisible();
      await expect(page.locator(FIRST_CHOICE)).toBeFocused();
      // The reopened banner takes a new decision.
      await page.locator(button('accept')).click();
      await expect(page.locator(BANNER)).toBeHidden();
      expect(await decisions(page)).toEqual([[false, false], [true, true]]);
    });
  }
});

for (const action of ['accept', 'reject', 'save']) {
  test(`Enter held down on ${action}: the banner closes once and stays closed; a new press reopens it`, async ({ page }) => {
    await start(page);
    await openFromLink(page);
    await page.locator(button(action)).focus();
    // Every further down without an up is a key repeat, as from a held key. The frames between them give
    // the banner the time it needs to open again. WebKit follows a link on a repeat, Chromium does not.
    const repeat = async () => { for (let i = 0; i < 5; i++) { await page.keyboard.down('Enter'); await frame(page); } };
    await repeat();
    await expect(page.locator(BANNER)).toBeHidden();
    await repeat();
    await page.keyboard.up('Enter');
    await expect(page.locator(BANNER)).toBeHidden();
    await expect(page.locator(LINK)).toBeFocused();
    expect(await decisions(page)).toHaveLength(1);
    await openFromLink(page);
  });
}

/** The focused choice lies whole inside the screen and every box that cuts it off. */
const choiceInView = (page: Page) =>
  page.locator(FIRST_CHOICE).evaluate((input) => {
    const r = input.closest('.consent-category')!.querySelector('strong')!.getBoundingClientRect();
    let [top, bottom] = [0, innerHeight];
    for (let p = input.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowY === 'visible' || !p.getClientRects().length) continue;
      top = Math.max(top, p.getBoundingClientRect().top);
      bottom = Math.min(bottom, p.getBoundingClientRect().bottom);
    }
    return document.activeElement === input && r.top >= top - 1 && r.bottom <= bottom + 1;
  });

for (const [width, height, text] of [[320, 480, 100], [320, 568, 100], [568, 320, 100], [640, 320, 200], [1366, 768, 100]]) {
  for (const state of ['settings closed', 'settings open, scrolled to the end', 'settings open, scrolled to the start', 'closing']) {
    test(`${width}x${height} at ${text} % text, ${state}: the footer link brings the focused choice into view`, async ({ page }) => {
      await start(page, width, height, text);
      if (state.startsWith('settings open')) {
        await page.locator(button('settings')).click();
        await atRest(page);
        await page.locator(BANNER).evaluate((el, end) => {
          for (const box of [el, el.querySelector('.consent-body')!]) box.scrollTop = end ? box.scrollHeight : 0;
        }, state.endsWith('end'));
      }
      // Pressed by script, so the link follows before the banner has left the page.
      if (state === 'closing') await page.evaluate(([b, l]) => [b, l].forEach((s) => document.querySelector<HTMLElement>(s)!.click()), [button('reject'), LINK]);
      else await page.locator(LINK).evaluate((el: HTMLElement) => { el.focus({ preventScroll: true }); el.click(); });
      await expect(page.locator(FIRST_CHOICE)).toBeFocused();
      await atRest(page);
      await expect.poll(() => choiceInView(page)).toBe(true);
    });
  }
}
