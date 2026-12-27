import { expect, test, type Page } from '@playwright/test';
import { open, blockMeasurement } from './helpers';
import { LANGUAGE_ANSWERED_STATE } from '../playwright.config';

// The banner on small screens: the buttons used to take nearly all of the 45 % the banner may cover, so
// its text had only a few lines or none. The text part now keeps at least 8rem. A screen that cannot
// hold that next to the buttons gets one banner that scrolls as a whole.

test.use({ storageState: LANGUAGE_ANSWERED_STATE });

const SMALL = [
  [320, 480, 100],
  [320, 568, 100],
  [320, 640, 100],
  [568, 320, 100],
  [640, 320, 100],
  [844, 390, 100],
  [320, 640, 200],
  [390, 844, 200],
  [640, 320, 200],
];
const SCREENS = [...SMALL, [1366, 768, 100]];
const LOCALES = [['de', 'de'], ['en-GB', 'en-gb'], ['tr', 'tr']];
const BANNER = '[data-consent]';
const TOGGLE = '[data-consent-action="settings"]';

async function show(page: Page, path: string, [width, height, text]: number[]) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width, height });
  // The visitor's larger text applies from the start, before the banner opens.
  await page.addInitScript((size) => {
    document.addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = `${size}%`));
  }, text);
  await open(page, path);
  await expect(page.locator(`${BANNER}[data-open]`)).toBeVisible();
  await settled(page);
}

/** Two frames: size observers have answered and the banner is at rest. */
const settled = (page: Page) =>
  page.locator(BANNER).evaluate(async (el) => {
    for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r));
    await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => undefined)));
  });

const measure = (page: Page) =>
  page.locator(BANNER).evaluate((banner) => {
    const scrolls = (el: Element) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1;
    /** Height of the part of an element that no scroll box and no screen edge cuts off. */
    const seen = (el: Element) => {
      const r = el.getBoundingClientRect();
      let top = Math.max(0, r.top);
      let bottom = Math.min(innerHeight, r.bottom);
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        if (getComputedStyle(p).overflowY === 'visible' || !p.getClientRects().length) continue;
        const box = p.getBoundingClientRect();
        top = Math.max(top, box.top);
        bottom = Math.min(bottom, box.bottom);
      }
      return Math.max(0, bottom - top);
    };
    const whole = (el: Element) => seen(el) >= el.getBoundingClientRect().height - 1;
    const body = banner.querySelector('.consent-body')!;
    const option = banner.querySelector('[data-consent-category]')!;
    const box = banner.getBoundingClientRect();
    return {
      rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
      top: box.top,
      bottom: box.bottom,
      height: box.height,
      scrollers: [banner, ...banner.querySelectorAll('*')].filter(scrolls).map((el) => el.className),
      bannerScrolls: scrolls(banner),
      // On wide screens the text part may have no box of its own; then the shared grid scrolls.
      text: body.getClientRects().length ? { seen: seen(body), full: body.scrollHeight } : null,
      buttons: [...banner.querySelectorAll('.consent-actions button')].filter((b) => b.getClientRects().length).map((b) => ({ name: b.textContent!.trim(), whole: whole(b) })),
      optionSeen: option.getClientRects().length ? whole(option) && whole(option.closest('label')!.querySelector('strong')!) : null,
      // Text lines that the upper edge of the scroll area cuts through.
      cut: [banner, ...banner.querySelectorAll('*')].filter(scrolls).flatMap((box) => {
        const edge = box.getBoundingClientRect().top;
        const lines: string[] = [];
        const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(walk.currentNode);
          if ([...range.getClientRects()].some((r) => r.width > 1 && r.top < edge - 3 && r.bottom > edge + 3)) lines.push(walk.currentNode.textContent!.trim().slice(0, 40));
        }
        return lines.filter(Boolean);
      }),
      pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });

