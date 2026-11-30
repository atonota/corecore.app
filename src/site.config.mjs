// Single source for brand names, site addresses and repository links.
// Pages and components read these values; do not hard-code them elsewhere.

/** Product name, shown in text and in the wordmark. */
export const PRODUCT_NAME = 'corecore';
/** The wordmark splits the product name into two parts; the second part takes the accent colour. */
export const WORDMARK = ['core', 'core'];
/** Name of the identity product that provides sign-in. */
export const IDENTITY_NAME = 'idp pass';
/** First application. */
export const FIRST_APP_NAME = 'HRMS TR';

/** Deployment origin and base path. Override with SITE_URL and SITE_BASE at build time. */
export const SITE_URL = process.env.SITE_URL || 'https://atonota.github.io';
export const SITE_BASE = normaliseBase(process.env.SITE_BASE || '/corecore.app/');

/** Public addresses of the two sites. */
export const APP_SITE_URL = 'https://atonota.github.io/corecore.app/';
export const DEV_SITE_URL = 'https://atonota.github.io/corecore.dev/';
/** Planned domains (not live yet). */
export const APP_DOMAIN = 'corecore.app';
export const DEV_DOMAIN = 'corecore.dev';

/** Source code and project records. */
export const GITHUB_ORG_NAME = 'atonota';
export const GITHUB_ORG_URL = `https://github.com/${GITHUB_ORG_NAME}`;
export const SITE_REPO_URL = 'https://github.com/atonota/corecore.app';
export const BACKEND_REPO_URL = 'https://github.com/atonota/corecore';
export const IDENTITY_REPO_URL = 'https://github.com/atonota/idpass';
export const GUIDELINE_URL = 'https://karacaismail.github.io/frappesetup/';
export const ROADMAP_URL = `${GUIDELINE_URL}yol-haritasi/`;
export const REQUIREMENTS_URL = `${GUIDELINE_URL}gereksinimler/`;
export const GITHUB_PRIVACY_URL =
  'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement';

/** Ensure the base path starts and ends with a slash. */
function normaliseBase(value) {
  const trimmed = value.replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}
