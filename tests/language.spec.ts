import { test, expect, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { LOCALES } from '../src/data/registry.mjs';
import { BASE_URL, LANGUAGE_ANSWERED_STATE } from '../playwright.config';
import { PAGES, model, open, pageOverflow, smallText, setRootFontSize, blockMeasurement, MEASUREMENT_HOST } from './helpers';
import { tags } from './html';

// The language window (owner's decision): the site guesses a language, a window offers it and only the visitor's
// confirmation changes the page. The logic lives in the bulunabilirlik package; these tests use the real pages.
type Messages = Record<string, string>;
const messages: Record<string, Messages> = Object.fromEntries(LOCALES.map((l: any) => [l.code, JSON.parse(readFileSync(`src/i18n/${l.code}.json`, 'utf8'))]));
const url = (key: string, locale: string) => model.get(key, locale).url as string;
const origin = new URL(BASE_URL).origin;
const EMPTY = { cookies: [], origins: [] };
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const FAMILY = ['atonota.com', 'corecore.app', 'corecore.dev', 'idpass.dev'];

test.use({ storageState: EMPTY, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
test.beforeEach(async ({ page }) => {
  await blockMeasurement(page);
});

const dialogOf = (page: Page) => page.locator('dialog.language-dialog');
const banner = (page: Page) => page.locator('[data-consent][data-open]');
const button = (page: Page, locale: string, key: 'confirm' | 'close') => dialogOf(page).getByRole('button', { name: messages[locale][`language.${key}`], exact: true });
const answer = (page: Page) => page.evaluate(() => localStorage.getItem('site-language'));

/** The window is open in this language and offers it. */
async function offers(page: Page, locale: string) {
  await expect(dialogOf(page)).toBeVisible();
  await expect(dialogOf(page)).toHaveAttribute('lang', locale);
  await expect(dialogOf(page).getByRole('heading')).toHaveText(messages[locale]['language.title']);
  await expect(dialogOf(page).locator('input:checked')).toHaveValue(locale);
}
/** The page has settled and no window came. */
async function noWindow(page: Page) {
  await expect(page.locator('html')).not.toHaveAttribute('data-language-wait');
  await expect(dialogOf(page)).toHaveCount(0);
}

/** A visitor of another country, in a context of its own. */
async function visitor(browser: Browser, options: BrowserContextOptions, languages?: string[]) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await blockMeasurement(page);
  if (languages) await page.addInitScript((list) => Object.defineProperty(navigator, 'languages', { get: () => list }), languages);
  return page;
}

test.describe('the guess', () => {
  const cases: [string, BrowserContextOptions, string, string[]?][] = [
    ['de-AT reads German', { locale: 'de-AT', timezoneId: 'Europe/Istanbul' }, 'de-DE'],
    ['de-CH reads German', { locale: 'de-CH', timezoneId: 'Europe/London' }, 'de-DE'],
    ['en-US reads English', { locale: 'en-US', timezoneId: 'Europe/Berlin' }, 'en-GB'],
    ['Turkish browser abroad reads Turkish', { locale: 'tr-TR', timezoneId: 'America/New_York' }, 'tr-TR'],
    ['the first supported entry of the list wins', { timezoneId: 'Europe/Berlin' }, 'tr-TR', ['fr-FR', 'tr', 'de-DE']],
    ['the order of the list counts', { timezoneId: 'Europe/Istanbul' }, 'en-GB', ['en-AU', 'de-DE', 'tr-TR']],
    ['time zone when the list gives nothing', { locale: 'fr-FR', timezoneId: 'Europe/Istanbul' }, 'tr-TR'],
    ['German when nothing matches', { locale: 'fr-FR', timezoneId: 'Europe/Paris' }, 'de-DE'],
  ];
  for (const [name, options, expected, languages] of cases) {
    test(`${name}: / opens on the German home page with ${expected} selected`, async ({ browser }) => {
      const page = await visitor(browser, options, languages);
      await page.goto('./');
      await expect(page).toHaveURL(`${BASE_URL}de`);
      await offers(page, expected);
      await page.context().close();
    });
  }

  test('an earlier choice wins over the browser language', async ({ browser }) => {
    const page = await visitor(browser, { locale: 'de-DE' });
    await page.goto('de/kontakt');
    await noWindow(page);
    await page.evaluate(() => localStorage.setItem('site-language', 'tr-TR'));
    await page.goto('./');
    await expect(page).toHaveURL(`${BASE_URL}tr`);
    await noWindow(page);
    await page.context().close();
  });

  test('a visitor from a sister site keeps the language of the link', async ({ browser }) => {
    const page = await visitor(browser, { locale: 'tr-TR' });
    await page.goto('en-gb', { referer: 'https://idpass.dev/' });
    expect(await page.evaluate(() => document.referrer)).toBe('https://idpass.dev/');
    await noWindow(page);
    // Any other site counts as a direct visit.
    await page.goto('en-gb', { referer: 'https://example.org/' });
    await offers(page, 'tr-TR');
    await page.context().close();
  });
});

test.describe('where the window opens', () => {
  test('a direct inner page asks only when its language differs from the guess; internal links never ask', async ({ page }) => {
    await page.goto(url('page:products', 'de-DE'));
    await noWindow(page);
    // The visitor walks to an English page through links of this site.
    await page.evaluate((href) => {
      const a = document.createElement('a');
      a.href = href;
      document.body.append(a);
      a.click();
    }, `${BASE_URL}${url('page:products', 'en-GB')}`);
    await expect(page).toHaveURL(`${BASE_URL}${url('page:products', 'en-GB')}`);
    await noWindow(page);
    await page.goto(url('page:contact', 'en-GB'));
    await offers(page, 'de-DE');
  });

  test('the 404 page never asks', async ({ page }) => {
    await page.goto('en-gb/missing');
    await expect(page.locator('html')).not.toHaveAttribute('data-language-wait');
    await expect(page.locator('template[data-language-choice]')).toHaveCount(0);
    await expect(dialogOf(page)).toHaveCount(0);
    // Its language links count as a choice.
    for (const [area, code, path] of [['body > header', 'tr-TR', 'tr'], ['main', 'en-GB', 'en-gb']]) {
      await page.goto('en-gb/missing');
      await page.locator(`${area} a[hreflang="${code}"]`).click();
      await expect(page).toHaveURL(`${BASE_URL}${path}`);
      expect(await answer(page), area).toBe(code);
    }
    await page.goto('en-gb/missing');
    // No link to a language home is left out.
    const homes = await page.locator('a').evaluateAll((els) => els.filter((a) => /^\/(de|en-gb|tr)$/.test(new URL((a as HTMLAnchorElement).href).pathname) && !a.matches('.brand')).map((a) => a.matches('[data-language-links] a[hreflang]')));
    expect(homes).toEqual(Array(6).fill(true));
  });

  test('choosing in the header menu counts as a choice', async ({ page }) => {
    await open(page, 'de');
    // The menu folds into one button when the labels do not fit in a row.
    if (await page.locator('#menu-button').isVisible()) await page.locator('#menu-button').click();
    await page.locator('[aria-controls="sub-language"]').click();
    await page.locator('#sub-language a[hreflang="tr-TR"]').click();
    await expect(page).toHaveURL(`${BASE_URL}tr`);
    expect(await answer(page)).toBe('tr-TR');
    await page.goto('./');
    await expect(page).toHaveURL(`${BASE_URL}tr`);
  });
});

test.describe('the answer', () => {
  test('confirming goes to the same page in that language; back works and does not ask again', async ({ page }) => {
    await page.goto(url('page:products', 'tr-TR'));
    await offers(page, 'de-DE');
    await dialogOf(page).getByRole('radio', { name: 'English' }).check();
    await button(page, 'de-DE', 'confirm').click();
    await expect(page).toHaveURL(`${BASE_URL}${url('page:products', 'en-GB')}`);
    expect(await answer(page)).toBe('en-GB');
    await noWindow(page);
    await expect(banner(page)).toBeVisible();
    await expect(page.locator('#consent-title')).toHaveText(messages['en-GB']['consent.title']);
    await page.goBack();
    await expect(page).toHaveURL(`${BASE_URL}${url('page:products', 'tr-TR')}`);
    await expect(dialogOf(page).filter({ visible: true })).toHaveCount(0);
    await expect(banner(page)).toBeVisible();
    await page.goto('./');
    await expect(page).toHaveURL(`${BASE_URL}en-gb`);
  });

  test('the query and the section mark of the address go along to the other language', async ({ page }) => {
    await page.goto(`${url('page:contact', 'en-GB')}?intent=demo&utm_source=test#main`);
    await offers(page, 'de-DE');
    await button(page, 'de-DE', 'confirm').click();
    await expect(page).toHaveURL(`${BASE_URL}${url('page:contact', 'de-DE')}?intent=demo&utm_source=test#main`);
  });

  test("confirming the page's own language stays on the page", async ({ page }) => {
    await page.goto(url('page:contact', 'en-GB'));
    await dialogOf(page).getByRole('radio', { name: 'English' }).check();
    await button(page, 'de-DE', 'confirm').click();
    await noWindow(page);
    await expect(page).toHaveURL(`${BASE_URL}${url('page:contact', 'en-GB')}`);
    expect(await answer(page)).toBe('en-GB');
  });

  for (const way of ['close button', 'Escape'] as const) {
    test(`${way}: the language stays and the window does not come back`, async ({ browser }) => {
      const page = await visitor(browser, { locale: 'tr-TR' });
      await page.goto('./');
      await offers(page, 'tr-TR');
      if (way === 'Escape') await page.keyboard.press('Escape');
      else await button(page, 'tr-TR', 'close').click();
      await noWindow(page);
      await expect(page).toHaveURL(`${BASE_URL}de`);
      expect(await answer(page)).toBe('closed');
      await page.reload();
      await noWindow(page);
      await page.goto(url('page:contact', 'en-GB'));
      await noWindow(page);
      await page.goto('./');
      await expect(page).toHaveURL(`${BASE_URL}de`);
      await noWindow(page);
      await page.context().close();
    });
  }

  test('back-forward cache: after confirming another language the page is fully usable again', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // Status 204 keeps the browser on this page, like a page restored from the back-forward cache.
    await page.route(`${BASE_URL}tr`, (route) => route.fulfill({ status: 204 }));
    await page.goto('./');
    await dialogOf(page).getByRole('radio', { name: 'Türkçe' }).check();
    const asked = page.waitForRequest(`${BASE_URL}tr`);
    await button(page, 'de-DE', 'confirm').click();
    await asked;
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await noWindow(page);
    await expect(banner(page)).toBeVisible();
    const settings = page.getByRole('button', { name: messages['de-DE']['consent.settings'] });
    await settings.click();
    await expect(settings).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('button', { name: messages['de-DE']['consent.save'] }).click();
    await expect(banner(page)).toHaveCount(0);
    await page.locator('#menu-button').click();
    await expect(page.locator('#menu-button')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('[aria-controls="sub-language"]').click();
    await page.locator('#sub-language a[hreflang="en-GB"]').click();
    await expect(page).toHaveURL(`${BASE_URL}en-gb`);
    expect(await answer(page)).toBe('en-GB');
  });

  test('two tabs: closing the window in one keeps the language chosen in the other', async ({ page }) => {
    const second = await page.context().newPage();
    await blockMeasurement(second);
    await page.goto('./');
    await second.goto('./');
    await offers(page, 'de-DE');
    await offers(second, 'de-DE');
    await dialogOf(page).getByRole('radio', { name: 'Türkçe' }).check();
    await button(page, 'de-DE', 'confirm').click();
    await expect(page).toHaveURL(`${BASE_URL}tr`);
    await button(second, 'de-DE', 'close').click();
    await noWindow(second);
    expect(await answer(second)).toBe('tr-TR');
  });

  test('a press outside the window does not close it', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('./');
    await offers(page, 'de-DE');
    await page.mouse.click(5, 5);
    await expect(dialogOf(page)).toBeVisible();
  });
});

test.describe('window and consent banner', () => {
  // Records every frame in which both are on screen.
  const watch = (page: Page) =>
    page.addInitScript(() => {
      const shown = (el: Element | null) => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
      (window as any).__together = 0;
      const look = () => {
        if (shown(document.querySelector('dialog.language-dialog')) && shown(document.querySelector('[data-consent]'))) (window as any).__together++;
        requestAnimationFrame(look);
      };
      look();
    });

  test('the banner comes only after the window has left; nothing leaves the site before consent', async ({ browser }) => {
    const page = await visitor(browser, { locale: 'tr-TR', reducedMotion: 'no-preference' });
    const foreign: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) foreign.push(r.url());
    });
    await watch(page);
    await page.goto('./');
    await offers(page, 'tr-TR');
    await page.waitForTimeout(500);
    await expect(banner(page)).toHaveCount(0);
    await button(page, 'tr-TR', 'close').click();
    await expect(banner(page)).toBeVisible();
    expect(await page.evaluate(() => (window as any).__together)).toBe(0);
    expect(foreign).toEqual([]);
    await page.getByRole('button', { name: messages['de-DE']['consent.accept'] }).click();
    await expect.poll(() => foreign.length).toBeGreaterThan(0);
    expect(foreign.every((u) => MEASUREMENT_HOST.test(new URL(u).hostname))).toBe(true);
    await page.context().close();
  });

  test('after confirming, the banner comes on the target page in the chosen language', async ({ browser }) => {
    const page = await visitor(browser, { locale: 'tr-TR' });
    await watch(page);
    await page.goto('./');
    await button(page, 'tr-TR', 'confirm').click();
    await expect(page).toHaveURL(`${BASE_URL}tr`);
    await expect(banner(page)).toBeVisible();
    await expect(page.locator('#consent-title')).toHaveText(messages['tr-TR']['consent.title']);
    expect(await page.evaluate(() => (window as any).__together)).toBe(0);
    await page.context().close();
  });

  test('a stored consent is read again when the window closes', async ({ page }) => {
    await page.goto('./');
    await offers(page, 'de-DE');
    await page.evaluate(() => localStorage.setItem('site-consent', JSON.stringify({ v: 2, analytics: false, marketing: false, date: new Date().toISOString() })));
    await button(page, 'de-DE', 'close').click();
    await noWindow(page);
    await page.waitForTimeout(400);
    await expect(banner(page)).toHaveCount(0);
    // The page also publishes the decision made elsewhere.
    expect(await page.evaluate(() => (window as any).consent)).toMatchObject({ decided: true, analytics: false, marketing: false });
  });

  test('an answered visitor gets the banner at once', async ({ browser }) => {
    const page = await visitor(browser, { storageState: LANGUAGE_ANSWERED_STATE });
    await page.goto('en-gb');
    await expect(banner(page)).toBeVisible();
    await noWindow(page);
    await page.context().close();
  });
});

