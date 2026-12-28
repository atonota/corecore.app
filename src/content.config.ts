import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';

// Content model from the owner's information architecture. One YAML file per record.
// Every record has an id that never changes, a type, an owner and one translation per locale
// (de-DE is the source). A translation appears on the site only when its status is "published".

const status = z.enum(['draft', 'published']);
const stage = z.enum(['ready', 'progress', 'planned']);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lowercase ASCII words joined by hyphens');

const link = z.object({
  label: z.string(),
  /** Internal target: "page:trust", "page:trust#kvkk", "product:platform". */
  to: z.string().optional(),
  /** External address or {{PLACEHOLDER}} from site.config.mjs. */
  href: z.string().optional(),
  query: z.record(z.string(), z.string()).optional(),
});

const item = z.object({
  /** Optional anchor id for the item, the same in every locale. */
  id: z.string().regex(/^[a-z0-9-]+$/).optional(),
  title: z.string().optional(),
  text: z.string().optional(),
  status: stage.optional(),
  icon: z.string().optional(),
  /** ISO date, rendered in the page locale format. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  link: link.optional(),
  /** Statistics: the figure shown large. Pricing: the price line. */
  value: z.string().optional(),
  /** People and quotes: the role or company line. */
  role: z.string().optional(),
  /** Pricing: monthly price in US dollars, formatted with Intl.NumberFormat for the page locale. */
  price: z.number().optional(),
  /** Pricing: marks the highlighted plan. */
  featured: z.boolean().optional(),
  /** Photo id from src/data/images.yaml (people, quotes, offices). Same id in every locale. */
  image: z.string().regex(/^[a-z0-9-]+$/).optional(),
  /** Pricing: what the plan includes, one short line each (shown with a check mark). */
  features: z.array(z.string()).optional(),
});

const section = z.object({
  /** Heading and intro while no form endpoint is set (src/lib/mail.mjs). */
  mail: z.object({ heading: z.string(), intro: z.string() }).partial().optional(),
  /** Anchor id; the same in every locale. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  layout: z.enum([
    'cards', 'steps', 'facts', 'prose', 'faq', 'legend', 'links', 'table', 'stats', 'logos', 'quotes', 'pricing', 'team',
    'products', 'services', 'solutions', 'stories', 'resources', 'news', 'jobs', 'form',
    // Round 4 components: each is built once in src/components/blocks and styled with tokens.
    'features',
    'bento', 'tabs', 'timeline', 'comparison', 'iconlist', 'cta', 'pullquote', 'statusboard', 'certificates', 'band',
  ]),
  /** Invented demo content that the owner must replace before publishing. */
  demo: z.boolean().optional(),
  /** Form layout: which form to render (see src/data/forms.mjs). */
  form: z.enum(['contact', 'support', 'speak_up', 'application']).optional(),
  heading: z.string(),
  intro: z.string().optional(),
  /** Listing layouts (jobs, news, ...): Markdown shown in place of the list while it has no published entries. Without it the empty block is left out. */
  empty: z.string().optional(),
  items: z.array(item).optional(),
  /** Photo band: where the text sits on the photo; "split" adds a stat or quote from the first item. */
  align: z.enum(['start', 'end', 'center', 'split']).optional(),
  /** Optional photo for blocks that carry one (cta, pullquote, tabs, band). */
  image: z.string().regex(/^[a-z0-9-]+$/).optional(),
  /** Table and comparison layouts: header row and body rows. In a comparison, the cells "yes", "no" and "partial" become icons. */
  columns: z.array(z.string()).optional(),
  rows: z.array(z.array(z.string())).optional(),
  links: z.array(link).optional(),
});

const translation = z.object({
  status,
  title: z.string(),
  summary: z.string(),
  eyebrow: z.string().optional(),
  body: z.string().optional(),
  slug: slug.optional(),
  /** Jobs: place of work in this language. */
  location: z.string().optional(),
  /** Earlier slugs of this record; each gets a small page that forwards to the current address. */
  former_slugs: z.array(slug).optional(),
  /** Jobs: team or department in this language. */
  team: z.string().optional(),
  /** Solutions and customer stories: the outcome shown large on the card and the page head. */
  metric: z.object({ value: z.string(), label: z.string() }).optional(),
  /** Texts shown while no form endpoint is set (src/lib/mail.mjs). */
  mail: z.object({ title: z.string(), summary: z.string(), /* Shorter first sentence on the page; the summary stays the search description. */ lead: z.string(), body: z.string() }).partial().optional(),
  sections: z.array(section).optional(),
});

