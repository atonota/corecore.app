// Build-time machine files, written from the real build output (owner's decisions, 1 December 2026):
// - sitemap.xml and sitemap.txt: only pages that exist in dist, are complete HTML documents, carry a
//   self-referencing canonical and are not a redirect, 404 or thank-you page. Each entry has lastmod
//   (record date or Git date), hreflang alternates (xhtml:link) and the page photo (image:image).
//   A published registry page missing from dist fails the build.
// - .well-known/security.txt and .well-known/tdmrep.json (text and data mining, model training included, is allowed:
//   owner's decision, 26 December 2026).
import type { AstroIntegration } from 'astro';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildModel } from '../lib/model.mjs';
import { readContent } from '../../scripts/content-data.mjs';
import { routeDates } from '../lib/dates.mjs';
import { SITE_URL, SITE_BASE, SITEMAP_NS, XHTML_NS, SITEMAP_IMAGE_NS, SECURITY_REPORT_URL, IDENTITY_SECURITY_REPORT_URL } from '../site.config.mjs';

const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]?.replace(/&amp;/g, '&');
const linkTags = (html: string) => [...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]);
const metaContent = (html: string, property: string) => {
  const tag = [...html.matchAll(/<meta\b[^>]*>/g)].map((m) => m[0]).find((t) => attr(t, 'property') === property);
  return tag ? attr(tag, 'content') : undefined;
};

export interface SitemapEntry {
  loc: string;
  lastmod: string;
  alternates: { hreflang: string; href: string }[];
  image?: string;
}

/** Check one built page and read its sitemap data. Returns an error message when the page is unfit. */
export function readPage(html: string, expected: string): { entry?: Omit<SitemapEntry, 'lastmod'>; error?: string } {
  if (!/^<!doctype html>/i.test(html.trimStart()) || !/<\/html>\s*$/i.test(html)) return { error: 'not a complete HTML document' };
  if (/<meta\s+http-equiv="refresh"/i.test(html)) return { error: 'is a redirect page' };
  const links = linkTags(html);
  const canonical = links.filter((l) => attr(l, 'rel') === 'canonical').map((l) => attr(l, 'href'));
  if (canonical.length !== 1 || canonical[0] !== expected) return { error: `canonical ${JSON.stringify(canonical)} is not ${expected}` };
  const alternates = links
    .filter((l) => attr(l, 'rel') === 'alternate' && attr(l, 'hreflang'))
    .map((l) => ({ hreflang: attr(l, 'hreflang')!, href: attr(l, 'href')! }));
  const image = metaContent(html, 'og:image');
  return { entry: { loc: expected, alternates, image: image && !image.endsWith('/og-default.png') ? image : undefined } };
}

export function sitemapXml(entries: SitemapEntry[]) {
  const urls = entries.map((e) => {
    const alternates = e.alternates.map((a) => `<xhtml:link rel="alternate" hreflang="${escapeXml(a.hreflang)}" href="${escapeXml(a.href)}"/>`).join('');
    const image = e.image ? `<image:image><image:loc>${escapeXml(e.image)}</image:loc></image:image>` : '';
    return `  <url><loc>${escapeXml(e.loc)}</loc><lastmod>${e.lastmod}</lastmod>${alternates}${image}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="${SITEMAP_NS}" xmlns:xhtml="${XHTML_NS}" xmlns:image="${SITEMAP_IMAGE_NS}">\n${urls.join('\n')}\n</urlset>\n`;
}

export function securityTxt(site: string) {
  const expires = new Date(Date.UTC(new Date().getUTCFullYear() + 1, new Date().getUTCMonth(), 1)).toISOString();
  return [
    '# How to report a security vulnerability in the products this site describes.',
    '# Reports go privately to the project team through GitHub private vulnerability reporting.',
    `Contact: ${SECURITY_REPORT_URL}`,
    `Contact: ${IDENTITY_SECURITY_REPORT_URL}`,
    `Expires: ${expires}`,
    'Preferred-Languages: de, en, tr',
    `Canonical: ${new URL('.well-known/security.txt', site).href}`,
    '',
  ].join('\n');
}

/** W3C TDM Reservation Protocol: no text and data mining rights are reserved for any path (owner's decision, 26 December 2026). */
export const tdmRep = () => `${JSON.stringify([{ location: '/*', 'tdm-reservation': 0 }], null, 2)}\n`;

export default function machineFiles(): AstroIntegration {
  return {
    name: 'machine-files',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const site = new URL(SITE_BASE, SITE_URL).href;
        const model = buildModel(readContent().collections);
        const errors: string[] = [];
        const entries: SitemapEntry[] = [];
        for (const route of model.routes.filter((r: any) => !r.noindex)) {
          const file = join(root, `${route.url}.html`);
          const expected = new URL(route.url, site).href;
          if (!existsSync(file)) {
            errors.push(`${route.key} (${route.locale}): ${route.url}.html is missing from the build`);
            continue;
          }
          const { entry, error } = readPage(readFileSync(file, 'utf8'), expected);
          if (error) errors.push(`${route.url}.html ${error}`);
          else entries.push({ ...entry!, lastmod: routeDates(route).modified });
        }
        if (errors.length) throw new Error(`Sitemap check failed:\n- ${errors.join('\n- ')}`);
        writeFileSync(join(root, 'sitemap.xml'), sitemapXml(entries));
        writeFileSync(join(root, 'sitemap.txt'), `${entries.map((e) => e.loc).join('\n')}\n`);
        mkdirSync(join(root, '.well-known'), { recursive: true });
        writeFileSync(join(root, '.well-known', 'security.txt'), securityTxt(site));
        writeFileSync(join(root, '.well-known', 'tdmrep.json'), tdmRep());
        logger.info(`sitemap.xml and sitemap.txt: ${entries.length} pages; .well-known/security.txt and tdmrep.json written`);
      },
    },
  };
}
