// Potted plants and ferns for the gallery (Poly Haven, CC0), made web-ready.
//
//   node scripts/build-plants.mjs
//
// Input:  assets-src/plants/raw/<name>/<name>_1k.gltf  (from polyhaven.com, gitignored)
// Output: public/models/plants/<name>.glb
//
// Real-world scale (metres) is kept. Hidden detail (pebbles, soil) is
// simplified hard; leaves gently, since they are what you look at.
// Textures become WebP, geometry is quantized and meshopt-compressed.
import { mkdirSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { simplifyPrimitive, quantize, meshopt, dedup, prune, weld, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const RAW = 'assets-src/plants/raw';
const OUT = 'public/models/plants';

// [ratio of triangles to keep, error allowed (fraction of size)], by node-name suffix.
// Seen from standing height a few metres off, leaf curvature and the pebbles
// and soil under the leaves barely show; there are ~80 plants in the hall.
const CONFIG = {
  potted_plant_01: { pebbles: [0.02, 0.2], leaves: [0.15, 0.03], stem: [0.4, 0.01] },
  potted_plant_02: { dirt: [0.02, 0.2], leaves: [0.6, 0.01] },
  fern_02: {},
  // Flowering ground cover: colour at the foot of plinths and walls.
  periwinkle_plant: { _01_LOD0: [0.3, 0.02], _02_LOD0: [0.3, 0.02], _03_LOD0: [0.45, 0.02], _04_LOD0: [0.5, 0.02], _05_LOD0: [0.6, 0.02] },
  flower_gazania: { _h_LOD0: [0.5, 0.02], _g_LOD0: [0.5, 0.02], _f_LOD0: [0.5, 0.02], _e_LOD0: [0.6, 0.02] },
  shrub_sorrel_01: {},
};
// Only these get built when names are passed: node scripts/build-plants.mjs periwinkle_plant
const ONLY = process.argv.slice(2);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
mkdirSync(OUT, { recursive: true });

for (const [name, ratios] of Object.entries(CONFIG).filter(([n]) => !ONLY.length || ONLY.includes(n))) {
  const doc = await io.read(`${RAW}/${name}/${name}_1k.gltf`);
  await doc.transform(dedup(), weld());
  // Simplify the meshes named in CONFIG (matched by their node's name).
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    const key = mesh && Object.keys(ratios).find((k) => node.getName().endsWith(k));
    if (!key) continue;
    for (const prim of mesh.listPrimitives()) {
      const before = prim.getIndices().getCount() / 3;
      simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: ratios[key][0], error: ratios[key][1] });
      console.log(`  ${node.getName()}: ${before} -> ${prim.getIndices().getCount() / 3} triangles`);
    }
  }
  await doc.transform(
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82, slots: /baseColor|normal|metallicRoughness|occlusion/ }),
    quantize({ quantizePosition: 14, quantizeTexcoord: 14, quantizeNormal: 10 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  await io.write(`${OUT}/${name}.glb`, doc);
  console.log(`${name} done`);
}
