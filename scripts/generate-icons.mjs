// Renders the app icon (scripts/icon.svg) to the favicon and PWA PNGs.
// Run with `npm run icons` after changing the SVG; the outputs are committed.
import { copyFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = `${root}scripts/icon.svg`;
const svg = await readFile(source);

const outputs = [
  { file: 'public/icons/pwa-192x192.png', size: 192 },
  { file: 'public/icons/pwa-512x512.png', size: 512 },
  // The motif sits inside the central 80 % safe zone, so it doubles as maskable.
  { file: 'public/icons/maskable-512x512.png', size: 512 },
  { file: 'public/apple-touch-icon.png', size: 180 },
];

for (const { file, size } of outputs) {
  await sharp(svg, { density: 72 * (size / 512) * 4 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(`${root}${file}`);
  console.log(`wrote ${file}`);
}

await copyFile(source, `${root}public/favicon.svg`);
console.log('wrote public/favicon.svg');
