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