for (const screen of SCREENS) {
  const [width, height, text] = screen;
  for (const [locale, path] of LOCALES) {
    test(`${width}x${height} at ${text} % text, ${locale}: room for the text, one scroll area, whole buttons`, async ({ page }) => {
      await show(page, path, screen);
      const toggle = page.locator(TOGGLE);
      for (const state of ['first', 'settings']) {
        if (state === 'settings') {
          await toggle.click();
          await expect(toggle).toHaveAttribute('aria-expanded', 'true');
          await settled(page);
        }
        const now = await measure(page);
        const where = `${state} ${JSON.stringify(now)}`;
        expect(now.scrollers.length, `one scroll area: ${where}`).toBeLessThanOrEqual(1);
        expect(now.top, `inside the screen: ${where}`).toBeGreaterThanOrEqual(-0.5);
        expect(now.bottom, `inside the screen: ${where}`).toBeLessThanOrEqual(height + 0.5);
        expect(now.pageOverflow, `no sideways overflow: ${where}`).toBeLessThanOrEqual(0);
        if (now.text && !now.bannerScrolls) expect(now.text.seen, `room for the text: ${where}`).toBeGreaterThanOrEqual(Math.min(now.text.full, 8 * now.rem) - 1);
        // The banner scrolls as a whole only where the screen is really used up.
        if (now.bannerScrolls) expect(now.height, `full height before it scrolls: ${where}`).toBeGreaterThanOrEqual(height - 1);
        if (state === 'first' && text === 100) expect(now.buttons.filter((b) => !b.whole), `buttons without scrolling: ${where}`).toEqual([]);
        if (state === 'settings') {
          expect(now.cut, `no half line at the upper edge: ${where}`).toEqual([]);
          expect(now.optionSeen, `first optional choice in view: ${where}`).toBe(true);
          expect(await toggle.evaluate((el) => el === document.activeElement || document.activeElement === document.body), 'focus stays').toBe(true);
        }
        const sizes = await page.locator(':is([data-consent-action="accept"], [data-consent-action="reject"])').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
        expect(sizes[0], `accept and reject alike: ${where}`).toEqual(sizes[1]);
      }
      for (const button of await page.locator(`${BANNER} button:visible`).all()) {
        await button.scrollIntoViewIfNeeded();
        // One CSS pixel may be lost to rounding of the scroll position.
        await expect(button).toBeInViewport({ ratio: 0.97 });
        await button.click({ trial: true });
      }
      await page.locator('[data-consent-action="reject"]').click();
      await expect(page.locator(BANNER)).toBeHidden();
    });
  }
}

test('the text part follows a later change of text size and screen', async ({ page }) => {
  await show(page, LOCALES[0][1], [390, 844, 100]);
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await page.setViewportSize({ width: 640, height: 320 });
  await settled(page);
  await expect.poll(async () => { const m = await measure(page); return [m.bannerScrolls, m.scrollers.length]; }).toEqual([true, 1]);
  await page.evaluate(() => (document.documentElement.style.fontSize = '100%'));
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => { const m = await measure(page); return [m.bannerScrolls, m.height <= 844 * 0.45 + 1]; }).toEqual([false, true]);
});

test('keyboard: every control that takes the focus is in view, also where the whole banner scrolls', async ({ page, browserName }) => {
  for (const screen of [[320, 480, 100], [640, 320, 200]]) {
    await show(page, LOCALES[0][1], screen);
    await page.locator(TOGGLE).focus();
    await page.keyboard.press('Enter');
    await settled(page);
    await expect(page.locator(TOGGLE)).toBeFocused();
    // Walk back from the settings button to the policy link, then forward to the last control.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    const seen = new Set<string>();
    for (const key of [...Array(7).fill(`Shift+${tab}`), ...Array(8).fill(tab)]) {
      await page.keyboard.press(key);
      const place = () => page.evaluate((banner) => {
        const el = document.activeElement as HTMLElement;
        if (!el.closest(banner)) return null;
        const r = el.getBoundingClientRect();
        let top = 0;
        let bottom = innerHeight;
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflowY === 'visible') continue;
          top = Math.max(top, p.getBoundingClientRect().top);
          bottom = Math.min(bottom, p.getBoundingClientRect().bottom);
        }
        return { name: el.outerHTML.slice(0, 90), ok: r.top >= top - 1 && r.bottom <= bottom + 1 };
      }, BANNER);
      const at = await place();
      if (!at) continue;
      seen.add(at.name);
      // WebKit scrolls to the focused element after the key press has returned.
      await expect.poll(async () => (await place())?.ok, `${screen.join(' ')} ${at.name}`).toBe(true);
    }
    expect(seen.size, screen.join(' ')).toBeGreaterThanOrEqual(6);
  }
});

