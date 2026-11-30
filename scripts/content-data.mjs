// Reads every content record (YAML) for scripts and tests, without Astro.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

export const COLLECTIONS = ['pages', 'products', 'services', 'solutions', 'stories', 'resources', 'jobs'];

export function readContent(root = process.cwd()) {
  const out = {};
  const files = [];
  for (const name of COLLECTIONS) {
    const dir = join(root, 'src', 'content', name);
    out[name] = readdirSync(dir)
      .filter((f) => f.endsWith('.yaml'))
      .sort()
      .map((f) => {
        const path = join('src', 'content', name, f);
        const data = parse(readFileSync(join(root, path), 'utf8'));
        files.push({ collection: name, path, data });
        return data;
      });
  }
  return { collections: out, files };
}

/**
 * Every item that blocks publishing, in one list shared by the demo report and the publish gate:
 * demo settings, empty settings, demo records (once each) and demo sections (once per translation,
 * draft translations included).
 */
export function publishBlockers(company, contact, root = process.cwd()) {
  const items = [];
  if (company.demo) items.push({ kind: 'setting', key: 'COMPANY.demo', path: 'src/site.config.mjs' });
  if (contact.demo) items.push({ kind: 'setting', key: 'CONTACT_CHANNELS.demo', path: 'src/site.config.mjs' });
  if (!contact.form_endpoint) items.push({ kind: 'setting', key: 'CONTACT_CHANNELS.form_endpoint', path: 'src/site.config.mjs' });
  for (const field of ['legal_company_name', 'registered_address', 'registration_number']) {
    if (!company[field]) items.push({ kind: 'setting', key: `COMPANY.${field}`, path: 'src/site.config.mjs' });
  }
  for (const { path, data } of readContent(root).files) {
    if (data.demo) items.push({ kind: 'record', path, data });
    for (const [locale, tr] of Object.entries(data.translations || {})) {
      for (const section of tr.sections || []) {
        if (section.demo) items.push({ kind: 'section', path, data, locale, section, tr });
      }
    }
  }
  return items;
}
