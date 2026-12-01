import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { PAGES, TEMPLATE_PAGES, model, open } from './helpers';
import { tags, attrs } from './html';
import { SITE_BASE, COMPANY, CONTACT_CHANNELS } from '../src/site.config.mjs';
import { readImages, imageFiles, imageUsage, creditsMarkdown, PROVIDERS, IMAGE_DIR, CREDITS_FILE } from '../scripts/image-data.mjs';
import { publishBlockers } from '../scripts/content-data.mjs';

// Photographs (DEMO-ICERIK.md section 6): credits, catalogue, delivery markup, lazy and priority
// rules, the first-view image budget and the publish lock.
const images = readImages();
const ids = Object.keys(images);
const LOCALES = ['de-DE', 'en-GB', 'tr-TR'];

const htmlFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? htmlFiles(full) : name.endsWith('.html') ? [full] : [];
  });

test.describe('credits and catalogue', () => {
  test('every photo file has a credits entry and every entry has a file', () => {
    expect(existsSync(CREDITS_FILE), `${CREDITS_FILE} exists`).toBe(true);
    const credits = readFileSync(CREDITS_FILE, 'utf8');
    const listed = [...credits.matchAll(/^- Dosya: `([^`]+)`$/gm)].map((m) => m[1]).sort();
    const files = imageFiles().sort();
    expect(files.length, 'number of photos').toBeGreaterThanOrEqual(40);
    expect(files.length, 'number of photos').toBeLessThanOrEqual(70);
    expect(files.filter((f) => !listed.includes(f)), 'files without a credits entry').toEqual([]);
    expect(listed.filter((f) => !files.includes(f)), 'credits entries without a file').toEqual([]);
  });

  test('the credits file is generated from the catalogue and is up to date', () => {
    expect(readFileSync(CREDITS_FILE, 'utf8')).toBe(creditsMarkdown());
  });

  test('catalogue entries: file, focus point, alt text in three locales, allowed source and licence', () => {
    const files = new Set(imageFiles());
    for (const id of ids) {
      const img = images[id];
      expect(id, 'id format').toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(files.has(`${IMAGE_DIR}/${img.file}`), `${id}: file ${img.file}`).toBe(true);
      expect(img.focus, `${id}: focus`).toMatch(/^\d{1,3}% \d{1,3}%$/);
      for (const l of LOCALES) {
        const alt = String(img.alt?.[l] ?? '').trim();
        expect(alt.length, `${id}: alt ${l}`).toBeGreaterThan(5);
        expect(alt.length, `${id}: alt ${l} stays short`).toBeLessThanOrEqual(125);
      }
      const credit = img.credit || {};
      expect(Object.keys(PROVIDERS), `${id}: provider`).toContain(credit.provider);
      if (credit.provider !== 'own') {
        expect(String(credit.photo || ''), `${id}: photo page`).not.toBe('');
        expect(String(credit.author || ''), `${id}: author`).not.toBe('');
        expect(String(credit.downloaded || ''), `${id}: download date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      if (credit.provider === 'openverse') expect(['cc0', 'pdm'], `${id}: Openverse licence`).toContain(credit.licence);
      // Portraits next to a name, quote or role: Unsplash only (Pexels forbids implied endorsement).
      if (img.portrait) expect(['unsplash', 'own'], `${id}: portrait source`).toContain(credit.provider);
    }
  });

  test('every photo id used in the content exists, every photo is used, item photos match in all locales', () => {
    const usage = imageUsage();
    for (const id of usage.keys()) expect(ids, `unknown photo id ${id}`).toContain(id);
    for (const id of ids) expect(usage.has(id), `${id} is not used`).toBe(true);
    // A person shown next to a name, quote or role carries the portrait flag (and so the Unsplash-only rule).
    for (const [id, uses] of usage) {
      if (uses.some((u: any) => u.kind === 'item' && ['quotes', 'team'].includes(u.layout))) expect(images[id].portrait, `${id} portrait flag`).toBe(true);
    }
    for (const p of PAGES.filter((x) => x.locale === 'de-DE')) {
      const record = model.get(p.key, p.locale).record;
      const pics = (l: string) => (record.translations[l].sections || []).map((s: any) => (s.items || []).map((i: any) => i.image ?? null));
      for (const l of LOCALES) expect(pics(l), `${p.key} ${l}`).toEqual(pics('de-DE'));
    }
  });

  test('check:publish counts every demo photo and the demo report lists it', () => {
    const items = publishBlockers(COMPANY, CONTACT_CHANNELS).filter((i: any) => i.kind === 'image');
    const demo = ids.filter((id) => images[id].demo);
    expect(demo.length, 'every downloaded photo is demo content today').toBe(ids.length);
    expect(items.map((i: any) => i.id).sort()).toEqual([...demo].sort());
    const gate = spawnSync(process.execPath, ['scripts/check-publish.mjs'], { encoding: 'utf8' });
    expect(gate.status).toBe(1);
    expect(gate.stderr).toContain('demo image');
    spawnSync(process.execPath, ['scripts/demo-report.mjs'], { encoding: 'utf8' });
    const report = readFileSync('DEMO-ICERIK-LISTESI.md', 'utf8');
    expect(report).toContain('## Fotoğraflar');
    for (const id of demo) expect(report, id).toContain(`\`${IMAGE_DIR}/${images[id].file}\``);
  });
});

