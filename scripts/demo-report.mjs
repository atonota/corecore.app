// Writes DEMO-ICERIK-LISTESI.md: every item the publish gate blocks on, with its file,
// so the owner can work through the list. The total equals the count of `npm run check:publish`.
import { writeFileSync } from 'node:fs';
import { publishBlockers } from './content-data.mjs';
import { COMPANY, CONTACT_CHANNELS, SOCIAL_LINKS } from '../src/site.config.mjs';

const LOCALES = ['de-DE', 'en-GB', 'tr-TR'];
const SETTINGS = {
  'COMPANY.demo': 'Şirket bilgileri (`COMPANY`) örnek değerler taşıyor.',
  'CONTACT_CHANNELS.demo': 'İletişim kanalları (`CONTACT_CHANNELS`) örnek değerler taşıyor.',
  'CONTACT_CHANNELS.form_endpoint': 'Form adresi (`form_endpoint`) boş. Formlar hiçbir şey göndermez.',
  'COMPANY.legal_company_name': 'Şirketin yasal adı boş.',
  'COMPANY.registered_address': 'Şirketin kayıtlı adresi boş.',
  'COMPANY.registration_number': 'Şirketin sicil numarası boş.',
};
const items = publishBlockers(COMPANY, CONTACT_CHANNELS);
const title = (data, locale) => data.translations?.[locale]?.title ?? data.id;
const lines = [
  '# Demo içerik listesi',
  '',
  'Bu dosyayı `npm run demo:report` komutu üretir. Elle düzenlemeyin.',
  '',
  'Listedeki her madde örnek içeriktir ya da boş bir ayardır. Yayından önce her maddeyi gerçek içerikle doldurun. Sonra o maddedeki `demo: true` satırını silin.',
  '',
  'Taslak çevirilerdeki örnek bölümler de listededir.',
  '',
  '## Site ayarları',
  '',
];
for (const i of items.filter((x) => x.kind === 'setting')) lines.push(`- ${SETTINGS[i.key]} Dosya: \`${i.path}\``);
if (SOCIAL_LINKS.length === 0) lines.push('', 'Sosyal medya bağlantısı yok. Bu bir hata değildir. Site bağlantıları gizler.');
lines.push('', '## Bütünüyle örnek kayıtlar', '');
for (const i of items.filter((x) => x.kind === 'record')) {
  lines.push(`- **${title(i.data, 'de-DE')}** kaydının tamamı örnektir. Dosya: \`${i.path}\``);
}
lines.push(
  '',
  '## Fotoğraflar',
  '',
  'Bütün fotoğraflar ücretsiz kaynaklardan indirildi. Kaynaklar `GORSEL-KAYNAKLARI.md` dosyasındadır. Her fotoğraf yayından önce onay ister. Fotoğrafı onaylamak için `src/data/images.yaml` dosyasında `demo: true` satırını `demo: false` yapın.',
  '',
  'Kişi fotoğrafları ayrıca önemlidir. Bu fotoğraflar bir ad, söz ya da görev yanında durur. Fotoğraftaki kişi o sözü söylemedi. Bu fotoğrafları onaylayamazsınız. Gerçek ve izin veren bir kişinin fotoğrafıyla değiştirin. Yayın kontrolü bu fotoğrafları ancak `provider: own` yazınca geçer.',
  '',
);
for (const i of items.filter((x) => x.kind === 'image')) {
  const person = i.reason === 'portrait' ? ' Kişi fotoğrafıdır, değiştirin.' : '';
  lines.push(`- **${i.id}** fotoğrafı örnektir.${person} Dosya: \`${i.file}\``);
}
for (const locale of LOCALES) {
  lines.push('', `## Örnek bölümler: ${locale}`, '');
  for (const i of items.filter((x) => x.kind === 'section' && x.locale === locale)) {
    const draft = i.tr.status === 'draft' ? ' Bu çeviri taslaktır.' : '';
    lines.push(`- **${i.tr.title}** sayfasındaki **${i.section.heading}** bölümü örnektir.${draft} Dosya: \`${i.path}\`, bölüm: \`${i.section.id}\``);
  }
}
lines.push('', `Toplam: ${items.length} madde.`, '');
writeFileSync('DEMO-ICERIK-LISTESI.md', lines.join('\n'));
console.log(`DEMO-ICERIK-LISTESI.md yazıldı: ${items.length} madde.`);
