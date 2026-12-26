// Build-time machine file the bulunabilirlik package does not write: .well-known/security.txt.
// sitemap.xml, sitemap.txt, robots.txt, ai.txt, llms.txt, llms-full.txt, the Markdown twins,
// .well-known/tdmrep.json and the IndexNow key file come from the package (bulunabilirlik.config.mjs).
import type { AstroIntegration } from 'astro';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, SITE_BASE, SECURITY_REPORT_URL, IDENTITY_SECURITY_REPORT_URL } from '../site.config.mjs';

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

export default function machineFiles(): AstroIntegration {
  return {
    name: 'machine-files',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const site = new URL(SITE_BASE, SITE_URL).href;
        mkdirSync(join(root, '.well-known'), { recursive: true });
        writeFileSync(join(root, '.well-known', 'security.txt'), securityTxt(site));
        logger.info('.well-known/security.txt written');
      },
    },
  };
}
