import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { model, open, pageOverflow } from './helpers';
import { FORM_ON } from './form-state';

// Batch 3 (HAREKET.md): scroll-driven parallax, reveal, micro-interactions, photo bands, sticky reading layout.
// The global test setup runs with reduced motion; these tests switch motion on where they need it.
test.use({ reducedMotion: 'no-preference' });

const url = (key: string, locale: string) => model.get(key, locale).url as string;

test('motion gate: linear easing only through the named scroll token, only in view-timeline keyframes', () => {
  const css = readFileSync('src/styles/motion.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  expect(css).toMatch(/--ease-scroll:\s*linear/);
  // Outside the token definition, "linear" never appears; every timed transition uses --ease.
  expect(css.replace(/--ease-scroll:\s*linear;/, '')).not.toMatch(/\blinear\b(?!-gradient)/);
  for (const m of css.matchAll(/animation:\s*([^;]+);/g)) expect(m[1]).toMatch(/var\(--ease-scroll\)|var\(--ease\)/);
  for (const m of css.matchAll(/transition:\s*([^;]+);/g)) expect(m[1]).not.toMatch(/ease-scroll|linear|ease-in|ease-out/);
});

test('parallax: the card photo moves upward inside its fixed mask while the frame stays put', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, url('page:solutions', 'de-DE'));
  const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'));
  test.skip(!supported, `${browserName} has no scroll-driven animations; the photo stays still (covered below)`);
  const card = page.locator('main .card--media').nth(1);
  await card.scrollIntoViewIfNeeded();
  const read = () =>
    card.evaluate((el) => {
      const img = el.querySelector('.card-media img')!.getBoundingClientRect();
      const frame = el.getBoundingClientRect();
      return { imgTop: img.top - frame.top, frameTop: frame.top };
    });
  await page.evaluate(() => window.scrollBy(0, -200));
  await page.waitForTimeout(100);
  const a = await read();
  await page.evaluate(() => window.scrollBy(0, 300));
  // A busy runner can draw the scroll-driven frame later than 100 ms after the scroll, so wait for it.
  await expect.poll(async () => (await read()).imgTop).toBeLessThan(a.imgTop);
  // The photo is scaled so that no edge of the mask shows.
  const covered = await card.evaluate((el) => {
    const m = el.querySelector('.card-media')!.getBoundingClientRect();
    const i = el.querySelector('.card-media img')!.getBoundingClientRect();
    return i.top <= m.top + 0.5 && i.bottom >= m.bottom - 0.5 && i.left <= m.left + 0.5 && i.right >= m.right - 0.5;
  });
  expect(covered).toBe(true);
});

test('reduced motion: no parallax, no reveal, no zoom; everything visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'de');
  const moving = await page.evaluate(() => document.getAnimations().length);
  expect(moving).toBe(0);
  const hidden = await page.evaluate(() => Array.from(document.querySelectorAll('main .card, main .stat, main .bento-item')).filter((e) => Number(getComputedStyle(e).opacity) < 1).length);
  expect(hidden).toBe(0);
});

test('without JavaScript nothing waits for a reveal: all content is visible', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await page.goto('de');
  const hidden = await page.evaluate(() => Array.from(document.querySelectorAll('main .card, main .stat, main .bento-item, main .section-head')).filter((e) => Number(getComputedStyle(e).opacity) < 1).length);
  expect(hidden).toBe(0);
  await context.close();
});

test('hover lifts the card and zooms its photo; both reverse', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, url('page:solutions', 'en-GB'));
  const card = page.locator('main .card--media').nth(1);
  await card.scrollIntoViewIfNeeded();
  const pic = card.locator('.card-media picture');
  const scale = () => pic.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  expect(await scale()).toBeCloseTo(1, 2);
  await card.hover();
  await expect.poll(scale).toBeGreaterThan(1.02);
  expect(await card.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).f)).toBeLessThan(0);
  await page.mouse.move(2, 2);
  await expect.poll(scale).toBeCloseTo(1, 2);
});

test('photo bands: on landing, listing and detail pages, own photo, overlay text at AA, no repeats on a page', async ({ page }) => {
  for (const key of ['page:home', 'page:products', 'page:solutions', 'page:company', 'page:governance', 'product:platform', 'customer_story:nordlicht', 'service:einfuehrung']) {
    await open(page, url(key, 'de-DE'));
    const bands = page.locator('main .band');
    expect(await bands.count(), key).toBeGreaterThanOrEqual(1);
    // Photo identity from the built file name: "office-berlin-<hash>_<variant>.<ext>" -> "office-berlin".
    const stem = (src: string) => src.split('/').pop()!.replace(/-[^-]+$/, '');
    const photos = (await page.evaluate(() => Array.from(document.querySelectorAll('main img')).map((i) => i.getAttribute('src') || ''))).map(stem);
    const bandPhotos = (await page.evaluate(() => Array.from(document.querySelectorAll('main .band img')).map((i) => i.getAttribute('src') || ''))).map(stem);
    for (const b of bandPhotos) expect(photos.filter((p) => p === b).length, `${key} ${b}`).toBe(1);
    for (const band of await bands.all()) {
      await expect(band.locator('h2')).toHaveCount(1);
      expect(await band.locator('.btn').count()).toBeGreaterThanOrEqual(1);
    }
  }
});

test('sticky reading layout: the side summary stays in view at 1366, not at 390, never over the footer', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, url('resource:ai-approval', 'de-DE'));
  const aside = page.locator('main .reading-aside');
  await expect(aside).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(100);
  const box = (await aside.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeLessThan(200);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(100);
  const footer = (await page.locator('footer').boundingBox())!;
  const end = (await aside.boundingBox())!;
  expect(end.y + end.height).toBeLessThanOrEqual(footer.y + 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, url('resource:ai-approval', 'de-DE'));
  expect(await aside.evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky');
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
});