test('opened from the footer link on a small screen, the focused choice is in view', async ({ page }) => {
  await blockMeasurement(page);
  for (const screen of [[320, 480, 100], [640, 320, 200]]) {
    await show(page, 'de', screen);
    await page.locator('[data-consent-action="reject"]').click();
    await expect(page.locator(BANNER)).toBeHidden();
    await page.locator('footer [data-consent-open]').click();
    await expect(page.locator('[data-consent-category="analytics"]')).toBeFocused();
    await settled(page);
    expect((await measure(page)).optionSeen, screen.join(' ')).toBe(true);
    await page.evaluate(() => localStorage.removeItem('site-consent'));
  }
});

const tabOf = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

test('a focused skip link shows above a banner that fills the screen', async ({ page, browserName }) => {
  for (const screen of [[320, 640, 200], [640, 320, 200]]) {
    await show(page, LOCALES[0][1], screen);
    expect((await measure(page)).height, screen.join(' ')).toBeGreaterThanOrEqual(screen[1] - 1);
    for (const scrolled of [false, true]) {
      if (scrolled) await page.evaluate(() => scrollTo(0, 600));
      for (const link of ['.skip-link', '.consent-skip']) {
        // The first Tab turns the keyboard mode on; the link then takes the focus as it does by keyboard.
        await page.keyboard.press(tabOf(browserName));
        await page.locator(link).focus();
        await settled(page);
        await expect
          .poll(() => page.evaluate((sel) => {
            const el = document.querySelector(sel)!;
            const r = el.getBoundingClientRect();
            return document.activeElement === el && r.top >= 0 && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
          }, link), `${screen.join(' ')} ${link} scrolled ${scrolled}`)
          .toBe(true);
      }
    }
  }
});

test('the end of the page can be scrolled clear of the open banner; the room goes away with it', async ({ page }) => {
  for (const screen of [[320, 480, 100], [568, 320, 100]]) {
    await show(page, LOCALES[0][1], screen);
    const end = () => page.evaluate((banner) => {
      scrollTo(0, document.documentElement.scrollHeight);
      return document.querySelector('body > footer, footer')!.getBoundingClientRect().bottom - (document.querySelector(banner)!.getClientRects()[0]?.top ?? innerHeight);
    }, BANNER);
    for (const state of ['first', 'settings', 'closed']) {
      if (state === 'settings') await page.locator(TOGGLE).click();
      if (state === 'closed') await page.locator('[data-consent-action="reject"]').click();
      if (state === 'closed') await expect(page.locator(BANNER)).toBeHidden();
      // 0: the footer ends exactly where the banner starts, or at the screen's edge once it is closed.
      await expect.poll(async () => Math.abs(await end()), `${screen.join(' ')} ${state}`).toBeLessThanOrEqual(1);
    }
    await expect.poll(() => page.evaluate(() => [document.body.style.paddingBlockEnd, document.documentElement.style.scrollPaddingBlockEnd])).toEqual(['', '']);
    await page.evaluate(() => localStorage.removeItem('site-consent'));
  }
});

test('a page link reached by Tab is not hidden behind the banner', async ({ page, browserName }) => {
  for (const screen of [[320, 480, 100], [568, 320, 100]]) {
    await show(page, LOCALES[0][1], screen);
    let links = 0;
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(tabOf(browserName));
      const place = () => page.evaluate((banner) => {
        const el = document.activeElement as HTMLElement;
        const box = document.querySelector(banner)!;
        if (el === document.body || box.contains(el) || el.matches('.skip-link, .consent-skip')) return null;
        const r = el.getBoundingClientRect();
        return { name: el.outerHTML.slice(0, 120), clear: box.getBoundingClientRect().top - r.top, bottom: r.bottom };
      }, BANNER);
      const at = await place();
      if (!at) continue;
      links++;
      // WebKit scrolls to the focused element after the key press has returned.
      await expect
        .poll(async () => { const now = await place(); return !!now && now.clear > 1 && now.bottom > 1; }, `${screen.join(' ')} ${at.name}`)
        .toBe(true);
    }
    expect(links).toBeGreaterThan(10);
  }
});

