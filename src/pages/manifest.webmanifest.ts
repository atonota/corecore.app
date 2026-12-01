import type { APIRoute } from 'astro';
import { PRODUCT_NAME, SITE_BASE } from '../site.config.mjs';
import { BRAND_COLORS } from '../data/brand-colors.mjs';
import { DEFAULT_LOCALE } from '../data/registry.mjs';
import { t } from '../i18n/index.mjs';
import { getModel, href } from '../lib/site';

// Web app manifest: name, start page, colours and icons. The site is a set of pages, so it opens in the browser.
export const GET: APIRoute = async () => {
  const model = await getModel();
  const manifest = {
    name: PRODUCT_NAME,
    short_name: PRODUCT_NAME,
    description: t(DEFAULT_LOCALE, 'meta.manifest_description'),
    lang: DEFAULT_LOCALE,
    dir: 'ltr',
    start_url: href(model.get('page:home', DEFAULT_LOCALE)!),
    scope: SITE_BASE,
    display: 'browser',
    background_color: BRAND_COLORS.light.bg,
    theme_color: BRAND_COLORS.light.bg,
    icons: [
      { src: `${SITE_BASE}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${SITE_BASE}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${SITE_BASE}icons/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: `${SITE_BASE}favicon.svg`, sizes: 'any', type: 'image/svg+xml' },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' } });
};
