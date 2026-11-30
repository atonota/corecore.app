// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SITE_URL, SITE_BASE } from './src/site.config.mjs';

// GitHub Pages project site. SITE_URL and SITE_BASE can be set at build time
// (for example SITE_BASE=/ when the site moves to its own domain).
export default defineConfig({
  site: SITE_URL,
  base: SITE_BASE,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
  devToolbar: { enabled: false },
});
