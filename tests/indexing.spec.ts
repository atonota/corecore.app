import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { PAGES } from './helpers';
import { tags } from './html';
import { SITE_URL, SITE_BASE, SEARCH_INDEXING } from '../src/site.config.mjs';
import { robotsContent } from '../src/lib/robots.mjs';

// Publishing at the domain root with search engines kept out (owner's decisions, 1 December 2026):
// one switch, SEARCH_INDEXING in src/site.config.mjs. The site build has it off; the test-only
// long-text build (dist-pseudo) is made with it on, so both states are checked on real output.
const htmlFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? htmlFiles(full) : name.endsWith('.html') ? [full] : [];
  });
const metas = (html: string, name: string) => tags(html, 'meta').filter((m) => m.name === name).map((m) => m.content);
const systemFiles = new Set([
  'index.html',
  '404.html',
  ...PAGES.filter((p) => p.system).flatMap((p) => [`${p.url}.html`, `${p.url}/index.html`]),
]);

test('production defaults: the site lives at the root of its own domain; search indexing is off', () => {
  const run = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', "import('./src/site.config.mjs').then((c) => console.log(JSON.stringify([c.SITE_URL, c.SITE_BASE, c.SEARCH_INDEXING])))"],
    { encoding: 'utf8', env: { ...process.env, SITE_URL: '', SITE_BASE: '', SEARCH_INDEXING: '' } },
  );
  expect(JSON.parse(run.stdout)).toEqual(['https://corecore.app', '/', false]);
  const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
  expect(workflow).toMatch(/SITE_URL: https:\/\/corecore\.app\n/);
  expect(workflow).toMatch(/SITE_BASE: \/\n/);
  expect(workflow).toContain('include-hidden-files: true');
  expect(workflow).toMatch(/actions\/upload-pages-artifact@[0-9a-f]{40}/);
  expect(workflow).toMatch(/actions\/deploy-pages@[0-9a-f]{40}/);
  expect(workflow).not.toContain('check:publish');
  // GitHub Pages takes the custom domain from the repository settings; a CNAME file is not needed.
  expect(htmlFiles('dist').length).toBeGreaterThan(100);
});

test('robots content: the switch wins over the page setting', () => {
  expect(robotsContent({ indexing: false })).toBe('noindex, nofollow');
  expect(robotsContent({ indexing: false, noindex: true })).toBe('noindex, nofollow');
  expect(robotsContent({ indexing: true, noindex: true })).toBe('noindex');
  expect(robotsContent({ indexing: true })).toBeNull();
});

test('switch off (site build): every built page says noindex, nofollow to robots and googlebot', () => {
  expect(SEARCH_INDEXING).toBe(false);
  const bad: string[] = [];
  for (const file of htmlFiles('dist')) {
    const html = readFileSync(file, 'utf8');
    for (const name of ['robots', 'googlebot']) {
      const values = metas(html, name);
      if (values.length !== 1 || values[0] !== 'noindex, nofollow') bad.push(`${file}: ${name} ${JSON.stringify(values)}`);
    }
  }
  expect(bad).toEqual([]);
});

test('switch on (long-text build): normal pages carry no robots meta, system pages only noindex', () => {
  const bad: string[] = [];
  for (const file of htmlFiles('dist-pseudo')) {
    const rel = file.slice('dist-pseudo/'.length);
    const html = readFileSync(file, 'utf8');
    const expected = systemFiles.has(rel) ? ['noindex'] : [];
    for (const name of ['robots', 'googlebot']) {
      const values = metas(html, name);
      if (JSON.stringify(values) !== JSON.stringify(expected)) bad.push(`${rel}: ${name} ${JSON.stringify(values)}`);
    }
  }
  expect(bad).toEqual([]);
});

test('robots.txt allows crawling in both states and names the sitemap at the domain root', () => {
  for (const dir of ['dist', 'dist-pseudo']) {
    const robots = readFileSync(join(dir, 'robots.txt'), 'utf8');
    expect(robots, dir).toMatch(/^User-agent: \*\nAllow: \/\n/);
    expect(robots, dir).toContain(`Sitemap: ${new URL(`${SITE_BASE}sitemap.xml`, SITE_URL).href}`);
    expect(robots, dir).not.toMatch(/Disallow: \/\s/);
  }
});

test('built pages use the domain root: canonical and alternates are absolute, no project path anywhere', () => {
  test.skip(SITE_BASE !== '/', 'only for the root build');
  const bad: string[] = [];
  for (const file of htmlFiles('dist')) {
    const html = readFileSync(file, 'utf8').replace(/https:\/\/github\.com\/atonota\/corecore\.app[^"\s]*/g, '');
    // A base-relative address with the old project path ("/corecore.app/de"), not the domain itself ("https://corecore.app/de").
    if (/(?<!\/)\/corecore\.app\//.test(html)) bad.push(`${file}: project path`);
    for (const l of tags(html, 'link').filter((x) => x.rel === 'canonical' || x.rel === 'alternate')) {
      if (!l.href.startsWith(`${SITE_URL}/`)) bad.push(`${file}: ${l.rel} ${l.href}`);
    }
  }
  expect(bad).toEqual([]);
  expect(readFileSync('dist/de.html', 'utf8')).toContain('<link rel="canonical" href="https://corecore.app/de"');
  expect(readFileSync('dist/index.html', 'utf8')).toContain('content="0; url=/de"');
  expect(readFileSync('dist/sitemap.xml', 'utf8')).toContain('<loc>https://corecore.app/de</loc>');
});
