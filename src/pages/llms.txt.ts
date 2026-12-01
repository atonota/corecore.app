import type { APIRoute } from 'astro';
import { absolute } from '../lib/site';
import { publishedRoutes, pageLabel } from '../lib/llms';
import { plain } from '../lib/text.mjs';
import { LOCALES } from '../data/registry.mjs';
import { PRODUCT_NAME, SITE_BASE, SITE_URL } from '../site.config.mjs';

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
    `This is the customer site of ${PRODUCT_NAME} in German (the main language), British English and Turkish. Each page exists in all three languages; the links below are grouped by language. The product is not available yet; status labels on the pages say what is ready, in development or planned. Customer stories, people, prices and news on the site are sample content.`,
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
  lines.push(`- [Full text of every page](${new URL('llms-full.txt', site).href}): the main text of all published pages in the three languages, as plain text`);
  lines.push(`- [Sitemap](${new URL('sitemap.xml', site).href}): every page with its language versions and last change`);
  lines.push('');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
