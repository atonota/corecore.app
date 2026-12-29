import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test, expect, type Page } from '@playwright/test';
import { TEMPLATE_PAGES, open } from './helpers';

/** Style snapshot of the focused element: outline, borders, shadow and underline. */
async function focusStyle(page: Page) {
  return page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    if (!active || active === document.body) return null;
    // Radio buttons and checkboxes show the indicator on their whole choice row.
    const el = (active.matches('input[type="radio"], input[type="checkbox"]') && active.closest<HTMLElement>('.choice')) || active;
    const s = getComputedStyle(el);
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id,
      cls: el.className,
      text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30),
      outlineStyle: s.outlineStyle,
      outlineWidth: parseFloat(s.outlineWidth),
      boxShadow: s.boxShadow,
      borders: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].join(' '),
      decoThickness: s.textDecorationThickness,
      decoLine: s.textDecorationLine,
      bottomRadius: parseFloat(s.borderBottomLeftRadius) + parseFloat(s.borderBottomRightRadius),
      matchesFocusVisible: el.matches(':focus-visible'),
    };
  });
}

/** True when a computed box-shadow list draws a ring around the element. */
function hasRing(boxShadow: string) {
  if (!boxShadow || boxShadow === 'none') return false;
  // Split on commas that are not inside rgb()/rgba().
  const parts = boxShadow.split(/,(?![^(]*\))/);
  return parts.some((part) => {
    const nums = (part.replace(/rgba?\([^)]*\)/g, '').match(/-?\d+(\.\d+)?px/g) || []).map(parseFloat);
    const [x = 0, y = 0, blur = 0, spread = 0] = nums;
    return x === 0 && y === 0 && (spread > 0 || blur > 0);
  });
}

function hasIndicator(style: NonNullable<Awaited<ReturnType<typeof focusStyle>>>) {
  const bar = /inset/.test(style.boxShadow) && /-\d/.test(style.boxShadow);
  const underline = style.decoLine.includes('underline') && parseFloat(style.decoThickness) >= 3;
  return bar || underline;
}