const translations = z.object({ 'de-DE': translation, 'en-GB': translation, 'tr-TR': translation });
const ids = z.array(z.string()).default([]);
const base = {
  id: z.string(),
  owner: z.string(),
  order: z.number().optional(),
  /** Invented demo record that the owner must replace before publishing. */
  demo: z.boolean().default(false),
  /** Photo id from src/data/images.yaml: page hero, detail hero and card picture. */
  image: z.string().regex(/^[a-z0-9-]+$/).optional(),
  /** The head photo shows only beside the text (60rem and wider); narrow screens neither show nor download it. */
  image_wide_only: z.boolean().default(false),
  translations,
};

const loader = (dir: string) => glob({ pattern: '*.yaml', base: `./src/content/${dir}` });

const pages = defineCollection({
  loader: loader('pages'),
  schema: z.object({
    ...base,
    type: z.literal('page'),
    /** Legal texts show the draft notice and the date they were written. */
    legal: z.boolean().optional(),
    /** false: the legal review is done, so the page shows only the date of its text. */
    legal_draft: z.boolean().optional(),
    written: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }),
});

const products = defineCollection({
  loader: loader('products'),
  schema: z.object({ ...base, type: z.literal('product'), stage }),
});

const services = defineCollection({
  loader: loader('services'),
  schema: z.object({ ...base, type: z.literal('service'), stage, product_ids: ids }),
});

const solutions = defineCollection({
  loader: loader('solutions'),
  schema: z.object({ ...base, type: z.literal('solution'), kind: z.enum(['industry', 'use_case']), product_ids: ids, service_ids: ids }),
});

const stories = defineCollection({
  loader: loader('stories'),
  schema: z.object({
    ...base,
    type: z.literal('customer_story'),
    /** Customer name shown as a text wordmark (fictional in demo records). */
    customer: z.string(),
    product_ids: ids,
    service_ids: ids,
    solution_ids: ids,
  }),
});

const resources = defineCollection({
  loader: loader('resources'),
  schema: z.object({
    ...base,
    type: z.literal('resource'),
    kind: z.enum(['article', 'guide', 'report', 'event', 'news']),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    product_ids: ids,
    service_ids: ids,
    solution_ids: ids,
  }),
});

/** Platform capabilities for business readers (listing page "platform"); `related` names other feature ids. */
const features = defineCollection({
  loader: loader('features'),
  schema: z.object({ ...base, type: z.literal('feature'), stage, product_ids: ids, related: ids }),
});

const jobs = defineCollection({
  loader: loader('jobs'),
  schema: z.object({
    ...base,
    type: z.literal('job'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    /** Market level of the role (job titles name it: Junior, Mid-level, Senior, Lead). */
    level: z.enum(['junior', 'mid', 'senior', 'lead']),
  }),
});

/**
 * Photo catalogue (src/data/images.yaml): one entry per file in src/assets/images. Records point to it with `image`.
 * Credits addresses are built from `credit` by scripts/image-data.mjs, so no third-party URL lives under src/.
 */
const images = defineCollection({
  loader: file('src/data/images.yaml'),
  schema: z.object({
    file: z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+\.(jpe?g|png|webp)$/),
    /** object-position that keeps the subject in frame when the photo is cropped. */
    focus: z.string().regex(/^\d{1,3}% \d{1,3}%$/),
    /** Head photos on phones and upright tablets: the part of the screenshot that is shown enlarged, so its text can be
        read. Left and top edge in pixels of the file, and the width a phone shows when it is not 350. */
    detail: z.tuple([z.number().int(), z.number().int()]).or(z.tuple([z.number().int(), z.number().int(), z.number().int()])).optional(),
    alt: z.object({ 'de-DE': z.string().min(1), 'en-GB': z.string().min(1), 'tr-TR': z.string().min(1) }),
    credit: z.object({
      provider: z.enum(['unsplash', 'pexels', 'pixabay', 'openverse', 'own']),
      photo: z.string().optional(),
      author: z.string().optional(),
      handle: z.string().optional(),
      licence: z.enum(['cc0', 'pdm']).optional(),
      downloaded: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }),
    /** A person shown next to a name, quote or role: a stock portrait must be replaced before publishing. */
    portrait: z.boolean().default(false),
    /** Required: true for a downloaded photo the owner has not approved yet; the demo report lists it until it is false. */
    demo: z.boolean(),
  }),
});

export const collections = { pages, products, features, services, solutions, stories, resources, jobs, images };
