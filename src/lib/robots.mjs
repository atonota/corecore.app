// Robots meta content for a page: the search switch in src/site.config.mjs wins over the page's own setting.
// Findability framework (SEO-CERCEVESI.md): indexable pages allow full snippets and large image previews,
// system pages (thank-you, forwarding, 404, root redirect) stay out of the index but let crawlers follow links.
export const ROBOTS_INDEX = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
export const ROBOTS_SYSTEM = 'noindex, follow';
export const ROBOTS_CLOSED = 'noindex, nofollow';

/**
 * @param {{ indexing: boolean, noindex?: boolean }} options
 * @returns {string} content for <meta name="robots"> and <meta name="googlebot">
 */
export function robotsContent({ indexing, noindex = false }) {
  if (!indexing) return ROBOTS_CLOSED;
  if (noindex) return ROBOTS_SYSTEM;
  return ROBOTS_INDEX;
}