test.describe('focus mode', () => {
  for (const path of ['de', 'en-gb/support', 'tr/urunler/platform']) {
    test(`Tab turns focus mode on, single non-enclosing indicator on /${path}`, async ({ page, browserName }) => {
      await page.setViewportSize({ width: 1366, height: 900 });
      await open(page, path);
      await expect(page.locator('html')).not.toHaveAttribute('data-kbd', /.*/);
      // WebKit only tabs to links when the platform setting allows it; Alt+Tab is its link traversal.
      const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      await page.keyboard.press(tabKey);
      await expect(page.locator('html')).toHaveAttribute('data-kbd', '');
      const seen = new Set<string>();
      for (let i = 0; i < 30; i++) {
        const style = await focusStyle(page);
        expect(style, `step ${i}`).not.toBeNull();
        const key = `${style!.tag}#${style!.id}.${style!.cls}:${style!.text}`;
        seen.add(key);
        expect(style!.outlineStyle === 'none' || style!.outlineWidth === 0, `outline on ${key}`).toBe(true);
        expect(hasRing(style!.boxShadow), `ring on ${key}: ${style!.boxShadow}`).toBe(false);
        expect(hasIndicator(style!), `no indicator on ${key}`).toBe(true);
        // The bar is a straight line: the corners it touches carry no radius.
        if (/inset/.test(style!.boxShadow)) expect(style!.bottomRadius, `rounded bar on ${key}`).toBe(0);
        await page.keyboard.press(tabKey);
      }
      expect(seen.size).toBeGreaterThan(10);
      // Shift+Tab keeps the mode and the indicator.
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
      await expect(page.locator('html')).toHaveAttribute('data-kbd', '');
      // A pointer press turns focus mode off.
      await page.mouse.move(5, 300);
      await page.mouse.down();
      await page.mouse.up();
      await expect(page.locator('html')).not.toHaveAttribute('data-kbd', /.*/);
    });
  }

  test('focused control keeps its borders (no frame added)', async ({ page, browserName }) => {
    await open(page, 'de/kontakt');
    const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press(tabKey);
      const focused = await focusStyle(page);
      if (!focused) continue;
      const blurred = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement;
        const el = (active.matches('input[type="radio"], input[type="checkbox"]') && active.closest<HTMLElement>('.choice')) || active;
        const clone = el.cloneNode(true) as HTMLElement;
        clone.removeAttribute('id');
        el.parentElement!.appendChild(clone);
        const s = getComputedStyle(clone);
        const borders = [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].join(' ');
        clone.remove();
        return borders;
      });
      expect(focused!.borders).toBe(blurred);
    }
  });

  test('Shift+Tab alone turns focus mode on', async ({ page, browserName }) => {
    await open(page, 'de/trust-center');
    await page.locator('footer a').last().focus();
    await expect(page.locator('html')).not.toHaveAttribute('data-kbd', /.*/);
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
    await expect(page.locator('html')).toHaveAttribute('data-kbd', '');
    const style = await focusStyle(page);
    expect(hasIndicator(style!)).toBe(true);
    expect(hasRing(style!.boxShadow)).toBe(false);
  });

  test('forced colours: focus mode shows the CanvasText outline only', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'forced-colors emulation is available in Chromium only');
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page, 'de');
    // Before Tab: a focused control has no outline. The logo link is visible at every width.
    await page.locator('.brand').focus();
    const before = await focusStyle(page);
    expect(before!.outlineStyle === 'none' || before!.outlineWidth === 0).toBe(true);
    await page.keyboard.press('Tab');
    await expect(page.locator('html')).toHaveAttribute('data-kbd', '');
    const after = await focusStyle(page);
    expect(after!.outlineStyle).toBe('solid');
    expect(after!.outlineWidth).toBe(2);
  });

  test('a touch turns focus mode off @touch', async ({ page }) => {
    await open(page, 'de');
    // touchstart on its own (no pointer event) turns the mode off.
    await page.keyboard.press('Tab');
    await expect(page.locator('html')).toHaveAttribute('data-kbd', '');
    await page.evaluate(() => document.body.dispatchEvent(new TouchEvent('touchstart', { bubbles: true })));
    await expect(page.locator('html')).not.toHaveAttribute('data-kbd', /.*/);
    // A real tap does the same.
    await page.keyboard.press('Tab');
    await expect(page.locator('html')).toHaveAttribute('data-kbd', '');
    await page.locator('main h1').tap();
    await expect(page.locator('html')).not.toHaveAttribute('data-kbd', /.*/);
  });

  test('arrow keys and typing do not turn focus mode on', async ({ page }) => {
    await open(page, 'de');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('a');
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).not.toHaveAttribute('data-kbd', /.*/);
  });

  test('skip link is first, visible on focus and moves to main', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, 'en-gb/products');
    const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.keyboard.press(tabKey);
    const skip = page.locator('a.skip-link');
    await expect(skip).toBeFocused();
    await expect.poll(async () => (await skip.boundingBox())?.y ?? -1).toBeGreaterThanOrEqual(0);
    expect((await skip.boundingBox())!.height).toBeGreaterThanOrEqual(43.5);
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
    await page.keyboard.press(tabKey);
    const insideMain = await page.evaluate(() => !!document.activeElement?.closest('main'));
    expect(insideMain).toBe(true);
  });
});

