// Owner's decision, 27 December 2026: while no form endpoint is set, the site shows its e-mail address
// in place of every form. A form that sends nothing and still thanks the visitor must never come back.
import { expect, test, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { FORM_ON, LOCALES, MAIL, MAIL_ONLY, pagePath } from './form-state';
import { PAGES, blockMeasurement, open, pageOverflow, setRootFontSize } from './helpers';
import { LANGUAGE_ANSWERED_STATE } from '../playwright.config';

const INTENTS = ['sales', 'demo', 'partnership', 'supplier', 'media', 'general'];
const msg = (locale: string, key: string) => JSON.parse(readFileSync(`src/i18n/${locale}.json`, 'utf8'))[key] as string;
const mailOf = async (link: Locator) => {
  const url = new URL((await link.getAttribute('href'))!);
  expect(url.protocol).toBe('mailto:');
  return { to: url.pathname, subject: url.searchParams.get('subject') ?? '' };
};

test.skip(FORM_ON, MAIL_ONLY);

for (const size of [{ width: 320, height: 640 }, { width: 640, height: 320 }]) {
  test(`contact ${size.width}x${size.height}: the whole address is an e-mail link in the first view, with and without a subject`, async ({ page }) => {
    await page.setViewportSize(size);
    for (const locale of LOCALES) {
      for (const query of ['', '?intent=sales', '?intent=sales&product_id=platform']) {
        await open(page, `${pagePath('contact', locale)}${query}`);
        const link = page.locator('main a[href^="mailto:"]').first();
        await expect(link).toHaveText(MAIL);
        const box = (await link.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.y + box.height, `${locale} ${query}: bottom edge`).toBeLessThanOrEqual(size.height);
        expect((await mailOf(link)).to).toBe(MAIL);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
      }
    }
  });
}

test.describe('before the cookie decision', () => {
  test.use({ storageState: LANGUAGE_ANSWERED_STATE });

  // On a landscape phone (640 x 320) the banner leaves about 100 px, so the address cannot stand above it there.
  test('contact 320x640: the address stands above the cookie banner', async ({ page }) => {
    await blockMeasurement(page);
    await page.setViewportSize({ width: 320, height: 640 });
    for (const locale of LOCALES) {
      await open(page, pagePath('contact', locale));
      const banner = page.locator('[data-consent][data-open]');
      await expect(banner).toBeVisible();
      const top = (await banner.boundingBox())!.y;
      const box = (await page.locator('main a[href^="mailto:"]').first().boundingBox())!;
      expect(box.y + box.height, locale).toBeLessThanOrEqual(top);
    }
  });
});

test('contact: the page the visitor came from sets the subject and shows it; unknown values are ignored', async ({ page }) => {
  const path = pagePath('contact', 'en-GB');
  const link = page.locator('main a[href^="mailto:"]').first();
  const context = page.locator('[data-mail-context]');
  await open(page, `${path}?intent=sales&product_id=platform`);
  await expect(context).toBeVisible();
  await expect(context).toContainText('Sales');
  await expect(context).toContainText('corecore platform');
  expect((await mailOf(link)).subject).toBe('corecore: Sales, corecore platform');
  for (const query of ['?intent=%3Cb%3Ex&product_id=nope', '?intent=constructor&product_id=__proto__']) {
    await open(page, path + query);
    await expect(context).toBeHidden();
    expect(await link.getAttribute('href')).toBe(`mailto:${MAIL}`);
  }
});

test('contact: the button on a product page brings its product into the subject', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, 'tr/urunler/hrms-tr');
  await page.locator('.header-cta').click();
  await expect(page).toHaveURL(/\/tr\/iletisim\?intent=sales&product_id=hrms-tr$/);
  const link = page.locator('main a[href^="mailto:"]').first();
  await expect(link).toHaveAttribute('href', /subject=/);
  expect((await mailOf(link)).subject).toBe(`corecore: ${msg('tr-TR', 'contact.intent.sales')}, HRMS TR`);
});

