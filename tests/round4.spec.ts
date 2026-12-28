import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { PAGES, model, open, pageOverflow, setRootFontSize, blockMeasurement, expectBannerHeight } from './helpers';
import { LANGUAGE_ANSWERED_STATE } from '../playwright.config';
import { GTM_ID } from '../src/site.config.mjs';
import { SITE_BASE, INVESTOR_NAME, INVESTOR_URL, COMPANY } from '../src/site.config.mjs';
import { FORM_ON, NEEDS_FORM } from './form-state';

// Round 4 (owner's feedback, 1 December 2026): consent banner, combobox, listing grids,
// sitemap, legal clean-up, investor story and the richer components.

const messages: Record<string, Record<string, string>> = {
  'de-DE': JSON.parse(readFileSync('src/i18n/de-DE.json', 'utf8')),
  'en-GB': JSON.parse(readFileSync('src/i18n/en-GB.json', 'utf8')),
  'tr-TR': JSON.parse(readFileSync('src/i18n/tr-TR.json', 'utf8')),
};
const url = (key: string, locale: string) => model.get(key, locale).url as string;
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

// ---------- Consent banner ----------
test.describe('consent banner', () => {
  test.use({ storageState: LANGUAGE_ANSWERED_STATE });
  // Accepting loads Google Tag Manager; the test answers that request itself, so nothing reaches the network.
  test.beforeEach(async ({ page }) => {
    await blockMeasurement(page);
  });

  const bannerOpen = (page: Page) => page.locator('[data-consent][data-open]');

  for (const [width, height] of [
    [390, 844],
    [1366, 900],
    [320, 568],
  ]) {
    test(`first visit at ${width}x${height}: slides in, covers 30 to 45 percent, accept and reject weigh the same`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, 'de');
      const banner = bannerOpen(page);
      await expect(banner).toBeVisible();
      await page.waitForTimeout(400);
      const box = (await banner.boundingBox())!;
      const share = box.height / height;
      expect(share, `share ${share}`).toBeGreaterThanOrEqual(0.3 - 0.005);
      // 320x568 is too short for 45 %: the text would have under 8rem next to the buttons.
      if (height > 568) expect(share).toBeLessThanOrEqual(0.45 + 0.005);
      await expectBannerHeight(page, height);
      expect(Math.round(box.y + box.height)).toBe(height);
      const accept = page.getByRole('button', { name: messages['de-DE']['consent.accept'] });
      const reject = page.getByRole('button', { name: messages['de-DE']['consent.reject'] });
      const style = (l: typeof accept) => l.evaluate((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return { bg: s.backgroundColor, color: s.color, weight: s.fontWeight, size: s.fontSize, h: Math.round(r.height) };
      });
      expect(await style(accept)).toEqual(await style(reject));
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test('inverse theme: dark banner on the light page, light banner on the dark page', async ({ page }) => {
    const lum = () =>
      page.locator('[data-consent]').evaluate((el) => {
        const [r, g, b] = getComputedStyle(el).backgroundColor.match(/\d+/g)!.map(Number);
        return (r + g + b) / 3;
      });
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, 'en-gb');
    expect(await lum()).toBeLessThan(80);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload();
    expect(await lum()).toBeGreaterThan(180);
  });

  test('accept stores the choice, exposes window.consent and an event; the banner stays away', async ({ page }) => {
    await open(page, 'de');
    await expect(bannerOpen(page)).toBeVisible();
    await page.evaluate(() => {
      (window as any).__events = [];
      addEventListener('consentchange', (e) => (window as any).__events.push((e as CustomEvent).detail));
    });
    await page.getByRole('button', { name: messages['de-DE']['consent.accept'] }).click();
    await expect(bannerOpen(page)).toHaveCount(0);
    const state = await page.evaluate(() => ({ consent: (window as any).consent, events: (window as any).__events, stored: localStorage.getItem('site-consent') }));
    expect(state.consent).toMatchObject({ decided: true, necessary: true, analytics: true, marketing: true });
    expect(state.events.length).toBe(1);
    expect(JSON.parse(state.stored!)).toMatchObject({ v: 2, analytics: true, marketing: true });
    await page.reload();
    await page.waitForTimeout(300);
    await expect(bannerOpen(page)).toHaveCount(0);
    await expect(page.locator('[data-consent]')).toBeHidden();
  });

  test('reject and settings: categories, save, and the footer link reopens the banner with focus inside', async ({ page }) => {
    await open(page, 'tr');
    const m = messages['tr-TR'];
    const settings = page.getByRole('button', { name: m['consent.settings'] });
    await expect(settings).toHaveAttribute('aria-expanded', 'false');
    await settings.click();
    await expect(settings).toHaveAttribute('aria-expanded', 'true');
    const analytics = page.getByRole('checkbox', { name: new RegExp(m['consent.analytics']) });
    await expect(analytics).not.toBeChecked();
    await analytics.check();
    await page.getByRole('button', { name: m['consent.save'] }).click();
    await expect(bannerOpen(page)).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).consent)).toMatchObject({ analytics: true, marketing: false });
    // Reopen from the footer: settings open, current choice shown, focus inside the banner.
    const link = page.locator('footer [data-consent-open]');
    await link.click();
    await expect(bannerOpen(page)).toBeVisible();
    await expect(page.getByRole('checkbox', { name: new RegExp(m['consent.analytics']) })).toBeChecked();
    expect(await page.evaluate(() => !!document.activeElement?.closest('[data-consent]'))).toBe(true);
    await page.getByRole('button', { name: m['consent.reject'] }).click();
    await expect(bannerOpen(page)).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).consent)).toMatchObject({ analytics: false, marketing: false });
    // Focus returns to the footer link.
    expect(await page.evaluate(() => document.activeElement?.hasAttribute('data-consent-open'))).toBe(true);
  });

  // Findability (bulunabilirlik package): the banner comes after the main content in the HTML, so
  // crawlers and screen readers meet the page first. A second skip link leads keyboard users to it.
  test('keyboard: a second skip link right after the first leads to the banner; Tab then reaches accept', async ({ page, browserName }) => {
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await open(page, 'de');
    await expect(bannerOpen(page)).toBeVisible();
    const skip = page.locator('[data-consent-skip]');
    await expect(skip).toHaveText(messages['de-DE']['consent.skip']);
    await page.keyboard.press(tab);
    await expect(page.locator('.skip-link').first()).toBeFocused();
    await page.keyboard.press(tab);
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#consent-title')).toBeFocused();
    await page.keyboard.press(tab);
    expect(await page.evaluate(() => !!document.activeElement?.closest('[data-consent]'))).toBe(true);
    await page.getByRole('button', { name: messages['de-DE']['consent.reject'] }).click();
    await expect(skip).toBeHidden();
  });

  test('the banner comes after the main content; the raw HTML hides the skip link until a script shows it', async ({ page, request }) => {
    await open(page, 'de');
    const following = await page.evaluate(() => {
      const main = document.querySelector('main')!;
      const banner = document.querySelector('[data-consent]')!;
      return !!(main.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(following).toBe(true);
    const html = await (await request.get('de')).text();
    expect(html.indexOf('data-consent ')).toBeGreaterThan(html.indexOf('</main>'));
    expect(html).toMatch(/<a class="consent-skip" href="#consent-title" data-consent-skip hidden>/);
  });

  test('after accepting, the only other host is Google Tag Manager, requested once', async ({ page }) => {
    const others: string[] = [];
    page.on('request', (r) => {
      if (!new URL(r.url()).host.startsWith('127.0.0.1')) others.push(r.url());
    });
    await open(page, 'de');
    await page.waitForTimeout(300);
    expect(others).toEqual([]);
    await page.getByRole('button', { name: messages['de-DE']['consent.accept'] }).click();
    await page.waitForTimeout(500);
    expect(others).toEqual([`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`]);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe with the banner and its settings open (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, 'de/kontakt');
      await page.getByRole('button', { name: messages['de-DE']['consent.settings'] }).click();
      await page.waitForTimeout(100);
      const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).include('[data-consent]').analyze();
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    });
  }

  test('200 % text at 320 px: no horizontal overflow, the banner scrolls inside itself', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, 'de');
    await setRootFontSize(page, 200);
    await page.getByRole('button', { name: messages['de-DE']['consent.settings'] }).click();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    // With 200 % text the buttons alone need more than 45 %, so the banner may fill the screen.
    await expectBannerHeight(page, 568);
    await page.getByRole('button', { name: messages['de-DE']['consent.save'] }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: messages['de-DE']['consent.save'] })).toBeInViewport();
  });

  // iPhone Safari (owner's screenshots, 1 December 2026): the bottom bars cover part of the layout viewport.
  // 390x664 and 320x568 are phone heights minus those bars. Every button must be fully on screen and clickable,
  // with the settings closed and open. The banner keeps to 30 to 45 percent of the visible height, and grows
  // only where the buttons would leave its text less than 8rem.
  const buttonsOnScreen = async (page: Page, height: number) => {
    const banner = page.locator('[data-consent]');
    const box = (await banner.boundingBox())!;
    expect(box.height / height, 'banner share').toBeGreaterThanOrEqual(0.3 - 0.005);
    await expectBannerHeight(page, height, 'banner share');
    const buttons = banner.locator('.consent-actions button:visible');
    expect(await buttons.count()).toBeGreaterThanOrEqual(3);
    for (const b of await buttons.all()) {
      await expect(b).toBeInViewport({ ratio: 1 });
      const hit = await b.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      });
      expect(hit, await b.innerText()).toBe(true);
    }
  };
  for (const [width, height] of [
    [390, 664],
    [320, 568],
  ]) {
    for (const locale of ['de', 'en-gb', 'tr']) {
      test(`phone with browser bars ${width}x${height} /${locale}: every button visible and clickable, settings closed and open`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await open(page, locale);
        await expect(bannerOpen(page)).toBeVisible();
        await page.waitForTimeout(400);
        await buttonsOnScreen(page, height);
        await page.locator('[data-consent-action="settings"]').click();
        await expect(page.locator('[data-consent-action="save"]')).toBeVisible();
        await buttonsOnScreen(page, height);
      });
    }
  }

  test('phone with browser bars, 200 % text: the text part scrolls inside the banner', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await open(page, 'de');
    await setRootFontSize(page, 200);
    await expect(bannerOpen(page)).toBeVisible();
    const body = page.locator('[data-consent] .consent-body');
    expect(await body.evaluate((el) => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === 'auto')).toBe(true);
    // 45 % cannot hold the buttons and any text at this size; the text part gets its 8rem instead.
    await expectBannerHeight(page, 664);
    await expect(page.getByRole('button', { name: messages['de-DE']['consent.accept'] })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: messages['de-DE']['consent.reject'] })).toBeInViewport({ ratio: 1 });
  });

  test('iPhone profile: every banner button visible and clickable @touch', async ({ page }) => {
    await open(page, 'tr');
    await expect(bannerOpen(page)).toBeVisible();
    await page.waitForTimeout(400);
    const height = page.viewportSize()!.height;
    await buttonsOnScreen(page, height);
    await page.locator('[data-consent-action="settings"]').tap();
    await expect(page.locator('[data-consent-action="save"]')).toBeVisible();
    await buttonsOnScreen(page, height);
    await page.locator('[data-consent-action="reject"]').tap();
    await expect(bannerOpen(page)).toHaveCount(0);
  });

  test('without JavaScript the banner never shows', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('de');
    await expect(page.locator('[data-consent]')).toBeHidden();
    await context.close();
  });
});

