import type { APIRoute } from 'astro';
import { absolute } from '../lib/site';
import { publishedRoutes, pageLabel } from '../lib/llms';
import { plain } from '../lib/text.mjs';
import { LOCALES } from '../data/registry.mjs';
import { PRODUCT_NAME, SITE_BASE, SITE_URL, DEV_SITE_URL } from '../site.config.mjs';

// llms.txt (llmstxt.org): H1 site name, blockquote summary, notes, then sections of annotated links,
// one section per language, and an "Optional" section that points to the full text.
export const GET: APIRoute = async () => {
  const routes = await publishedRoutes();
  const site = new URL(SITE_BASE, SITE_URL);
  const home = routes.find((r) => r.key === 'page:home' && r.locale === 'en-GB') ?? routes[0];
  const lines = [
    `# ${PRODUCT_NAME}`,
    '',
    `> ${plain(home.tr.summary)}`,
    '',
    `This is the customer site of ${PRODUCT_NAME} for company owners and IT managers, in German (the main language), British English, Turkish and Russian. Each page exists in every language; the links below are grouped by language. The Russian version is prepared for the coming Russia region, which is not live yet. No service is offered there yet. The technical documentation lives on the sister site ${DEV_SITE_URL}.`,
    '',
    `Product status: the code of all five delivery stages (PoC, MVP, post-MVP, Scale, Enterprise) is merged into the main branch and tested. The environments are not installed yet; the DevOps lead carries out the installation. Status labels on the pages say what is built, in progress or planned. The product interface is in English and Turkish. The core is open source under the MIT licence; one hosting control panel extension is under AGPL-3.0 and the HR application for Türkiye is under GPL-3.0. The site names no customers: the use cases describe kinds of companies.`,
    '',
    'You may read, summarise and cite these pages in answers and search results. The site text may not be used to train AI models (see ai.txt).',
    '',
  ];
  for (const locale of LOCALES) {
    lines.push(`## ${locale.name}`, '');
    for (const r of routes.filter((x) => x.locale === locale.code)) lines.push(`- [${pageLabel(r)}](${absolute(r)}): ${plain(r.tr.summary)}`);
    lines.push('');
  }
  lines.push('## Optional', '');
  lines.push(`- [Full text of every page](${new URL('llms-full.txt', site).href}): the main text of all published pages in every language, as plain text`);
  for (const { prefix, name } of LOCALES) lines.push(`- [News feed, ${name}](${new URL(`${prefix}/feed.xml`, site).href}): guides, news and platform pages as an Atom feed`);
  lines.push(`- [Sitemap](${new URL('sitemap.xml', site).href}): every page with its language versions and last change`);
  lines.push('');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
