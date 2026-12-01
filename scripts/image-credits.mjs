// Writes GORSEL-KAYNAKLARI.md (Turkish): source, photographer, licence, download date and use of every photo,
// generated from src/data/images.yaml and the content records. A test fails when the file is out of date.
import { writeFileSync } from 'node:fs';
import { creditsMarkdown, readImages, CREDITS_FILE } from './image-data.mjs';

writeFileSync(CREDITS_FILE, creditsMarkdown());
console.log(`${CREDITS_FILE} yazıldı: ${Object.keys(readImages()).length} fotoğraf.`);
