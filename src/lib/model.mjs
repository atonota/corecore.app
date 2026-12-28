// Site model: turns the page registry and the content records into the list of published routes.
// Pure JavaScript with no Astro imports, so the site and the tests compute the same routes.
import { assertPrivacyFitsForm, contactState } from './mail.mjs';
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

/** Content links in Markdown text: [label](target). */
const LINK = /\[[^\]]*\]\(([^)\s]+)\)/g;
const targetKey = (target) => target.split('#')[0].split('?')[0];

/**
 * Sample content stays out of production builds (owner's decision, 26 December 2026: the site carries only
 * real data, and search engines and AI crawlers read everything that is published). Nothing is deleted:
 * the records stay in src/content as the template for real content, and the dev server still shows them.
 * - A record marked demo (the whole record is invented) is treated as a draft in every language,
 *   so it gets no page, no sitemap entry, no llms.txt line, no feed item, no card and no menu link.
 * - A section marked demo is left out. A form section stays: it is marked demo only because no form
 *   address is set, and the page shows the e-mail address in its place (src/lib/mail.mjs).
 * - Links to a hidden record are removed: a link object goes, and in running text the whole sentence
 *   with the link goes, because a sentence that sends the reader to a missing page is no longer true.
 *   A band or call-to-action section that only pointed to a hidden page goes as well.
 * @param {Record<string, any[]>} collections
 */
export function withoutDemo(collections) {
  const hidden = new Set();
  for (const p of collections.pages || []) if (p.demo) hidden.add(`page:${p.id}`);
  for (const collection of DETAIL_COLLECTIONS) {
    for (const r of collections[collection] || []) if (r.demo) hidden.add(`${detailType(collection, r)}:${r.id}`);
  }
  const isHidden = (target) => hidden.has(targetKey(target));
  const cleanText = (text) =>
    text
      .split('\n')
      .flatMap((line) => {
        if (![...line.matchAll(LINK)].some((m) => isHidden(m[1]))) return [line];
        const [, lead, rest] = /^(\s*(?:[-*]|\d+\.)\s+|\s*)(.*)$/.exec(line);
        const kept = rest.split(/(?<=[.!?])\s+/).filter((sentence) => ![...sentence.matchAll(LINK)].some((m) => isHidden(m[1])));
        return kept.length ? [`${lead}${kept.join(' ')}`] : [];
      })
      .join('\n');
  const clean = (value) => {
    if (typeof value === 'string') return cleanText(value);
    if (Array.isArray(value)) return value.map(clean);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v)]));
    return value;
  };
  const cleanLink = (link) => (link?.to && isHidden(link.to) ? undefined : link);
  const cleanSection = (section) => {
    if (section.demo && section.layout !== 'form') return null;
    const out = clean(section);
    if (section.links) {
      out.links = section.links.filter(cleanLink);
      if (!out.links.length && ['band', 'cta'].includes(section.layout) && !section.items?.length) return null;
    }
    if (section.items) out.items = out.items.map((item) => (item.link && !cleanLink(item.link) ? { ...item, link: undefined } : item));
    return out;
  };
  const cleanTranslation = (tr) => {
    const out = clean({ ...tr, sections: undefined });
    if (tr.sections) out.sections = tr.sections.map(cleanSection).filter(Boolean);
    return out;
  };
  const cleanRecord = (record) => ({
    ...record,
    translations: Object.fromEntries(
      Object.entries(record.translations || {}).map(([locale, tr]) => [locale, record.demo ? { ...tr, status: 'draft' } : cleanTranslation(tr)]),
    ),
  });
  return Object.fromEntries(Object.entries(collections).map(([name, records]) => [name, (records || []).map(cleanRecord)]));
}

/** Every record with the texts of the current contact state: e-mail address or form (src/lib/mail.mjs). */
const withContactState = (collections) =>
  Object.fromEntries(
    Object.entries(collections).map(([name, records]) => [
      name,
      (records || []).map((r) => (r.translations ? { ...r, translations: Object.fromEntries(Object.entries(r.translations).map(([locale, tr]) => [locale, tr && contactState(tr)])) } : r)),
    ]),
  );

/**
 * Build the model.
 * @param {Record<string, any[]>} collections record data by collection name (pages, products, features, services, solutions, stories, resources, jobs)
 * @param {{ demo?: boolean }} [options] demo: true keeps sample content (dev server only); production builds and tests leave it out
 */
export function buildModel(input, { demo = false } = {}) {
  const collections = withContactState(demo ? input : withoutDemo(input));
  assertPrivacyFitsForm(collections.pages || []);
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
        // Sample content (demo: true) reaches only the dev server, and there it is never indexed.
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
