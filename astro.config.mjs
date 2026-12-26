// @ts-check
import { defineConfig } from 'astro/config';
import { readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, SITE_BASE } from './src/site.config.mjs';
import machineFiles from './src/integrations/machine-files.ts';

/**
 * GitHub Pages may answer /de with de.html or redirect to /de/ when a de/ folder also exists.
 * To work either way, every page X.html whose folder X/ exists gets an identical X/index.html
 * (same canonical without a trailing slash). The copies are not listed in sitemap.xml.
 */
function folderIndexCopies() {
  return {
    name: 'folder-index-copies',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let count = 0;
        const walk = (folder) => {
          for (const name of readdirSync(folder)) {
            const full = join(folder, name);
            if (statSync(full).isDirectory()) {
              walk(full);
              continue;
            }
            if (!name.endsWith('.html') || name === 'index.html') continue;
            const twin = full.slice(0, -'.html'.length);
            if (existsSync(twin) && statSync(twin).isDirectory()) {
              copyFileSync(full, join(twin, 'index.html'));
              count++;
            }
          }
        };
        walk(root);
        logger.info(`${count} folder index copies written`);
      },
    },
  };
}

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
  integrations: [folderIndexCopies(), machineFiles()],
  // Asset names use "-" before the hash so no file name can contain ".." (some proxies and CDNs reject it).
  vite: {
    resolve: {
      alias: {
        // Cyrillic font files for the Russian version (src/styles/fonts.css); Vite fingerprints them.
        '@font-onest': fileURLToPath(new URL('./node_modules/@fontsource-variable/onest/files', import.meta.url)),
      },
    },
    build: {
      rollupOptions: {
        output: {
          assetFileNames: '_astro/[name]-[hash][extname]',
          chunkFileNames: '_astro/[name]-[hash].js',
          entryFileNames: '_astro/[name]-[hash].js',
        },
      },
    },
  },
});
