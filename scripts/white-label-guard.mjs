// White-label guard (owner's order, 1 December 2026): no name of the software, vendors or hosts the products are
// built or run on may reach the site. The names are not stored here. scripts/white-label-hashes.json holds only
// SHA-256 hashes of the lowercase terms, grouped by family, and the term lengths needed for the substring check.
//
// Usage:
//   node scripts/white-label-guard.mjs                 scan dist, dist-pseudo, public and the src copy and code
//   node scripts/white-label-guard.mjs <dir|file>...   scan the given paths
//   node scripts/white-label-guard.mjs --hash <term>   print the hash for a new term or phrase (lowercase, words joined
//                                                      by one space; keep the term itself out of the repo)
//
// A hit prints the family, the file and the matching word, and the script exits with code 1.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA = JSON.parse(readFileSync(join(ROOT, 'scripts/white-label-hashes.json'), 'utf8'));

export const sha = (s) => createHash('sha256').update(s).digest('hex');

const FAMILY = new Map();
for (const [family, hashes] of Object.entries(DATA.families)) for (const h of hashes) FAMILY.set(h, family);
const PHRASE = new Map();
for (const [family, hashes] of Object.entries(DATA.phrases ?? {})) for (const h of hashes) PHRASE.set(h, family);
const LENGTHS = [...new Set(DATA.substringLengths)].sort((a, b) => a - b);

// Crawler user-agent names stay in robots.txt and ai.txt: they name the allowed crawlers and say nothing about the stack.
// src/data/crawlers.mjs is the list both files are built from. Only the AI family is skipped there.
const CRAWLER_FILES = new Set(['robots.txt', 'ai.txt', 'crawlers.mjs']);
const CRAWLER_FAMILY = 'F6-ai';

// Legal exception (owner's decision, 26 December 2026): the law requires the legal pages to name the companies that
// process data for us, so the hosting provider family (F4) may appear in the sub-processor list, the privacy notice
// and the data processing agreement only. scripts/white-label-hashes.json `allowIn` lists, per family, the files
// where that family is allowed: the three content records, their built HTML in each language (dist and dist-pseudo)
// and llms-full.txt, which repeats the full text of every page. A path matches when it ends with a listed entry.
// Every other file, every other family and every file path itself are still checked.
const ALLOW_IN = Object.entries(DATA.allowIn ?? {});
const allowedFamilies = (rel) => {
  const path = rel.split(sep).join('/');
  return new Set(ALLOW_IN.filter(([, list]) => list.some((entry) => path.endsWith(entry))).map(([family]) => family));
};

const TEXT = new Set(['.html', '.htm', '.txt', '.xml', '.json', '.webmanifest', '.js', '.mjs', '.css', '.svg', '.md', '.yaml', '.yml', '.astro', '.ts', '.map']);

/** Words of a text: camelCase and acronyms split, lowercased; compounds with - _ . kept as well. */
function words(text) {
  const spaced = text.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  const out = new Set();
  for (const w of spaced.toLowerCase().split(/[^a-z0-9]+/)) if (w) out.add(w);
  for (const w of text.toLowerCase().split(/[^a-z0-9]+/)) if (w) out.add(w);
  for (const w of text.toLowerCase().split(/[^a-z0-9_.-]+/)) {
    const c = w.replace(/^[._-]+|[._-]+$/g, '');
    if (c && /[._-]/.test(c)) out.add(c);
  }
  return out;
}

/** Two- and three-word phrases (any script), for names that are ordinary words on their own. */
function phrases(text) {
  const w = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const out = new Set();
  for (let i = 0; i < w.length; i++) {
    if (i + 1 < w.length) out.add(`${w[i]} ${w[i + 1]}`);
    if (i + 2 < w.length) out.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
  }
  return out;
}

/** Families found in a text, with the word or phrase that matched. `skipFamily` is one family or a Set of families. */
export function findBanned(text, { skipFamily } = {}) {
  const skip = skipFamily instanceof Set ? skipFamily : new Set(skipFamily ? [skipFamily] : []);
  const hits = [];
  for (const p of phrases(text)) {
    const f = PHRASE.get(sha(p));
    if (f && !skip.has(f)) hits.push({ family: f, word: p });
  }
  for (const w of words(text)) {
    const whole = FAMILY.get(sha(w));
    if (whole && !skip.has(whole)) {
      hits.push({ family: whole, word: w });
      continue;
    }
    // Substring check for names glued into a longer word (a folder or repository name, for example).
    // Long tokens are skipped: they are hashes and encoded data, where a short match would be chance.
    if (w.length > 40) continue;
    search: for (const n of LENGTHS) {
      if (n >= w.length) break;
      for (let i = 0; i + n <= w.length; i++) {
        const f = FAMILY.get(sha(w.slice(i, i + n)));
        if (f && !skip.has(f) && DATA.substringFamilies.includes(f)) {
          hits.push({ family: f, word: w });
          break search;
        }
      }
    }
  }
  return hits;
}

function* files(path) {
  const s = statSync(path);
  if (s.isFile()) {
    yield path;
    return;
  }
  for (const name of readdirSync(path)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    yield* files(join(path, name));
  }
}

export function scan(paths) {
  const hits = [];
  for (const p of paths) {
    if (!existsSync(p)) continue;
    for (const f of files(p)) {
      const rel = relative(ROOT, f);
      const skipFamily = allowedFamilies(rel);
      if (CRAWLER_FILES.has(basename(f))) skipFamily.add(CRAWLER_FAMILY);
      for (const h of findBanned(rel)) hits.push({ ...h, file: rel, where: 'path' });
      if (!TEXT.has(extname(f).toLowerCase())) continue;
      for (const h of findBanned(readFileSync(f, 'utf8'), { skipFamily })) hits.push({ ...h, file: rel, where: 'text' });
    }
  }
  return hits;
}

const DEFAULT_PATHS = ['dist', 'dist-pseudo', 'public', 'src', 'astro.config.mjs'].map((p) => join(ROOT, p));

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args[0] === '--hash') {
    for (const term of args.slice(1)) console.log(sha(term.toLowerCase()));
    process.exit(0);
  }
  const hits = scan(args.length ? args : DEFAULT_PATHS);
  if (hits.length) {
    for (const h of hits) console.error(`white-label: ${h.family} in ${h.file} (${h.where}): "${h.word}"`);
    console.error(`white-label: ${hits.length} banned name(s) found. Use a category word instead (BEYAZ-ETIKET rules).`);
    process.exit(1);
  }
  console.log('white-label: no banned names found');
}
