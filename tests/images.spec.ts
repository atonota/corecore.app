import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync, existsSync, mkdtempSync, mkdirSync, symlinkSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { parse, stringify } from 'yaml';
import { PAGES, TEMPLATE_PAGES, model, open } from './helpers';
import { tags, attrs } from './html';
import { SITE_BASE, COMPANY, CONTACT_CHANNELS } from '../src/site.config.mjs';
import { readImages, imageFiles, imageUsage, creditsMarkdown, PROVIDERS, IMAGE_DIR, CREDITS_FILE } from '../scripts/image-data.mjs';
import { demoItems, imageBlock } from '../scripts/content-data.mjs';

// Photographs (DEMO-ICERIK.md section 6): credits, catalogue, delivery markup, lazy and priority
// rules, the first-view image budget and the owner's photo checklist.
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
    expect(files.length, 'number of photos').toBeGreaterThan(0);
    expect(files.filter((f) => !listed.includes(f)), 'files without a credits entry').toEqual([]);
    expect(listed.filter((f) => !files.includes(f)), 'credits entries without a file').toEqual([]);
  });

  test('every photo file really is a JPEG, PNG or WebP image', () => {
    const bad: string[] = [];
    for (const f of imageFiles()) {
      const head = readFileSync(f).subarray(0, 12);
      const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      const png = head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const webp = head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP';
      const ext = f.split('.').pop()!.toLowerCase();
      if (!((jpeg && /jpe?g/.test(ext)) || (png && ext === 'png') || (webp && ext === 'webp'))) bad.push(f);
    }
    expect(bad).toEqual([]);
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

  test('the demo checklist counts every photo that is not approved and every stock portrait; the report lists them', () => {
    const items = demoItems(COMPANY, CONTACT_CHANNELS).filter((i: any) => i.kind === 'image');
    const blocked = ids.filter((id) => imageBlock(images[id]));
    expect(items.map((i: any) => i.id).sort()).toEqual([...blocked].sort());
    // A downloaded photo counts until it is explicitly approved; a missing flag counts as not approved.
    for (const id of ids) {
      const img = images[id];
      if (img.credit?.provider !== 'own' && img.demo !== false) expect(blocked, id).toContain(id);
    }
    const report = readFileSync('DEMO-ICERIK-LISTESI.md', 'utf8');
    expect(report).toContain('## Fotoğraflar');
    for (const id of blocked) expect(report, id).toContain(`\`${IMAGE_DIR}/${images[id].file}\``);
  });

  test('a stock portrait next to a name stays on the checklist after approval; the owner\'s own photo leaves it', () => {
    const root = mkdtempSync(join(tmpdir(), 'images-gate-'));
    try {
      mkdirSync(join(root, 'src', 'data'), { recursive: true });
      symlinkSync(resolve('src/content'), join(root, 'src', 'content'));
      // Since 26 December 2026 the catalogue holds no portrait (only panel screenshots), so the rule is
      // checked on a stock portrait made up for this test only.
      const scene = ids.find((id) => !images[id].portrait)!;
      const portrait = ids.find((id) => images[id].portrait) ?? 'portrait-gate-test';
      const portraitEntry = images[portrait] ?? { ...images[scene], portrait: true, credit: { provider: 'unsplash', photo: 'gate-test', author: 'Test', handle: 'test', downloaded: '2026-12-01' } };
      const write = (patch: Record<string, any>) =>
        writeFileSync(join(root, 'src', 'data', 'images.yaml'), stringify({ [portrait]: { ...portraitEntry, ...patch.portrait }, [scene]: { ...images[scene], ...patch.scene } }));
      const blockedIds = () => demoItems(COMPANY, CONTACT_CHANNELS, root).filter((i: any) => i.kind === 'image').map((i: any) => `${i.id}:${i.reason}`);
      write({ portrait: { demo: false }, scene: { demo: false } });
      expect(blockedIds()).toEqual([`${portrait}:portrait`]);
      write({ portrait: { demo: false, credit: { provider: 'own', author: 'Owner' } }, scene: { demo: undefined } });
      expect(blockedIds()).toEqual([`${scene}:demo`]);
      const raw = parse(readFileSync(join(root, 'src', 'data', 'images.yaml'), 'utf8'));
      expect(raw[scene].demo).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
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

  test('no image file a page can request is larger than 250 KB, in any format', () => {
    const referenced = new Set<string>();
    for (const file of files()) {
      const html = readFileSync(file, 'utf8');
      for (const m of html.matchAll(/\b(?:src|srcset)="([^"]+)"/g)) {
        for (const c of m[1].split(',')) {
          const url = c.trim().split(/\s+/)[0];
          if (/\.(avif|webp|jpe?g|png)$/.test(url)) referenced.add(url.slice(SITE_BASE.length));
        }
      }
    }
    expect(referenced.size).toBeGreaterThan(100);
    const big = [...referenced].map((u) => [u, statSync(join('dist', u)).size] as const).filter(([, size]) => size > 250 * 1024);
    expect(big).toEqual([]);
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
        else if (record.image_wide_only && priority[0].loading !== 'lazy') bad.push(`${p.url}: a phone would download the photo that only wide screens show`);
        else if (!record.image_wide_only && priority[0].loading === 'lazy') bad.push(`${p.url}: the priority photo is lazy`);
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
    let checked = 0;
    for (const p of PAGES) {
      const html = readFileSync(`dist/${p.url}.html`, 'utf8');
      const record = model.get(p.key, p.locale).record;
      for (const m of html.matchAll(/<(?:div|span) class="([^"]*\b(?:card-media|avatar|person-photo|feature-media)\b[^"]*)"[^>]*>([\s\S]*?)<\/(?:div|span)>/g)) {
        for (const img of tags(m[2], 'img')) {
          checked++;
          if (img.alt !== '') bad.push(`${p.url}: ${m[1]} photo has alt "${img.alt}"`);
        }
      }
      if (record.image) {
        const head = tags(html, 'img').find((i) => i.fetchpriority === 'high');
        expect(head?.alt, `${p.url} head alt`).toBe(images[record.image].alt[p.locale]);
      }
    }
    expect(checked, 'decorative photos checked').toBeGreaterThan(100);
    expect(bad).toEqual([]);
  });
});

// The headline is part of the first view on every phone shape and on desktops. On portrait phones and desktops the
// priority photo is in the first view too; on landscape and short phones (height 30rem or less) the headline leads.
// Below 960 px the headline and the lead come before the photo (owner's approved finding, 27 December 2026).
const FIRST_VIEWS = [
  [320, 568, false],
  [390, 844, false],
  [568, 320, false],
  [812, 375, false],
  [1366, 900, true],
] as const;
for (const p of TEMPLATE_PAGES) {
  test(`/${p.url}: photo and headline in the first view at every phone shape and on desktop, every photo loads`, async ({ page }) => {
    const record = model.get(p.key, p.locale).record;
    test.skip(!record.image, 'page without a head photo');
    for (const [width, height, photoFirst] of FIRST_VIEWS) {
      await page.setViewportSize({ width, height });
      await open(page, p.url);
      const h1Top = (await page.locator('main h1').boundingBox())!.y;
      if (record.image_wide_only && width < 960) {
        // This photo belongs to wide screens (tests/home-length.spec.ts checks that it is not downloaded).
        expect(h1Top, `headline top at ${width}x${height}`).toBeLessThan(height - 24);
        continue;
      }
      const box = await page.locator('main img[fetchpriority="high"]').boundingBox();
      expect(box, `priority photo at ${width}x${height}`).not.toBeNull();
      expect(box!.width, `priority photo width at ${width}x${height}`).toBeGreaterThan(100);
      if (photoFirst) expect(box!.y, `priority photo top at ${width}x${height}`).toBeLessThan(height);
      const h1 = await page.locator('main h1').boundingBox();
      expect(h1!.y, `headline top at ${width}x${height}`).toBeLessThan(height - 24);
    }
    // Scroll through the page so every lazy photo loads, then check they decoded.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
    });
    await page.waitForLoadState('networkidle');
    // On a busy runner WebKit can skip a lazy photo that left the viewport before it started loading. Bring every
    // photo that is not loaded yet back into view and wait for it; a photo whose file is broken still fails.
    await expect
      .poll(
        () =>
          page.$$eval('main img', (els) => {
            const pending = els.map((e) => e as HTMLImageElement).filter((e) => !e.complete || e.naturalWidth === 0);
            pending[0]?.scrollIntoView({ block: 'center' });
            return pending.map((e) => e.currentSrc || e.src);
          }),
        { timeout: 20_000 },
      )
      .toEqual([]);
    // The chosen file is never much smaller than its box (no blurry upscaling), measured at 1366 and DPR 1.
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.waitForLoadState('networkidle');
    const soft = await page.$$eval('main img', (els) =>
      els
        .map((e) => e as HTMLImageElement)
        .filter((e) => e.clientWidth > 0 && e.naturalWidth > 0)
        .filter((e) => e.naturalWidth < e.clientWidth * 0.9 && e.naturalWidth < Number(e.getAttribute('width')))
        .map((e) => `${e.currentSrc.split('/').pop()} ${e.naturalWidth}px file in a ${e.clientWidth}px box`),
    );
    expect(soft).toEqual([]);
  });
}

