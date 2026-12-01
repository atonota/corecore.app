// Robots meta content for a page: the search switch in src/site.config.mjs wins over the page's own setting.
/**
 * @param {{ indexing: boolean, noindex?: boolean }} options
 * @returns {string | null} content for <meta name="robots"> and <meta name="googlebot">, or null for none
 */
export function robotsContent({ indexing, noindex = false }) {
  if (!indexing) return 'noindex, nofollow';
  if (noindex) return 'noindex';
  return null;
}
