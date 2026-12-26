// Machine-readable page data built from the same records as the visible page:
// the social image (Open Graph, X), schema.org JSON-LD and Dublin Core.
// No ratings, reviews or offers are emitted: the site publishes no customer reviews, and plan prices stay page text
// because nothing can be bought before the environments are installed.
import { getImage } from 'astro:assets';
import type { Route } from './site';
import { getModel, absolute } from './site';
import { photo } from './photos';
import { plain } from './text.mjs';
import { t } from '../i18n/index.mjs';
import { PRODUCT_NAME, SITE_URL, SITE_BASE, COMPANY, SOCIAL_LINKS, GITHUB_ORG_URL } from '../site.config.mjs';
import { LOCALE_CODES } from '../data/registry.mjs';
import { breadcrumbList, faqPage, graph, jsonLdJson, organization, softwareApplication, techArticle, webPage, website } from 'bulunabilirlik/jsonld';

type Locale = 'de-DE' | 'en-GB' | 'tr-TR';
export const siteAddress = (path = '') => new URL(`${SITE_BASE}${path}`, SITE_URL).href;
/**
 * Name of the organisation in machine-readable data. While the company settings hold placeholder values
 * (COMPANY.demo), search engines and AI answers get the product name, never an invented legal entity.
 */
export const companyName = () => (COMPANY.demo ? PRODUCT_NAME : COMPANY.legal_company_name || PRODUCT_NAME);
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
export const isArticle = (route: Route | null) => !!route && ['resource', 'news_item', 'customer_story', 'feature'].includes(route.type);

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

  // The shared JSON-LD helpers (bulunabilirlik package) write the organisation, website, page,
  // breadcrumbs, software and technical article nodes; Service, Article, NewsArticle and JobPosting
  // have no helper and are written here. One organisation entity on every page, tied to its public
  // profiles: the code host organisation first, then any social profiles the owner adds in site.config.mjs.
  const org = organization({
    id: orgId,
    name: companyName(),
    url: home ? absolute(home) : siteAddress(),
    logo: { url: siteAddress('icons/icon-512.png'), width: 512, height: 512 },
    brand: { '@type': 'Brand', name: PRODUCT_NAME },
    address: COMPANY.registered_address && !COMPANY.demo ? COMPANY.registered_address : undefined,
    github: GITHUB_ORG_URL,
    sameAs: SOCIAL_LINKS.map((l: { url: string }) => l.url),
  });

  const site = website({ id: siteId, url: siteAddress(), name: PRODUCT_NAME, inLanguage: LOCALE_CODES, publisher: orgId });

  let pageType = 'WebPage';
  if (faq.length) pageType = 'FAQPage';
  else if (route.id === 'contact') pageType = 'ContactPage';
  else if (route.id === 'company') pageType = 'AboutPage';
  const webpage = webPage({
    type: pageType,
    id: pageId,
    url,
    name: title,
    description,
    inLanguage: locale,
    isPartOf: siteId,
    breadcrumb: `${url}#breadcrumb`,
    primaryImageOfPage: { '@type': 'ImageObject', url: image.url, width: image.width, height: image.height },
    mainEntity: faq.length ? faqPage(faq.map((item) => ({ question: plain(item.title), answer: plain(item.text) }))).mainEntity : undefined,
    datePublished: published,
    dateModified: modified,
  });

  const breadcrumb = breadcrumbList(
    model.trail(route).map((r: Route) => ({ name: label(r), url: absolute(r) })),
    { id: `${url}#breadcrumb` },
  );

  const nodes: Record<string, unknown>[] = [org, site, webpage, breadcrumb];
  const name = plain(tr.title);
  const summary = plain(tr.summary);
  const pictured = ownImage ? { image: image.url } : {};
  if (route.type === 'product') {
    nodes.push(
      softwareApplication({
        id: `${url}#product`,
        name,
        description: summary,
        url,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        publisher: orgId,
        mainEntityOfPage: { '@id': pageId },
        ...pictured,
      }),
    );
  } else if (route.type === 'service') {
    nodes.push({ '@type': 'Service', '@id': `${url}#service`, name, description: summary, url, provider: { '@id': orgId }, mainEntityOfPage: { '@id': pageId }, ...pictured });
  } else if (route.type === 'feature') {
    nodes.push(
      techArticle({
        id: `${url}#article`,
        headline: name.slice(0, 110),
        description: summary,
        url,
        inLanguage: locale,
        image: image.url,
        author: orgId,
        publisher: orgId,
        mainEntityOfPage: { '@id': pageId },
        datePublished: published,
        dateModified: modified,
      }),
    );
  } else if (['resource', 'news_item', 'customer_story'].includes(route.type)) {
    nodes.push({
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
      datePublished: published,
      dateModified: modified,
    });
  } else if (route.type === 'job' && !record.demo) {
    // Only real roles get JobPosting markup; invented demo roles must not reach job search (IS-ILANI-ADLARI.md).
    nodes.push({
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
  return graph(nodes);
}

/** JSON for a <script type="application/ld+json"> element, safe inside HTML. */
export const jsonForHtml = jsonLdJson;
