import type { APIRoute } from 'astro';
import { SITE_URL, SITE_BASE } from '../site.config.mjs';
import { SEARCH_BOTS, TRAINING_BOTS } from '../data/crawlers.mjs';

// robots.txt (RFC 9309), written for machines and people: comment lines explain each block.
export const GET: APIRoute = () => {
  const site = new URL(SITE_BASE, SITE_URL);
  const lines = [
    `# robots.txt for ${site.href}`,
    '# Search engines and AI answer engines may read and list every page (owner decision, 25 December 2026).',
    '# System pages (thank-you, forwarding and 404 pages) say "noindex, follow" in their HTML head.',
    '',
    '# Search engines and AI search or answer bots: allowed.',
    ...SEARCH_BOTS.map((bot) => `User-agent: ${bot}`),
    'User-agent: *',
    `Allow: ${SITE_BASE}`,
    '',
    '# Crawlers that collect text for model training or datasets: not allowed.',
    '# The site text is not licensed for training AI models (see ai.txt and .well-known/tdmrep.json).',
    ...TRAINING_BOTS.map((bot) => `User-agent: ${bot}`),
    `Disallow: ${SITE_BASE}`,
    '',
    '# Yandex: the contact page parameters do not make separate pages.',
    `Clean-param: intent&product_id&service_id&solution_id ${SITE_BASE}`,
    '',
    '# Lists of every published page.',
    `Sitemap: ${new URL('sitemap.xml', site).href}`,
    `Sitemap: ${new URL('sitemap.txt', site).href}`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