// The measuring file (consent-fit.js) can fail or arrive late. The banner must work without it.
for (const screen of [[320, 640, 200], [640, 320, 200], [320, 568, 100]]) {
  test(`${screen.join(' ')}: without the measuring file every button can be scrolled into view`, async ({ page, browserName }) => {
    await page.route('**/consent-fit*', (route) => route.abort());
    await show(page, LOCALES[0][1], screen);
    for (const state of ['first', 'settings']) {
      if (state === 'settings') await page.locator(TOGGLE).evaluate((el: HTMLElement) => el.click());
      await settled(page);
      const result = await page.locator(BANNER).evaluate((banner) => {
        // Only boxes a visitor can scroll count: script can also move the overflow of a hidden box.
        const boxes = [banner, ...banner.querySelectorAll('*')].filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1);
        const buttons = [...banner.querySelectorAll('button')].filter((b) => b.getClientRects().length);
        const seen = new Set<Element>();
        const look = () => {
          for (const b of buttons) {
            const r = b.getBoundingClientRect();
            let top = 0;
            let bottom = innerHeight;
            for (let p = b.parentElement; p && p !== document.body; p = p.parentElement) {
              if (getComputedStyle(p).overflowY === 'visible' || !p.getClientRects().length) continue;
              top = Math.max(top, p.getBoundingClientRect().top);
              bottom = Math.min(bottom, p.getBoundingClientRect().bottom);
            }
            if (r.top >= top - 1 && r.bottom <= bottom + 1) seen.add(b);
          }
        };
        look();
        const box = boxes[0];
        if (box) for (let y = 0; y <= box.scrollHeight; y += 10) { box.scrollTop = y; look(); }
        if (box) box.scrollTop = 0;
        return { boxes: boxes.map((el) => el.className), missing: buttons.filter((b) => !seen.has(b)).map((b) => b.textContent!.trim()) };
      });
      expect(result.boxes.length, `${state}: one scroll area ${JSON.stringify(result)}`).toBe(1);
      expect(result.missing, state).toEqual([]);
    }
    // The wheel moves it too.
    await page.mouse.move(screen[0] / 2, screen[1] - 20);
    await page.mouse.wheel(0, 200);
    await expect.poll(() => page.locator(BANNER).evaluate((el) => el.scrollTop), browserName).toBeGreaterThan(0);
    // The end of the page still clears the banner.
    const gap = await page.evaluate((banner) => {
      scrollTo(0, document.documentElement.scrollHeight);
      return document.querySelector(banner)!.getBoundingClientRect().top - document.querySelector('footer')!.getBoundingClientRect().bottom;
    }, BANNER);
    expect(gap).toBeGreaterThanOrEqual(-1);
    await page.locator('[data-consent-action="reject"]').evaluate((el: HTMLElement) => el.click());
    await expect(page.locator(BANNER)).toBeHidden();
    await expect.poll(() => page.evaluate(() => parseFloat(getComputedStyle(document.body).paddingBlockEnd))).toBe(0);
  });
}

