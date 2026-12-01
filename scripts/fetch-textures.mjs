// Download CC0 PBR textures from Poly Haven and convert them to WebP for the hall.
//
//   node scripts/fetch-textures.mjs                 # all
//   node scripts/fetch-textures.mjs forest_leaves_02  # just these
//
// Output: public/textures/hall/<slug>_{color,normal,rough}.webp
// Poly Haven assets are CC0 (public domain): no credit required.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const TEXTURES = {
  floor_tiles_06: 2048, // checkerboard marble floor
  beige_wall_001: 1024, // smooth painted plaster: walls, vault, and (tinted grey) the stone trim
  forest_leaves_02: 1024, // moss and leaf litter: overgrowth on the floor
  worn_mossy_plasterwall: 1024, // damp, mossy plaster: creeping up the foot of the walls
};
const MAPS = { Diffuse: 'color', nor_gl: 'normal', Rough: 'rough' };
const OUT = 'public/textures/hall';
mkdirSync(OUT, { recursive: true });

const only = process.argv.slice(2);
for (const [slug, size] of Object.entries(TEXTURES)) {
  if (only.length && !only.includes(slug)) continue;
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
