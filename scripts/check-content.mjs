// Fast content check without a build (for writers): builds the site model from the YAML records and reports
// every problem the build or the findability tests would find later.
//
// Usage: node scripts/check-content.mjs [file.yaml ...]   (no files: check every record)
//
// Checks: YAML parses, the model builds (unique addresses, known relation ids), every link target in
// text and link fields is published in the same language, placeholders are known, the summary (meta
// description) has 70 to 160 characters, titles and summaries are unique within a language, FAQ items
// have a question and an answer and the same count in every language.
import { readContent } from './content-data.mjs';
import { buildModel } from '../src/lib/model.mjs';
import { fill, plain } from '../src/lib/text.mjs';

const only = process.argv.slice(2).map((f) => f.replace(/^\.\//, ''));
const problems = [];
let content;
try {
  content = readContent();
} catch (e) {
  console.error(`YAML error: ${e.message}`);
  process.exit(1);
}
let model;
try {
  model = buildModel(content.collections);
} catch (e) {
  console.error(`Model error: ${e.message}`);
  process.exit(1);
}
const pathOf = new Map(content.files.map((f) => [f.data, f.path]));
const wanted = (record) => !only.length || only.includes(pathOf.get(record));

const check = (route, where, text) => {
  if (!text) return;
  try {
    fill(text);
  } catch (e) {
    problems.push(`${pathOf.get(route.record)} ${route.locale} ${where}: ${e.message}`);
  }
  for (const m of String(text).matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) target(route, where, m[2]);
};
const target = (route, where, to) => {
  if (/^https?:\/\//.test(to) || /^\{\{[A-Z_]+\}\}/.test(to)) return;
  const ref = to.split('#')[0];
  if (!model.get(ref, route.locale)) problems.push(`${pathOf.get(route.record)} ${route.locale} ${where}: link target "${to}" is not published in ${route.locale}`);
};

const seen = new Map();
for (const route of model.routes) {
  const { tr, record } = route;
  const file = pathOf.get(record);
  for (const [kind, value] of [
    ['title', route.type === 'page' ? `${route.id}:${plain(tr.title)}` : plain(tr.title)],
    ['summary', plain(tr.summary)],
  ]) {
    const key = `${route.locale} ${kind} ${value}`;
    if (seen.has(key) && !route.system) problems.push(`${file} ${route.locale}: same ${kind} as ${seen.get(key)}`);
    seen.set(key, file);
  }
  if (!wanted(record)) continue;
  const length = plain(tr.summary).length;
  if (!route.system && (length < 70 || length > 160)) problems.push(`${file} ${route.locale}: summary has ${length} characters (70 to 160)`);
  check(route, 'title', tr.title);
  check(route, 'summary', tr.summary);
  check(route, 'body', tr.body);
  for (const s of tr.sections ?? []) {
    check(route, `section ${s.id} heading`, s.heading);
    check(route, `section ${s.id} intro`, s.intro);
    for (const item of s.items ?? []) {
      for (const f of ['title', 'text', 'value', 'role']) check(route, `section ${s.id} item ${f}`, item[f]);
      if (item.link?.to) target(route, `section ${s.id} item link`, item.link.to);
      if (s.layout === 'faq' && (!item.title || !item.text)) problems.push(`${file} ${route.locale}: FAQ item without question or answer in ${s.id}`);
    }
    for (const l of s.links ?? []) if (l.to) target(route, `section ${s.id} links`, l.to);
    for (const row of s.rows ?? []) for (const c of row) check(route, `section ${s.id} table`, c);
    if ((s.layout === 'table' || s.layout === 'comparison') && s.rows?.some((r) => r.length !== s.columns?.length)) problems.push(`${file} ${route.locale}: table ${s.id} rows and columns differ`);
  }
}
// FAQ counts and section ids match across languages.
for (const { path, data } of content.files) {
  if (only.length && !only.includes(path)) continue;
  const shape = (tr) => (tr.sections ?? []).map((s) => `${s.id}:${s.layout}:${s.layout === 'faq' ? (s.items ?? []).length : ''}`).join(',');
  const shapes = Object.entries(data.translations ?? {}).filter(([, tr]) => tr.status === 'published').map(([l, tr]) => [l, shape(tr)]);
  for (const [l, s] of shapes) if (s !== shapes[0][1]) problems.push(`${path}: sections of ${l} differ from ${shapes[0][0]} (${s} vs ${shapes[0][1]})`);
}

if (problems.length) {
  console.error(problems.map((p) => `- ${p}`).join('\n'));
  console.error(`${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`Content check passed: ${model.routes.length} pages.`);