test.describe('mobile menu and sub-lists', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
  });

  for (const key of ['Enter', 'Space']) {
    test(`${key} opens the menu and a sub-list; Escape closes them and returns focus`, async ({ page }) => {
      await open(page, 'de');
      const button = page.locator('#menu-button');
      const menu = page.locator('#site-menu');
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(menu).toBeHidden();
      await button.focus();
      await page.keyboard.press(key === 'Space' ? ' ' : 'Enter');
      // State changes at once, before any animation finishes.
      expect(await button.getAttribute('aria-expanded')).toBe('true');
      await expect(menu).toBeVisible();
      const toggle = menu.locator('.sub-toggle').first();
      await toggle.focus();
      await page.keyboard.press(key === 'Space' ? ' ' : 'Enter');
      expect(await toggle.getAttribute('aria-expanded')).toBe('true');
      const list = page.locator(`#${await toggle.getAttribute('aria-controls')}`);
      await expect(list).toBeVisible();
      await list.locator('a').first().focus();
      // First Escape closes the sub-list and returns focus to its button.
      await page.keyboard.press('Escape');
      expect(await toggle.getAttribute('aria-expanded')).toBe('false');
      await expect(toggle).toBeFocused();
      await expect(list).toBeHidden();
      // Second Escape closes the menu and returns focus to the menu button.
      await page.keyboard.press('Escape');
      expect(await button.getAttribute('aria-expanded')).toBe('false');
      await expect(button).toBeFocused();
      await expect(menu).toBeHidden();
    });
  }

  test('menu marks the current page and links work', async ({ page }) => {
    await open(page, 'en-gb/solutions');
    await page.locator('#menu-button').click();
    await expect(page.locator('#site-menu a[aria-current="page"]')).toHaveText('Solutions');
    await page.locator('#site-menu .sub-toggle').first().click();
    await page.locator('#site-menu a', { hasText: 'Products' }).first().click();
    await expect(page).toHaveURL(/\/en-gb\/products$/);
    await expect(page.locator('#menu-button')).toHaveAttribute('aria-expanded', 'false');
  });

  test('language selector goes to the same page in the other language', async ({ page }) => {
    await open(page, 'de/produkte/plattform');
    await page.locator('#menu-button').click();
    await page.locator('.lang-item .sub-toggle').click();
    await page.locator('#sub-language a[hreflang="tr-TR"]').click();
    await expect(page).toHaveURL(/\/tr\/urunler\/platform$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr-TR');
  });
});

