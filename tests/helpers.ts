import type { Page } from '@playwright/test';
import { ALL_PAGES } from '../src/data/pages.mjs';

export const PAGES: { path: string; title: string }[] = ALL_PAGES;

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

/** Navigate to a page path relative to the site base and wait for fonts. */
export async function open(page: Page, path: string) {
  const response = await page.goto(path || './');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return response;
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
      if (!el) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      // Skip visually hidden helper text (clip-path / 1px boxes).
      if (rect.width <= 1 && rect.height <= 1) continue;
      const size = parseFloat(style.fontSize);
      if (size < min - 0.01) bad.push(`${el.tagName.toLowerCase()} ${size}px: ${text.slice(0, 40)}`);
    }
    return bad;
  }, minPx);
}

/**
 * Pairs of standalone controls and headings whose boxes overlap.
 * Nested elements are ignored; only leaf items are compared.
 */
export async function overlaps(page: Page) {
  return page.evaluate(() => {
    const items = Array.from(
      document.querySelectorAll<HTMLElement>(
        'header a, header button, main h1, main h2, main h3, main .btn, main summary, footer a',
      ),
    ).filter((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && !el.closest('[hidden]');
    });
    const found: string[] = [];
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (a.contains(b) || b.contains(a)) continue;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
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
