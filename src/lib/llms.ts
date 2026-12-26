// Plain-text views of the published pages for language models (llms.txt and llms-full.txt).
import type { Route } from './site';
import { getModel, absolute } from './site';
import { plain } from './text.mjs';
import { t } from '../i18n/index.mjs';
import { LOCALES } from '../data/registry.mjs';

/** Published, indexable routes in the owner's locale order, then in registry order. */
export async function publishedRoutes() {
  const model = await getModel();
  const order = LOCALES.map((l: { code: string }) => l.code);
  return model.routes.filter((r: Route) => !r.noindex).sort((a: Route, b: Route) => order.indexOf(a.locale) - order.indexOf(b.locale));
}

export const pageLabel = (r: Route) => (r.type === 'page' ? t(r.locale, `page.${r.id}`) : plain(r.tr.title));

/** The main text of one page: title, summary, body and every section with its items. */
export function pageText(r: Route) {
  const tr = r.tr as any;
  const lines = [`# ${plain(tr.title)}`, '', `URL: ${absolute(r)}`, `Language: ${r.locale}`, '', plain(tr.summary)];
  if (tr.body) lines.push('', plain(tr.body));
  for (const s of tr.sections ?? []) {
    lines.push('', `## ${plain(s.heading)}`);
    if (s.intro) lines.push('', plain(s.intro));
    for (const item of s.items ?? []) {
      const head = [item.title, item.role, item.value].filter(Boolean).map((x: string) => plain(x)).join(', ');
      const text = item.text ? plain(item.text) : '';
      lines.push(`- ${[head, text].filter(Boolean).join(': ')}`);
    }
    if (s.columns && s.rows) {
      lines.push(`- ${s.columns.map((c: string) => plain(c)).join(' | ')}`);
      for (const row of s.rows) lines.push(`- ${row.map((c: string) => plain(c)).join(' | ')}`);
    }
  }
  return lines.join('\n');
}
