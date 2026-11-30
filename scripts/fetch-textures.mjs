// Download CC0 PBR textures from Poly Haven and convert them to WebP for the hall.
//
//   node scripts/fetch-textures.mjs
//
// Output: public/textures/hall/<slug>_{color,normal,rough}.webp
// Poly Haven assets are CC0 (public domain): no credit required.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const TEXTURES = {
  floor_tiles_06: 2048, // checkerboard marble floor
  beige_wall_001: 1024, // smooth painted plaster: walls, vault, and (tinted grey) the stone trim
};
const MAPS = { Diffuse: 'color', nor_gl: 'normal', Rough: 'rough' };
const OUT = 'public/textures/hall';
mkdirSync(OUT, { recursive: true });

for (const [slug, size] of Object.entries(TEXTURES)) {
  const files = await (await fetch(`https://api.polyhaven.com/files/${slug}`)).json();
  for (const [map, suffix] of Object.entries(MAPS)) {
    const url = files[map]?.['2k']?.jpg?.url ?? files[map]?.['2k']?.png?.url;
    if (!url) {
      console.warn(`${slug}: no ${map}`);
      continue;
    }
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    const out = await sharp(buf).resize(size, size).webp({ quality: suffix === 'color' ? 82 : 75 }).toBuffer();
    writeFileSync(`${OUT}/${slug}_${suffix}.webp`, out);
    console.log(`${slug}_${suffix}.webp ${(out.length / 1024).toFixed(0)} KB`);
  }
}