test.describe('keyboard and touch', () => {
  test('focus starts on the selected language, arrows change it, Tab stays inside, Enter confirms', async ({ page, browserName }) => {
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.goto('./');
    await offers(page, 'de-DE');
    await expect(dialogOf(page).locator('input:checked')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(dialogOf(page).locator('input[value="en-GB"]')).toBeChecked();
    await expect(page.locator('html')).not.toHaveAttribute('data-kbd');

    const seen = new Set<string>();
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press(tab);
      const state = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        if (!el || el === document.body) return { where: 'browser' as const };
        const target = el.closest<HTMLElement>('.choice') ?? el;
        const s = getComputedStyle(target);
        return { where: el.closest('dialog.language-dialog') ? ('inside' as const) : ('outside' as const), name: el.matches('dialog') ? 'window' : el.matches('input') ? 'radio' : el.textContent!.trim(), shadow: s.boxShadow, outline: getComputedStyle(el).outlineStyle };
      });
      expect(state.where, JSON.stringify(state)).not.toBe('outside');
      if (state.where !== 'inside') continue;
      // WebKit also stops on the window itself when Tab wraps around; it shows the same bar.
      if (state.name !== 'window') seen.add(state.name!);
      // One bar along the bottom edge: inset, no sideways offset, no blur, no spread. Never a frame around it.
      // The secondary button keeps its soft resting shadow (--sh-1) next to the bar.
      expect(state.outline).toBe('none');
      expect(state.shadow).toMatch(/^rgba?\([^)]+\) 0px -3px 0px 0px inset(, rgba\(15, 26, 23, 0\.06\) 0px 1px 2px 0px)?$/);
    }
    expect([...seen].sort()).toEqual(['radio', messages['de-DE']['language.confirm'], messages['de-DE']['language.close']].sort());

    // In keyboard mode the bar follows the arrow keys from one language to the next.
    await dialogOf(page).locator('input[value="en-GB"]').focus();
    for (const [key, code] of [['ArrowDown', 'tr-TR'], ['ArrowUp', 'en-GB']]) {
      await page.keyboard.press(key);
      const choice = dialogOf(page).locator('.choice', { has: page.locator(`input[value="${code}"]`) });
      await expect(choice.locator('input')).toBeFocused();
      expect(await choice.evaluate((el) => getComputedStyle(el).boxShadow), `${key} ${code}`).toMatch(/^rgba?\([^)]+\) 0px -3px 0px 0px inset$/);
    }
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`${BASE_URL}en-gb`);
  });

  test('the keyboard mark has 3:1 contrast on the confirm button in both themes', async ({ page, browserName }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto('./');
      await offers(page, 'de-DE');
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      const confirm = button(page, 'de-DE', 'confirm');
      await expect(confirm).toBeFocused();
      const ratio = () =>
        confirm.evaluate((el) => {
          const lum = (rgb: string) => {
            const [r, g, b] = rgb.match(/[\d.]+/g)!.slice(0, 3).map((v) => {
              const c = Number(v) / 255;
              return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const s = getComputedStyle(el);
          const [a, b] = [lum(s.boxShadow.match(/rgba?\([^)]*\)/)![0]), lum(s.backgroundColor)].sort((x, y) => y - x);
          return (a + 0.05) / (b + 0.05);
        });
      await expect.poll(ratio, colorScheme).toBeGreaterThanOrEqual(3);
    }
  });

  for (const state of ['open', 'answered'] as const) {
    test(`after closing, Tab starts at the top of the page again (cookie question ${state})`, async ({ page, browserName }) => {
      const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      if (state === 'answered') await page.addInitScript(() => localStorage.setItem('site-consent', JSON.stringify({ v: 2, analytics: false, marketing: false, date: new Date().toISOString() })));
      await page.goto('./');
      await offers(page, 'de-DE');
      await page.keyboard.press('Escape');
      await noWindow(page);
      await expect(banner(page)).toHaveCount(state === 'open' ? 1 : 0);
      await page.keyboard.press(tab);
      // Chromium may leave the end of the document first; the stop after that is the skip link.
      if (await page.evaluate(() => document.activeElement === document.body)) await page.keyboard.press(tab);
      await expect(page.locator('.skip-link')).toBeFocused();
    });
  }

  test('forced colours: the keyboard indicator is the CanvasText outline', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit does not support forced-colors emulation');
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('./');
    await offers(page, 'de-DE');
    await page.keyboard.press('Tab');
    expect(await button(page, 'de-DE', 'confirm').evaluate((el) => `${getComputedStyle(el).outlineStyle} ${getComputedStyle(el).outlineWidth}`)).toBe('solid 2px');
    // The window keeps a visible edge when the system removes its colours.
    expect(await dialogOf(page).evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('solid');
  });

  test('a tap chooses a language and confirms it; every target is large enough @touch', async ({ page }) => {
    await page.goto('./');
    await offers(page, 'de-DE');
    const targets = dialogOf(page).locator('.choice, button');
    expect(await targets.count()).toBe(5);
    for (const target of await targets.all()) {
      const box = (await target.boundingBox())!;
      expect(box.height, await target.innerText()).toBeGreaterThanOrEqual(48);
      expect(box.width, await target.innerText()).toBeGreaterThanOrEqual(48);
    }
    await dialogOf(page).locator('.choice', { hasText: 'Türkçe' }).tap();
    await expect(dialogOf(page).locator('input:checked')).toHaveValue('tr-TR');
    await button(page, 'de-DE', 'confirm').tap();
    await expect(page).toHaveURL(`${BASE_URL}tr`);
    await expect(banner(page)).toBeVisible();
  });
});

