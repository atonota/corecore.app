// Machine-readable page data built from the same records as the visible page:
// the social image (Open Graph, X), schema.org JSON-LD and Dublin Core.
// No ratings, reviews or offers are emitted: testimonials and prices on this site are sample content.
import { getImage } from 'astro:assets';
import type { Route } from './site';
import { getModel, absolute } from './site';
import { photo } from './photos';
import { plain } from './text.mjs';
import { t } from '../i18n/index.mjs';
import { PRODUCT_NAME, SITE_URL, SITE_BASE, COMPANY, SOCIAL_LINKS, SCHEMA_ORG_CONTEXT } from '../site.config.mjs';
import { LOCALE_CODES } from '../data/registry.mjs';

type Locale = 'de-DE' | 'en-GB' | 'tr-TR';
export const siteAddress = (path = '') => new URL(`${SITE_BASE}${path}`, SITE_URL).href;
export const companyName = () => COMPANY.legal_company_name || PRODUCT_NAME;
/** Day of the build (YYYY-MM-DD), used where a page has no date of its own. */
export const BUILD_DATE = new Date().toISOString().slice(0, 10);

export interface SocialImage {
  url: string;
  width: number;
  height: number;
  alt: string;
  type: string;
}

/** 1200x630 social image: the page's own photo where it has one, otherwise the brand mark. */
export async function socialImage(route: Route | null, locale: string): Promise<SocialImage> {
  const id = (route?.record as { image?: string } | undefined)?.image;
  if (id) {
    const { data, source } = await photo(id);
    const image = await getImage({ src: source, width: 1200, height: 630, fit: 'cover', position: 'attention', format: 'jpg', quality: 80 });
    return { url: new URL(image.src, SITE_URL).href, width: 1200, height: 630, alt: data.alt[locale as Locale], type: 'image/jpeg' };
  }
  return { url: siteAddress('og-default.png'), width: 1200, height: 630, alt: t(locale, 'meta.og_default_alt', { product: PRODUCT_NAME }), type: 'image/png' };
}

export { contentDate, routeDates } from './dates.mjs';
import { routeDates } from './dates.mjs';

/** Pages that read as articles: they show a byline with dates and author. */
export const isArticle = (route: Route | null) => !!route && ['resource', 'news_item', 'customer_story'].includes(route.type);

const label = (r: Route) => (r.type === 'page' ? t(r.locale, `page.${r.id}`) : plain(r.tr.title));

/** schema.org graph for one page. */
export async function structuredData(route: Route, title: string, description: string, image: SocialImage) {
  const model = await getModel();
  const locale = route.locale;
  const url = absolute(route);
  const home = model.get('page:home', locale);
  const orgId = `${siteAddress()}#organization`;
  const siteId = `${siteAddress()}#website`;
  const pageId = `${url}#webpage`;
  const record = route.record as any;
  const tr = route.tr as any;
  const sections: any[] = tr.sections ?? [];
  const faq = sections.filter((s) => s.layout === 'faq').flatMap((s) => s.items ?? []);
  const { published, modified } = routeDates(route);
  const ownImage = !!record.image;

  const organization: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': orgId,
    name: companyName(),
    url: home ? absolute(home) : siteAddress(),
    logo: { '@type': 'ImageObject', url: siteAddress('icons/icon-512.png'), width: 512, height: 512 },
    brand: { '@type': 'Brand', name: PRODUCT_NAME },
  };
  if (COMPANY.registered_address) organization.address = COMPANY.registered_address;
  if (SOCIAL_LINKS.length) organization.sameAs = SOCIAL_LINKS.map((l: { url: string }) => l.url);

  const website = {
    '@type': 'WebSite',
    '@id': siteId,
    url: siteAddress(),
    name: PRODUCT_NAME,
    inLanguage: LOCALE_CODES,
    publisher: { '@id': orgId },
  };

  let pageType = 'WebPage';
  if (faq.length) pageType = 'FAQPage';
  else if (route.id === 'contact') pageType = 'ContactPage';
  else if (route.id === 'company') pageType = 'AboutPage';
  const webpage: Record<string, unknown> = {
    '@type': pageType,
    '@id': pageId,
    url,
    name: title,
    description,
    inLanguage: locale,
    isPartOf: { '@id': siteId },
    breadcrumb: { '@id': `${url}#breadcrumb` },
    primaryImageOfPage: { '@type': 'ImageObject', url: image.url, width: image.width, height: image.height },
  };
  if (faq.length) {
    webpage.mainEntity = faq.map((item) => ({
      '@type': 'Question',
      name: plain(item.title),
      acceptedAnswer: { '@type': 'Answer', text: plain(item.text) },
    }));
  }
  webpage.datePublished = published;
  webpage.dateModified = modified;

  const breadcrumb = {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: model.trail(route).map((r: Route, i: number) => ({ '@type': 'ListItem', position: i + 1, name: label(r), item: absolute(r) })),
  };

  const graph: Record<string, unknown>[] = [organization, website, webpage, breadcrumb];
  const name = plain(tr.title);
  const summary = plain(tr.summary);
  const pictured = ownImage ? { image: image.url } : {};
  if (route.type === 'product') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${url}#product`,
      name,
      description: summary,
      url,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      publisher: { '@id': orgId },
      mainEntityOfPage: { '@id': pageId },
      ...pictured,
    });
  } else if (route.type === 'service') {
    graph.push({ '@type': 'Service', '@id': `${url}#service`, name, description: summary, url, provider: { '@id': orgId }, mainEntityOfPage: { '@id': pageId }, ...pictured });
  } else if (route.type === 'resource' || route.type === 'news_item' || route.type === 'customer_story') {
    const article: Record<string, unknown> = {
      '@type': route.type === 'news_item' ? 'NewsArticle' : 'Article',
      '@id': `${url}#article`,
      headline: name.slice(0, 110),
      description: summary,
      url,
      inLanguage: locale,
      image: image.url,
      author: { '@id': orgId },
      publisher: { '@id': orgId },
      mainEntityOfPage: { '@id': pageId },
    };
    article.datePublished = published;
    article.dateModified = modified;
    graph.push(article);
  } else if (route.type === 'job' && !record.demo) {
    // Only real roles get JobPosting markup; invented demo roles must not reach job search (IS-ILANI-ADLARI.md).
    graph.push({
      '@type': 'JobPosting',
      '@id': `${url}#job`,
      title: name,
      description: [summary, plain(tr.body ?? '')].filter(Boolean).join(' '),
      datePosted: record.date,
      hiringOrganization: { '@id': orgId },
      jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: tr.location } },
      url,
      inLanguage: locale,
    });
  }
  return { '@context': SCHEMA_ORG_CONTEXT, '@graph': graph };
}

/** JSON for a <script type="application/ld+json"> element, safe inside HTML. */
export const jsonForHtml = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
