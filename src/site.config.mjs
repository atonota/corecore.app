// Single source for brand names, site addresses, repository links and company settings.
// Pages, components and content placeholders read these values; do not hard-code them elsewhere.

/** Product name, shown in text and in the wordmark. */
export const PRODUCT_NAME = 'corecore';
/** The wordmark splits the product name into two parts; the second part takes the accent colour. */
export const WORDMARK = ['core', 'core'];
/** Name of the identity product that provides sign-in. */
export const IDENTITY_NAME = 'idp pass';
/** The company behind the products (investor relations, company and news pages). */
export const INVESTOR_NAME = 'AtonotA';
export const INVESTOR_URL = 'https://atonota.com';
/** First application. */
export const FIRST_APP_NAME = 'HRMS TR';

/** Deployment origin and base path: the site lives at the root of its own domain. Override with SITE_URL and SITE_BASE at build time. */
export const SITE_URL = process.env.SITE_URL || 'https://corecore.app';
export const SITE_BASE = normaliseBase(process.env.SITE_BASE || '/');

/**
 * Search engine switch (owner's order, 25 December 2026: the site is open to search engines). While it is true,
 * normal pages say `index, follow` with full snippets and large image previews; system pages say `noindex, follow`.
 * Set it to false to close the whole site again: every page then says `noindex, nofollow`.
 * (The SEARCH_INDEXING environment variable overrides it; the test-only long-text build sets it explicitly.)
 */
export const SEARCH_INDEXING = process.env.SEARCH_INDEXING ? process.env.SEARCH_INDEXING === 'true' : true;

/**
 * IndexNow (Bing, Yandex and others): the key is public by design and served as /<key>.txt.
 * After each deploy the workflow sends the sitemap addresses, but only while SEARCH_INDEXING is true.
 */
export const INDEXNOW_KEY = '5d74b98d26f7c2fae42395a81fb26d68';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

/**
 * Google Tag Manager container of this site (owner's decision, 26 December 2026). The container loads
 * Google Analytics 4, Yandex Metrica and Microsoft Clarity. The banner script (src/lib/measurement.ts)
 * loads it only after the visitor allows "Analytics" or "Marketing". The ID is public by design.
 */
export const GTM_ID = 'GTM-P7XJ6GKZ';
/**
 * Address of the Google Tag Manager script. astro.config.mjs hands it to the loader as __GTM_SCRIPT_URL__,
 * so it ends up only in the loader's own JavaScript file and never in the HTML of a page.
 */
export const GTM_SCRIPT_URL = 'https://www.googletagmanager.com/gtm.js';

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
/** Names of the three public code repositories (repository names on the code host). */
export const BACKEND_REPO_NAME = 'corecore';
export const PANEL_REPO_NAME = 'corecore-web';
export const IDENTITY_REPO_NAME = 'idpass';
/**
 * The public repositories of the home page "source code" section, in its order. The home page JSON-LD
 * (SoftwareSourceCode) reads the same list. `licenses` lists every licence that applies to a part of the code,
 * as SPDX ids: checked on 26 December 2026 in each repository (LICENSE files and the package metadata of the
 * hosting control panel extension, which is AGPL-3.0-only).
 */
export const REPOSITORIES = [
  { name: BACKEND_REPO_NAME, url: BACKEND_REPO_URL, licenses: ['MIT', 'AGPL-3.0-only'] },
  { name: PANEL_REPO_NAME, url: PANEL_REPO_URL, licenses: ['MIT'] },
  { name: IDENTITY_REPO_NAME, url: IDENTITY_REPO_URL, licenses: ['MIT'] },
];
/** SPDX licence pages: stable, machine-readable licence addresses. */
export const LICENSE_URLS = {
  MIT: 'https://spdx.org/licenses/MIT.html',
  'AGPL-3.0-only': 'https://spdx.org/licenses/AGPL-3.0-only.html',
};
/** Private vulnerability reporting on GitHub (enabled on both repositories, 1 December 2026). */
export const SECURITY_REPORT_URL = `${BACKEND_REPO_URL}/security/advisories/new`;
export const IDENTITY_SECURITY_REPORT_URL = `${IDENTITY_REPO_URL}/security/advisories/new`;
export const GITHUB_PRIVACY_URL =
  'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement';
