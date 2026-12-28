import { expect, type Page } from '@playwright/test';
import { buildModel } from '../src/lib/model.mjs';
import { readContent } from '../scripts/content-data.mjs';
import { LOCALES } from '../src/data/registry.mjs';

/** The same model the site is built from (production: sample content left out). */
export const model = buildModel(readContent().collections);

// system: a page that is never indexed (thank-you). noindex: system pages (sample records are not built at all).
export type TestPage = { key: string; id: string; type: string; locale: string; url: string; system: boolean; noindex: boolean };

/** Every published page in every locale (url is relative to the site base, without a trailing slash). */
export const PAGES: TestPage[] = model.routes.map((r: any) => ({ key: r.key, id: r.id, type: r.type, locale: r.locale, url: r.url, system: !!r.system, noindex: !!r.noindex }));

/** One page per template and locale, for the deeper checks (all widths, menus, 200% text). */
const TEMPLATE_KEYS = [
  'page:home',
  'page:products',
  'page:resources',
  'page:company',
  'page:trust',
  'page:support',
  'page:contact',
  'page:privacy',
  'page:site_map',
  'page:careers',
  'product:platform',
  'solution:leave-approval',
  'customer_story:nordlicht',
  'resource:ai-approval',
  'news_item:news-istanbul-office',
  'job:frontend', // only while a role is published; no role is open today (26 December 2026)
];
export const TEMPLATE_PAGES = PAGES.filter((p) => TEMPLATE_KEYS.includes(p.key));
export const GERMAN_PAGES = PAGES.filter((p) => p.locale === 'de-DE');
export const LOCALE_CODES: string[] = LOCALES.map((l: any) => l.code);

/** Acceptance viewports, smallest first (owner's order). */
export const VIEWPORTS = [
  { name: '320', width: 320, height: 568 },
  { name: '360', width: 360, height: 740 },
  { name: '375', width: 375, height: 812 },
  { name: '390', width: 390, height: 844 },
  { name: 'landscape-812', width: 812, height: 375 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1366', width: 1366, height: 900 },
];

/** Short and landscape phone fixtures (CSS px). */
export const SHORT_VIEWPORTS = [
  { name: '320x480', width: 320, height: 480 },
  { name: '480x320', width: 480, height: 320 },
  { name: '568x320', width: 568, height: 320 },
  { name: '667x375', width: 667, height: 375 },
];

/** Navigate to a page url relative to the site base and wait for fonts. */
export async function open(page: Page, url: string) {
  const response = await page.goto(url || './');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return response;
}

export const frame = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));

/**
 * Resizes the window and waits until the header script has answered. The script measures the labels in the
 * animation frame after the resize event. A fixed wait can end before that frame on a busy machine.
 */
export async function resizeAndSettle(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height, size);
  await frame(page);
}

/** Horizontal overflow of the whole page in CSS px (0 when none). */
export async function pageOverflow(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return Math.max(doc.scrollWidth, document.body.scrollWidth) - doc.clientWidth;
  });
}

/** Visible text nodes whose computed font size is below the given minimum. */
export async function smallText(page: Page, minPx: number) {
  return page.evaluate((min) => {
    const bad: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node.textContent?.trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el || el.closest('[hidden]')) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) continue;
      const size = parseFloat(style.fontSize);
      if (size < min - 0.01) bad.push(`${el.tagName.toLowerCase()} ${size}px: ${text.slice(0, 40)}`);
    }
    return bad;
  }, minPx);
}

/** Elements whose content is wider than their box (clipped or spilling text). Table scroll boxes are exempt. */
export async function spilled(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('body *'))
      .filter((el) => {
        if (el.closest('.table-wrap, svg, [hidden], .visually-hidden')) return false;
        // A head photo is cropped on purpose and holds no text.
        if (el.matches(':is(.hero-media, .page-head-media):has(.photo--detail), :is(.hero-media, .page-head-media) picture')) return false;
        const s = getComputedStyle(el);
        if (s.display === 'inline' || s.display === 'none' || el.clientWidth === 0) return false;
        return el.scrollWidth > el.clientWidth + 1;
      })
      .map((el) => `${el.tagName.toLowerCase()}.${el.className} ${el.scrollWidth}>${el.clientWidth}: ${(el.textContent || '').trim().slice(0, 30)}`),
  );
}