test.describe('look', () => {
  const inside = async (page: Page, label: string) => {
    const box = await dialogOf(page).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, vw: innerWidth, vh: innerHeight, sideways: el.scrollWidth - el.clientWidth };
    });
    expect(box.left, label).toBeGreaterThanOrEqual(-0.5);
    expect(box.top, label).toBeGreaterThanOrEqual(-0.5);
    expect(box.right, label).toBeLessThanOrEqual(box.vw + 0.5);
    expect(box.bottom, label).toBeLessThanOrEqual(box.vh + 0.5);
    expect(box.sideways, `${label}: sideways scrolling`).toBeLessThanOrEqual(0);
    expect(await pageOverflow(page), `${label}: page overflow`).toBeLessThanOrEqual(0);
    // Every part can be brought into view, and no text is cut.
    for (const part of await dialogOf(page).locator('h2, p, .choice, button').all()) {
      await part.scrollIntoViewIfNeeded();
      await expect(part, label).toBeInViewport({ ratio: 0.99 });
      expect(await part.evaluate((el) => el.scrollWidth - el.clientWidth), `${label}: ${await part.innerText()}`).toBeLessThanOrEqual(1);
    }
  };

  // 767 to 769 px wide and 479 to 481 px high: both sides of the window's two breakpoints (48rem and 30rem).
  for (const [width, height] of [[320, 568], [360, 740], [375, 812], [390, 844], [390, 479], [390, 480], [390, 481], [568, 320], [767, 1024], [768, 1024], [769, 1024], [1366, 900]]) {
    test(`fits ${width}x${height} in every language, also with 200 % text`, async ({ browser }) => {
      for (const locale of ['de-DE', 'en-GB', 'tr-TR']) {
        const page = await visitor(browser, { locale, viewport: { width, height } });
        await page.goto('./');
        await offers(page, locale);
        await page.evaluate(() => document.fonts.ready.then(() => true));
        await inside(page, locale);
        expect(await smallText(page, 14)).toEqual([]);
        await setRootFontSize(page, 200);
        await inside(page, `${locale} 200 %`);
        await page.context().close();
      }
    });
  }

  test('on a phone and in short landscape everything is visible without scrolling', async ({ page }) => {
    for (const [width, height] of [[320, 568], [568, 320]]) {
      await page.setViewportSize({ width, height });
      await page.goto('./');
      await offers(page, 'de-DE');
      await page.evaluate(() => document.fonts.ready.then(() => true));
      expect(await dialogOf(page).evaluate((el) => el.scrollHeight - el.clientHeight), `${width}x${height}`).toBeLessThanOrEqual(1);
    }
  });

  test('the selected language is marked apart from focus', async ({ page }) => {
    await page.goto('./');
    await offers(page, 'de-DE');
    await button(page, 'de-DE', 'confirm').focus();
    const looks = await dialogOf(page).locator('.choice').evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
    expect(looks[0]).not.toBe(looks[1]);
    expect(looks[1]).toBe(looks[2]);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe finds nothing with the window open, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const [width, height] of [[320, 568], [1366, 900]]) {
        await page.setViewportSize({ width, height });
        await page.goto('./');
        await offers(page, 'de-DE');
        await page.waitForFunction(() => document.getAnimations().length === 0);
        const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      }
    });
  }

  test('the longer pseudo-localised text still fits @pseudo', async ({ page }) => {
    for (const [width, height] of [[320, 568], [568, 320]]) {
      await page.setViewportSize({ width, height });
      await page.goto('./');
      await expect(dialogOf(page)).toBeVisible();
      await inside(page, `pseudo ${width}`);
    }
  });
});

