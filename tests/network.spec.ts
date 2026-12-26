import { test, expect } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

// First-view delivery budget, measured in a fresh browser context (cold cache, no service worker).
// Sizes: gzip (zlib default level) of the response body for HTML, CSS and JS;
// raw bytes for fonts, which are already compressed (woff2).
const BUDGET = { js: 10 * 1024, css: 30 * 1024, font: 90 * 1024, html: 40 * 1024 };
// The Russian home page loads one more face (Onest for the Cyrillic letters) and must still fit the font budget.
const ROUTES = ['de', 'de/produkte', 'de/trust-center', 'ru'];
const WIDTHS = [320, 1366];

type Row = { url: string; type: string; status: number; raw: number; gzip: number };

for (const route of ROUTES) {
  for (const width of WIDTHS) {
    test(`first view of /${route} at ${width} stays in budget, same origin only`, async ({ browser, baseURL, browserName }, testInfo) => {
      const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
      const page = await context.newPage();
      const origin = new URL(baseURL!).origin;
      const attempted: string[] = [];
      const failed: string[] = [];
      const pending: Promise<Row | null>[] = [];

      page.on('request', (req) => attempted.push(req.url()));
      page.on('requestfailed', (req) => failed.push(`${req.url()} ${req.failure()?.errorText}`));
      page.on('response', (res) => {
        pending.push(
          (async () => {
            const req = res.request();
            if (res.status() >= 400) failed.push(`${res.url()} ${res.status()}`);
            let body: Buffer;
            try {
              body = await res.body();
            } catch {
              return null;
            }
            return { url: res.url(), type: req.resourceType(), status: res.status(), raw: body.length, gzip: gzipSync(body).length };
          })(),
        );
      });

      await page.goto(`${baseURL}${route}`, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      // Scroll through the page so lazy resources would be requested too.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => requestAnimationFrame(() => r(true)));
        }
      });
      await page.waitForTimeout(300);
      // Inline scripts travel inside the HTML; count them toward the JS budget as well.
      const inlineScripts = await page.$$eval('script:not([src])', (els) => els.map((e) => e.textContent || ''));
      const inlineJs = gzipSync(Buffer.from(inlineScripts.join('\n'))).length;
      const rows = (await Promise.all(pending)).filter((r): r is Row => r !== null);
      await context.close();

      const thirdParty = attempted.filter((u) => !u.startsWith(origin) && !u.startsWith('data:'));
      expect(thirdParty).toEqual([]);
      expect(failed).toEqual([]);

      const sum = (type: string, key: 'raw' | 'gzip') =>
        rows.filter((r) => r.type === type).reduce((n, r) => n + r[key], 0);
      const measured = {
        html: sum('document', 'gzip'),
        css: sum('stylesheet', 'gzip'),
        js: sum('script', 'gzip') + inlineJs,
        inlineJs,
        font: sum('font', 'raw'),
        images: sum('image', 'raw'),
        requests: rows.length,
        files: rows.map((r) => `${r.type} ${new URL(r.url).pathname} raw=${r.raw} gzip=${r.gzip}`),
      };
      mkdirSync('test-results', { recursive: true });
      writeFileSync(
        `test-results/network-${browserName}-${route.replace(/\W+/g, '_') || 'home'}-${width}.json`,
        JSON.stringify(measured, null, 2),
      );
      testInfo.annotations.push({
        type: 'network',
        description: `html=${measured.html} css=${measured.css} js=${measured.js} (inline ${inlineJs}) font=${measured.font} images=${measured.images} requests=${measured.requests}`,
      });

      expect(measured.html, 'HTML gzip').toBeLessThanOrEqual(BUDGET.html);
      expect(measured.css, 'CSS gzip').toBeLessThanOrEqual(BUDGET.css);
      expect(measured.js, 'JS gzip').toBeLessThanOrEqual(BUDGET.js);
      expect(measured.font, 'font bytes').toBeLessThanOrEqual(BUDGET.font);
      // Only the latin and latin-ext Outfit faces may load; no code font on these pages. Russian pages also load
      // the Cyrillic Onest faces, declared under the same family name (src/styles/fonts.css).
      const fonts = rows.filter((r) => r.type === 'font').map((r) => new URL(r.url).pathname);
      const allowed = route.startsWith('ru') ? /outfit-latin(-ext)?-wght-normal|onest-cyrillic(-ext)?-wght-normal/ : /outfit-latin(-ext)?-wght-normal/;
      for (const f of fonts) expect(f).toMatch(allowed);
      if (route.startsWith('ru')) expect(fonts.some((f) => /onest-cyrillic-wght-normal/.test(f)), 'Cyrillic face loads').toBe(true);
      // Photos have their own budget (tests/images.spec.ts); here they only have to come from this site.
    });
  }
}

test('fonts: one preloaded face, swap display, latin and latin-ext files plus the Cyrillic faces only', async ({ request }) => {
  const html = await (await request.get('de')).text();
  const preloads = [...html.matchAll(/<link[^>]+rel="preload"[^>]*>/g)].map((m) => m[0]).filter((l) => /as="font"/.test(l));
  expect(preloads).toHaveLength(1);
  expect(preloads[0]).toMatch(/outfit-latin-wght-normal/);
  const cssLinks = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map((m) => m[1]);
  expect(cssLinks.length).toBeGreaterThan(0);
  let faces = 0;
  for (const href of cssLinks) {
    const css = await (await request.get(href)).text();
    for (const block of css.match(/@font-face\s*{[^}]*}/g) || []) {
      faces++;
      expect(block, block.slice(0, 120)).toMatch(/font-display:\s*swap/);
      const files = [...block.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
      for (const f of files) expect(f).toMatch(/(outfit|jetbrains-mono)-latin(-ext)?-|onest-cyrillic(-ext)?-wght-normal/);
      // Onest only ever stands in for Outfit, and only for Cyrillic code points.
      if (/onest-/.test(block)) {
        expect(block).toMatch(/font-family:\s*["']?Outfit Variable["']?/);
        expect(block).not.toMatch(/U\+0000|U\+00[0-9A-F]{2}-/i);
      }
    }
  }
  expect(faces).toBeGreaterThan(0);
});
