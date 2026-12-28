import { test, expect, type Page } from '@playwright/test';
import { FORM_ENDPOINT, FORM_ON, LOCALES, MAIL, NEEDS_FORM, pagePath } from './form-state';
import { PAGES, open } from './helpers';

// The real forms, in the build with an endpoint (npm run test:form). The endpoint is answered inside the test, so
// nothing leaves the machine. Without an endpoint every page shows the e-mail address: tests/email-contact.spec.ts.
// The application form sits on a role page; it is checked on the first published role. Today no
// role is open (owner's decision, 26 December 2026), so there is no page to check it on.
const ROLE_PAGE = PAGES.find((p) => p.type === 'job' && p.locale === 'de-DE')?.url;
const FORM_PAGES = ['de/kontakt', 'en-gb/support', 'tr/sirket/etik-bildirim', ...(ROLE_PAGE ? [ROLE_PAGE] : [])];

const answer = (page: Page, status = 200, posts: string[] = []) =>
  page.route(`${FORM_ENDPOINT}**`, (route) => {
    posts.push(route.request().postData() ?? '');
    return route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });

/** Fill every visible required field with a valid value. */
const fillForm = async (page: Page) => {
  const form = page.locator('main form[data-form]');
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
};

test.describe('form with an endpoint', { tag: '@form' }, () => {
  test.skip(!FORM_ON, NEEDS_FORM);

  for (const url of FORM_PAGES) {
    test(`/${url}: empty submit shows accessible errors, the thank-you page opens after the endpoint took the message`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, url);
      const form = page.locator('main form[data-form]');
      const posts: string[] = [];
      await answer(page, 200, posts);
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

      expect(posts).toEqual([]);
      await fillForm(page);
      await form.locator('button[type="submit"]').click();
      await expect(page).toHaveURL(/\/(danke|thank-you|tesekkurler)$/);
      await expect(page.locator('h1')).toBeVisible();
      expect(posts).toHaveLength(1);
      expect(posts[0]).toContain('Musterwert');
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

  test('a second press sends nothing; thanks come only after the endpoint answered', async ({ page }) => {
    let posts = 0;
    let release = () => {};
    const gate = new Promise<void>((r) => (release = r));
    await page.route(`${FORM_ENDPOINT}**`, async (route) => {
      posts += 1;
      await gate;
      await route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    });
    await open(page, 'en-gb/contact?intent=sales&product_id=platform');
    await fillForm(page);
    const button = page.locator('main form button[type="submit"]');
    await button.click();
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toHaveText('Sending');
    await button.click({ force: true });
    await expect(page).toHaveURL(/\/en-gb\/contact/);
    release();
    await expect(page).toHaveURL(/\/thank-you$/);
    await expect(page.locator('h1')).toHaveText(/Thank you/);
    expect(posts).toBe(1);
  });

  test('a failed sending keeps the entries, says so and offers the e-mail address', async ({ page }) => {
    for (const mode of ['status', 'network']) {
      await page.unrouteAll();
      if (mode === 'status') await answer(page, 500);
      else await page.route(`${FORM_ENDPOINT}**`, (route) => route.abort());
      await open(page, 'tr/iletisim');
      await fillForm(page);
      await page.locator('main form button[type="submit"]').click();
      const summary = page.locator('.form-summary');
      await expect(summary).toBeFocused();
      await expect(summary).toContainText('Mesajınız gönderilemedi.');
      await expect(summary.locator(`a[href="mailto:${MAIL}"]`)).toHaveText(MAIL);
      await expect(page).toHaveURL(/\/tr\/iletisim$/);
      await expect(page.locator('main form textarea').first()).toHaveValue('Musterwert');
      await expect(page.locator('main form button[type="submit"]')).not.toHaveAttribute('aria-disabled', 'true');
    }
  });

  test('the contact page still leads with the address', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const locale of LOCALES) {
      await open(page, pagePath('contact', locale));
      const box = (await page.locator('.page-head a[href^="mailto:"]').boundingBox())!;
      expect(box.y + box.height, locale).toBeLessThanOrEqual(640);
    }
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

    test('the form posts to the endpoint with named fields', async ({ page }) => {
      await open(page, 'de/support');
      const form = page.locator('main form[data-form]');
      await expect(form).toHaveAttribute('method', 'post');
      await expect(form).toHaveAttribute('action', FORM_ENDPOINT);
      for (const name of ['topic', 'name', 'email', 'message']) expect(await form.locator(`[name="${name}"]`).count(), name).toBeGreaterThan(0);
    });
  });
});