test.describe('motion', () => {
  /** Every transition the window starts, with the state it leads to. */
  const record = (page: Page) =>
    page.addInitScript(() => {
      (window as any).__runs = [];
      document.addEventListener('transitionrun', (event) => {
        const el = event.target as HTMLDialogElement;
        if (!el.matches?.('dialog.language-dialog')) return;
        // Read from the styles: on a slow machine the transition itself can be over before this event arrives.
        const s = getComputedStyle(el);
        const list = (value: string) => value.split(/,\s*(?![^(]*\))/);
        const i = list(s.transitionProperty).indexOf(event.propertyName);
        const at = (values: string[]) => values[i % values.length];
        const duration = at(list(s.transitionDuration));
        (window as any).__runs.push({ open: el.open, property: event.propertyName, easing: at(list(s.transitionTimingFunction)), duration: parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000) });
      });
    });
  const runs = (page: Page): Promise<{ open: boolean; property: string; easing: string; duration: number }[]> => page.evaluate(() => (window as any).__runs);

  test('opening and closing both run with the shared curve and a positive duration', async ({ browser }) => {
    const page = await visitor(browser, { reducedMotion: 'no-preference' });
    await record(page);
    await page.goto('./');
    await offers(page, 'de-DE');
    await expect.poll(async () => (await runs(page)).filter((r) => r.open).length).toBeGreaterThan(0);
    // A fixed wait is too short on a busy machine: wait until the scrim has faded in.
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.scrim')!).opacity)).toBe('1');
    await page.waitForTimeout(100);
    // The scrim behind the window fades as well, in every engine (WebKit drops a dialog's own backdrop at once).
    const scrim = await page.evaluate(() => {
      const el = document.querySelector('.scrim')!;
      const shown = getComputedStyle(el).opacity;
      const win = document.querySelector<HTMLDialogElement>('dialog.language-dialog')!;
      win.querySelector<HTMLElement>('[data-language-close]')!.click();
      return {
        shown,
        // Read in the same step as the click: the window leaves the page when its motion ends.
        window: win.getAnimations().map((a) => ({ open: win.open, property: (a as CSSTransition).transitionProperty, duration: Number(a.effect!.getTiming().duration), easing: a.effect!.getTiming().easing })),
        below: getComputedStyle(el).opacity,
        moves: el.getAnimations().map((a) => [(a as CSSTransition).transitionProperty, Number(a.effect!.getTiming().duration), a.effect!.getTiming().easing]),
      };
    });
    expect(scrim.shown).toBe('1');
    expect(scrim.below).toBe('1');
    expect(scrim.moves).toContainEqual(['opacity', 240, 'cubic-bezier(0.65, 0, 0.35, 1)']);
    await noWindow(page);
    const all = [...(await runs(page)).filter((r) => r.open), ...scrim.window];
    for (const isOpen of [true, false]) {
      const part = all.filter((r) => r.open === isOpen);
      expect(part.map((r) => r.property), `open ${isOpen}`).toEqual(expect.arrayContaining(['transform', 'opacity']));
      for (const r of part) {
        expect(r.easing.replace(/\s/g, ''), r.property).toBe('cubic-bezier(0.65,0,0.35,1)');
        expect(r.duration, r.property).toBe(240);
      }
    }
    await page.context().close();
  });

  test('reduced motion: the window does not travel', async ({ page }) => {
    await record(page);
    await page.goto('./');
    await offers(page, 'de-DE');
    await button(page, 'de-DE', 'close').click();
    await noWindow(page);
    expect((await runs(page)).filter((r) => r.property === 'transform')).toEqual([]);
  });
});

