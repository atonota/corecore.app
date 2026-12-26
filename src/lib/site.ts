// Site data for Astro pages: loads the content collections once and builds the shared model.
import { getCollection } from 'astro:content';
import { buildModel, hrefOf, absoluteOf } from './model.mjs';
import { fill } from './text.mjs';
import { SITE_URL, SITE_BASE } from '../site.config.mjs';

type Model = ReturnType<typeof buildModel>;
export type Route = Model['routes'][number];

let cache: Promise<Model> | undefined;

export function getModel(): Promise<Model> {
  cache ??= (async () => {
    const names = ['pages', 'products', 'features', 'services', 'solutions', 'stories', 'resources', 'jobs'] as const;
    const collections: Record<string, unknown[]> = {};
    for (const name of names) {
      const entries = await getCollection(name);
      for (const entry of entries) {
        if ((entry.data as { id: string }).id !== entry.id) throw new Error(`File name and id differ: ${name}/${entry.id}`);
      }
      collections[name] = entries.map((e) => e.data);
    }
    return buildModel(collections);
  })();
  return cache;
}

export const href = (route: Route, query?: Record<string, string>) => hrefOf(SITE_BASE, route.url, query);
export const absolute = (route: Route) => absoluteOf(SITE_URL, SITE_BASE, route.url);

/** Resolve a content link target ("page:trust#kvkk", "product:platform", absolute URL) to an href. */
export function resolver(model: Model, locale: string) {
  return (target: string, query?: Record<string, string>) => {
    if (/^https?:\/\//.test(target)) return target;
    const [ref, anchor] = target.split('#');
    const route = model.get(ref, locale);
    if (!route) throw new Error(`Link target "${target}" is not published in ${locale}`);
    return href(route, query) + (anchor ? `#${anchor}` : '');
  };
}

export interface Link {
  label: string;
  to?: string;
  href?: string;
  query?: Record<string, string>;
}

export function linkHref(model: Model, locale: string, link: Link) {
  if (link.href) return fill(link.href);
  if (link.to) return resolver(model, locale)(link.to, link.query);
  throw new Error(`Link "${link.label}" has no target`);
}
