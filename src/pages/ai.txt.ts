import type { APIRoute } from 'astro';
import { SITE_URL, SITE_BASE } from '../site.config.mjs';

// ai.txt: no use of this site's text, images or media for training AI models.
// Search and answer services may still read and cite the pages (see robots.txt).
export const GET: APIRoute = () => {
  const site = new URL(SITE_BASE, SITE_URL);
  const lines = [
    `# ai.txt for ${site.href}`,
    '# The text, images and other media of this site may not be used to train AI models or to build datasets.',
    '# Reading and citing the pages in search results and answers is allowed (see robots.txt).',
    '# The source code of the site is MIT licensed; that licence does not cover the site text.',
    `# Machine-readable reservation: ${new URL('.well-known/tdmrep.json', site).href}`,
    '',
    'User-Agent: *',
    'Disallow: /',
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
