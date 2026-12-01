// Static server that answers like GitHub Pages for a project site:
// /base/de/produkte serves de/produkte.html, /base/ serves index.html, unknown paths get 404.html with status 404.
// Usage: node scripts/serve.mjs [--port 4341] [--dir dist] [--host 127.0.0.1]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, resolve } from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, value, i, all) => (value.startsWith('--') ? [...pairs, [value.slice(2), all[i + 1]]] : pairs), []),
);
const port = Number(args.port || process.env.PORT || 4341);
const host = args.host || '127.0.0.1';
const root = resolve(args.dir || 'dist');
const rawBase = (process.env.SITE_BASE || '/').replace(/^\/+|\/+$/g, '');
const base = rawBase ? `/${rawBase}/` : '/';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = '';
  }
  let file = null;
  if (pathname === base.slice(0, -1) && base !== '/') {
    res.writeHead(301, { Location: base });
    res.end();
    return;
  }
  if (pathname.startsWith(base)) {
    const rel = pathname.slice(base.length);
    const candidates = rel === '' ? ['index.html'] : [rel, `${rel}.html`, `${rel}/index.html`];
    for (const candidate of candidates) {
      const full = normalize(join(root, candidate));
      if (!full.startsWith(root)) break;
      if (await isFile(full)) {
        file = full;
        break;
      }
    }
  }
  const status = file ? 200 : 404;
  const path = file || join(root, '404.html');
  try {
    const body = await readFile(path);
    res.writeHead(status, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}).listen(port, host, () => console.log(`Serving ${root} at http://${host}:${port}${base}`));
