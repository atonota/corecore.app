// @ts-check
import { defineConfig } from 'astro/config';
import { SITE_URL, SITE_BASE } from './src/site.config.mjs';

// GitHub Pages project site. SITE_URL and SITE_BASE can be set at build time
// (for example SITE_BASE=/ when the site moves to its own domain).
// Addresses have no trailing slash: /de/produkte is served from de/produkte.html.
// The machine sitemap is generated from the content model (src/pages/sitemap.xml.ts).
export default defineConfig({
  site: SITE_URL,
  base: SITE_BASE,
  trailingSlash: 'never',
  build: { format: 'file' },
  outDir: process.env.PSEUDO_LOCALE === '1' ? './dist-pseudo' : './dist',
  devToolbar: { enabled: false },
});
