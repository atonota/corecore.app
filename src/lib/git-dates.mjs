// Real change dates of content records, read from Git at build time (the deploy checkout has full history).
// A page date is never the build day: in CI (or with strict: true) a record file without Git history stops
// the build. Outside CI, for a record that is not committed yet, the build day is used and a warning is printed,
// so an author can preview a new record before the first commit.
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

/**
 * First and last commit day (YYYY-MM-DD) of a file path relative to the project root.
 * @param {string} path
 * @param {{ strict?: boolean }} [options] strict: throw when the file has no Git history (default: in CI)
 */
export function fileDates(path, { strict = !!process.env.CI } = {}) {
  if (!cache.has(path)) {
    const days = git(['log', '--follow', '--format=%cs', '--', path]).split('\n').filter(Boolean);
    if (!days.length) {
      const message = `${path} has no Git history: commit the record so its page date comes from Git, not from the build day`;
      if (strict) throw new Error(message);
      console.warn(`warning: ${message} (preview only, using ${today})`);
      return { created: today, modified: today };
    }
    cache.set(path, { created: days.at(-1), modified: days[0] });
  }
  return cache.get(path);
}

/** Content file of a record, from its collection and id. */
export function recordFile(collection, id) {
  return `src/content/${collection}/${id}.yaml`;
}
