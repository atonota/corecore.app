// Site model: turns the page registry and the content records into the list of published routes.
// Pure JavaScript with no Astro imports, so the site and the tests compute the same routes.
import { PAGES, DETAILS, LOCALES, LOCALE_CODES, DEFAULT_LOCALE } from '../data/registry.mjs';

/** Listing pages that must not be published without at least one published child. */
const LISTINGS = { products: 'product', platform: 'feature', services: 'service', solutions: 'solution', customers: 'customer_story', resources: 'resource', news: 'news_item', careers: 'job' };

/** Listings that may have no entries; their list section must then carry an "empty" text. */
const EMPTY_ALLOWED = new Set(['careers']);
const LIST_LAYOUT = { job: 'jobs' };

/** Detail type of a record (resources split into news items and other resources). */
function detailType(collection, record) {
  if (collection === 'resources') return record.kind === 'news' ? 'news_item' : 'resource';
  return Object.keys(DETAILS).find((t) => DETAILS[t].collection === collection);
}

export function prefixOf(locale) {
  const found = LOCALES.find((l) => l.code === locale);
  if (!found) throw new Error(`Unknown locale ${locale}`);
  return found.prefix;
}

/** Content collections with detail pages, in the order their routes are built. */
export const DETAIL_COLLECTIONS = ['products', 'features', 'services', 'solutions', 'stories', 'resources', 'jobs'];

/**
 * Build the model.
 * @param {Record<string, any[]>} collections record data by collection name (pages, products, features, services, solutions, stories, resources, jobs)
 */
