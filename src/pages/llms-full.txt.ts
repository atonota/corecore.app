import type { APIRoute } from 'astro';
import { publishedRoutes, pageText } from '../lib/llms';
import { PRODUCT_NAME } from '../site.config.mjs';

// llms-full.txt: the main text of every published page, in all languages, as plain text.
export const GET: APIRoute = async () => {
  const routes = await publishedRoutes();
  const body = [`# ${PRODUCT_NAME}`, '', ...routes.map((r) => `${pageText(r)}\n\n---`)].join('\n\n');
  return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
