// Publish gate: fails while demo content remains, the form endpoint is empty or the company information is missing.
// The deploy workflow runs it before the GitHub Pages step. The demo report lists exactly the same items.
import { publishBlockers } from './content-data.mjs';
import { COMPANY, CONTACT_CHANNELS } from '../src/site.config.mjs';

const items = publishBlockers(COMPANY, CONTACT_CHANNELS);
const describe = (i) => {
  if (i.kind === 'setting') {
    return i.key.endsWith('.demo') ? `${i.key.replace('.demo', '')} is marked demo in ${i.path}` : `${i.key} is empty in ${i.path}`;
  }
  if (i.kind === 'record') return `demo record: ${i.path}`;
  if (i.kind === 'image') {
    return i.reason === 'portrait'
      ? `demo image: ${i.file} (${i.id}, stock portrait next to a name: replace it with a consenting person's own photo)`
      : `demo image: ${i.file} (${i.id}, not approved yet)`;
  }
  return `demo section: ${i.path} (${i.locale}, ${i.section.id})`;
};

if (items.length) {
  console.error(`check:publish failed: ${items.length} problem(s). Run "npm run demo:report" for the full list.`);
  const images = items.filter((i) => i.kind === 'image');
  if (images.length) {
    const portraits = images.filter((i) => i.reason === 'portrait').length;
    console.error(`- demo images: ${images.length} photo(s) not approved, ${portraits} of them stock portraits next to a name (see GORSEL-KAYNAKLARI.md)`);
  }
  for (const i of items.slice(0, 40)) console.error(`- ${describe(i)}`);
  if (items.length > 40) console.error(`… and ${items.length - 40} more`);
  process.exit(1);
}
console.log('check:publish passed: no demo content, form endpoint and company information are set.');
