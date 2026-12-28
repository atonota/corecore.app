// Photo catalogue for scripts and tests, without Astro: reads src/data/images.yaml, finds where each
// photo is used and writes the Turkish credits file (GORSEL-KAYNAKLARI.md) from it.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { readContent } from './content-data.mjs';

export const CATALOGUE = 'src/data/images.yaml';
export const IMAGE_DIR = 'src/assets/images';
export const CREDITS_FILE = 'GORSEL-KAYNAKLARI.md';
export const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

/**
 * Sources whose licence allows free commercial use (DEMO-ICERIK.md section 6), plus the owner's own photos.
 * Addresses are built here so the catalogue under src/ holds no URLs.
 */
export const PROVIDERS = {
  unsplash: {
    name: 'Unsplash',
    page: (c) => `https://unsplash.com/photos/${c.photo}`,
    author: (c) => `https://unsplash.com/@${c.handle}`,
    licence: () => ['Unsplash Lisansı (Unsplash License)', 'https://unsplash.com/license'],
  },
  pexels: {
    name: 'Pexels',
    page: (c) => `https://www.pexels.com/photo/${c.photo}/`,
    author: (c) => `https://www.pexels.com/@${c.handle}`,
    licence: () => ['Pexels Lisansı (Pexels License)', 'https://www.pexels.com/license/'],
  },
  pixabay: {
    name: 'Pixabay',
    page: (c) => `https://pixabay.com/photos/${c.photo}/`,
    author: (c) => `https://pixabay.com/users/${c.handle}/`,
    licence: () => ['Pixabay İçerik Lisansı (Pixabay Content License)', 'https://pixabay.com/service/license-summary/'],
  },
  openverse: {
    name: 'Openverse',
    page: (c) => `https://openverse.org/image/${c.photo}`,
    author: () => '',
    licence: (c) =>
      c.licence === 'pdm'
        ? ['Kamu malı işareti (Public Domain Mark 1.0)', 'https://creativecommons.org/publicdomain/mark/1.0/']
        : ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  },
  own: {
    name: 'Sahibin kendi fotoğrafı',
    page: () => '',
    author: () => '',
    licence: () => ['Sahibin kendi fotoğrafı, kullanım izni sahipte', ''],
  },
};

/** Catalogue entries keyed by id. */
export function readImages(root = process.cwd()) {
  return parse(readFileSync(join(root, CATALOGUE), 'utf8')) || {};
}

/** Every photo file under src/assets/images, as paths relative to the app root. */
export function imageFiles(root = process.cwd()) {
  const out = [];
  const walk = (dir) => {
    if (!existsSync(join(root, dir))) return;
    for (const name of readdirSync(join(root, dir)).sort()) {
      const rel = `${dir}/${name}`;
      if (statSync(join(root, rel)).isDirectory()) walk(rel);
      else if (IMAGE_EXTENSIONS.test(name)) out.push(rel);
    }
  };
  walk(IMAGE_DIR);
  return out;
}

/**
 * Where each photo id is used: record pictures (page head, detail head and card) and item pictures
 * (quotes, people, offices). Item pictures must carry the same id in every locale.
 */
export function imageUsage(root = process.cwd()) {
  const uses = new Map();
  const add = (id, use) => {
    if (!uses.has(id)) uses.set(id, []);
    uses.get(id).push(use);
  };
  for (const { collection, path, data } of readContent(root).files) {
    const tr = data.translations?.['tr-TR'] || {};
    if (data.image) add(data.image, { kind: 'record', collection, path, id: data.id, title: tr.title || data.id });
    const sections = tr.sections || [];
    sections.forEach((section) => {
      if (section.image) add(section.image, { kind: 'section', collection, path, id: data.id, title: tr.title || data.id, section: section.heading, layout: section.layout });
      (section.items || []).forEach((item) => {
        if (item.image) add(item.image, { kind: 'item', collection, path, id: data.id, title: tr.title || data.id, section: section.heading, layout: section.layout, name: item.title });
      });
    });
  }
  return uses;
}