// Image budget (DEMO-ICERIK.md section 6), transferred bytes: first view at 390 px at most 200 KB,
// at 1366 px at most 400 KB; no delivered image file above 250 KB; no image from another host.
// Measured at the pixel density of real devices: phones at 3x, laptops at 2x, and at 1x.
const BUDGET_KEYS = ['page:home', 'page:products', 'product:platform', 'customer_story:nordlicht', 'page:company', 'page:customers'];
const BUDGET: Record<number, number> = { 390: 200 * 1024, 1366: 400 * 1024 };
const FILE_LIMIT = 250 * 1024;
const PROFILES = [
  { width: 390, height: 844, dpr: 3 },
  { width: 390, height: 844, dpr: 1 },
  { width: 1366, height: 900, dpr: 2 },
  { width: 1366, height: 900, dpr: 1 },
];
for (const key of BUDGET_KEYS) {
  for (const { width, height, dpr } of PROFILES) {
    const url = model.get(key, 'de-DE').url;
    test(`image budget /${url} at ${width} px, ${dpr}x: first view, single files, same origin`, async ({ browser, baseURL, browserName }, testInfo) => {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, serviceWorkers: 'block' });
      const page = await context.newPage();
      const origin = new URL(baseURL!).origin;
      const seen: { url: string; bytes: number; phase: string }[] = [];
      const unmeasured: string[] = [];
      const foreign: string[] = [];
      let phase = 'first-view';
      const pending: Promise<void>[] = [];
      page.on('request', (req) => {
        if (!req.url().startsWith(origin) && !req.url().startsWith('data:')) foreign.push(req.url());
      });
      page.on('requestfinished', (req) => {
        if (req.resourceType() !== 'image') return;
        const at = phase;
        pending.push(
          req
            .sizes()
            .then((s) => void seen.push({ url: new URL(req.url()).pathname, bytes: s.responseBodySize, phase: at }))
            .catch(() => void unmeasured.push(req.url())),
        );
      });
      page.on('requestfailed', (req) => {
        if (req.resourceType() === 'image') unmeasured.push(`${req.url()} failed`);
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
        description: `${browserName} ${width}px ${dpr}x: first view ${first.length} files ${firstBytes} B, whole page ${seen.length} files ${seen.reduce((n, s) => n + s.bytes, 0)} B, largest ${largest} B`,
      });
      mkdirSync('test-results', { recursive: true });
      writeFileSync(
        `test-results/images-${browserName}-${url.replace(/\W+/g, '_')}-${width}-${dpr}x.json`,
        JSON.stringify({ firstBytes, firstFiles: first.length, files: seen }, null, 2),
      );
      expect(foreign).toEqual([]);
      expect(unmeasured, 'every image response is measured').toEqual([]);
      expect(first.length, 'the first view shows at least one photo').toBeGreaterThan(0);
      expect(firstBytes, `first-view image bytes at ${width} px, ${dpr}x`).toBeLessThanOrEqual(BUDGET[width]);
      for (const s of seen) expect(s.bytes, s.url).toBeLessThanOrEqual(FILE_LIMIT);
      // Modern engines get AVIF; the JPEG fallback is never fetched.
      expect(seen.filter((s) => /\.jpe?g$/.test(s.url)), 'JPEG fallbacks fetched').toEqual([]);
    });
  }
}
