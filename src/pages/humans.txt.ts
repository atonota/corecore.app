import type { APIRoute } from 'astro';
import { PRODUCT_NAME, SITE_REPO_URL, GITHUB_ORG_URL, SITE_URL, SITE_BASE } from '../site.config.mjs';

// humans.txt: who builds the site, with what, and where the photo credits are.
export const GET: APIRoute = () => {
  const lines = [
    '/* TEAM */',
    `  Project: ${PRODUCT_NAME}`,
    `  Organisation: ${GITHUB_ORG_URL}`,
    `  Site source: ${SITE_REPO_URL}`,
    '',
    '/* THANKS */',
    '  Photographers on Unsplash: every photo, author and licence is listed in',
    `  ${SITE_REPO_URL}/blob/main/GORSEL-KAYNAKLARI.md`,
    '',
    '/* SITE */',
    `  Address: ${new URL(SITE_BASE, SITE_URL).href}`,
    '  Languages: German (de-DE), English (en-GB), Turkish (tr-TR)',
    '  Standards: HTML, CSS, WCAG 2.2 AA, schema.org JSON-LD, Dublin Core, Open Graph, llms.txt, robots.txt (RFC 9309), security.txt (RFC 9116), TDM Reservation Protocol',
    '  Components: Astro, sharp',
    '  Fonts: Outfit and JetBrains Mono (SIL Open Font License 1.1), self-hosted',
    '  Software: open source, MIT licence for the site code',
    '  Privacy: no cookies and no third-party requests before consent; analytics (Google Analytics, Yandex Metrica, Microsoft Clarity) through Google Tag Manager only after consent',
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
