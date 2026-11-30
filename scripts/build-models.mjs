// Convert raw sculpture scans (OBJ, or glTF from Sketchfab) into small, web-ready GLBs.
//
//   node scripts/build-models.mjs            # all models
//   node scripts/build-models.mjs venus pan  # just these
//
// Input:  assets-src/sculptures/raw/<name>/*.obj or scene.gltf  (gitignored; source scans)
// Output: public/models/sculptures/<name>.glb      light: shown on arrival
//         public/models/sculptures/<name>-hd.glb   detailed: swapped in as you approach
//
// Each output is: upright (Y-up), 1 unit tall, base at y=0, centred on X/Z,
// simplified, quantized and meshopt-compressed.
// The light version drops normals (the client computes them) to stay small.
// The HD version keeps the scan's own normals, which carry the chisel detail,
// and up to `hd` triangles (default HD_TARGET).
// Models with `normalMap: true` also keep their UVs and normal map (WebP):
// low-poly scans whose fine detail lives in that map.
import { execFileSync } from 'node:child_process';
import { readdirSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, quantize, meshopt, dedup, prune, transformMesh, flatten, join, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const VARIANTS = [
  { suffix: '', triangles: 80_000, normals: false, texture: 1024 },
  { suffix: '-hd', triangles: null, normals: true, texture: 4096 },
];
const HD_TARGET = 450_000;
const RAW = 'assets-src/sculptures/raw';
const TMP = 'assets-src/sculptures/tmp';
const OUT = 'public/models/sculptures';

// Per-scan fixes. upAxis: which axis of the raw scan points up ('y', '-y' or 'z').
// hd: triangle budget for the HD version.
const CONFIG = {
  david: { hd: 900_000 }, // Scan the World, 1.2M source
  apollo: {}, // SMK, 290K source
  pieta: { hd: 1_000_000 }, // full Pietà, 963K source
  laocoon: { normalMap: true, hd: 400_000 }, // Bonn Center for Digital Humanities, 400K + 8K normal map
  terpsichore: { normalMap: true },
  daphne: { hd: 1_000_000 }, // Bernini, 1.38M source
  venusmilo: {}, // SMK, 274K source
};

const only = process.argv.slice(2);
mkdirSync(TMP, { recursive: true });
mkdirSync(OUT, { recursive: true });
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

for (const name of readdirSync(RAW, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)) {
  const dir = path.join(RAW, name);
  if (only.length && !only.includes(name)) continue;
  const files = readdirSync(dir);
  const gltf = files.find((f) => /\.(gltf|glb)$/i.test(f));
  const obj = files.find((f) => /\.obj$/i.test(f));
  let raw;
  if (gltf) raw = path.join(dir, gltf);
  else if (obj) {
    raw = path.join(TMP, `${name}.glb`);
    if (!existsSync(raw)) execFileSync('npx', ['obj2gltf', '-i', path.join(dir, obj), '-o', raw, '--binary'], { stdio: 'inherit' });
  } else continue;
  for (const variant of VARIANTS) await build(name, raw, CONFIG[name] ?? {}, variant);
}

async function build(name, raw, { upAxis = 'y', normalMap = false, hd = HD_TARGET }, variant) {
  const doc = await io.read(raw);
  const target = variant.triangles ?? hd;
  const keep = normalMap
    ? ['POSITION', 'NORMAL', 'TEXCOORD_0'] // tangents are derived on the GPU
    : variant.normals
      ? ['POSITION', 'NORMAL']
      : ['POSITION'];

  // Drop what the marble material doesn't use. Without a normal map we compute
  // normals on the client, and the marble is procedural so needs no UVs.
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives())
      for (const sem of prim.listSemantics()) if (!keep.includes(sem)) prim.setAttribute(sem, null);
  // Photo textures are replaced by marble; only a normal map survives.
  for (const mat of doc.getRoot().listMaterials()) {
    const normal = normalMap ? mat.getNormalTexture() : null;
    for (const tex of doc.getRoot().listTextures()) if (tex !== normal) tex.dispose();
  }
  if (!normalMap) for (const tex of doc.getRoot().listTextures()) tex.dispose();

  // Some scans arrive as thousands of separate meshes; merge them into one first.
  // (A normal-mapped model keeps one material to carry the map.)
  const mats = doc.getRoot().listMaterials();
  if (normalMap) {
    for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) p.setMaterial(mats[0]);
    for (const m of mats.slice(1)) m.dispose();
  } else for (const mat of mats) mat.dispose();
  await doc.transform(dedup(), flatten(), join({ keepNamed: false }), weld(), prune());
  await doc.transform(simplifyTo(doc, target), prune());

  // Bake node transforms into the vertices (glTF sources carry them on their
  // nodes), so everything below works in world space.
  const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (mesh) transformMesh(mesh, node.getWorldMatrix());
  }
  for (const node of doc.getRoot().listNodes()) node.setMatrix(IDENTITY);

  // Orient Y-up, then normalise to 1 unit tall with the base on the floor.
  const root = doc.getRoot().listScenes()[0];
  // Column-major 4x4. Z-up -> Y-up is a -90deg rotation about X: (x, y, z) -> (x, z, -y).
  // Upside-down scans (-y) turn 180deg about Z: (x, y, z) -> (-x, -y, z).
  const ROTATIONS = {
    z: [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1],
    '-y': [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  };
  if (ROTATIONS[upAxis]) {
    for (const mesh of doc.getRoot().listMeshes()) transformMesh(mesh, ROTATIONS[upAxis]);
  }
  const b = getBounds(root);
  const h = b.max[1] - b.min[1];
  const k = 1 / h;
  const t = [-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2];
  const m = [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, t[0] * k, t[1] * k, t[2] * k, 1];
  for (const mesh of doc.getRoot().listMeshes()) transformMesh(mesh, m);

  if (normalMap) {
    const size = variant.texture;
    await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 85 }));
  }
  // 16-bit positions in HD keep fine surface detail; 14 is plenty when simplified.
  await doc.transform(
    quantize({ quantizePosition: variant.normals ? 16 : 14, quantizeNormal: 10 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  const out = path.join(OUT, `${name}${variant.suffix}.glb`);
  await io.write(out, doc);
  console.log(`${path.basename(out)}: ${countTris(doc)} tris`);
}

function countTris(doc) {
  let t = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) t += (p.getIndices()?.getCount() ?? 0) / 3;
  return Math.round(t);
}

// Simplify until we hit the triangle target, loosening the error bound if needed.
function simplifyTo(doc, target) {
  return async (d) => {
    // Each pass works on the result of the last, so recompute the ratio every time.
    for (const error of [0.001, 0.005, 0.02, 0.05]) {
      const ratio = Math.min(1, target / countTris(d));
      if (ratio >= 0.95) return;
      await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error }));
    }
  };
}