test('a language link on the sitemap page counts as a choice', async ({ page }) => {
  await page.goto(url('page:site_map', 'de-DE'));
  await noWindow(page);
  await page.locator('.sitemap-langs a[hreflang="en-GB"]').click();
  await expect(page).toHaveURL(`${BASE_URL}${url('page:site_map', 'en-GB')}`);
  expect(await page.evaluate(() => localStorage.getItem('site-language'))).toBe('en-GB');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('/ leads to the German home page; no window; hreflang and canonical stay', async ({ page }) => {
    await page.goto('./');
    await expect(page).toHaveURL(`${BASE_URL}de`);
    await expect(dialogOf(page)).toHaveCount(0);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    for (const code of ['de-DE', 'en-GB', 'tr-TR', 'x-default']) await expect(page.locator(`link[rel="alternate"][hreflang="${code}"]`)).toHaveCount(1);
  });
});

test('built pages: three languages in the owner’s order, each pointing to this page in that language', () => {
  for (const p of PAGES) {
    const html = readFileSync(`dist/${p.url}.html`, 'utf8');
    expect(html, p.url).toMatch(/<html[^>]*\sdata-language-wait/);
    const template = html.match(/<template data-language-choice[^>]*>([\s\S]*?)<\/template>/);
    expect(template, p.url).not.toBeNull();
    expect(html.indexOf('data-language-choice'), p.url).toBeLessThan(html.indexOf('data-consent data-gtm'));
    expect(template![1].match(/<dialog[^>]*><div data-nosnippet>/g), p.url).toHaveLength(3);
    const dialogs = tags(template![1], 'dialog');
    expect(dialogs.map((d) => d.lang), p.url).toEqual(LOCALES.map((l: any) => l.code));
    const radios = tags(template![1], 'input');
    const expected = LOCALES.map((l: any) => ({ value: l.code, href: `/${(model.get(p.key, l.code) ?? model.get('page:home', l.code)).url}` }));
    for (let i = 0; i < 3; i++) {
      expect(radios.slice(i * 3, i * 3 + 3).map((r) => ({ value: r.value, href: r['data-href'].replace(new URL(BASE_URL).pathname, '/') })), p.url).toEqual(expected);
    }
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.filter((id, i) => id.startsWith('language-') && ids.indexOf(id) !== i), p.url).toEqual([]);
  }
});

