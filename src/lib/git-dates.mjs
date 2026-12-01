// Real change dates of content records, read from Git at build time (the deploy checkout has full history).
// Falls back to the day of the build when Git or the history is not available.
import { execFileSync } from 'node:child_process';

const today = new Date().toISOString().slice(0, 10);
const cache = new Map();

function git(args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

/** First and last commit day (YYYY-MM-DD) of a file path relative to the project root. */
export function fileDates(path) {
  if (!cache.has(path)) {
    const days = git(['log', '--follow', '--format=%cs', '--', path]).split('\n').filter(Boolean);
    cache.set(path, { created: days.at(-1) || today, modified: days[0] || today });
  }
  return cache.get(path);
}

/** Content file of a record, from its collection and id. */
export function recordFile(collection, id) {
  return `src/content/${collection}/${id}.yaml`;
}
