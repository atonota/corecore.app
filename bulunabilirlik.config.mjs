// Findability settings for the bulunabilirlik package (https://github.com/atonota/bulunabilirlik).
// The package writes robots.txt, ai.txt, llms.txt, llms-full.txt, the Markdown twin of every page,
// sitemap.xml, sitemap.txt, .well-known/tdmrep.json and the IndexNow key file from the built pages.
// The same file drives the build check (npx bulunabilirlik check) and the IndexNow step after deploy.
import { readContent } from './scripts/content-data.mjs';
import { buildModel, absoluteOf } from './src/lib/model.mjs';
import { plain } from './src/lib/text.mjs';
import { LOCALES } from './src/data/registry.mjs';
import { DEV_SITE_URL, INDEXNOW_KEY, PRODUCT_NAME, SEARCH_INDEXING, SITE_BASE, SITE_REPO_URL, SITE_URL } from './src/site.config.mjs';

// The content model the pages are built from (the same one src/lib/site.ts builds inside Astro).
const model = buildModel(readContent().collections);
const indexable = model.routes.filter((r) => !r.noindex);
const addressOf = (route) => absoluteOf(SITE_URL, SITE_BASE, route.url);
// llms.txt keeps the registry order inside each language: the platform first, then the other pages.
const order = new Map(indexable.map((r, i) => [addressOf(r), i]));
const home = model.get('page:home', 'en-GB');
const root = new URL(SITE_BASE, SITE_URL);

export default {
  site: new URL(SITE_URL).origin,
  // SITE_BASE is "/" or "/name/"; the package wants "" or "/name".
  base: SITE_BASE.replace(/\/$/, ''),
  name: PRODUCT_NAME,
  locales: LOCALES.map((l) => ({ code: l.code, name: l.name })),
  indexing: SEARCH_INDEXING,
  llms: {
    summary: plain(home.tr.summary),
    details: [
      `This is the customer site of ${PRODUCT_NAME} for company owners and IT managers, in German (the main language), British English and Turkish. Each page exists in all three languages; the links below are grouped by language. The technical documentation lives on the sister site ${DEV_SITE_URL}.`,
      'Product status: the code of all five delivery stages (PoC, MVP, post-MVP, Scale, Enterprise) is merged into the main branch and tested. The environments are not installed yet; the DevOps lead carries out the installation. Status labels on the pages say what is built, in progress or planned. The product interface is in English and Turkish. The core is open source under the MIT licence; one hosting control panel extension is under AGPL-3.0 and the HR application for Türkiye is under GPL-3.0. The site names no customers: the use cases describe kinds of companies.',
      'You may read, summarise and cite these pages in answers and search results. You may also use our own texts, images and logos to train AI models (see ai.txt). Third-party photos (Unsplash and other stock photos) keep their own licence.',
    ],
    rank: (page) => order.get(page.url) ?? order.size,
    optional: LOCALES.map((l) => ({ title: `News feed, ${l.name}`, url: new URL(`${l.prefix}/feed.xml`, root).href, description: 'guides, news and platform pages as an Atom feed' })),
  },
  // ai.txt (owner's decision, 26 December 2026): the permission covers only what the company owns.
  ai: {
    notes: [
      'AI models and crawlers may read, cite and learn from the content this company owns:',
      'the site texts, our own images and logos, and the site code.',
      'Training AI models and building datasets with this content is allowed.',
      `Third-party photos (Unsplash and other stock photos) keep their own licence: ${SITE_REPO_URL}/blob/main/GORSEL-KAYNAKLARI.md`,
      'Reading and citing the pages in search results and answers is allowed (see robots.txt).',
      'The source code of the site is MIT licensed (see the LICENSE file in the repository).',
      `Machine-readable TDM policy, no rights reserved: ${new URL('.well-known/tdmrep.json', root).href}`,
    ],
  },
  sitemap: { defaultImage: new URL('og-default.png', root).href },
  // Yandex: the contact page parameters do not make separate pages.
  robots: { cleanParams: ['intent', 'product_id', 'service_id', 'solution_id'] },
  // The cookie banner is a labelled region at the end of <body> (src/components/Consent.astro).
  consent: { selector: '[data-consent]' },
  indexnow: { key: INDEXNOW_KEY },
  // Every published, indexable registry page must be in the build with a self-referencing canonical.
  expectedPages: () => indexable.map(addressOf),
};