// ---------- Select-only combobox ----------
test.describe('topic dropdowns', { tag: '@form' }, () => {
  test.skip(!FORM_ON, NEEDS_FORM);
  test('contact intent: APG select-only combobox replaces the radios, same name and value', async ({ page }) => {
    await open(page, 'de/kontakt');
    const m = messages['de-DE'];
    const combo = page.getByRole('combobox', { name: new RegExp(m['form.field.intent']) });
    await expect(combo).toBeVisible();
    await expect(page.locator('[data-field="intent"] .choices')).toBeHidden();
    await expect(combo).toHaveAttribute('aria-expanded', 'false');
    await expect(combo).toContainText(m['contact.intent.general']);
    await combo.focus();
    await page.keyboard.press('ArrowDown');
    await expect(combo).toHaveAttribute('aria-expanded', 'true');
    const listbox = page.getByRole('listbox');
    await expect(listbox).toBeVisible();
    expect(await page.getByRole('option').count()).toBe(6);
    await page.keyboard.press('Home');
    const first = await page.getByRole('option').first().getAttribute('id');
    await expect(combo).toHaveAttribute('aria-activedescendant', first!);
    await page.keyboard.press('End');
    await expect(combo).toHaveAttribute('aria-activedescendant', (await page.getByRole('option').last().getAttribute('id'))!);
    // Type-ahead: "P" goes to "Partnerschaft"; Enter chooses it and closes; focus stays on the combobox.
    await page.keyboard.press('p');
    await page.keyboard.press('Enter');
    await expect(combo).toHaveAttribute('aria-expanded', 'false');
    await expect(combo).toBeFocused();
    await expect(combo).toContainText(m['contact.intent.partnership']);
    expect(await page.locator('[data-field="intent"] input[value="partnership"]').isChecked()).toBe(true);
    await expect(page.locator('[data-field="partner_type"]')).toBeVisible();
    // Escape closes without changing the choice.
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(combo).toHaveAttribute('aria-expanded', 'false');
    await expect(combo).toContainText(m['contact.intent.partnership']);
    await expect(combo).toBeFocused();
    // Mouse: click opens, click on an option chooses it.
    await combo.click();
    await page.getByRole('option', { name: m['contact.intent.media'] }).click();
    await expect(combo).toContainText(m['contact.intent.media']);
    await expect(page.locator('[data-field="publication"]')).toBeVisible();
  });

  test('the query preselects the dropdown; support and speak-up use it too', async ({ page }) => {
    await open(page, `${url('page:contact', 'en-GB')}?intent=demo`);
    await expect(page.getByRole('combobox').first()).toContainText(messages['en-GB']['contact.intent.demo']);
    await open(page, url('page:support', 'en-GB'));
    await expect(page.getByRole('combobox', { name: new RegExp(messages['en-GB']['form.field.topic']) })).toBeVisible();
    await open(page, url('page:speak_up', 'tr-TR'));
    await expect(page.getByRole('combobox', { name: new RegExp(messages['tr-TR']['form.field.category']) })).toBeVisible();
    expect(await page.locator('select').count()).toBe(0);
  });

  test('the open panel is branded, fits 320 px and passes axe', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, 'de/kontakt');
    const combo = page.getByRole('combobox').first();
    await combo.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    const shadow = await page.getByRole('listbox').evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).not.toBe('none');
    const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).include('form').analyze();
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });

  test('without JavaScript the radios still work', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('de/kontakt');
    await expect(page.locator('[data-field="intent"] input[type="radio"]').first()).toBeVisible();
    expect(await page.getByRole('combobox').count()).toBe(0);
    await context.close();
  });
});

