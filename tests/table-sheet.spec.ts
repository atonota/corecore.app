// Tables on phones (owner's rule, 25 December 2026): no table scrolls sideways on a narrow screen.
// Below the list breakpoint every table row turns into a list item. A press on a row opens a bottom
// sheet that covers 80 % of the screen height and shows every cell of that row with its column name.
// Wide screens keep the normal table.
import { expect, test, type Page } from '@playwright/test';
import { model, open, pageOverflow } from './helpers';

// The open roles table exists only while a role is published. Today no role is open (owner's
// decision, 26 December 2026), so its checks are skipped and reported, not passed silently.
const ROLES_PAGE = 'de/unternehmen/karriere';
const OPEN_ROLES = model.children('job', 'de-DE').length > 0;
const NO_ROLES = 'no open role is published, so the careers page has no roles table';

// One page per table kind: a plain table, the licence table, the comparison matrix and (while roles are open) the open roles table.
const TABLE_PAGES = ['de/rechtliches/unterauftragsverarbeiter', 'en-gb/company', 'tr/urunler', ...(OPEN_ROLES ? [ROLES_PAGE] : [])];

async function settle(page: Page) {
  // Scroll-driven animations never finish; only time-based ones are awaited.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))));
}

for (const width of [320, 390]) {
  test(`tables become lists at ${width} px: no sideways scrolling, every row opens the 80 % bottom sheet`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    for (const path of TABLE_PAGES) {
      await open(page, path);
      const wrap = page.locator('.table-wrap').first();
      await expect(wrap, `${path}: list mode`).toHaveAttribute('data-table-list', '');
      const box = await wrap.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
      expect(box.scroll, `${path}: the table must not scroll sideways`).toBeLessThanOrEqual(box.client + 1);
      expect(await pageOverflow(page), `${path}: page overflow`).toBeLessThanOrEqual(0);

      // The column header row is hidden from view; each row shows one open button.
      await expect(wrap.locator('thead')).toBeHidden();
      const rows = wrap.locator('tbody tr');
      const opens = wrap.locator('tbody tr .row-open');
      expect(await opens.count(), `${path}: one open button per row`).toBe(await rows.count());

      const first = opens.first();
      await first.scrollIntoViewIfNeeded();
      // Every cell's own text (the list button label left out); the sheet must show each one in full.
      const cells = await rows.first().locator('th, td').evaluateAll((els) =>
        els
          .map((e) => {
            const c = e.cloneNode(true) as HTMLElement;
            c.querySelectorAll('.row-open-compact').forEach((b) => b.remove());
            return (c.textContent || '').replace(/\s+/g, ' ').trim();
          })
          .filter(Boolean),
      );
      await first.click();
      const sheet = page.locator('dialog.sheet');
      await expect(sheet, `${path}: sheet opens`).toHaveAttribute('open', '');
      await settle(page);
      const geo = await sheet.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, height: r.height, vh: window.innerHeight };
      });
      expect(Math.abs(geo.height - geo.vh * 0.8), `${path}: sheet height is 80 % of the screen`).toBeLessThanOrEqual(2);
      expect(Math.abs(geo.bottom - geo.vh), `${path}: sheet sits on the bottom edge`).toBeLessThanOrEqual(1);
      const text = await sheet.innerText();
      for (const c of cells) expect(text.replace(/\s+/g, ' '), `${path}: sheet shows "${c}"`).toContain(c.replace(/\s+/g, ' '));
      // Column names label the values.
      expect(await sheet.locator('dt').count()).toBeGreaterThan(0);

      await page.keyboard.press('Escape');
      await expect(sheet).not.toHaveAttribute('open', '');
      await expect(first, `${path}: focus returns to the row`).toBeFocused();
    }
  });
}

test('the sheet closes with its close button and with a press above it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, TABLE_PAGES[0]);
  const sheet = page.locator('dialog.sheet');
  const first = page.locator('.table-wrap tbody tr .row-open').first();
  await first.scrollIntoViewIfNeeded();
  await first.click();
  await expect(sheet).toHaveAttribute('open', '');
  await sheet.locator('.sheet-close').click();
  await expect(sheet).not.toHaveAttribute('open', '');
  await first.click();
  await expect(sheet).toHaveAttribute('open', '');
  await settle(page);
  // The top 20 % of the screen is the backdrop: a press there closes the sheet.
  await page.mouse.click(180, 40);
  await expect(sheet).not.toHaveAttribute('open', '');
});

test('wide screens keep the normal table without list buttons', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  for (const path of TABLE_PAGES) {
    await open(page, path);
    const wrap = page.locator('.table-wrap').first();
    await expect(wrap).not.toHaveAttribute('data-table-list', '');
    await expect(wrap.locator('thead')).toBeVisible();
    await expect(wrap.locator('.row-open')).toHaveCount(0);
  }
});

test('turning a phone from list width to table width brings the table back @touch', async ({ page }) => {
  await open(page, TABLE_PAGES[0]);
  const wrap = page.locator('.table-wrap').first();
  await expect(wrap).toHaveAttribute('data-table-list', '');
  const first = wrap.locator('tbody tr .row-open').first();
  await first.scrollIntoViewIfNeeded();
  await first.tap();
  await expect(page.locator('dialog.sheet')).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(wrap, 'a turned phone keeps the list').toHaveAttribute('data-table-list', '');
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(wrap).not.toHaveAttribute('data-table-list', '');
  await expect(wrap.locator('.row-open')).toHaveCount(0);
});

