// Writes DEMO-ICERIK-LISTESI.md: every demo item and empty setting, with its file,
// so the owner can work through the list before replacing the sample content.
import { writeFileSync } from 'node:fs';
import { demoItems } from './content-data.mjs';
import { COMPANY, CONTACT_CHANNELS, SOCIAL_LINKS } from '../src/site.config.mjs';
import { LOCALE_CODES as LOCALES } from '../src/data/registry.mjs';

const SETTINGS = {
  'COMPANY.demo': 'Şirket bilgileri (`COMPANY`) örnek değerler taşıyor.',
  'CONTACT_CHANNELS.demo': 'İletişim kanalları (`CONTACT_CHANNELS`) örnek değerler taşıyor.',
  'CONTACT_CHANNELS.form_endpoint': 'Form adresi (`form_endpoint`) boş. Formlar hiçbir şey göndermez.',
  'COMPANY.legal_company_name': 'Şirketin yasal adı boş.',
  'COMPANY.registered_address': 'Şirketin kayıtlı adresi boş.',
  'COMPANY.tax_office': 'Şirketin vergi dairesi boş.',
  'COMPANY.tax_number': 'Şirketin vergi kimlik numarası boş.',
  'COMPANY.mersis_number': 'Şirketin MERSİS numarası boş. Künye bu satırı göstermez.',
  'COMPANY.trade_register_number': 'Şirketin ticaret sicil numarası boş. Künye bu satırı göstermez.',
  'COMPANY.representatives': 'Şirketi temsil eden kişilerin adları boş. Künye bu satırı göstermez.',
  'COMPANY.content_responsible': 'İçerikten sorumlu kişinin adı boş. Künye bu satırı göstermez.',
  'CONTACT_CHANNELS.email': 'E-posta adresi boş. Site hiçbir sayfada e-posta adresi göstermez.',
  'CONTACT_CHANNELS.phone': 'Telefon numarası boş. Site hiçbir sayfada telefon numarası göstermez.',
};
const items = demoItems(COMPANY, CONTACT_CHANNELS);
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
  'Kişi fotoğrafları ayrıca önemlidir. Bu fotoğraflar bir ad, söz ya da görev yanında durur. Fotoğraftaki kişi o sözü söylemedi. Bu fotoğrafları onaylayamazsınız. Gerçek ve izin veren bir kişinin fotoğrafıyla değiştirin. Sonra kaydın `credit` alanına `provider: own` yazın. Fotoğraf ancak bundan sonra bu listeden çıkar.',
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
