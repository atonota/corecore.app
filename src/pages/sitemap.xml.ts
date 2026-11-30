import type { APIRoute } from 'astro';
import { getModel, absolute } from '../lib/site';

// Machine sitemap generated from the published records of every locale.
// Excluded: system pages (thank you), the root redirect and the 404 page, which are not routes.
export const GET: APIRoute = async () => {
  const model = await getModel();
  const urls = model.routes.filter((r) => !r.system).map((r) => `  <url><loc>${absolute(r)}</loc></url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