export const WCAG_URL = 'https://www.w3.org/TR/WCAG22/';

/** Vocabularies for machine-readable page data (JSON-LD and Dublin Core). */
export const SCHEMA_ORG_CONTEXT = 'https://schema.org';
export const DC_ELEMENTS_URL = 'http://purl.org/dc/elements/1.1/';
export const DC_TERMS_URL = 'http://purl.org/dc/terms/';
export const SITEMAP_IMAGE_NS = 'http://www.google.com/schemas/sitemap-image/1.1';
export const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
export const XHTML_NS = 'http://www.w3.org/1999/xhtml';
export const ATOM_NS = 'http://www.w3.org/2005/Atom';

/**
 * Company settings: the real company data the owner gave on 26 December 2026 (it matches the company record in the
 * legal preparation file). The footer and the legal pages show a field only when it has a value, so an empty field
 * never shows a placeholder. Fields still empty because the owner has not supplied them yet: `mersis_number`,
 * `trade_register_number`, `representatives` and `content_responsible`. `npm run demo:report` lists every empty field.
 */
export const COMPANY = {
  demo: false,
  legal_company_name: 'AtonotA Arge Teknolojileri A.Ş.',
  registered_address:
    'Woop Point Hazır Ofis Hizmetleri A.Ş. Deposite Şubesi, İkitelli OSB Mah., Giyim Sanatkarları 1A Blok Sk., Giyim Sanatkarları Tic. Merkezi 1A Blok No:1 A-Blok 1B023, 34490 Başakşehir, İstanbul, Türkiye',
  tax_office: 'Halkalı Vergi Dairesi',
  tax_number: '5050332467',
  mersis_number: '',
  trade_register_number: '',
  representatives: '',
  content_responsible: '',
};

/** Real social profiles of the company, shown in the footer and named as sameAs in the page data. */
export const SOCIAL_LINKS = [
  { platform: 'LinkedIn', url: 'https://www.linkedin.com/company/atonota/' },
  { platform: 'YouTube', url: 'https://www.youtube.com/@atonota' },
];

/**
 * Contact channels. While `form_endpoint` is empty no page shows a form: the e-mail address stands in its place
 * (owner's decision, 27 December 2026). With an endpoint the real forms come back (src/components/Form.astro).
 * `npm run test:form` sets FORM_ENDPOINT to test the forms. The owner has not given a telephone number yet, so it
 * stays empty and no page shows a line for it. `npm run demo:report` lists the empty fields.
 */
export const CONTACT_CHANNELS = {
  demo: false,
  form_endpoint: process.env.FORM_ENDPOINT || '',
  email: 'support@corecore.app',
  phone: '',
};

/** External service status page. Linked from the trust centre only when set. */
export const STATUS_PAGE_URL = '';

/** Names that content records may use as {{PLACEHOLDER}}. The COMPANY_* values feed the legal pages from COMPANY. */
export const NAMES = {
  PRODUCT_NAME,
  IDENTITY_NAME,
  FIRST_APP_NAME,
  GITHUB_ORG_NAME,
  INVESTOR_NAME,
  DEV_DOMAIN,
  BACKEND_REPO_NAME,
  PANEL_REPO_NAME,
  IDENTITY_REPO_NAME,
  COMPANY_NAME: COMPANY.legal_company_name,
  COMPANY_ADDRESS: COMPANY.registered_address,
  COMPANY_TAX_OFFICE: COMPANY.tax_office,
  COMPANY_TAX_NUMBER: COMPANY.tax_number,
  CONTACT_EMAIL: CONTACT_CHANNELS.email,
};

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
  GITHUB_PRIVACY_URL,
  WCAG_URL,
  INVESTOR_URL,
};

/** Ensure the base path starts and ends with a slash. */
function normaliseBase(value) {
  const trimmed = value.replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

// The keys of src/product-status.json. That file is the same in every site of the company, so it keeps its own ids.
export const STATUS_IDS = { product: 'corecore', identity: 'idp-pass' };