// ---------- Listing grids ----------
/** Cards grouped by row: how many per row, and whether each row is filled edge to edge. */
const rowsOf = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>(sel)).filter((el) => getComputedStyle(el).display !== 'none');
    const box = cards[0]?.parentElement?.getBoundingClientRect();
    const rows = new Map<number, DOMRect[]>();
    for (const el of cards) {
      const r = el.getBoundingClientRect();
      rows.set(Math.round(r.top), [...(rows.get(Math.round(r.top)) ?? []), r]);
    }
    const filled = [...rows.values()].map((rs) => Math.max(...rs.map((r) => r.right)) - Math.min(...rs.map((r) => r.left)) >= (box?.width ?? 0) - 2);
    return { counts: [...rows.values()].map((rs) => rs.length), filled, columns: new Set(cards.map((e) => Math.round(e.getBoundingClientRect().left))).size };
  }, selector);

for (const key of ['page:products', 'page:services', 'page:solutions', 'page:customers', 'page:resources']) {
  test(`${key}: three columns at 1366, two at 768, one at 390; every row is filled, no card stands alone`, async ({ page }) => {
    for (const [width, cols] of [
      [1366, 3],
      [768, 2],
      [390, 1],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, url(key, 'de-DE'));
      const { counts, filled, columns } = await rowsOf(page, 'main .section--after-head .cards:not(.cards--featured) > .card');
      expect(columns, `${width}`).toBeLessThanOrEqual(cols);
      expect(Math.max(...counts), `${width}`).toBeLessThanOrEqual(cols);
      expect(filled.every(Boolean), `${width}: rows ${counts}`).toBe(true);
    }
  });
}

