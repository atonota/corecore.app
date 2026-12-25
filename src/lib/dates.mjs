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
 * Publication and last change of a page: the record's own date where it has one, otherwise the first
 * commit of its content file; the change date is the later of the last commit and the record's date.
 */
export function routeDates(route) {
  const git = fileDates(recordFile(COLLECTION[route.type], route.id));
  const own = contentDate(route);
  const published = own ?? git.created;
  const modified = [git.modified, own ?? ''].sort().at(-1);
  return { published, modified: modified < published ? published : modified };
}
