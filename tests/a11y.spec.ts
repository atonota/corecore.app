import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PAGES, TEMPLATE_PAGES, VIEWPORTS, open, frame } from './helpers';
import { FORM_ON, NEEDS_FORM } from './form-state';

// Automated rules only; this is not a full WCAG 2.2 AA conformance claim.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function scan(page: Page, label: string) {
  // Colours change with a short transition; scan the settled state.
  await page.waitForFunction(() => document.getAnimations().length === 0);
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return results.violations.map((v) => `${label} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

// Every published page, light and dark, at the smallest and the desktop width.
for (const p of PAGES.concat([{ key: '404', id: '404', type: 'page', locale: 'de-DE', url: 'de/gibt-es-nicht', system: false, noindex: true }])) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe /${p.url} ${scheme} at 320 and 1366`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width: 320, height: 568 });
      await open(page, p.url);
      const found = await scan(page, '320');
      await page.setViewportSize({ width: 1366, height: 900 });
      await frame(page);
      found.push(...(await scan(page, '1366')));
      expect(found).toEqual([]);
    });
  }
}

// One page per template and locale at every acceptance width, light and dark.
for (const p of TEMPLATE_PAGES) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe template /${p.url} ${scheme} at every width`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width: 320, height: 568 });
      await open(page, p.url);
      const found: string[] = [];
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await frame(page);
        found.push(...(await scan(page, vp.name)));
      }
      expect(found).toEqual([]);
    });
  }
}

test('axe with the menu and every sub-list open, explicit dark theme', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, 'tr');
  // The theme button sits in the menu at narrow widths.
  await page.locator('#menu-button').click();
  await page.locator('#theme-button').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (const toggle of await page.locator('#site-menu .sub-toggle').all()) await toggle.click();
  expect(await scan(page, 'menu')).toEqual([]);
});

test('axe with a desktop dropdown open', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1366, height: 900 });
    await open(page, 'en-gb/contact');
    await page.locator('.lang-item .sub-toggle').click();
    expect(await scan(page, `${scheme} dropdown`)).toEqual([]);
  }
});

test('axe with form errors shown', { tag: '@form' }, async ({ page }) => {
  test.skip(!FORM_ON, NEEDS_FORM);
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1366, height: 900 });
    await open(page, 'en-gb/contact');
    await page.locator('main form[data-form] button[type="submit"]').click();
    await expect(page.locator('.form-summary')).toBeVisible();
    expect(await scan(page, `${scheme} errors`)).toEqual([]);
  }
});

test('axe with every FAQ answer open', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, 'de/support');
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    expect(await scan(page, scheme)).toEqual([]);
  }
});