test('every listing card is one link to its record and carries a call to action', async ({ page }) => {
  await open(page, url('page:solutions', 'en-GB'));
  const cards = page.locator('main .card');
  expect(await cards.count()).toBeGreaterThanOrEqual(4);
  for (const card of await cards.all()) {
    expect(await card.locator('a').count()).toBe(1);
    await expect(card.locator('.card-cta')).toBeVisible();
    await expect(card.locator('.card-metric')).toBeVisible();
  }
});

test('page characters: news timeline with a featured story, resources with type chips, jobs as a table', async ({ page }) => {
  await open(page, url('page:news', 'de-DE'));
  await expect(page.locator('.cards--featured .card')).toHaveCount(1);
  expect(await page.locator('.news-rail .news-entry').count()).toBeGreaterThanOrEqual(3);
  await open(page, url('page:careers', 'de-DE'));
  // Jobs as a table while roles are open; with no open role the page says so (owner's decision, 26 December 2026).
  const openRoles = model.children('job', 'de-DE').length;
  if (openRoles > 0) expect(await page.locator('table.jobs tbody tr').count()).toBe(openRoles);
  else await expect(page.locator('main .list-empty')).toBeVisible();
  await open(page, url('page:resources', 'de-DE'));
  const chips = page.locator('.chips .chip-choice');
  expect(await chips.count()).toBeGreaterThanOrEqual(3);
  const all = await page.locator('.filterable .card').count();
  await chips.nth(1).click();
  const shown = await page.locator('.filterable .card').evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none').length);
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThan(all);
});

