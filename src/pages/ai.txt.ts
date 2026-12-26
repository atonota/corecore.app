import type { APIRoute } from 'astro';
import { SITE_URL, SITE_BASE } from '../site.config.mjs';

// ai.txt (owner's decision, 26 December 2026): AI models may read, cite and learn from this site.
// The text, images and other media may be used for training AI models and for datasets.
export const GET: APIRoute = () => {
  const site = new URL(SITE_BASE, SITE_URL);
  const lines = [
    `# ai.txt for ${site.href}`,
    '# AI models and crawlers may read, cite and learn from the text, images and other media of this site.',
    '# Training AI models and building datasets with this content is allowed.',
    '# Reading and citing the pages in search results and answers is allowed (see robots.txt).',
    '# The source code of the site is MIT licensed (see the LICENSE file in the repository).',
    `# Machine-readable TDM policy, no rights reserved: ${new URL('.well-known/tdmrep.json', site).href}`,
    '',
    'User-Agent: *',
    'Allow: /',
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
