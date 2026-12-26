// Answer engines and many crawlers read pages without running JavaScript. With JavaScript switched off,
// sampled pages in every language must still show the h1, the main text and the section headings, and the
// FAQ answers must be in the HTML (owner's brief, 26 December 2026).
import { expect, test } from '@playwright/test';
import { model, LOCALE_CODES } from './helpers';
import { plain } from '../src/lib/text.mjs';

const SAMPLES = ['page:home', 'page:products', 'page:support', 'page:security_questions', 'product:platform', 'feature:multi-tenancy', 'resource:help-account'];
const flat = (s: string) => s.replace(/[\s\u00a0\u202f]+/g, ' ').trim();

test.use({ javaScriptEnabled: false });

for (const locale of LOCALE_CODES) {
  for (const key of SAMPLES) {
    const route = model.get(key, locale);
    test(`without JavaScript ${route.url} shows its heading, text, section headings and FAQ answers`, async ({ page }) => {
      const response = await page.goto(route.url);
      expect(response?.status()).toBe(200);
      const main = page.locator('main');
      await expect(main.locator('h1')).toHaveCount(1);
      await expect(main.locator('h1')).toBeVisible();
      await expect(main.locator('h1')).toHaveText(flat(plain(route.tr.title)));

      // Main text: at least 60 words are rendered, and the first paragraphs are visible and not faded out.
      const text = flat(await main.innerText());
      expect(text.split(' ').length).toBeGreaterThanOrEqual(60);
      const paragraph = main.locator('p:visible').first();
      await expect(paragraph).toBeVisible();

      // Section headings: every visible-by-design h2 is shown and fully opaque (no reveal effect waits for a script).
      const headings = main.locator('h2:not(.visually-hidden)');
      expect(await headings.count()).toBeGreaterThan(0);
      for (const h of await headings.all()) {
        await expect(h).toBeVisible();
        const opacity = await h.evaluate((el) => {
          let o = 1;
          for (let n: Element | null = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
          return o;
        });
        expect(opacity, await h.innerText()).toBeGreaterThan(0.99);
      }

      // FAQ answers are in the HTML, inside the question they answer.
      const faq = (route.tr.sections ?? []).filter((s: any) => s.layout === 'faq').flatMap((s: any) => s.items ?? []);
      for (const item of faq) {
        const answer = plain(item.text).split(/(?<=[.!?])\s/)[0];
        const details = main.locator('details', { hasText: flat(plain(item.title)) });
        await expect(details, plain(item.title)).toHaveCount(1);
        expect(flat(await details.locator('.faq-answer').textContent() ?? ''), plain(item.title)).toContain(flat(answer));
      }
    });
  }
}
