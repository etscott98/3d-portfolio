// Cut real leaf photos out of a Poly Haven plant's leaf atlas (CC0) into an
// ivy sprite sheet with alpha, plus its normal map.
//
//   node scripts/build-ivy-leaves.mjs
//
// Input:  assets-src/plants/raw/potted_plant_01/textures/*_leaves_{diff,nor_gl}_1k.jpg
// Output: public/textures/ivy/leaves_color.webp (RGBA) and leaves_normal.webp,
//         a 4 x 2 grid of 256 px cells: five leaves, three of them mirrored.
//         In every cell the stalk joins at (0.5, 0.3) from the bottom, so the
//         client can attach any cell to a vine the same way.
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const SRC = 'assets-src/plants/raw/potted_plant_01/textures/potted_plant_01_leaves';
const OUT = 'public/textures/ivy';
const CELL = 256;
// Leaf bounds in the 1k atlas [x0, y0, x1, y1] and where its stalk joins [x, y].
const LEAVES = [
  { box: [5, 10, 470, 420], join: [240, 300] },
  { box: [525, 5, 845, 310], join: [685, 215] },
  { box: [445, 380, 840, 800], join: [630, 700] },
  { box: [80, 500, 345, 710], join: [205, 665] },
  { box: [15, 715, 310, 1005], join: [160, 925] },
];
const CELLS = [...LEAVES.map((l) => ({ ...l, flip: false })), ...LEAVES.slice(0, 3).map((l) => ({ ...l, flip: true }))];

mkdirSync(OUT, { recursive: true });
const diff = await sharp(`${SRC}_diff_1k.jpg`).raw().toBuffer({ resolveWithObject: true });
const nor = await sharp(`${SRC}_nor_gl_1k.jpg`).raw().toBuffer({ resolveWithObject: true });
const W = diff.info.width;

// Alpha: the leaf is wherever the atlas isn't black. An opening (erode, then
// dilate) removes the thin texture-bleed streaks around each leaf.
const solid = new Uint8Array(W * W);
for (let i = 0; i < W * W; i++) solid[i] = Math.max(diff.data[i * 3], diff.data[i * 3 + 1], diff.data[i * 3 + 2]) > 30 ? 1 : 0;
const morph = (src, r, keep) => {
  const out = new Uint8Array(W * W);
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      let v = keep;
      for (let dy = -r; dy <= r && v === keep; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx, yy = y + dy;
          const s = xx < 0 || yy < 0 || xx >= W || yy >= W ? 0 : src[yy * W + xx];
          if (s !== keep) { v = 1 - keep; break; }
        }
      out[y * W + x] = v;
    }
  return out;
};
const mask = morph(morph(solid, 5, 1), 5, 0);

const sheet = (img, withAlpha) => {
  const ch = withAlpha ? 4 : 3;
  const out = Buffer.alloc(CELL * 4 * CELL * 2 * ch);
  // Unused texels: flat normal, transparent colour.
  if (!withAlpha) for (let i = 0; i < out.length; i += 3) { out[i] = 128; out[i + 1] = 128; out[i + 2] = 255; }
  CELLS.forEach((c, n) => {
    const [x0, y0, x1, y1] = c.box;
    // Scale so the leaf fits its cell with the join at (0.5, 0.7 from the top).
    const jx = CELL * 0.5, jy = CELL * 0.7;
    const sc = Math.min((CELL * 0.48) / Math.max(c.join[0] - x0, x1 - c.join[0]), (CELL * 0.68) / (c.join[1] - y0), (CELL * 0.28) / Math.max(1, y1 - c.join[1]));
    const cx = (n % 4) * CELL, cy = Math.floor(n / 4) * CELL;
    for (let v = 0; v < CELL; v++)
      for (let u = 0; u < CELL; u++) {
        let sx = (u - jx) / sc;
        if (c.flip) sx = -sx;
        const ax = Math.round(c.join[0] + sx), ay = Math.round(c.join[1] + (v - jy) / sc);
        if (ax < x0 || ax > x1 || ay < y0 || ay > y1) continue;
        const a = mask[ay * W + ax];
        const o = ((cy + v) * CELL * 4 + cx + u) * ch;
        const i = (ay * W + ax) * 3;
        if (withAlpha) {
          out[o] = img[i]; out[o + 1] = img[i + 1]; out[o + 2] = img[i + 2]; out[o + 3] = a * 255;
        } else if (a) {
          // Mirrored leaves: flip the normal's x as well.
          out[o] = c.flip ? 255 - img[i] : img[i]; out[o + 1] = img[i + 1]; out[o + 2] = img[i + 2];
        }
      }
  });
  return sharp(out, { raw: { width: CELL * 4, height: CELL * 2, channels: ch } });
};

/** Keep only the largest shape in each cell (drops leftover bleed fragments). */
async function cleanAlpha(img) {
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  for (let n = 0; n < CELLS.length; n++) {
    const cx = (n % 4) * CELL, cy = Math.floor(n / 4) * CELL;
    const label = new Int32Array(CELL * CELL).fill(-1);
    const sizes = [];
    for (let i = 0; i < CELL * CELL; i++) {
      const on = (j) => data[((cy + Math.floor(j / CELL)) * w + cx + (j % CELL)) * 4 + 3] > 0;
      if (!on(i) || label[i] >= 0) continue;
      const id = sizes.length;
      let count = 0;
      const stack = [i];
      label[i] = id;
      while (stack.length) {
        const j = stack.pop();
        count++;
        const x = j % CELL;
        for (const k of [x > 0 ? j - 1 : -1, x < CELL - 1 ? j + 1 : -1, j - CELL, j + CELL]) {
          if (k < 0 || k >= CELL * CELL || label[k] >= 0 || !on(k)) continue;
          label[k] = id;
          stack.push(k);
        }
      }
      sizes.push(count);
    }
    const keep = sizes.indexOf(Math.max(...sizes));
    for (let i = 0; i < CELL * CELL; i++)
      if (label[i] >= 0 && label[i] !== keep) data[((cy + Math.floor(i / CELL)) * w + cx + (i % CELL)) * 4 + 3] = 0;
  }
  return sharp(data, { raw: { width: w, height: info.height, channels: 4 } });
}

await (await cleanAlpha(sheet(diff.data, true))).webp({ quality: 85, alphaQuality: 90 }).toFile(`${OUT}/leaves_color.webp`);
await sheet(nor.data, false).webp({ quality: 80 }).toFile(`${OUT}/leaves_normal.webp`);
console.log('ivy leaves done');
