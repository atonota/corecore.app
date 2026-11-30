// Publish gate: fails while demo content remains, the form endpoint is empty or the company information is missing.
// The deploy workflow runs it before the GitHub Pages step.
import { readContent } from './content-data.mjs';
import { COMPANY, CONTACT_CHANNELS } from '../src/site.config.mjs';

const problems = [];
if (COMPANY.demo) problems.push('COMPANY is marked demo in src/site.config.mjs');
if (CONTACT_CHANNELS.demo) problems.push('CONTACT_CHANNELS is marked demo in src/site.config.mjs');
if (!CONTACT_CHANNELS.form_endpoint) problems.push('CONTACT_CHANNELS.form_endpoint is empty');
for (const field of ['legal_company_name', 'registered_address', 'registration_number']) {
  if (!COMPANY[field]) problems.push(`COMPANY.${field} is empty`);
}
const { files } = readContent();
for (const { path, data } of files) {
  if (data.demo) problems.push(`demo record: ${path}`);
  for (const [locale, tr] of Object.entries(data.translations || {})) {
    for (const section of tr.sections || []) if (section.demo) problems.push(`demo section: ${path} (${locale}, ${section.id})`);
  }
}

if (problems.length) {
  console.error(`check:publish failed: ${problems.length} problem(s). Run "npm run demo:report" for the full list.`);
  for (const p of problems.slice(0, 40)) console.error(`- ${p}`);
  if (problems.length > 40) console.error(`… and ${problems.length - 40} more`);
  process.exit(1);
}
console.log('check:publish passed: no demo content, form endpoint and company information are set.');