test('contact without JavaScript: every topic is an e-mail link with its own subject', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  const page = await context.newPage();
  for (const locale of LOCALES) {
    await open(page, pagePath('contact', locale));
    const links = page.locator('#anliegen a[href^="mailto:"]');
    await expect(links).toHaveCount(INTENTS.length);
    for (const [i, intent] of INTENTS.entries()) {
      expect(await mailOf(links.nth(i))).toEqual({ to: MAIL, subject: `corecore: ${msg(locale, `contact.intent.${intent}`)}` });
      expect((await links.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await context.close();
});

test('the support page shows the address in place of the form', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const locale of LOCALES) {
    await open(page, pagePath('support', locale));
    const link = page.locator('#anfrage a[href^="mailto:"]');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveText(MAIL);
    expect((await mailOf(link)).subject).toMatch(/^corecore: /);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
  }
});

test('speak-up: the address answers questions only; the page says it is no confidential way to report', async ({ page }) => {
  const warning: Record<string, RegExp> = { 'de-DE': /nicht vertraulich/, 'en-GB': /not confidential/, 'tr-TR': /gizli değildir/ };
  for (const locale of LOCALES) {
    await open(page, pagePath('speak_up', locale));
    await expect(page.locator('#meldung a[href^="mailto:"]')).toHaveText(MAIL);
    await expect(page.locator('#meldung')).toContainText(warning[locale]);
  }
});

test('the thank-you page does not thank for a message it never got; it names the address', async ({ page }) => {
  const none: Record<string, RegExp> = { 'de-DE': /nimmt keine Nachrichten entgegen/, 'en-GB': /does not take messages/, 'tr-TR': /Bu sayfa mesaj almaz/ };
  for (const locale of LOCALES) {
    await open(page, pagePath('thank_you', locale));
    expect(await page.title()).not.toMatch(/Dank|Thank|teşekkür/i);
    await expect(page.locator('main')).not.toContainText(/Danke|Thank|teşekkür/i);
    await expect(page.locator('main')).toContainText(none[locale]);
    await expect(page.locator(`main a[href="mailto:${MAIL}"]`)).toHaveText(MAIL);
  }
});

test('the privacy notice describes contact by e-mail (approved wording) and keeps its date', async ({ page }) => {
  const notice: Record<string, [string, string]> = {
    'de-DE': ['Kontakt per E-Mail', 'Wenn Sie uns eine E-Mail schreiben, erhalten wir Ihre Adresse und Ihre Nachricht. Wir nutzen diese Angaben nur, um Ihre Anfrage zu beantworten. Auf dieser Website gibt es derzeit kein Formular.'],
    'en-GB': ['Contact by email', 'If you write to us by email, we receive your address and your message. We use these details only to answer your request. There is no form on this website today.'],
    'tr-TR': ['E-posta ile iletişim', 'Bize e-posta yazarsanız adresinizi ve mesajınızı alırız. Bu bilgileri yalnız talebinizi yanıtlamak için kullanırız. Bu sitede bugün form yoktur.'],
  };
  for (const locale of LOCALES) {
    await open(page, pagePath('privacy', locale));
    await expect(page.locator('main').getByRole('heading', { name: notice[locale][0], exact: true })).toHaveCount(1);
    await expect(page.locator('main')).toContainText(notice[locale][1]);
    await expect(page.getByRole('heading', { name: /^(Formulare|Forms|Formlar)$/ })).toHaveCount(0);
    await expect(page.locator('.legal-notice time')).toHaveAttribute('datetime', '2026-12-28');
  }
});

test('large text: the address wraps only after the @ sign or before a dot, and the page stays in its width', async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 640 });
    await open(page, `${pagePath('contact', 'de-DE')}?intent=sales&product_id=platform`);
    await setRootFontSize(page, 200);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    const split = await page.locator('.page-head .mail-link span').evaluate((el) =>
      [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent!.trim()).filter((n) => {
        const range = document.createRange();
        range.selectNodeContents(n);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1;
      }).map((n) => n.textContent),
    );
    expect(split, String(width)).toEqual([]);
  }
});

test('no page has a form, tells the visitor to use one or links to the thank-you page', async ({ request }, info) => {
  test.skip(info.project.name !== 'chromium', 'Content does not depend on the engine.');
  const NAMED = /Kontaktformular|contact form|iletişim formu|Das Formular auf dieser|[Dd]ie Formulare (?:sind|dieser)|[Tt]he forms? (?:on|is|are|sends)|Form (?:henüz|bugün|hiçbir)|Formlar henüz|sayfadaki form\b/;
  const thanks = LOCALES.map((l) => `/${pagePath('thank_you', l)}"`);
  const problems: string[] = [];
  for (const p of PAGES) {
    const html = await (await request.get(p.url)).text();
    if (/<form\b[^>]*data-form=/.test(html)) problems.push(`${p.url}: form`);
    if (p.id !== 'thank_you') for (const t of thanks) if (new RegExp(`<a[^>]*href="${t}`).test(html)) problems.push(`${p.url}: link to ${t}`);
    const text = html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const hit = NAMED.exec(text);
    if (hit) problems.push(`${p.url}: ${hit[0]}`);
  }
  expect(problems).toEqual([]);
});

test('the text copy of the contact page keeps neighbouring links apart', () => {
  for (const file of ['de/kontakt.md', 'en-gb/contact.md', 'tr/iletisim.md'])
    expect(readFileSync(`dist/${file}`, 'utf8'), file).not.toMatch(/\)\[/);
});

test('the privacy, cookie and legal notice pages show the address as an e-mail link', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const locale of LOCALES) {
    for (const id of ['privacy', 'cookies', 'impressum']) {
      await open(page, pagePath(id, locale));
      const link = page.locator(`main a[href="mailto:${MAIL}"]`).first();
      await expect(link, `${id} ${locale}`).toHaveText(MAIL);
      expect(await pageOverflow(page), `${id} ${locale}`).toBeLessThanOrEqual(0);
    }
  }
});