test.describe('delivery markup in the built site', () => {
  const files = () => htmlFiles('dist').filter((f) => !f.endsWith('/index.html') || f === 'dist/index.html');

  test('every img: width, height, alt, async decoding, local AVIF and WebP sources with srcset and sizes', () => {
    const bad: string[] = [];
    let count = 0;
    for (const file of files()) {
      const html = readFileSync(file, 'utf8');
      for (const m of html.matchAll(/<picture\b[^>]*>([\s\S]*?)<\/picture>/g)) {
        const sources = tags(m[1], 'source');
        const types = sources.map((s) => s.type);
        if (!types.includes('image/avif') || !types.includes('image/webp')) bad.push(`${file}: picture without AVIF and WebP`);
        for (const s of sources) {
          if ((s.srcset || '').split(',').length < 2) bad.push(`${file}: source with one candidate`);
          if (!s.sizes) bad.push(`${file}: source without sizes`);
        }
      }
      const pictures = [...html.matchAll(/<picture\b[\s\S]*?<\/picture>/g)].map((m) => m[0]).join('\n');
      for (const img of tags(html, 'img')) {
        count++;
        const where = `${file}: ${img.src}`;
        if (!/^\d+$/.test(img.width || '') || !/^\d+$/.test(img.height || '')) bad.push(`${where} width or height`);
        if (!('alt' in img)) bad.push(`${where} alt`);
        if (img.decoding !== 'async') bad.push(`${where} decoding`);
        if (!/\.jpe?g$/.test((img.src || '').split('?')[0])) bad.push(`${where} JPEG fallback`);
        if (!(img.srcset || '').includes(',')) bad.push(`${where} srcset`);
        if (!img.sizes) bad.push(`${where} sizes`);
        if (!pictures.includes(`src="${img.src}"`)) bad.push(`${where} outside a picture element`);
      }
      // Images come only from this site: every image address starts with the site base.
      for (const url of [...html.matchAll(/\b(?:src|srcset)="([^"]+)"/g)].flatMap((x) => x[1].split(',').map((c) => c.trim().split(/\s+/)[0]))) {
        if (!url) continue;
        if (/^(https?:)?\/\//.test(url) || !url.startsWith(SITE_BASE)) bad.push(`${file}: foreign or relative image address ${url}`);
      }
    }
    expect(count, 'images in the built site').toBeGreaterThan(100);
    expect(bad).toEqual([]);
  });

  test('lazy and priority: at most one high-priority photo per page, the first one; every other photo lazy', () => {
    const bad: string[] = [];
    for (const p of PAGES) {
      const html = readFileSync(`dist/${p.url}.html`, 'utf8');
      const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
      const imgs = tags(main, 'img');
      const priority = imgs.filter((i) => i.fetchpriority === 'high');
      const record = model.get(p.key, p.locale).record;
      if (record.image) {
        if (priority.length !== 1) bad.push(`${p.url}: ${priority.length} priority photos`);
        else if (imgs[0] !== priority[0]) bad.push(`${p.url}: the priority photo is not the first photo`);
        else if (priority[0].loading === 'lazy') bad.push(`${p.url}: the priority photo is lazy`);
      } else if (priority.length) bad.push(`${p.url}: priority photo on a page without a head photo`);
      for (const i of imgs) if (i.fetchpriority !== 'high' && i.loading !== 'lazy') bad.push(`${p.url}: ${i.src} not lazy`);
      // No photo outside main (header and footer stay light).
      const outside = html.replace(main, '');
      if (tags(outside, 'img').length) bad.push(`${p.url}: photo outside main`);
    }
    expect(bad).toEqual([]);
  });

  test('decorative and meaningful photos: card and portrait photos are decorative, head photos carry the alt text', () => {
    const bad: string[] = [];
    for (const p of PAGES) {
      const html = readFileSync(`dist/${p.url}.html`, 'utf8');
      const record = model.get(p.key, p.locale).record;
      for (const m of html.matchAll(/<(?:div|span) class="([^"]*\b(?:card-media|avatar|person-photo|feature-media)\b[^"]*)"[^>]*>([\s\S]*?)<\/(?:div|span)>/g)) {
        for (const img of tags(m[2], 'img')) if (img.alt !== '') bad.push(`${p.url}: ${m[1]} photo has alt "${img.alt}"`);
      }
      if (record.image) {
        const head = tags(html, 'img').find((i) => i.fetchpriority === 'high');
        expect(head?.alt, `${p.url} head alt`).toBe(images[record.image].alt[p.locale]);
      }
    }
    expect(bad).toEqual([]);
  });
});

// The priority photo is part of the first view on phones and desktops.
for (const p of TEMPLATE_PAGES) {
  test(`/${p.url}: the priority photo is in the first view at 390 and 1366, every photo loads`, async ({ page }) => {
    const record = model.get(p.key, p.locale).record;
    test.skip(!record.image, 'page without a head photo');
    for (const [width, height] of [
      [390, 844],
      [1366, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await open(page, p.url);
      const box = await page.locator('main img[fetchpriority="high"]').boundingBox();
      expect(box, `priority photo at ${width}`).not.toBeNull();
      expect(box!.y, `priority photo top at ${width}`).toBeLessThan(height);
      expect(box!.width, `priority photo width at ${width}`).toBeGreaterThan(100);
    }
    // Scroll through the page so every lazy photo loads, then check they decoded.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
    });
    await page.waitForLoadState('networkidle');
    const broken = await page.$$eval('main img', (els) => els.filter((e) => !(e as HTMLImageElement).complete || (e as HTMLImageElement).naturalWidth === 0).map((e) => (e as HTMLImageElement).currentSrc));
    expect(broken).toEqual([]);
  });
}

// Image budget (DEMO-ICERIK.md section 6), transferred bytes: first view at 390 px at most 200 KB,
// at 1366 px at most 400 KB; no delivered image file above 250 KB; no image from another host.
const BUDGET_KEYS = ['page:home', 'page:products', 'product:platform', 'customer_story:nordlicht', 'page:company', 'page:customers'];
const BUDGET = { 390: 200 * 1024, 1366: 400 * 1024, file: 250 * 1024 };
for (const key of BUDGET_KEYS) {
  for (const [width, height] of [
    [390, 844],
    [1366, 900],
  ] as const) {
    const url = model.get(key, 'de-DE').url;
    test(`image budget /${url} at ${width}: first view, single files, same origin`, async ({ browser, baseURL, browserName }, testInfo) => {
      const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
      const page = await context.newPage();
      const origin = new URL(baseURL!).origin;
      const seen: { url: string; bytes: number; phase: string }[] = [];
      const foreign: string[] = [];
      let phase = 'first-view';
      const pending: Promise<void>[] = [];
      page.on('request', (req) => {
        if (!req.url().startsWith(origin) && !req.url().startsWith('data:')) foreign.push(req.url());
      });
      page.on('response', (res) => {
        if (res.request().resourceType() !== 'image') return;
        const at = phase;
        pending.push(
          res
            .body()
            .then((b) => void seen.push({ url: new URL(res.url()).pathname, bytes: b.length, phase: at }))
            .catch(() => undefined),
        );
      });
      await page.goto(`${baseURL}${url}`, { waitUntil: 'load' });
      await page.waitForTimeout(500);
      await Promise.all(pending);
      phase = 'scrolled';
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 80));
        }
      });
      await page.waitForLoadState('networkidle');
      await Promise.all(pending);
      await context.close();

      const first = seen.filter((s) => s.phase === 'first-view' && !s.url.endsWith('.svg'));
      const firstBytes = first.reduce((n, s) => n + s.bytes, 0);
      const largest = seen.reduce((m, s) => Math.max(m, s.bytes), 0);
      testInfo.annotations.push({
        type: 'images',
        description: `${browserName} ${width}: first view ${first.length} files ${firstBytes} B, all ${seen.length} files ${seen.reduce((n, s) => n + s.bytes, 0)} B, largest ${largest} B`,
      });
      expect(foreign).toEqual([]);
      expect(first.length, 'the first view shows at least one photo').toBeGreaterThan(0);
      expect(firstBytes, `first-view image bytes at ${width}`).toBeLessThanOrEqual(BUDGET[width]);
      for (const s of seen) expect(s.bytes, s.url).toBeLessThanOrEqual(BUDGET.file);
      // Modern engines get AVIF; the JPEG fallback is never fetched.
      expect(seen.filter((s) => /\.jpe?g$/.test(s.url)), 'JPEG fallbacks fetched').toEqual([]);
    });
  }
}