export function buildModel(collections) {
  const routes = [];
  const byKey = new Map();
  const records = new Map();
  const add = (route) => {
    if (!byKey.has(route.key)) byKey.set(route.key, new Map());
    byKey.get(route.key).set(route.locale, route);
    routes.push(route);
  };

  // Registry pages.
  const pageRecords = new Map((collections.pages || []).map((p) => [p.id, p]));
  for (const [id, page] of Object.entries(PAGES)) {
    const record = pageRecords.get(id);
    if (!record) throw new Error(`Page record missing for registry id "${id}"`);
    records.set(`page:${id}`, record);
    for (const locale of LOCALE_CODES) {
      const tr = record.translations?.[locale];
      if (!tr) throw new Error(`Page "${id}" has no ${locale} translation`);
      if (tr.status !== 'published') continue;
      add({
        key: `page:${id}`,
        id,
        type: 'page',
        locale,
        url: `${prefixOf(locale)}${page.paths[locale]}`,
        parentKey: page.parent ? `page:${page.parent}` : null,
        record,
        tr,
        system: !!page.system,
        // Sample content (demo: true) is published but never indexed (owner's order, 25 December
        // 2026): search engines and AI answers see only real content.
        noindex: !!page.system || !!record.demo,
      });
    }
  }
  for (const id of pageRecords.keys()) if (!PAGES[id]) throw new Error(`Page record "${id}" is not in the registry`);

  // Detail records.
  for (const collection of DETAIL_COLLECTIONS) {
    for (const record of collections[collection] || []) {
      const type = detailType(collection, record);
      const template = DETAILS[type];
      const key = `${type}:${record.id}`;
      if (records.has(key)) throw new Error(`Duplicate record id ${key}`);
      records.set(key, record);
      for (const locale of LOCALE_CODES) {
        const tr = record.translations?.[locale];
        if (!tr) throw new Error(`${key} has no ${locale} translation`);
        if (tr.status !== 'published') continue;
        add({
          key,
          id: record.id,
          type,
          locale,
          url: `${prefixOf(locale)}${template.paths[locale].replace('{slug}', tr.slug)}`,
          parentKey: `page:${template.parent}`,
          record,
          tr,
          noindex: !!record.demo,
        });
      }
    }
  }

  const get = (key, locale) => byKey.get(key)?.get(locale);

  // Validation: unique addresses, published parents, no empty listings, known relation ids.
  const seen = new Set();
  for (const r of routes) {
    if (seen.has(r.url)) throw new Error(`Duplicate address ${r.url}`);
    seen.add(r.url);
    if (r.parentKey && !get(r.parentKey, r.locale)) throw new Error(`${r.key} (${r.locale}) is published but its parent ${r.parentKey} is not`);
  }
  for (const [listing, type] of Object.entries(LISTINGS)) {
    for (const locale of LOCALE_CODES) {
      if (!get(`page:${listing}`, locale)) continue;
      const count = routes.filter((r) => r.type === type && r.locale === locale).length;
      if (count > 0) continue;
      // A listing may be empty only when its list section says so in words (careers with no open role,
      // owner's decision of 26 December 2026). Every other empty listing stops the build.
      const sections = get(`page:${listing}`, locale).tr.sections || [];
      const saysEmpty = EMPTY_ALLOWED.has(listing) && sections.some((s) => s.layout === LIST_LAYOUT[type] && s.empty);
      if (!saysEmpty) throw new Error(`Listing "${listing}" (${locale}) is published but has no published entries`);
    }
  }
  const relationFields = { product_ids: 'product', service_ids: 'service', solution_ids: 'solution', related: 'feature' };
  for (const [key, record] of records) {
    for (const [field, type] of Object.entries(relationFields)) {
      for (const id of record[field] || []) {
        if (!records.has(`${type}:${id}`)) throw new Error(`${key}.${field} refers to unknown ${type} "${id}"`);
      }
    }
  }

  /** Published routes of one detail type in one locale, in record order then title order. */
  const children = (type, locale) => {
    const collator = new Intl.Collator(locale);
    return routes
      .filter((r) => r.type === type && r.locale === locale)
      .sort((a, b) => (a.record.order ?? 999) - (b.record.order ?? 999) || collator.compare(a.tr.title, b.tr.title));
  };

  /** Related published routes in the same locale, computed from relation ids in both directions. */
  const related = (route) => {
    const { locale, record, type } = route;
    const pick = (t, ids) => (ids || []).map((id) => get(`${t}:${id}`, locale)).filter(Boolean);
    const reverse = (t, field) => children(t, locale).filter((r) => (r.record[field] || []).includes(record.id));
    const out = { products: [], features: [], services: [], solutions: [], stories: [], resources: [] };
    if (type === 'product') {
      out.features = reverse('feature', 'product_ids');
      out.services = reverse('service', 'product_ids');
      out.solutions = reverse('solution', 'product_ids');
      out.stories = reverse('customer_story', 'product_ids');
      out.resources = reverse('resource', 'product_ids');
    } else if (type === 'feature') {
      out.products = pick('product', record.product_ids);
      out.features = pick('feature', record.related);
    } else if (type === 'service') {
      out.products = pick('product', record.product_ids);
      out.solutions = reverse('solution', 'service_ids');
      out.stories = reverse('customer_story', 'service_ids');
      out.resources = reverse('resource', 'service_ids');
    } else if (type === 'solution') {
      out.products = pick('product', record.product_ids);
      out.services = pick('service', record.service_ids);
      out.stories = reverse('customer_story', 'solution_ids');
      out.resources = reverse('resource', 'solution_ids');
    } else if (type === 'customer_story' || type === 'resource' || type === 'news_item') {
      out.products = pick('product', record.product_ids);
      out.services = pick('service', record.service_ids);
      out.solutions = pick('solution', record.solution_ids);
    }
    return out;
  };

  /** Breadcrumb chain from the locale home to the route (inclusive). */
  const trail = (route) => {
    const chain = [route];
    let current = route;
    while (current.parentKey) {
      current = get(current.parentKey, current.locale);
      chain.unshift(current);
    }
    return chain;
  };

  /** One entry per locale in the owner's order: the published route or null. */
  const alternates = (key) => LOCALE_CODES.map((locale) => ({ locale, route: get(key, locale) || null }));

  return {
    routes,
    get,
    children,
    related,
    trail,
    alternates,
    record: (key) => records.get(key),
    defaultLocale: DEFAULT_LOCALE,
  };
}

/** Base-relative href ("/de/produkte" at the domain root) for a route url ("de/produkte"). */
export function hrefOf(base, url, query) {
  const q = query && Object.keys(query).length ? `?${new URLSearchParams(query).toString()}` : '';
  return `${base}${url}${q}`;
}

/** Absolute address for a route url. */
export function absoluteOf(site, base, url) {
  return new URL(`${base}${url}`, site).href;
}
