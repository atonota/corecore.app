// Tells IndexNow (Bing, Yandex and others) about the site's addresses after a deploy.
// Does nothing while SEARCH_INDEXING is false: the pages say noindex, so there is nothing to announce.
// Uses only Node built-ins, so the deploy job needs no npm install.
import { SEARCH_INDEXING, SITE_URL, SITE_BASE, INDEXNOW_KEY, INDEXNOW_ENDPOINT } from '../src/site.config.mjs';

if (!SEARCH_INDEXING) {
  console.log('IndexNow skipped: SEARCH_INDEXING is false (pages carry noindex).');
  process.exit(0);
}
const root = new URL(SITE_BASE, SITE_URL);
const sitemap = await (await fetch(new URL('sitemap.xml', root))).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length) throw new Error('IndexNow: the live sitemap lists no addresses');
const response = await fetch(INDEXNOW_ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: root.host, key: INDEXNOW_KEY, keyLocation: new URL(`${INDEXNOW_KEY}.txt`, root).href, urlList }),
});
console.log(`IndexNow: ${urlList.length} addresses sent, answer ${response.status}`);
if (response.status >= 400) process.exit(1);