/** "1 Aralık 2026 Salı günü": day, month name, year and weekday, as the owner's guides write dates. */
function TR_DATE(iso) {
  const day = new Date(`${iso}T00:00:00Z`);
  const date = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(day);
  const weekday = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', timeZone: 'UTC' }).format(day);
  return `${date} ${weekday} günü`;
}

const placeholder = (text) => String(text).replace(/\{\{([A-Z_]+)\}\}/g, (_, n) => `{{${n}}}`);

function describeUse(use) {
  const page = `„${placeholder(use.title)}“`;
  if (use.kind === 'record') {
    return use.collection === 'pages' ? `${page} sayfasının üst fotoğrafı` : `${page} sayfasının üst fotoğrafı ve bu kaydın kartı`;
  }
  const section = `${page} sayfası, „${placeholder(use.section)}“ bölümü`;
  return use.kind === 'section' ? section : `${section}, ${use.name} yanında`;
}

/** The Turkish credits file, generated from the catalogue and the content records. */
export function creditsMarkdown(root = process.cwd()) {
  const images = readImages(root);
  const usage = imageUsage(root);
  const lines = [
    '# Görsel kaynakları',
    '',
    'Bu dosyayı `npm run images:credits` komutu üretir. Elle düzenlemeyin.',
    '',
    'Sitedeki her fotoğraf burada bir kez yer alır. Her fotoğrafın kaynağı, fotoğrafçısı, lisansı ve indirme tarihi yazar. Fotoğrafın sitede nerede kullanıldığı da yazar.',
    '',
    'Fotoğraflar ücretsiz kaynaklardan alındı. Bu kaynakların lisansı ticari kullanıma izin verir. Fotoğrafçının adını yazmak zorunlu değildir. Biz yine de her fotoğrafçıyı burada anıyoruz.',
    '',
    'Bütün fotoğraflar bugün örnek içeriktir. Yayından önce her fotoğrafı onaylayın ya da değiştirin. Nasıl yapılacağı `ICERIK.md` dosyasında anlatılır.',
    '',
    `Toplam: ${Object.keys(images).length} fotoğraf.`,
    '',
  ];
  const ids = Object.keys(images).sort((a, b) => images[a].file.localeCompare(images[b].file));
  for (const id of ids) {
    const img = images[id];
    const credit = img.credit || {};
    const provider = PROVIDERS[credit.provider];
    const [licence, licenceUrl] = provider ? provider.licence(credit) : ['Bilinmiyor', ''];
    const page = provider ? provider.page(credit) : '';
    const authorUrl = provider ? provider.author(credit) : '';
    lines.push(`## ${img.file}`, '');
    lines.push(`- Dosya: \`${IMAGE_DIR}/${img.file}\``);
    lines.push(`- Kimlik: \`${id}\``);
    lines.push(`- Kaynak: ${provider ? provider.name : 'Bilinmiyor'}${page ? `, ${page}` : ''}`);
    lines.push(`- Fotoğrafçı: ${credit.author || 'Bilinmiyor'}${authorUrl ? `, ${authorUrl}` : ''}`);
    lines.push(`- Lisans: ${licence}${licenceUrl ? `, ${licenceUrl}` : ''}`);
    lines.push(`- İndirme tarihi: ${credit.downloaded ? TR_DATE(credit.downloaded) : 'Bilinmiyor'}`);
    const uses = usage.get(id) || [];
    lines.push(`- Kullanıldığı yer: ${uses.length ? [...new Set(uses.map(describeUse))].join('. ') : 'Hiçbir yerde kullanılmıyor'}.`);
    if (img.portrait) lines.push('- Kişi fotoğrafı: Bu fotoğraf bir ad, söz ya da görev yanında durur. Fotoğraftaki kişi bu metni söylemedi. Yayından önce gerçek ve izin veren bir kişinin fotoğrafıyla değiştirin.');
    lines.push(`- Durum: ${img.demo ? 'Örnek içerik. Yayından önce onaylayın ya da değiştirin.' : 'Sahip onayladı.'}`);
    lines.push('');
  }
  return lines.join('\n');
}
