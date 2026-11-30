// Writes DEMO-ICERIK-LISTESI.md: every demo item per locale with its file, so the owner can replace them one by one.
import { writeFileSync } from 'node:fs';
import { readContent } from './content-data.mjs';
import { COMPANY, CONTACT_CHANNELS, SOCIAL_LINKS } from '../src/site.config.mjs';

const LOCALES = ['de-DE', 'en-GB', 'tr-TR'];
const { files } = readContent();
const lines = [
  '# Demo içerik listesi',
  '',
  'Bu dosyayı `npm run demo:report` komutu üretir. Elle düzenlemeyin.',
  '',
  'Listedeki her madde örnek içeriktir. Yayından önce her maddeyi gerçek içerikle değiştirin. Sonra o maddedeki `demo: true` satırını silin.',
  '',
];
let count = 0;

lines.push('## Site ayarları', '');
const settings = [];
if (COMPANY.demo) settings.push('Şirket bilgileri (`COMPANY`) örnek değerler taşıyor.');
if (CONTACT_CHANNELS.demo) settings.push('İletişim kanalları (`CONTACT_CHANNELS`) örnek değerler taşıyor.');
if (!CONTACT_CHANNELS.form_endpoint) settings.push('Form adresi (`form_endpoint`) boş. Formlar hiçbir şey göndermez.');
if (!COMPANY.legal_company_name) settings.push('Şirketin yasal adı boş.');
if (SOCIAL_LINKS.length === 0) settings.push('Sosyal medya bağlantısı yok. Bu bir hata değildir. Bağlantılar gizlenir.');
for (const s of settings) lines.push(`- ${s} Dosya: \`src/site.config.mjs\``);
count += settings.filter((s) => !s.startsWith('Sosyal')).length;
lines.push('');

for (const locale of LOCALES) {
  lines.push(`## ${locale}`, '');
  for (const { path, data } of files) {
    const tr = data.translations?.[locale];
    if (!tr) continue;
    if (data.demo) {
      lines.push(`- **${tr.title}** kaydının tamamı örnektir. Dosya: \`${path}\``);
      count++;
      continue;
    }
    for (const section of tr.sections || []) {
      if (section.demo) {
        lines.push(`- **${tr.title}** sayfasındaki **${section.heading}** bölümü örnektir. Dosya: \`${path}\`, bölüm: \`${section.id}\``);
        count++;
      }
    }
  }
  lines.push('');
}
lines.push(`Toplam: ${count} örnek madde.`, '');
writeFileSync('DEMO-ICERIK-LISTESI.md', lines.join('\n'));
console.log(`DEMO-ICERIK-LISTESI.md yazıldı: ${count} örnek madde.`);