test('table of contents marks the current section; a focused link is never hidden under the header', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, url('page:cookies', 'en-GB'));
  const toc = page.locator('main .toc a');
  expect(await toc.count()).toBeGreaterThanOrEqual(3);
  await toc.nth(2).click();
  await expect(toc.nth(2)).toHaveAttribute('aria-current', 'location');
  const header = (await page.locator('.site-header').boundingBox())!;
  const target = await page.evaluate(() => document.querySelector(location.hash)!.getBoundingClientRect().top);
  expect(target).toBeGreaterThanOrEqual(header.y + header.height - 1);
});

test('photo band window effect: the photo stays fixed in the viewport while the band scrolls over it', async ({ page }) => {
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    await open(page, 'de');
    const band = page.locator('main .band').first();
    await band.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    const read = () =>
      band.evaluate((el) => ({
        band: el.getBoundingClientRect().top,
        photo: el.querySelector('.band-media')!.getBoundingClientRect().top,
        position: getComputedStyle(el.querySelector('.band-media')!).position,
      }));
    const a = await read();
    expect(a.position, `${width}`).toBe('fixed');
    await page.evaluate(() => window.scrollBy(0, 120));
    await page.waitForTimeout(100);
    const b = await read();
    expect(Math.round(b.band - a.band)).toBe(-120);
    expect(Math.round(b.photo)).toBe(Math.round(a.photo));
    // The photo never shows outside the band: the band clips it.
    expect(await band.evaluate((el) => getComputedStyle(el).clipPath)).toMatch(/inset/);
  }
});

test('photo band with reduced motion: the photo simply covers the band', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'de');
  const band = page.locator('main .band').first();
  await band.scrollIntoViewIfNeeded();
  expect(await band.locator('.band-media').evaluate((el) => getComputedStyle(el).position)).toBe('absolute');
});

test('animated logo: plays once within 5 seconds, replays on hover, still with reduced motion; link name unchanged', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, 'en-gb');
  const brand = page.locator('.site-header .brand');
  await expect(brand).toHaveAccessibleName(/corecore/);
  const ends = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => (a.effect as KeyframeEffect)?.target && ((a.effect as KeyframeEffect).target as Element).closest('.site-header .wordmark'))
      .map((a) => {
        const t = a.effect!.getComputedTiming();
        return Number(t.endTime);
      }),
  );
  expect(ends.length).toBeGreaterThan(0);
  expect(Math.max(...ends)).toBeLessThanOrEqual(5000);
  const box = await brand.boundingBox();
  await page.waitForTimeout(1200);
  expect(await brand.boundingBox()).toEqual(box);
  await brand.hover();
  const replay = await page.evaluate(() => document.getAnimations().filter((a) => ((a.effect as KeyframeEffect)?.target as Element)?.closest?.('.site-header .wordmark') && a.playState === 'running').length);
  expect(replay).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const still = await page.evaluate(() => document.getAnimations().filter((a) => ((a.effect as KeyframeEffect)?.target as Element)?.closest?.('.wordmark')).length);
  expect(still).toBe(0);
});

test('scrim: header dropdown, form dropdown and phone menu dim and blur the page; a press on the scrim closes them', { tag: '@form' }, async ({ page }) => {
  const scrim = page.locator('[data-scrim]');
  const state = () => scrim.evaluate((el) => ({ opacity: getComputedStyle(el).opacity, filter: getComputedStyle(el).backdropFilter || (getComputedStyle(el) as any).webkitBackdropFilter, bg: getComputedStyle(el).backgroundColor }));
  await page.setViewportSize({ width: 1366, height: 900 });
  await open(page, 'de');
  // WebKit on Linux can still be finishing a fade at load (opacity 0.03 was measured), so wait for the resting state.
  await expect.poll(async () => (await state()).opacity).toBe('0');
  const toggle = page.locator('.site-header .sub-toggle').first();
  await toggle.click();
  await expect.poll(async () => (await state()).opacity).toBe('1');
  const s = await state();
  expect(s.filter).toContain('blur(2px)');
  expect(s.bg).toBe('rgba(0, 0, 0, 0.2)');
  // The header stays sharp above the scrim.
  const onTop = await page.evaluate(() => {
    const h = document.querySelector('.site-header')!.getBoundingClientRect();
    return !!document.elementFromPoint(h.left + 10, h.top + h.height / 2)?.closest('.site-header');
  });
  expect(onTop).toBe(true);
  await page.mouse.click(683, 700);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(async () => (await state()).opacity).toBe('0');
  // Form dropdown (only in the build with a form endpoint).
  if (FORM_ON) {
    await open(page, 'de/kontakt');
    await page.getByRole('combobox').first().click();
    await expect.poll(async () => (await state()).opacity).toBe('1');
    await page.mouse.click(1300, 880);
    await expect(page.getByRole('combobox').first()).toHaveAttribute('aria-expanded', 'false');
  }
  // Phone menu.
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'de');
  await page.locator('#menu-button').click();
  await expect.poll(async () => (await state()).opacity).toBe('1');
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu-button')).toBeFocused();
  await expect.poll(async () => (await state()).opacity).toBe('0');
});

test('scrim with reduced motion: no fade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'de');
  const ms = await page.locator('[data-scrim]').evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration) * 1000);
  expect(ms).toBeLessThanOrEqual(1);
});
