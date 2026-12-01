// Single source for brand names, site addresses, repository links and company settings.
// Pages, components and content placeholders read these values; do not hard-code them elsewhere.

/** Product name, shown in text and in the wordmark. */
export const PRODUCT_NAME = 'corecore';
/** The wordmark splits the product name into two parts; the second part takes the accent colour. */
export const WORDMARK = ['core', 'core'];
/** Name of the identity product that provides sign-in. */
export const IDENTITY_NAME = 'idp pass';
/** The holding that invested in the product (investor relations, company and news pages). */
export const INVESTOR_NAME = 'AtonotA';
export const INVESTOR_URL = 'https://atonota.com';
/** First application. */
export const FIRST_APP_NAME = 'HRMS TR';

/** Deployment origin and base path: the site lives at the root of its own domain. Override with SITE_URL and SITE_BASE at build time. */
export const SITE_URL = process.env.SITE_URL || 'https://corecore.app';
export const SITE_BASE = normaliseBase(process.env.SITE_BASE || '/');

/**
 * Search engine switch. While it is false, every page carries `noindex, nofollow` for robots and googlebot;
 * robots.txt still allows crawling so crawlers can read that. Set it to true when the owner opens the site
 * to search engines. (The SEARCH_INDEXING environment variable overrides it; the test-only long-text build uses it.)
 */
export const SEARCH_INDEXING = process.env.SEARCH_INDEXING ? process.env.SEARCH_INDEXING === 'true' : false;

/**
 * IndexNow (Bing, Yandex and others): the key is public by design and served as /<key>.txt.
 * After each deploy the workflow sends the sitemap addresses, but only while SEARCH_INDEXING is true.
 */
export const INDEXNOW_KEY = '5d74b98d26f7c2fae42395a81fb26d68';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

/** Public addresses of the sister sites. */
export const DEV_SITE_URL = 'https://corecore.dev/';
export const IDENTITY_SITE_URL = 'https://idpass.dev/';
/** Domains of the two corecore sites. */
export const APP_DOMAIN = 'corecore.app';
export const DEV_DOMAIN = 'corecore.dev';

/** Source code and project records. */
export const GITHUB_ORG_NAME = 'atonota';
export const GITHUB_ORG_URL = `https://github.com/${GITHUB_ORG_NAME}`;
export const SITE_REPO_URL = 'https://github.com/atonota/corecore.app';
export const SITE_ISSUES_URL = `${SITE_REPO_URL}/issues`;
export const BACKEND_REPO_URL = 'https://github.com/atonota/corecore';
export const PANEL_REPO_URL = 'https://github.com/atonota/corecore-web';
export const IDENTITY_REPO_URL = 'https://github.com/atonota/idpass';
/** Private vulnerability reporting on GitHub (enabled on both repositories, 1 December 2026). */
export const SECURITY_REPORT_URL = `${BACKEND_REPO_URL}/security/advisories/new`;
export const IDENTITY_SECURITY_REPORT_URL = `${IDENTITY_REPO_URL}/security/advisories/new`;
export const GUIDELINE_URL = 'https://karacaismail.github.io/frappesetup/';
export const ROADMAP_URL = `${GUIDELINE_URL}yol-haritasi/`;
export const REQUIREMENTS_URL = `${GUIDELINE_URL}gereksinimler/`;
export const GITHUB_PRIVACY_URL =
  'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement';
export const WCAG_URL = 'https://www.w3.org/TR/WCAG22/';
/** Privacy notices of the services named in the cookie policy (the site loads none of them). */
export const YANDEX_PRIVACY_URL = 'https://yandex.com/legal/confidential/';
export const GOOGLE_PRIVACY_URL = 'https://policies.google.com/privacy';
export const META_PRIVACY_URL = 'https://www.facebook.com/privacy/policy/';
export const CRITEO_PRIVACY_URL = 'https://www.criteo.com/privacy/';
export const ADROLL_PRIVACY_URL = 'https://www.adroll.com/about/privacy';
export const TABOOLA_PRIVACY_URL = 'https://www.taboola.com/policies/privacy-policy';

/** Vocabularies for machine-readable page data (JSON-LD and Dublin Core). */
export const SCHEMA_ORG_CONTEXT = 'https://schema.org';
export const DC_ELEMENTS_URL = 'http://purl.org/dc/elements/1.1/';
export const DC_TERMS_URL = 'http://purl.org/dc/terms/';
export const SITEMAP_IMAGE_NS = 'http://www.google.com/schemas/sitemap-image/1.1';
export const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
export const XHTML_NS = 'http://www.w3.org/1999/xhtml';

/**
 * Company settings. The footer and the legal pages show a field only when it has a value.
 * Today they hold German placeholder ("Muster") values marked as demo; `npm run demo:report`
 * lists them until the owner replaces them with verified data and removes the demo flag.
 */
export const COMPANY = {
  demo: true,
  legal_company_name: 'Musterfirma GmbH',
  registered_address: 'Musterstraße 1, 12345 Musterstadt',
};

/** Real social profiles, for example { platform: 'LinkedIn', url: 'https://…' }. Empty today. */
export const SOCIAL_LINKS = [];

/**
 * Contact channels. While `form_endpoint` is empty the forms run in demo mode:
 * their controls have no names, nothing is sent, and submitting opens the thank-you page.
 */
export const CONTACT_CHANNELS = {
  demo: true,
  form_endpoint: '',
  email: 'info@example.com',
  phone: '+49 30 1234567',
};

/** External service status page. Linked from the trust centre only when set. */
export const STATUS_PAGE_URL = '';

/** Names that content records may use as {{PLACEHOLDER}}. */
export const NAMES = { PRODUCT_NAME, IDENTITY_NAME, FIRST_APP_NAME, GITHUB_ORG_NAME, INVESTOR_NAME };

/** Addresses that content records may use as {{PLACEHOLDER}} in links. */
export const URLS = {
  DEV_SITE_URL,
  IDENTITY_SITE_URL,
  GITHUB_ORG_URL,
  SITE_REPO_URL,
  SITE_ISSUES_URL,
  BACKEND_REPO_URL,
  PANEL_REPO_URL,
  IDENTITY_REPO_URL,
  SECURITY_REPORT_URL,
  IDENTITY_SECURITY_REPORT_URL,
  GUIDELINE_URL,
  ROADMAP_URL,
  REQUIREMENTS_URL,
  GITHUB_PRIVACY_URL,
  WCAG_URL,
  INVESTOR_URL,
  YANDEX_PRIVACY_URL,
  GOOGLE_PRIVACY_URL,
  META_PRIVACY_URL,
  CRITEO_PRIVACY_URL,
  ADROLL_PRIVACY_URL,
  TABOOLA_PRIVACY_URL,
};

/** Ensure the base path starts and ends with a slash. */
function normaliseBase(value) {
  const trimmed = value.replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}
