import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { PAGES } from './helpers';
import { tags } from './html';
import { SITE_URL, SITE_BASE, SEARCH_INDEXING } from '../src/site.config.mjs';
import { robotsContent, ROBOTS_INDEX, ROBOTS_SYSTEM } from '../src/lib/robots.mjs';
// The crawler lists live in the shared bulunabilirlik package.
import { SEARCH_CRAWLERS as SEARCH_BOTS, AI_TRAINING_CRAWLERS as TRAINING_BOTS } from 'bulunabilirlik/crawlers';

// Publishing at the domain root (owner's decision, 1 December 2026), open to search engines since
// 25 December 2026 (findability framework, SEO-CERCEVESI.md): one switch, SEARCH_INDEXING in
// src/site.config.mjs, on by default. The closed state is checked through robotsContent; the site build
// and the test-only long-text build (dist-pseudo) are both checked on real output.
const htmlFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? htmlFiles(full) : name.endsWith('.html') ? [full] : [];
  });
const metas = (html: string, name: string) => tags(html, 'meta').filter((m) => m.name === name).map((m) => m.content);
const systemFiles = new Set([
  'index.html',
  '404.html',
  ...PAGES.filter((p) => p.noindex).flatMap((p) => [`${p.url}.html`, `${p.url}/index.html`]),
]);

test('production defaults: the site lives at the root of its own domain; search indexing is on', () => {
  const run = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', "import('./src/site.config.mjs').then((c) => console.log(JSON.stringify([c.SITE_URL, c.SITE_BASE, c.SEARCH_INDEXING])))"],
    { encoding: 'utf8', env: { ...process.env, SITE_URL: '', SITE_BASE: '', SEARCH_INDEXING: '' } },
  );
  expect(JSON.parse(run.stdout)).toEqual(['https://corecore.app', '/', true]);
  const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
  expect(workflow).toMatch(/SITE_URL: https:\/\/corecore\.app\n/);
  expect(workflow).toMatch(/SITE_BASE: \/\n/);
  expect(workflow).toContain('include-hidden-files: true');
  expect(workflow).toMatch(/actions\/upload-pages-artifact@[0-9a-f]{40}/);
  expect(workflow).toMatch(/actions\/deploy-pages@[0-9a-f]{40}/);
  expect(workflow).not.toContain('check:publish');
  // Build job order: build, the package's findability check, then the answer-engine check, and only then the
  // artifact upload. A failing check therefore stops the deploy.
  const job = workflow.slice(workflow.indexOf('build-and-test:'), workflow.indexOf('\n  test:'));
  const at = (step: string) => job.indexOf(step);
  expect(at('run: npm run build')).toBeGreaterThan(-1);
  expect(at('run: npx bulunabilirlik check --dist dist')).toBeGreaterThan(at('run: npm run build'));
  expect(at('run: node scripts/answer-engine-check.mjs dist')).toBeGreaterThan(at('run: npx bulunabilirlik check --dist dist'));
  expect(at('uses: actions/upload-pages-artifact@')).toBeGreaterThan(at('run: node scripts/answer-engine-check.mjs dist'));
  expect(job.match(/run: node scripts\/answer-engine-check\.mjs dist/g)).toHaveLength(1);
  // GitHub Pages takes the custom domain from the repository settings; a CNAME file is not needed.
  expect(htmlFiles('dist').length).toBeGreaterThan(100);
});

test('robots content: the switch wins over the page setting', () => {
  expect(robotsContent({ indexing: false })).toBe('noindex, nofollow');
  expect(robotsContent({ indexing: false, noindex: true })).toBe('noindex, nofollow');
  expect(robotsContent({ indexing: true, noindex: true })).toBe('noindex, follow');
  expect(robotsContent({ indexing: true })).toBe('index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
});

for (const dir of ['dist', 'dist-pseudo']) {
  test(`switch on (${dir}): normal pages say index and follow with full previews, system pages say noindex, follow`, () => {
    expect(SEARCH_INDEXING).toBe(true);
    const bad: string[] = [];
    for (const file of htmlFiles(dir)) {
      const rel = file.slice(`${dir}/`.length);
      const html = readFileSync(file, 'utf8');
      // Forwarding pages for former addresses (meta refresh) are system pages too.
      const forwarding = /<meta\s+http-equiv="refresh"/i.test(html);
      const expected = systemFiles.has(rel) || forwarding ? [ROBOTS_SYSTEM] : [ROBOTS_INDEX];
      for (const name of ['robots', 'googlebot']) {
        const values = metas(html, name);
        if (JSON.stringify(values) !== JSON.stringify(expected)) bad.push(`${rel}: ${name} ${JSON.stringify(values)}`);
      }
    }
    expect(bad).toEqual([]);
  });
}

test('robots.txt: every search, answer and training bot may crawl in both states; no Disallow; strict syntax', () => {
  for (const dir of ['dist', 'dist-pseudo']) {
    const robots = readFileSync(join(dir, 'robots.txt'), 'utf8');
    // Every line is a comment, empty, or a known record with a value.
    for (const line of robots.split('\n')) expect(line, dir).toMatch(/^(|#.*|(User-agent|User-Agent|Allow|Disallow|Sitemap|Clean-param|Content-Signal|Content-Usage): \S.*)$/);
    // Groups: consecutive User-agent lines followed by their rules.
    const groups: { agents: string[]; rules: string[] }[] = [];
    let current: { agents: string[]; rules: string[] } | null = null;
    for (const line of robots.split('\n')) {
      // RFC 9309: field names compare without case ("User-Agent" is the form Bing documents).
      const [raw, value] = line.split(/:\s*/, 2);
      const field = raw.toLowerCase() === 'user-agent' ? 'User-agent' : raw;
      if (field === 'User-agent') {
        if (!current || current.rules.length) groups.push((current = { agents: [], rules: [] }));
        current.agents.push(value);
      } else if (field === 'Allow' || field === 'Disallow') current?.rules.push(`${field} ${value}`);
    }
    const rulesFor = (bot: string) => groups.find((g) => g.agents.includes(bot))?.rules;
    // Owner decision, 26 December 2026: AI models may also learn from the site, so training bots are allowed too.
    for (const bot of [...SEARCH_BOTS, ...TRAINING_BOTS, '*']) expect(rulesFor(bot), `${dir} ${bot}`).toEqual([`Allow ${SITE_BASE}`]);
    expect(robots, dir).not.toMatch(/^Disallow:/m);
    expect(robots, dir).not.toMatch(/not licensed|not allowed|tdmrep/i);
    expect(robots, dir).toContain(`Clean-param: intent&product_id&service_id&solution_id ${SITE_BASE}`);
    expect(robots, dir).toContain(`Sitemap: ${new URL(`${SITE_BASE}sitemap.xml`, SITE_URL).href}`);
    expect(robots, dir).toContain(`Sitemap: ${new URL(`${SITE_BASE}sitemap.txt`, SITE_URL).href}`);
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
