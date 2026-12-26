import { test, expect } from '@playwright/test';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { readContent } from '../scripts/content-data.mjs';
import { DETAILS, LOCALES, PAGES as REGISTRY } from '../src/data/registry.mjs';
import { COMPANY, CONTACT_CHANNELS } from '../src/site.config.mjs';
import { plain } from '../src/lib/text.mjs';
import { decode } from './html';

// Owner's decision, 26 December 2026: the site carries only real data. A record marked demo (sample content)
// must not reach the production build in any form: no page, no sitemap entry, no llms.txt line, no feed item,
// no link and no card. The hidden records and their addresses are read from the records themselves.

const DIST = 'dist';

/** Every built file a visitor, a search engine or a language model can read. */
function builtFiles(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) builtFiles(full, out);
    else if (/\.(html|xml|txt|md|json|webmanifest)$/.test(name)) out.push(full);
  }
  return out;
}

const prefix = (code: string) => LOCALES.find((l: any) => l.code === code)!.prefix;

/** Address and title of every translation of every demo record. */
function demoMarks() {
  const marks: { record: string; kind: 'address' | 'title'; value: string }[] = [];
  for (const { collection, data } of readContent().files) {
    if (!data.demo) continue;
    for (const [code, tr] of Object.entries<any>(data.translations)) {
      let path: string | undefined;
      if (collection === 'pages') path = REGISTRY[data.id]?.paths[code];
      else {
        const type = collection === 'resources' ? (data.kind === 'news' ? 'news_item' : 'resource') : Object.keys(DETAILS).find((t) => DETAILS[t].collection === collection)!;
        path = DETAILS[type].paths[code].replace('{slug}', tr.slug);
      }
      if (path) marks.push({ record: `${collection}/${data.id}`, kind: 'address', value: `${prefix(code)}${path}` });
      marks.push({ record: `${collection}/${data.id}`, kind: 'title', value: plain(tr.title) });
    }
  }
  return marks;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('no demo record reaches the production build: pages, sitemap, llms files, feeds and links', () => {
  expect(existsSync(DIST), 'run npm run build first').toBe(true);
  const marks = demoMarks();
  expect(marks.length, 'the content still holds demo records to check').toBeGreaterThan(0);
  const files = builtFiles(DIST).map((file) => ({ file, text: decode(readFileSync(file, 'utf8')) }));
  const found: string[] = [];
  for (const mark of marks) {
    // An address counts when it is a whole path: "en-gb/company/investors" but not "en-gb/company/investors-x".
    const re =
      mark.kind === 'address'
        ? new RegExp(`(^|[/"'\\s>(])${escapeRe(mark.value)}(?=$|[?#"'\\s<).]|\\.html)`, 'm')
        : // A title counts as a whole phrase in any letter case ("Legal notice" also as "legal notice").
          new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(mark.value)}(?=$|[^\\p{L}\\p{N}])`, 'imu');
    for (const { file, text } of files) if (re.test(text)) found.push(`${mark.record} ${mark.kind} "${mark.value}" in ${file}`);
  }
  // A built page file of a demo record must not exist either.
  for (const mark of marks.filter((m) => m.kind === 'address')) {
    if (existsSync(join(DIST, `${mark.value}.html`))) found.push(`${mark.record} page file ${mark.value}.html`);
  }
  expect(found).toEqual([]);
});

test('placeholder company and contact data never reaches the production build', () => {
  const values: string[] = [];
  if (COMPANY.demo) values.push(...[COMPANY.legal_company_name, COMPANY.registered_address].filter(Boolean));
  if (CONTACT_CHANNELS.demo) values.push(...[CONTACT_CHANNELS.email, CONTACT_CHANNELS.phone].filter(Boolean));
  // The same placeholder values written into the text of demo sections.
  values.push('Musterfirma', 'Musterstraße', 'datenschutz@example.com');
  const found: string[] = [];
  for (const file of builtFiles(DIST)) {
    const text = decode(readFileSync(file, 'utf8'));
    for (const value of values) if (text.includes(value)) found.push(`"${value}" in ${file}`);
  }
  expect(found).toEqual([]);
});