test.describe('desktop dropdowns', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
  });

  for (const key of ['Enter', 'Space']) {
    test(`${key} opens a dropdown, Escape closes it and returns focus`, async ({ page, browserName }) => {
      await open(page, 'de');
      await expect(page.locator('#menu-button')).toBeHidden();
      const toggle = page.locator('#site-menu .sub-toggle').first();
      await toggle.focus();
      await page.keyboard.press(key === 'Space' ? ' ' : 'Enter');
      expect(await toggle.getAttribute('aria-expanded')).toBe('true');
      const list = page.locator(`#${await toggle.getAttribute('aria-controls')}`);
      await expect(list).toBeVisible();
      // WebKit moves to links with Alt+Tab unless the platform setting says otherwise.
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('.sub-list'))).toBe(true);
      await page.keyboard.press('Escape');
      expect(await toggle.getAttribute('aria-expanded')).toBe('false');
      await expect(toggle).toBeFocused();
      await expect(list).toBeHidden();
    });
  }

  test('only one dropdown is open; a click outside or focus leaving closes it', async ({ page }) => {
    await open(page, 'en-gb');
    const toggles = page.locator('#site-menu .sub-toggle');
    await toggles.nth(0).click();
    await toggles.nth(1).click();
    await expect(toggles.nth(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(toggles.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await page.mouse.click(600, 600);
    await expect(toggles.nth(1)).toHaveAttribute('aria-expanded', 'false');
    await toggles.nth(1).click();
    await page.locator('.header-cta').focus();
    await expect(toggles.nth(1)).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('FAQ disclosures', () => {
  test('summary opens and closes with Enter and Space', async ({ page }) => {
    await open(page, 'de/support');
    const first = page.locator('main details').first();
    await first.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveJSProperty('open', true);
    await page.keyboard.press(' ');
    await expect(first).toHaveJSProperty('open', false);
  });
});

test.describe('theme button', () => {
  test('cycles auto, dark, light on a light system and names the next state in the page language', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await open(page, 'en-gb');
    const button = page.locator('#theme-button');
    await expect(button).toHaveAccessibleName('Use the dark theme');
    await button.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(button).toHaveAccessibleName('Use the light theme');
    await button.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(button).toHaveAccessibleName('Use the system theme');
    await page.goto('de');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(button).toHaveAccessibleName('Systemeinstellung verwenden');
    await button.click();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  });

  // Approved finding (28 December 2026): with a light system the first press only chose the light theme again.
  for (const scheme of ['light', 'dark'] as const) {
    test(`${scheme} system: every press changes what the button says, the first one also changes the picture`, async ({ page }) => {
      const names = { light: 'Use the light theme', dark: 'Use the dark theme', auto: 'Use the system theme' };
      const other = scheme === 'light' ? 'dark' : 'light';
      const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const settled = () => page.waitForFunction(() => document.getAnimations().filter((x) => x.timeline === document.timeline).every((x) => x.playState !== 'running'));
      await page.setViewportSize({ width: 1366, height: 900 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await open(page, 'en-gb');
      const button = page.locator('#theme-button');
      const start = await ground();
      for (const [name, theme] of [[names[other], other], [names[scheme], scheme], [names.auto, null]] as const) {
        await expect(button).toHaveAccessibleName(name);
        await button.click();
        if (theme) await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        else await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
        await settled();
        if (theme === other) expect(await ground()).not.toBe(start);
        else expect(await ground()).toBe(start);
      }
      await expect(button).toHaveAccessibleName(names[other]);
      // The system changes while the page is open: the name follows, also with a chosen theme.
      await page.emulateMedia({ colorScheme: other });
      await expect(button).toHaveAccessibleName(names[scheme]);
      await button.click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
      await expect(button).toHaveAccessibleName(names[other]);
      await page.emulateMedia({ colorScheme: scheme });
      await expect(button).toHaveAccessibleName(names.auto);
    });

    test(`${scheme} system: the button never shows a wrong name while the page loads`, async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.addInitScript(() => {
        const seen: string[] = ((window as any).seen = []);
        const look = () => {
          const button = document.querySelector<HTMLElement>('#theme-button');
          if (button?.getClientRects().length) seen.push(button.textContent!.trim());
          requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      });
      // The files that finish the page come late, as on a slow connection.
      await page.route(/\.js$/, async (route) => { await new Promise((r) => setTimeout(r, 400)); await route.continue(); });
      await open(page, 'en-gb');
      await page.waitForTimeout(300);
      expect([...new Set(await page.evaluate(() => (window as any).seen as string[]))]).toEqual([scheme === 'light' ? 'Use the dark theme' : 'Use the light theme']);
    });
  }

  // The browser may draw the page between the button and the script that names it (a slow network cuts the HTML there).
  test('a page that arrives in two pieces never shows the button with a wrong name', async ({ page, baseURL }) => {
    let split = false;
    const server = createServer(async (request, response) => {
      const file = await fetch(new URL(request.url!, baseURL));
      const body = Buffer.from(await file.arrayBuffer());
      response.writeHead(file.status, { 'content-type': file.headers.get('content-type') ?? 'application/octet-stream' });
      const button = body.indexOf('id="theme-button"');
      if (button < 0) return void response.end(body);
      const cut = body.indexOf('</button>', button) + '</button>'.length;
      split = true;
      response.write(body.subarray(0, cut));
      setTimeout(() => response.end(body.subarray(cut)), 500);
    });
    await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
    try {
      await page.setViewportSize({ width: 1366, height: 900 });
      await page.emulateMedia({ colorScheme: 'light' });
      await page.addInitScript(() => {
        const seen: string[] = ((window as any).seen = []);
        (window as any).unnamed = 0;
        const look = () => {
          const button = document.querySelector<HTMLElement>('#theme-button');
          if (button && !button.dataset.next) (window as any).unnamed++;
          if (button?.getClientRects().length) seen.push(button.textContent!.trim());
          requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      });
      await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/en-gb`);
      await expect(page.locator('#theme-button')).toBeVisible();
      await page.waitForTimeout(100);
      expect(split, 'the page came in two pieces').toBe(true);
      expect(await page.evaluate(() => (window as any).unnamed), 'the page was drawn before the button had its name').toBeGreaterThan(0);
      expect([...new Set(await page.evaluate(() => (window as any).seen as string[]))]).toEqual(['Use the dark theme']);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });

  // Blocked storage cannot remember a language answer. A Turkish visitor on the Turkish page is not asked.
  test('works when browser storage is blocked', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'tr-TR' });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
        configurable: true,
      });
    });
    await page.setViewportSize({ width: 1366, height: 900 });
    await open(page, 'tr');
    await page.locator('#theme-button').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(errors).toEqual([]);
    await context.close();
  });

  test('dark theme changes the page background', async ({ page }) => {
    await open(page, 'de');
    const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForFunction(() => document.getAnimations().length === 0);
    const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(dark).not.toBe(light);
  });
});

/** Standalone controls smaller than the minimum hit size. Inline text links are exempt. */
async function smallTargets(page: Page, min: number) {
  return page.evaluate((minSize) => {
    const bad: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('a[href], button, summary, input, textarea, label.choice'))) {
      if (el.closest('p, td, dd, li.card p, .prose li, .faq-answer, figcaption')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'inline' && (el.parentElement?.textContent?.trim() ?? '') !== (el.textContent ?? '').trim()) continue;
      if (el.classList.contains('skip-link') || (el as HTMLInputElement).type === 'radio' || (el as HTMLInputElement).type === 'checkbox') continue;
      if (s.visibility === 'hidden' || el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.height < minSize - 0.5 || r.width < minSize - 0.5) {
        bad.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    return bad;
  }, min);
}

test.describe('touch targets', () => {
  for (const p of TEMPLATE_PAGES) {
    test(`standalone controls >= 44px on /${p.url}`, async ({ page }) => {
      for (const width of [320, 1366]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, p.url);
        if (width === 320) {
          await page.locator('#menu-button').click();
          for (const toggle of await page.locator('#site-menu .sub-toggle').all()) await toggle.click();
        }
        expect(await smallTargets(page, 44), `width ${width}`).toEqual([]);
      }
    });
  }

  for (const url of ['de', 'de/support', 'tr/iletisim']) {
    test(`coarse pointer controls >= 48px on /${url} @touch`, async ({ page }) => {
      await open(page, url);
      await page.locator('#menu-button').tap();
      expect(await smallTargets(page, 48)).toEqual([]);
    });
  }

  test('menu opens with a tap @touch', async ({ page }) => {
    await open(page, 'de');
    await page.locator('#menu-button').tap();
    await expect(page.locator('#site-menu')).toBeVisible();
    await page.locator('#menu-button').tap();
    await expect(page.locator('#site-menu')).toBeHidden();
  });
});

test('reduced motion: no transition or animation longer than 1ms', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const url of ['de', 'en-gb/support']) {
    await open(page, url);
    const slow = await page.evaluate(() => {
      const toMs = (v: string) => v.split(',').map((t) => (t.trim().endsWith('ms') ? parseFloat(t) : parseFloat(t) * 1000));
      return Array.from(document.querySelectorAll('*'))
        .filter((el) => {
          const s = getComputedStyle(el);
          return [...toMs(s.transitionDuration), ...toMs(s.animationDuration)].some((ms) => ms > 1);
        })
        .map((el) => el.tagName);
    });
    expect(slow).toEqual([]);
  }
});

test('motion uses the shared easing and positive durations', async ({ page }) => {
  await open(page, 'de');
  const bad = await page.evaluate(() =>
    Array.from(document.querySelectorAll('*'))
      .map((el) => getComputedStyle(el))
      .filter((s) => s.transitionDuration !== '0s')
      .filter((s) => !s.transitionTimingFunction.split(/,(?![^(]*\))/).every((f) => f.trim() === 'cubic-bezier(0.65, 0, 0.35, 1)'))
      .map((s) => s.transitionTimingFunction),
  );
  expect(bad).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('Tab shows the single non-enclosing focus indicator', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await open(page, 'de/kontakt');
    const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    let checked = 0;
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press(tabKey);
      const style = await focusStyle(page);
      if (!style) continue;
      checked++;
      const key = `${style.tag}#${style.id}.${style.cls}:${style.text}`;
      expect(style.outlineStyle === 'none' || style.outlineWidth === 0, `outline on ${key}`).toBe(true);
      expect(hasRing(style.boxShadow), `ring on ${key}`).toBe(false);
      expect(hasIndicator(style), `no indicator on ${key}`).toBe(true);
    }
    expect(checked).toBeGreaterThan(10);
  });

  test('navigation is a plain open list, content and FAQ work at 320', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, 'de/support');
    await expect(page.locator('#site-menu')).toBeVisible();
    await expect(page.locator('#menu-button')).toBeHidden();
    await expect(page.locator('#theme-button')).toBeHidden();
    await expect(page.locator('#sub-language')).toBeVisible();
    const first = page.locator('main details').first();
    await first.locator('summary').click();
    await expect(first).toHaveJSProperty('open', true);
    await page.locator('#site-menu a', { hasText: 'Lösungen' }).click();
    await expect(page).toHaveURL(/\/de\/loesungen$/);
    await expect(page.locator('h1')).toHaveText('Lösungen');
  });
});
