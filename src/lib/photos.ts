// Look up a catalogue photo (src/data/images.yaml) and its image module for astro:assets.
import type { ImageMetadata } from 'astro';
import { getEntry } from 'astro:content';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/images/**/*.{jpg,jpeg,png,webp}', { eager: true });

export async function photo(id: string) {
  const entry = await getEntry('images', id);
  if (!entry) throw new Error(`Unknown photo id "${id}" (src/data/images.yaml)`);
  const source = files[`../assets/images/${entry.data.file}`]?.default;
  if (!source) throw new Error(`Photo file missing for "${id}": src/assets/images/${entry.data.file}`);
  return { data: entry.data, source };
}