test('links to the sister sites lead to the same language and keep the referrer', () => {
  let found = 0;
  for (const p of PAGES) {
    const prefix = LOCALES.find((l: any) => l.code === p.locale)!.prefix;
    for (const a of tags(readFileSync(`dist/${p.url}.html`, 'utf8'), 'a')) {
      if (!/^https:/.test(a.href ?? '') || !FAMILY.includes(new URL(a.href).hostname)) continue;
      found++;
      expect(new URL(a.href).pathname, `${p.url} ${a.href}`).toMatch(new RegExp(`^/${prefix}(/|$)`));
      expect(a.rel ?? '', `${p.url} ${a.href}`).not.toContain('noreferrer');
    }
  }
  expect(found).toBeGreaterThan(0);
});

// The language entry is a third stored entry. The approved sentence must stand in both legal texts.
const STORED = {
  'de-DE': 'Ihr Browser speichert außerdem Ihre Sprachwahl oder dass Sie das Sprachfenster geschlossen haben (Eintrag site-language). Dieser Eintrag bleibt auf Ihrem Gerät, bis Sie ihn löschen.',
  'en-GB': 'Your browser also stores your language choice, or that you closed the language window (entry site-language). This entry stays on your device until you delete it.',
  'tr-TR': 'Tarayıcınız dil seçiminizi de saklar. Pencereyi kapattıysanız bunu saklar. Kaydın adı site-language olur. Siz silene kadar bu kayıt cihazınızda kalır.',
} as const;
const NECESSARY = {
  'de-DE': 'Speichert nur Ihre Auswahl, Ihr Design und Ihre Sprache auf diesem Gerät. Immer aktiv.',
  'en-GB': 'Stores only your choice, your theme and your language on this device. Always on.',
  'tr-TR': 'Yalnız seçiminizi, tema tercihinizi ve dil tercihinizi bu cihazda saklar. Her zaman açık.',
} as const;
test('privacy notice and cookie policy describe the language entry in every language', async ({ page }) => {
  for (const [locale, sentence] of Object.entries(STORED)) {
    for (const path of [url('page:privacy', locale), url('page:cookies', locale)]) {
      await page.goto(path);
      const text = (await page.locator('main').innerText()).replace(/[\u00ad\u2060\u200b„“”]/g, '').replace(/\s+/g, ' ');
      expect(text, path).toContain(sentence);
      expect(text, path).not.toMatch(/(zwei|beiden?) (Einträge|Einstellungen)|(two|both) (entries|settings)|\biki (kayıt|kaydı|ayar)/i);
      // The consent banner names the entry as well.
      const banner = (await page.evaluate(() => document.body.textContent ?? '')).replace(/[\u00ad\u2060\u200b]/g, '').replace(/\s+/g, ' ');
      expect(banner, path).toContain(NECESSARY[locale as keyof typeof NECESSARY]);
      expect(text, `${path} lists the entries without the language`).not.toMatch(/Cookie-Entscheidung und Ihre Design-Auswahl(\.| im)|cookie choice and your theme choice(\.| in)|çerez tercihinizi ve tema seçiminizi/i);
    }
  }
});