test('resource type chips work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url('page:resources', 'en-GB'));
  const all = await page.locator('.filterable .card').count();
  await page.locator('.chips .chip-choice').nth(1).click();
  const shown = await page.locator('.filterable .card').evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none').length);
  expect(shown).toBeLessThan(all);
  await context.close();
});

// ---------- Components ----------
test('home, products and platform page use the richer components', async ({ page }) => {
  // The home page became short on 27 December 2026; the details moved to the products and the platform page.
  for (const [key, selectors] of [
    ['page:home', ['.logos', '.bento', '.faq', '.cta-box']],
    ['page:products', ['.plans', '.plan--featured']],
    ['page:platform', ['.stats', '.compare', '.steps', '.quotes']],
  ] as const) {
    await open(page, url(key, 'de-DE'));
    for (const sel of selectors) expect(await page.locator(`main ${sel}`).count(), `${key} ${sel}`).toBeGreaterThan(0);
  }
  // Comparison marks name their value for screen readers.
  const hidden = await page.locator('.compare .mark .visually-hidden').allTextContents();
  expect(hidden.length).toBeGreaterThan(0);
  expect(new Set(hidden)).toEqual(new Set(hidden.filter((h) => [messages['de-DE']['compare.yes'], messages['de-DE']['compare.no'], messages['de-DE']['compare.partial']].includes(h))));
});

test('trust centre: status board and certificate cards; company and investors: timeline and pull quote', async ({ page }) => {
  await open(page, url('page:trust', 'en-GB'));
  expect(await page.locator('.statusboard .status-tile').count()).toBeGreaterThanOrEqual(4);
  expect(await page.locator('.certs .cert').count()).toBeGreaterThanOrEqual(3);
  await open(page, url('page:investors', 'en-GB'));
  expect(await page.locator('.timeline .timeline-item').count()).toBeGreaterThanOrEqual(3);
  await expect(page.locator('.pullquote')).toHaveCount(1);
});

// ---------- Sitemap ----------
test('human sitemap: grouped, described, counted, multi-column on wide screens, every page linked', async ({ page }) => {
  for (const locale of ['de-DE', 'en-GB', 'tr-TR']) {
    await page.setViewportSize({ width: 1366, height: 900 });
    await open(page, url('page:site_map', locale));
    const groups = page.locator('.sitemap-group');
    expect(await groups.count()).toBeGreaterThanOrEqual(5);
    for (const g of await groups.all()) {
      await expect(g.locator('h2')).toHaveCount(1);
      await expect(g.locator('.sitemap-desc')).toHaveCount(1);
      await expect(g.locator('.chip')).toHaveCount(1);
    }
    const lefts = await groups.evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().left))).size);
    expect(lefts).toBeGreaterThanOrEqual(2);
    // The other two languages are one click away.
    expect(await page.locator('.sitemap-langs a').count()).toBe(2);
    const links = new Set(await page.locator('.sitemap-group a').evaluateAll((els) => els.map((e) => e.getAttribute('href'))));
    for (const p of PAGES.filter((p) => p.locale === locale && !p.system)) expect(links.has(`${SITE_BASE}${p.url}`), p.url).toBe(true);
  }
});

