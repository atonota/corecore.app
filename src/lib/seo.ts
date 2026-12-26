// Machine-readable page data built from the same records as the visible page:
// the social image (Open Graph, X), schema.org JSON-LD and Dublin Core.
// No ratings or reviews are emitted: the site publishes no customer reviews. Offers repeat only the plan prices the
// page shows, and never claim availability, because nothing can be booked before the environments are installed.
import { getImage } from 'astro:assets';
import type { Route } from './site';
import { getModel, absolute } from './site';
import { photo } from './photos';
import { fill, plain } from './text.mjs';
import { t } from '../i18n/index.mjs';
import { PRODUCT_NAME, SITE_URL, SITE_BASE, COMPANY, SOCIAL_LINKS, GITHUB_ORG_URL } from '../site.config.mjs';
import { LOCALE_CODES } from '../data/registry.mjs';
import { breadcrumbList, faqPage, graph, howTo, jsonLdJson, offer, organization, product, softwareApplication, techArticle, webPage, website } from 'bulunabilirlik/jsonld';
import { REPOSITORIES, LICENSE_URLS } from '../data/repositories.mjs';
import { howToSections, knowledgeBase, firstSentence } from './howto.mjs';

type Locale = 'de-DE' | 'en-GB' | 'tr-TR';
export const siteAddress = (path = '') => new URL(`${SITE_BASE}${path}`, SITE_URL).href;
/**
 * Name of the organisation in machine-readable data. While the company settings hold placeholder values
 * (COMPANY.demo), search engines and AI answers get the product name, never an invented legal entity.
 */
export const companyName = () => (COMPANY.demo ? PRODUCT_NAME : COMPANY.legal_company_name || PRODUCT_NAME);
/** Day of the build (YYYY-MM-DD), used where a page has no date of its own. */
export const BUILD_DATE = new Date().toISOString().slice(0, 10);

/**
 * The registered address as a schema.org PostalAddress, split from the one line the footer and the legal pages
 * show ("street, 34490 District, Province, Country"). Every part is a piece of that visible line.
 */
export function postalAddress(line: string) {
  const parts = line.split(', ');
  const country = parts.pop();
  const region = parts.pop();
  const place = parts.pop()?.match(/^(\d{5})\s+(.+)$/);
  if (!country || !region || !place || !parts.length) return { '@type': 'PostalAddress', streetAddress: line };
  return { '@type': 'PostalAddress', streetAddress: parts.join(', '), postalCode: place[1], addressLocality: place[2], addressRegion: region, addressCountry: country };
}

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
    legalName: COMPANY.demo ? undefined : COMPANY.legal_company_name || undefined,
    brand: { '@type': 'Brand', name: PRODUCT_NAME },
    address: COMPANY.registered_address && !COMPANY.demo ? postalAddress(COMPANY.registered_address) : undefined,
    taxID: COMPANY.tax_number && !COMPANY.demo ? COMPANY.tax_number : undefined,
    github: GITHUB_ORG_URL,
    sameAs: SOCIAL_LINKS.map((l: { url: string }) => l.url),
  });

  // One sentence per language says what the product is; the home page shows the same sentence.
  const site = website({ id: siteId, url: siteAddress(), name: PRODUCT_NAME, description: t(locale, 'entity.description', { product: PRODUCT_NAME }), inLanguage: LOCALE_CODES, publisher: orgId });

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

  // Home page: the public repositories of its "source code" section, with their licences.
  if (route.key === 'page:home') {
    const items: any[] = sections.find((s) => s.id === 'quellcode')?.items ?? [];
    for (const repo of REPOSITORIES) {
      const item = items.find((i) => i.link?.href && fill(i.link.href) === repo.url);
      if (!item) throw new Error(`Home page (${locale}): the source code section has no card for ${repo.url}`);
      nodes.push({
        '@type': 'SoftwareSourceCode',
        '@id': `${siteAddress()}#code-${repo.name}`,
        name: plain(item.title),
        description: plain(item.text),
        codeRepository: repo.url,
        url: repo.url,
        license: repo.licenses.map((l) => LICENSE_URLS[l as keyof typeof LICENSE_URLS]),
        publisher: { '@id': orgId },
      });
    }
  }

  // Plans with a price shown on this page: one product, one offer per priced plan, in US dollars per month.
  for (const s of sections.filter((x) => x.layout === 'pricing')) {
    const priced = (s.items ?? []).filter((i: any) => typeof i.price === 'number');
    if (!priced.length) continue;
    const at = `${url}#${s.id}`;
    nodes.push(
      product({
        id: `${url}#plans`,
        name: PRODUCT_NAME,
        description: s.intro ? plain(s.intro) : undefined,
        url: at,
        brand: { '@type': 'Brand', name: PRODUCT_NAME },
        offers: priced.map((i: any) =>
          offer({
            name: plain(i.title),
            price: i.price,
            priceCurrency: 'USD',
            url: at,
            // The environments are not installed: no stock or availability claim.
            availability: null,
            priceSpecification: { '@type': 'UnitPriceSpecification', price: String(i.price), priceCurrency: 'USD', unitCode: 'MON', unitText: i.value ? plain(i.value) : undefined },
          }),
        ),
      }),
    );
  }

  // Knowledge base guides: one HowTo per heading that is followed by numbered steps.
  if (knowledgeBase(model).some((r: Route) => r.key === route.key && r.locale === locale)) {
    for (const s of howToSections(tr.body)) {
      nodes.push(
        howTo({
          id: `${url}#howto-${s.id}`,
          name: plain(s.heading),
          url: `${url}#${s.id}`,
          inLanguage: locale,
          steps: s.steps.map((step) => ({ name: firstSentence(plain(step)), text: plain(step) })),
        }),
      );
    }
  }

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
