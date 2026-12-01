// Generates the raster icons and the default social image from the brand mark (two rounded squares).
// Run once after a brand colour change: `npm run icons`. Output goes to public/ and is committed.
// No text is drawn, so no font is needed and the images stay language-neutral.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { BRAND_COLORS } from '../src/data/brand-colors.mjs';

const { bg, ink, primary: accent } = BRAND_COLORS.light;
/** The mark on a square tile; `pad` is the share of the tile left around the mark. */
const mark = (size, pad, background) => {
  const m = size * (1 - 2 * pad);
  const o = size * pad;
  const inner = m * (14 / 30);
  const io = o + (m - inner) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : ''}
  <rect x="${o}" y="${o}" width="${m}" height="${m}" rx="${m * (8 / 30)}" fill="${ink}"/>
  <rect x="${io}" y="${io}" width="${inner}" height="${inner}" rx="${inner * (4 / 14)}" fill="${accent}"/>
</svg>`;
};
const social = (w, h) => {
  const s = h * 0.42;
  const x = (w - s) / 2;
  const y = (h - s) / 2;
  const inner = s * (14 / 30);
  const ix = x + (s - inner) / 2;
  const iy = y + (s - inner) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${bg}"/>
  <rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * (8 / 30)}" fill="${ink}"/>
  <rect x="${ix}" y="${iy}" width="${inner}" height="${inner}" rx="${inner * (4 / 14)}" fill="${accent}"/>
</svg>`;
};

mkdirSync('public/icons', { recursive: true });
const jobs = [
  ['public/icons/icon-32.png', mark(32, 0.03), 'png'],
  ['public/icons/apple-touch-icon.png', mark(180, 0.14, bg), 'png'],
  ['public/icons/icon-192.png', mark(192, 0.03), 'png'],
  ['public/icons/icon-512.png', mark(512, 0.03), 'png'],
  ['public/icons/icon-maskable-512.png', mark(512, 0.2, bg), 'png'],
  ['public/og-default.png', social(1200, 630), 'png'],
];
for (const [file, svg, format] of jobs) {
  await sharp(Buffer.from(svg)).toFormat(format, { compressionLevel: 9 }).toFile(file);
  console.log(`written ${file}`);
}