// ---------- Legal ----------
test('real company and tax data on the legal notice; no register or representative details the owner has not given; the privacy page links the cookie policy', async ({ request }) => {
  // Owner's data of 26 December 2026: legal name, address, tax office and tax number. The trade register, MERSİS
  // number and representatives are not given yet, so no page may show them or a placeholder for them.
  for (const p of PAGES) {
    const html = await (await request.get(p.url)).text();
    expect(html, p.url).not.toMatch(/Registergericht|Amtsgericht|HRB \d|Umsatzsteuer-Identifikationsnummer|USt-IdNr|DE123456789|Vertreten durch|Represented by|Temsile yetkili|Ticaret sicili|MERSİS|Şirketi temsil eden|Commercial register|VAT identification|Musterfirma|Musterstraße|info@example\.com|datenschutz@example\.com|\+49 30 1234567/);
  }
  expect(COMPANY.demo).toBe(false);
  for (const locale of ['de-DE', 'en-GB', 'tr-TR']) {
    const html = await (await request.get(url('page:impressum', locale))).text();
    for (const value of [COMPANY.legal_company_name, COMPANY.tax_office, COMPANY.tax_number, '34490 Başakşehir']) expect(html, `${locale} ${value}`).toContain(value);
    expect(html, locale).not.toMatch(/<main[^>]*data-demo|<section[^>]*data-demo/);
  }
  for (const locale of ['de-DE', 'en-GB', 'tr-TR']) {
    const html = await (await request.get(url('page:privacy', locale))).text();
    expect(html, locale).toContain(`href="${SITE_BASE}${url('page:cookies', locale)}"`);
  }
});

const MEASUREMENT_WORDS = ['Google Tag Manager', 'Google Analytics', 'Yandex Metrica', 'Microsoft Clarity', '_ga', '_ga_', '_ym_uid', '_ym_d', '_ym_isad', '_ym_visorc', '_clck', '_clsk'];
const UNUSED_VENDORS = ['Meta Pixel', 'Meta-Pixel', 'Criteo', 'AdRoll', 'Taboola', '_fbp'];

test('cookie policy follows the code: the real storage names and lifetime, the three measurement tools and their cookies, legal bases, settings anchor, date', async ({ request }) => {
  // The names and the lifetime come from the code that stores them, so the policy cannot drift from it.
  const consent = readFileSync('src/components/Consent.astro', 'utf8');
  const consentKey = consent.match(/const KEY = '([^']+)'/)![1];
  const days = Number(consent.match(/const MAX_AGE = (\d+) \* 24 \* 60 \* 60 \* 1000/)![1]);
  const themeKey = readFileSync('src/components/Header.astro', 'utf8').match(/const KEY = '([^']+)'/)![1];
  expect(readFileSync('src/layouts/Base.astro', 'utf8')).toContain(`localStorage.getItem('${themeKey}')`);
  for (const locale of ['de-DE', 'en-GB', 'tr-TR']) {
    const html = await (await request.get(url('page:cookies', locale))).text();
    for (const word of [consentKey, themeKey, String(days), 'KVKK']) expect(html, `${locale} ${word}`).toContain(word);
    // Owner's decision, 26 December 2026: these tools load through Google Tag Manager after consent. The policy names
    // each tool and each cookie it sets.
    for (const word of MEASUREMENT_WORDS) expect(html, `${locale} ${word}`).toContain(word);
    // The site loads none of these, so the policy does not describe them.
    for (const word of UNUSED_VENDORS) expect(html, `${locale} ${word}`).not.toContain(word);
    // The old "nothing loads today" promise is gone.
    expect(html, locale).not.toMatch(/Nothing loads today|Heute wird nichts geladen|Bugün hiçbir şey yüklenmez/);
    expect(html).toMatch(/DSGVO|GDPR/);
    expect(html).toContain('id="settings"');
    // Reviewed text (owner, 27 December 2026): the page shows the date of its text, not the draft notice.
    expect(html).toContain(messages[locale]['legal.date_title']);
    expect(html).not.toContain(messages[locale]['legal.draft_title']);
    // The controller is the real company (owner's data, 26 December 2026): no block of the policy is demo-marked.
    expect(html).not.toMatch(/<main[^>]*data-demo|<section[^>]*data-demo/);
    expect(html).toContain(COMPANY.legal_company_name);
    expect(html).not.toMatch(/Musterfirma|datenschutz@example\.com/);
  }
});