/** Pairs of standalone controls and headings whose boxes overlap. Nested elements are ignored. */
export async function overlaps(page: Page) {
  return page.evaluate(() => {
    // The part of an element that can be seen: what a scrolling ancestor (the open menu) clips away does not count.
    const visible = (el: Element) => {
      let { left, top, right, bottom } = el.getBoundingClientRect();
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (p === document.body || !/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
        const c = p.getBoundingClientRect();
        [left, top, right, bottom] = [Math.max(left, c.left), Math.max(top, c.top), Math.min(right, c.right), Math.min(bottom, c.bottom)];
      }
      return { left, top, right, bottom, width: right - left, height: bottom - top };
    };
    const items = Array.from(
      document.querySelectorAll<HTMLElement>(
        'header a, header button, main h1, main h2, main h3, main .btn, main summary, main input, main textarea, footer a',
      ),
    ).filter((el) => {
      const r = visible(el);
      const s = getComputedStyle(el);
      return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && !el.closest('[hidden]');
    });
    const found: string[] = [];
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (a.contains(b) || b.contains(a)) continue;
        // A label wraps its own input.
        if (a.closest('label') && a.closest('label') === b.closest('label')) continue;
        const ra = visible(a);
        const rb = visible(b);
        const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (x > 1 && y > 1) {
          const label = (el: HTMLElement) => `${el.tagName.toLowerCase()}("${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)}")`;
          found.push(`${label(a)} × ${label(b)}`);
        }
      }
    }
    return found;
  });
}

/** Simulate a user who set the browser's default text size to the given percentage. */
export async function setRootFontSize(page: Page, percent: number) {
  await page.addStyleTag({ content: `html { font-size: ${percent}% !important; }` });
}

/** Hosts of the measurement tools behind Google Tag Manager (GA4, Yandex Metrica, Microsoft Clarity). */
export const MEASUREMENT_HOST = /(^|\.)(googletagmanager\.com|google-analytics\.com|mc\.yandex\.ru|mc\.yandex\.com|clarity\.ms|c\.bing\.com)$/;

/**
 * Keeps a test hermetic: every request to a measurement host is answered here with an empty script
 * and never reaches the network. Returns the list of answered addresses.
 */
export async function blockMeasurement(page: Page) {
  const answered: string[] = [];
  await page.route(
    (url) => MEASUREMENT_HOST.test(url.hostname),
    (route) => {
      answered.push(route.request().url());
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    },
  );
  return answered;
}

/** window.dataLayer as plain arrays and objects (gtag() pushes Arguments objects). */
export function dataLayer(page: Page) {
  return page.evaluate(() => {
    const layer = (window as any).dataLayer;
    if (!layer) return null;
    return Array.from(layer as unknown[]).map((entry) =>
      Object.prototype.toString.call(entry) === '[object Arguments]' ? Array.from(entry as ArrayLike<unknown>) : entry,
    ) as any[];
  });
}

/**
 * The banner keeps to 45 % of the screen while its text part has at least 8rem. Where the buttons would leave
 * less (short screens, large text) it may grow, but only until the text has those 8rem and never past the
 * screen (tests/consent-room.spec.ts covers every small screen).
 */
export async function expectBannerHeight(page: Page, height: number, where = '') {
  const now = await page.locator('[data-consent]').evaluate((banner) => ({
    height: banner.getBoundingClientRect().height,
    text: banner.querySelector('.consent-body')!.clientHeight,
    least: 8 * parseFloat(getComputedStyle(document.documentElement).fontSize),
  }));
  if (now.height <= height * 0.45 + 1) return;
  expect(now.height, `${where}: banner inside the screen`).toBeLessThanOrEqual(height + 0.5);
  if (now.height < height - 1) expect(Math.abs(now.text - now.least), `${where}: no higher than the text needs`).toBeLessThanOrEqual(1);
}
