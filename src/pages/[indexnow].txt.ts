import type { APIRoute } from 'astro';
import { INDEXNOW_KEY } from '../site.config.mjs';

// IndexNow key file at the site root: the file name and its content are the key.
export function getStaticPaths() {
  return [{ params: { indexnow: INDEXNOW_KEY } }];
}

export const GET: APIRoute = () => new Response(INDEXNOW_KEY, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