test('privacy notice names the three measurement tools, consent as legal basis and the transfer abroad', async ({ request }) => {
  const words: Record<string, RegExp[]> = {
    'de-DE': [/Einwilligung/, /außerhalb der EU/],
    'en-GB': [/consent/, /outside the EU/],
    'tr-TR': [/rıza/, /Türkiye dışına/],
  };
  for (const locale of ['de-DE', 'en-GB', 'tr-TR']) {
    const html = await (await request.get(url('page:privacy', locale))).text();
    for (const word of ['Google Tag Manager', 'Google Analytics', 'Yandex Metrica', 'Microsoft Clarity']) expect(html, `${locale} ${word}`).toContain(word);
    for (const pattern of words[locale]) expect(html, `${locale} ${pattern}`).toMatch(pattern);
    for (const word of UNUSED_VENDORS) expect(html, `${locale} ${word}`).not.toContain(word);
  }
});

// ---------- Investor story ----------
test('investor relations tells the investor story with a link to the holding; news and company mention it', async ({ request }) => {
  for (const locale of ['de-DE', 'en-GB', 'tr-TR']) {
    const html = await (await request.get(url('page:investors', locale))).text();
    expect(html, locale).toContain(INVESTOR_NAME);
    // Links to the sister sites open in the language of the page.
    expect(html, locale).toContain(`href="${INVESTOR_URL}/${url('page:home', locale)}"`);
    const company = await (await request.get(url('page:company', locale))).text();
    expect(company, locale).toContain(INVESTOR_NAME);
    expect(company, locale).toContain(`href="${SITE_BASE}${url('page:investors', locale)}"`);
    expect(model.get('news_item:news-investor', locale), locale).toBeTruthy();
  }
});

// ---------- Hyphenation fallback (Linux WebKit in CI has no German dictionary) ----------
for (const path of ['de', 'de/unternehmen', 'de/trust-center', 'de/kontakt', 'de/rechtliches/cookies', 'de/sitemap', 'de/unternehmen/investor-relations', 'de/loesungen']) {
  test(`without a hyphenation dictionary /${path} still fits 320 px at 200 % text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, path);
    await page.evaluate(() => {
      document.documentElement.lang = 'zz-ZZ';
      document.documentElement.style.fontSize = '200%';
      (window as any).checkHyphenation?.();
    });
    await page.waitForTimeout(50);
    expect(await page.evaluate(() => document.documentElement.classList.contains('no-hyphenation')), 'fallback switched on').toBe(true);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    const forced = await page.evaluate(() =>
      Array.from(document.querySelectorAll('body *')).some((el) => {
        const s = getComputedStyle(el);
        return s.wordBreak === 'break-all' || s.overflowWrap === 'anywhere';
      }),
    );
    expect(forced, 'no forced break rules').toBe(false);
  });
}

test('where hyphenation works, the fallback stays off', async ({ page, browserName }) => {
  await open(page, 'de/unternehmen');
  const hyphenates = await page.evaluate(() => {
    const t = document.createElement('div');
    t.lang = 'de-DE';
    t.style.cssText = 'position:absolute;visibility:hidden;width:6em;font-size:16px;overflow-wrap:normal;word-break:normal;hyphens:auto;-webkit-hyphens:auto;';
    t.textContent = 'Auftragsverarbeitungsvertrag';
    document.body.appendChild(t);
    const fits = t.scrollWidth <= t.clientWidth + 1;
    t.remove();
    return fits;
  });
  test.skip(!hyphenates, `${browserName} on this system has no German hyphenation dictionary, so the fallback is rightly on`);
  expect(await page.evaluate(() => document.documentElement.classList.contains('no-hyphenation'))).toBe(false);
});
