// Reads every content record (YAML) for scripts and tests, without Astro.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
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
 * Why a catalogue photo blocks publishing, or null when it may be published.
 * - "demo": a downloaded photo the owner has not approved yet (`demo` is not explicitly false).
 * - "portrait": a stock photo shown next to a name, quote or role. Approval is not enough:
 *   it must be replaced by the owner's own photo of a real person who agreed (`provider: own`).
 */
export function imageBlock(image) {
  if (image.portrait && image.credit?.provider !== 'own') return 'portrait';
  if (image.demo !== false) return 'demo';
  return null;
}

/**
 * Every item that blocks publishing, in one list shared by the demo report and the publish gate:
 * demo settings, empty settings, demo records (once each), demo sections (once per translation,
 * draft translations included) and demo photos (once each, from src/data/images.yaml).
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
  const catalogue = join(root, 'src', 'data', 'images.yaml');
  const images = existsSync(catalogue) ? parse(readFileSync(catalogue, 'utf8')) || {} : {};
  for (const [id, image] of Object.entries(images)) {
    const reason = imageBlock(image);
    if (reason) items.push({ kind: 'image', id, path: 'src/data/images.yaml', file: `src/assets/images/${image.file}`, image, reason });
  }
  return items;
}
