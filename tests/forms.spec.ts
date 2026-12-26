import { test, expect } from '@playwright/test';
import { PAGES, open } from './helpers';

// Forms are complete but in demo mode send nothing: controls carry no names,
// submitting opens the thank-you page, and no request carries the entered data.
// The application form sits on a role page; it is checked on the first published role. Today no
// role is open (owner's decision, 26 December 2026), so there is no page to check it on.
const ROLE_PAGE = PAGES.find((p) => p.type === 'job' && p.locale === 'de-DE')?.url;
const FORM_PAGES = ['de/kontakt', 'en-gb/support', 'tr/sirket/etik-bildirim', ...(ROLE_PAGE ? [ROLE_PAGE] : [])];

test('demo mode: no form control has a name, so nothing can be submitted', async ({ request }) => {
  for (const p of PAGES) {
    const html = await (await request.get(p.url)).text();
    for (const form of html.matchAll(/<form id="([^"]+)"[^>]*data-form="[^"]+"[\s\S]*?<\/form>/g)) {
      expect(form[0], `${p.url} ${form[1]}`).not.toMatch(/<(input|textarea)\b(?![^>]*\btype="radio")[^>]*\bname=/);
      for (const radio of form[0].matchAll(/<input type="radio"[^>]*>/g)) expect(radio[0]).toContain(`form="${form[1]}-sink"`);
      expect(form[0]).toContain('data-mode="demo"');
    }
  }
});

for (const url of FORM_PAGES) {
  test(`/${url}: empty submit shows accessible errors, valid submit opens the thank-you page without sending data`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, url);
    const form = page.locator('main form[data-form]');
    const sent: string[] = [];
    page.on('request', (req) => {
      if (req.method() !== 'GET' || new URL(req.url()).search.length > 1) sent.push(`${req.method()} ${req.url()}`);
    });
    await form.locator('button[type="submit"]').click();
    const summary = form.locator('.form-summary');
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    const invalid = form.locator('[aria-invalid="true"]');
    expect(await invalid.count()).toBeGreaterThan(0);
    // Each invalid control names its error message.
    for (const control of await invalid.all()) {
      const ids = ((await control.getAttribute('aria-describedby')) || '').split(' ');
      const error = page.locator(`[id="${ids[ids.length - 1]}"]`);
      await expect(error).toBeVisible();
      await expect(error).not.toHaveText('');
    }
    // A summary link moves focus to its field.
    await summary.locator('a').first().click();
    await expect(invalid.first()).toBeFocused();

    // Fill every visible required field with valid values.
    for (const field of await form.locator('.field:not([hidden])').all()) {
      const input = field.locator('input:not([type="radio"]):not([type="checkbox"]), textarea');
      if (await input.count()) {
        const type = await input.first().getAttribute('type');
        if (!(await input.first().evaluate((el) => (el as HTMLInputElement).required))) continue;
        await input.first().fill(type === 'email' ? 'name@example.com' : 'Musterwert');
      }
      const box = field.locator('input[type="checkbox"][required]');
      if (await box.count()) await box.check();
    }
    await form.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/(danke|thank-you|tesekkurler)$/);
    await expect(page.locator('h1')).toBeVisible();
    expect(sent).toEqual([]);
  });
}

test('contact: the query carries intent and product into the form, fields follow the intent', async ({ page }) => {
  await open(page, 'en-gb/contact?intent=partnership&product_id=platform');
  const form = page.locator('main form[data-form="contact"]');
  await expect(form.locator('input[type="radio"][value="partnership"]')).toBeChecked();
  await expect(form.locator('[data-context-output]')).toContainText('You are asking about: corecore platform.');
  await expect(form.locator('[data-field="partner_type"]')).toBeVisible();
  await expect(form.locator('[data-field="team_size"]')).toBeHidden();
  // Round 4: the intent radios are a select-only combobox when JavaScript runs.
  await form.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Sales' }).click();
  await expect(form.locator('input[type="radio"][value="sales"]')).toBeChecked();
  await expect(form.locator('[data-field="team_size"]')).toBeVisible();
  await expect(form.locator('[data-field="partner_type"]')).toBeHidden();
  // An unknown value is ignored and never written into the page.
  await open(page, 'de/kontakt?intent=%3Cimg%20src%3Dx%3E&product_id=%3Cb%3E');
  await expect(form.locator('[data-context-output]')).not.toContainText('<');
  await expect(form.locator('input[type="radio"][value="general"]')).toBeChecked();
});

test('header primary action carries the product of the page to the contact form', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, 'tr/urunler/hrms-tr');
  await page.locator('.header-cta').click();
  await expect(page).toHaveURL(/\/tr\/iletisim\?intent=sales&product_id=hrms-tr$/);
  await expect(page.locator('[data-context-output]')).toContainText('HRMS TR');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('forms still lead only to the thank-you page and carry no data', async ({ page }) => {
    await open(page, 'de/support');
    const form = page.locator('main form[data-form]');
    await expect(form).toHaveAttribute('method', 'get');
    await expect(form).toHaveAttribute('action', /\/de\/danke$/);
    // Radios keep a name for grouping but belong to an empty, never-submitted form (form attribute).
    expect(await form.evaluate((f: HTMLFormElement) => Array.from(f.elements).filter((e) => (e as HTMLInputElement).name).length)).toBe(0);
  });
});