test('a measuring file that takes a moment causes no jump: the banner opens in its final size', async ({ page }) => {
  await page.route('**/consent-fit*', async (route) => {
    await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  await page.addInitScript((sel) => {
    const sizes = ((window as any).__sizes = [] as string[]);
    const watch = () => {
      const el = document.querySelector<HTMLElement>(sel);
      if (el?.getClientRects().length && getComputedStyle(el).visibility === 'visible') {
        const size = `${el.offsetHeight} ${el.querySelector<HTMLElement>('.consent-actions')!.getBoundingClientRect().top - el.getBoundingClientRect().top}`;
        if (sizes.at(-1) !== size) sizes.push(size);
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  }, BANNER);
  await show(page, LOCALES[0][1], [320, 568, 100]);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => (window as any).__sizes)).toHaveLength(1);
});

test('the banner and the focused skip links take their layer from one token', async ({ page, browserName }) => {
  await show(page, LOCALES[0][1], [320, 568, 100]);
  await page.evaluate(() => document.documentElement.style.setProperty('--z-consent', '500'));
  await page.keyboard.press(tabOf(browserName));
  await page.locator('.skip-link').focus();
  const [banner, link] = await page.evaluate((sel) => [sel, '.skip-link'].map((s) => Number(getComputedStyle(document.querySelector(s)!).zIndex)), BANNER);
  expect(banner).toBe(500);
  expect(link).toBeGreaterThan(500);
});

/** Delays the measuring file, as a slow network does. */
const delayFile = (page: Page, ms: number) =>
  page.route('**/consent-fit*', async (route) => {
    await new Promise((r) => setTimeout(r, ms));
    await route.continue().catch(() => undefined);
  });

for (const delay of [1500, 3000]) {
  for (const screen of [[320, 480, 100], [320, 568, 100]]) {
    test(`${screen.join(' ')}: a measuring file ${delay} ms late moves nothing in the open banner`, async ({ page }) => {
      await delayFile(page, delay);
      await show(page, LOCALES[0][1], screen);
      const layout = () => page.locator(BANNER).evaluate((el) => [el.offsetHeight, ...[...el.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => Math.round(b.getBoundingClientRect().top))].join(' '));
      const before = await layout();
      expect(await page.locator(BANNER).evaluate((el) => el.hasAttribute('data-pinned')), 'opened without the file').toBe(false);
      // The file has arrived once it sets the room at the end of the page.
      await expect.poll(() => page.evaluate(() => document.body.style.paddingBlockEnd)).not.toBe('');
      await page.waitForTimeout(300);
      expect(await layout()).toBe(before);
      const missing = await page.locator(BANNER).evaluate((el) => {
        const left = new Set([...el.querySelectorAll('.consent-actions button')].filter((b) => b.getClientRects().length));
        for (let y = 0; y <= el.scrollHeight; y += 10) {
          el.scrollTop = y;
          const box = el.getBoundingClientRect();
          for (const b of left) if (b.getBoundingClientRect().top >= box.top - 1 && b.getBoundingClientRect().bottom <= box.bottom + 1) left.delete(b);
        }
        return [...left].map((b) => b.textContent);
      });
      expect(/auto|scroll/.test(await page.locator(BANNER).evaluate((el) => getComputedStyle(el).overflowY))).toBe(true);
      expect(missing).toEqual([]);
      // The visitor changes the layout: from here on it is measured.
      await page.locator(TOGGLE).click();
      await settled(page);
      const now = await measure(page);
      expect([now.bannerScrolls, now.optionSeen, now.cut]).toEqual([false, true, []]);
    });
  }
}

test('the skip link used while the banner still waits for its file leads to the title', async ({ page, browserName }) => {
  await delayFile(page, 900);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // WebKit holds the load event back until the delayed file is there, so the test does not wait for it.
  await page.goto(LOCALES[0][1], { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.consent-skip')).toBeAttached();
  await page.keyboard.press(tabOf(browserName));
  await page.keyboard.press(tabOf(browserName));
  await expect(page.locator('.consent-skip')).toBeFocused();
  await expect(page.locator(`${BANNER}[data-open]`)).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.locator(`${BANNER}[data-open]`)).toBeVisible();
  await expect(page.locator('#consent-title')).toBeFocused();
});

for (const then of ['reject', 'save']) {
  test(`the footer link pressed while the banner still waits: one opening only (${then})`, async ({ page }) => {
    await delayFile(page, 5000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('de', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
    await page.locator('footer [data-consent-open]').evaluate((el: HTMLElement) => el.click());
    const shown = page.locator(`${BANNER}[data-open]`);
    await expect(shown).toBeVisible();
    if (then === 'reject') {
      await page.locator('[data-consent-action="reject"]').click();
      for (let i = 0; i < 20; i++) {
        await expect(shown).toHaveCount(0);
        await page.waitForTimeout(100);
      }
    } else {
      const save = page.locator('[data-consent-action="save"]');
      await save.focus();
      await page.waitForTimeout(2000);
      await expect(save).toBeFocused();
    }
  });
}

test('without the measuring file the footer link still brings the focused choice into view', async ({ page }) => {
  await page.route('**/consent-fit*', (route) => route.abort());
  await show(page, 'de', [320, 568, 100]);
  await page.locator('[data-consent-action="reject"]').click();
  await expect(page.locator(BANNER)).toBeHidden();
  const link = page.locator('footer [data-consent-open]');
  await link.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await link.evaluate((el: HTMLElement) => el.click());
  await expect(page.locator('[data-consent-category="analytics"]')).toBeFocused();
  await settled(page);
  const now = await measure(page);
  expect([now.optionSeen, now.cut, now.scrollers.length]).toEqual([true, [], 1]);
  expect(await page.evaluate(() => scrollY)).toBe(before);
});