test('the sheet moves with the central easeInOut curve both ways, keeps 14 px text and shows the non-enclosing focus bar', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'no-preference', viewport: { width: 360, height: 640 } });
  const page = await context.newPage();
  await open(page, TABLE_PAGES[0]);
  const sheet = page.locator('dialog.sheet');
  const first = page.locator('.table-wrap tbody tr .row-open').first();
  await first.scrollIntoViewIfNeeded();
  // Keyboard path: Tab turns the focus mode on, Enter on the row opens the sheet.
  // (WebKit moves Tab only between form fields by default, so the row gets focus directly afterwards.)
  await page.keyboard.press('Tab');
  await first.focus();
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(sheet).toHaveAttribute('open', '');
  const opening = await sheet.evaluate((el) => ({ name: getComputedStyle(el).animationName, curve: getComputedStyle(el).animationTimingFunction, duration: parseFloat(getComputedStyle(el).animationDuration) }));
  expect(opening).toEqual({ name: 'sheet-in', curve: 'cubic-bezier(0.65, 0, 0.35, 1)', duration: expect.any(Number) });
  expect(opening.duration).toBeGreaterThan(0);
  await settle(page);
  const sizes = await sheet.evaluate((el) => Array.from(el.querySelectorAll('h2, dt, dd, button')).map((n) => parseFloat(getComputedStyle(n).fontSize)));
  for (const size of sizes) expect(size).toBeGreaterThanOrEqual(14);
  // The open sheet puts keyboard focus on its close button: the central bottom bar, never a ring.
  await expect(sheet.locator('.sheet-close')).toBeFocused();
  const ring = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement as Element);
    return { outline: s.outlineStyle, shadow: s.boxShadow };
  });
  expect(ring.outline).toBe('none');
  expect(ring.shadow).toMatch(/inset/);
  expect(ring.shadow).not.toMatch(/0px 0px 0px [1-9]/);
  // Closing runs the same curve the other way; the dialog stays open until the motion ends.
  await page.keyboard.press('Escape');
  const closing = await sheet.evaluate((el) => ({ open: (el as HTMLDialogElement).open, name: getComputedStyle(el).animationName, curve: getComputedStyle(el).animationTimingFunction }));
  expect(closing).toEqual({ open: true, name: 'sheet-out', curve: 'cubic-bezier(0.65, 0, 0.35, 1)' });
  await expect(sheet).not.toHaveAttribute('open', '');
  await expect(first).toBeFocused();
  // Two Escapes in a row, then a new open: the sheet opens normally and stays open.
  await first.click();
  await expect(sheet).toHaveAttribute('open', '');
  await settle(page);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(sheet).not.toHaveAttribute('open', '');
  await first.click();
  await expect(sheet).toHaveAttribute('open', '');
  await page.waitForTimeout(800);
  await expect(sheet).toHaveAttribute('open', '');
  expect(await sheet.getAttribute('data-closing')).toBeNull();
  await context.close();
});

test('turning the phone sideways keeps the open sheet and the list; wide screens get the table back after closing', async ({ page }) => {
  test.skip(!OPEN_ROLES, NO_ROLES);
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, ROLES_PAGE);
  const sheet = page.locator('dialog.sheet');
  const wrap = page.locator('.table-wrap').first();
  const first = wrap.locator('tbody tr .row-open').first();
  await first.scrollIntoViewIfNeeded();
  await first.click();
  await expect(sheet).toHaveAttribute('open', '');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(100);
  await expect(sheet, 'the sheet stays open after the turn').toHaveAttribute('open', '');
  await expect(wrap, 'a turned phone keeps the list').toHaveAttribute('data-table-list', '');
  await page.keyboard.press('Escape');
  await expect(sheet).not.toHaveAttribute('open', '');
  await expect(first).toBeFocused();
  // A wide window while the sheet is open: the table returns once the sheet closes, focus goes to the row link.
  await first.click();
  await expect(sheet).toHaveAttribute('open', '');
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.waitForTimeout(100);
  await expect(sheet).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(sheet).not.toHaveAttribute('open', '');
  await expect(wrap).not.toHaveAttribute('data-table-list', '');
  await expect(wrap.locator('tbody tr').first().locator('th a')).toBeFocused();
});

test('the level filter of the open roles works in list mode at 320 px', async ({ page }) => {
  test.skip(!OPEN_ROLES, NO_ROLES);
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, ROLES_PAGE);
  const wrap = page.locator('.table-wrap').first();
  await expect(wrap).toHaveAttribute('data-table-list', '');
  const chip = page.locator('.chips .chip-choice').nth(1);
  await chip.click();
  const rows = await wrap.locator('tbody tr').evaluateAll((els) => els.map((e) => ({ shown: getComputedStyle(e).display !== 'none', button: !!e.querySelector('.row-open') })));
  expect(rows.some((r) => r.shown)).toBe(true);
  expect(rows.some((r) => !r.shown)).toBe(true);
  for (const r of rows) expect(r.button).toBe(true);
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
  await wrap.locator('tbody tr').filter({ visible: true }).first().locator('.row-open').click();
  await expect(page.locator('dialog.sheet')).toHaveAttribute('open', '');
});
