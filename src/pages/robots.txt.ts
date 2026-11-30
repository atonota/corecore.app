import type { APIRoute } from 'astro';
import { SITE_URL, SITE_BASE } from '../site.config.mjs';

// robots.txt with the address of the generated sitemap.
export const GET: APIRoute = () => {
  const sitemap = new URL(`${SITE_BASE}sitemap.xml`, SITE_URL).href;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
