import { test, expect, type Page } from '@playwright/test';
import { PAGES, open } from './helpers';

/** Style snapshot of the focused element: outline, borders, shadow and underline. */
async function focusStyle(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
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
  for (const path of ['', 'sss/', 'fiyatlandirma/']) {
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
    await open(page, '');
    const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press(tabKey);
      const focused = await focusStyle(page);
      const blurred = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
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

  test('arrow keys and typing do not turn focus mode on', async ({ page }) => {
    await open(page, '');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('a');
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).not.toHaveAttribute('data-kbd', /.*/);
  });

  test('skip link is first, visible on focus and moves to main', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, 'ozellikler/');
    const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.keyboard.press(tabKey);
    const skip = page.locator('a.skip-link');
    await expect(skip).toBeFocused();
    const box = await skip.boundingBox();
    expect(box && box.height >= 44 && box.y >= 0).toBe(true);
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
    await page.keyboard.press(tabKey);
    const insideMain = await page.evaluate(() => !!document.activeElement?.closest('main'));
    expect(insideMain).toBe(true);
  });
});

test.describe('mobile menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
  });

  for (const key of ['Enter', 'Space']) {
    test(`${key} opens, Escape closes and returns focus`, async ({ page }) => {
      await open(page, '');
      const button = page.locator('#menu-button');
      const nav = page.locator('#site-nav');
      await expect(button).toBeVisible();
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(nav).toBeHidden();
      await button.focus();
      await page.keyboard.press(key === 'Space' ? ' ' : 'Enter');
      // State changes at once, before any animation finishes.
      expect(await button.getAttribute('aria-expanded')).toBe('true');
      await expect(nav).toBeVisible();
      // Move into the menu, then Escape.
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('#site-nav'))).toBe(true);
      await page.keyboard.press('Escape');
      expect(await button.getAttribute('aria-expanded')).toBe('false');
      await expect(button).toBeFocused();
      await expect(nav).toBeHidden();
    });
  }

  test('menu marks the current page and links work', async ({ page }) => {
    await open(page, 'kurumsal/');
    await page.locator('#menu-button').click();
    const current = page.locator('#site-nav a[aria-current="page"]');
    await expect(current).toHaveText('Kurumsal');
    await page.locator('#site-nav a', { hasText: 'SSS' }).click();
    await expect(page).toHaveURL(/\/sss\/$/);
    await expect(page.locator('#menu-button')).toHaveAttribute('aria-expanded', 'false');
  });

  test('desktop shows navigation without the menu button', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await open(page, '');
    await expect(page.locator('#menu-button')).toBeHidden();
    await expect(page.locator('#site-nav')).toBeVisible();
  });
});

test.describe('FAQ disclosures', () => {
  test('summary opens and closes with Enter and Space', async ({ page }) => {
    await open(page, 'sss/');
    const first = page.locator('main details').first();
    const summary = first.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveJSProperty('open', true);
    await page.keyboard.press(' ');
    await expect(first).toHaveJSProperty('open', false);
  });
});

test.describe('theme button', () => {
  test('cycles auto, light, dark and names the next state', async ({ page }) => {
    await open(page, '');
    const button = page.locator('#theme-button');
    await expect(button).toHaveAttribute('aria-label', /Açık temaya geç/);
    await button.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(button).toHaveAttribute('aria-label', /Koyu temaya geç/);
    await button.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(button).toHaveAttribute('aria-label', /Sistem temasına geç/);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await button.click();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  });

  test('dark theme changes the page background', async ({ page }) => {
    await open(page, '');
    const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(dark).not.toBe(light);
  });
});

/** Standalone controls smaller than the minimum hit size. Inline text links are exempt. */
async function smallTargets(page: Page, min: number) {
  return page.evaluate((minSize) => {
    const bad: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('a[href], button, summary'))) {
      if (el.closest('p, td, dd, figcaption')) continue;
      // Inline text link: shares its line box with other text in the same parent.
      const parentText = el.parentElement?.textContent?.trim() ?? '';
      if (getComputedStyle(el).display === 'inline' && parentText !== (el.textContent ?? '').trim()) continue;
      if (el.classList.contains('skip-link')) continue;
      const s = getComputedStyle(el);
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
  for (const p of PAGES) {
    test(`standalone controls >= 44px on /${p.path}`, async ({ page }) => {
      for (const width of [320, 1366]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, p.path);
        if (width === 320) await page.locator('#menu-button').click();
        expect(await smallTargets(page, 44), `width ${width}`).toEqual([]);
      }
    });
  }

  for (const path of ['', 'sss/', 'ozellikler/']) {
    test(`coarse pointer controls >= 48px on /${path} @touch`, async ({ page }) => {
      await open(page, path);
      await page.locator('#menu-button').tap();
      expect(await smallTargets(page, 48)).toEqual([]);
    });
  }

  test('menu opens with a tap @touch', async ({ page }) => {
    await open(page, '');
    await page.locator('#menu-button').tap();
    await expect(page.locator('#site-nav')).toBeVisible();
    await page.locator('#menu-button').tap();
    await expect(page.locator('#site-nav')).toBeHidden();
  });
});

test('reduced motion: no transition or animation longer than 1ms', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['', 'sss/']) {
    await open(page, path);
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
  await open(page, '');
  const bad = await page.evaluate(() =>
    Array.from(document.querySelectorAll('*'))
      .map((el) => getComputedStyle(el))
      .filter((s) => s.transitionDuration !== '0s')
      .filter((s) => !s.transitionTimingFunction.split(',').every((f) => f.trim() === 'cubic-bezier(0.65, 0, 0.35, 1)'))
      .map((s) => s.transitionTimingFunction),
  );
  expect(bad).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('navigation, content and FAQ work at 320', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, 'sss/');
    await expect(page.locator('#site-nav')).toBeVisible();
    await expect(page.locator('#menu-button')).toBeHidden();
    await expect(page.locator('#theme-button')).toBeHidden();
    const first = page.locator('main details').first();
    await first.locator('summary').click();
    await expect(first).toHaveJSProperty('open', true);
    await page.locator('#site-nav a', { hasText: 'Fiyatlandırma' }).click();
    await expect(page).toHaveURL(/\/fiyatlandirma\/$/);
    await expect(page.locator('main')).toContainText('Fiyatlar henüz açıklanmadı');
  });
});
