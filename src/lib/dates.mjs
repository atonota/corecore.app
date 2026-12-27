// Publication and change dates of a page, shared by the pages, the sitemap integration and the tests.
import { fileDates, recordFile } from './git-dates.mjs';

/** Content collection folder of each route type. */
export const COLLECTION = {
  page: 'pages',
  product: 'products',
  feature: 'features',
  service: 'services',
  solution: 'solutions',
  customer_story: 'stories',
  resource: 'resources',
  news_item: 'resources',
  job: 'jobs',
};

/** Date that belongs to the page content, if any (news, jobs, events, legal texts). */
export function contentDate(route) {
  const record = route?.record;
  return record?.date ?? record?.written;
}

/**
 * Publication and last change of a page. The change date is the last commit of the record file: the same
 * date goes into DCTERMS.modified, JSON-LD dateModified, the visible byline and (through DCTERMS.modified)
 * the sitemap lastmod. Publication is the record's own date where it has one (news, legal texts), otherwise
 * the first commit of the file. Publication is never later than the last change.
 */
export function routeDates(route) {
  const file = recordFile(COLLECTION[route.type], route.id);
  const git = fileDates(file);
  const own = contentDate(route) ?? git.created;
  return { published: own > git.modified ? git.modified : own, modified: git.modified };
}
