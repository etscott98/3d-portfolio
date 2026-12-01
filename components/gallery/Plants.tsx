'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { hall } from '@/lib/gallery';
import Ivy from './Ivy';
import Overgrowth from './Overgrowth';
import { usePlinths, type PlinthBox } from './plinths';
import { GUST_GLSL, windTime } from './wind';

/**
 * A gallery nature has started to take back: potted plants left where they
 * stood along the walls, ferns crowding the foot of every plinth and rooted
 * here and there along the walls, ivy over walls, pilasters and plinths
 * (Ivy.tsx), and moss and damp creeping across floor and plaster
 * (Overgrowth.tsx). Plant models are photo scans from Poly Haven (CC0),
 * built by scripts/build-plants.mjs.
 *
 * Leaves and stems sway in a soft draught: a slow sway that grows with
 * height, gusts that roll down the hall, and a quicker flutter at the tips.
 * Each plant has its own phase, so no two move together. Desktop only.
 */

const MODELS = {
  urn: '/models/plants/potted_plant_01.glb',
  leafy: '/models/plants/potted_plant_02.glb',
  fern: '/models/plants/fern_02.glb',
} as const;
type Kind = keyof typeof MODELS;


/** A copy of `mat` that sways in the draught. `height` is the plant's height; `reach` its spread (ferns). */
function windMaterial(mat: THREE.Material, height: number, reach: number, strength: number) {
  const m = mat.clone() as THREE.MeshStandardMaterial;
  m.side = THREE.DoubleSide;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTime;
    shader.uniforms.uWindShape = { value: new THREE.Vector3(height, reach, strength) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nuniform vec3 uWindShape;\n' + GUST_GLSL)
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        {
          // Where this plant stands, for its own phase and the travelling gusts.
          #ifdef USE_INSTANCING
            vec3 root = (modelMatrix * instanceMatrix[3]).xyz;
          #else
            vec3 root = modelMatrix[3].xyz;
          #endif
          float ph = root.x * 0.71 + root.z * 0.37;
          float t = uWindTime;
          // How free this vertex is: nothing at the soil, most at the tips.
          float h = clamp(position.y / uWindShape.x, 0.0, 1.0);
          float r = clamp(length(position.xz) / uWindShape.y, 0.0, 1.0);
          float w = max(h * h, r * r * 0.8);
          // A gentle sway, stronger in the gusts; leaves flutter a little on their own.
          float gust = windGust(root, t);
          float sway = sin(t * 0.55 + ph) * 0.7 + sin(t * 1.3 + ph * 1.7) * 0.2;
          float s = uWindShape.z * w * gust;
          transformed.x += sway * s;
          transformed.z += cos(t * 0.45 + ph * 1.3) * s * 0.6;
          float flutter = sin(t * 3.1 + dot(position, vec3(23.0, 11.0, 19.0)) + ph) * uWindShape.z * 0.1 * w * (0.4 + gust);
          transformed.y += flutter;
          transformed.x += flutter * 0.6;
        }`,
      );
  };
  m.customProgramCacheKey = () => 'plant-wind';
  return m;
}

interface Part {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

/** Copy an attribute to plain floats (glTF quantized attributes would clamp under a transform). */
function toFloat(attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const out = new Float32Array(attr.count * attr.itemSize);
  for (let i = 0; i < attr.count; i++) for (let c = 0; c < attr.itemSize; c++) out[i * attr.itemSize + c] = attr.getComponent(i, c);
  return new THREE.BufferAttribute(out, attr.itemSize);
}

/** A mesh's geometry with its node transform baked in, so y is height above the pot's base. */
function bake(mesh: THREE.Mesh) {
  const g = mesh.geometry.clone();
  for (const name of ['position', 'normal'] as const) {
    const a = g.getAttribute(name);
    if (a) g.setAttribute(name, toFloat(a as THREE.BufferAttribute));
  }
  g.applyMatrix4(mesh.matrixWorld);
  return g;
}

/** The parts of each model, ready to place: [variant][part]. */
function useParts(kind: Kind): Part[][] {
  const { scene } = useGLTF(MODELS[kind]);
  return useMemo(() => {
    scene.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    scene.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
    const box = new THREE.Box3();

    if (kind === 'fern') {
      // Four ferns in one file: each becomes its own variant, centred on its root.
      return meshes.map((mesh) => {
        const g = bake(mesh);
        box.setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
        const c = box.getCenter(new THREE.Vector3());
        g.translate(-c.x, -box.min.y, -c.z);
        return [{ geometry: g, material: windMaterial(mesh.material as THREE.Material, 0.4, 0.55, 0.03) }];
      });
    }

    const height = kind === 'urn' ? 1.34 : 0.84;
    return [
      meshes.map((mesh) => {
        const sways = /leaves|stem/.test(mesh.name);
        const geometry = bake(mesh);
        const material = sways
          ? windMaterial(mesh.material as THREE.Material, height, 0.5, kind === 'urn' ? 0.035 : 0.025)
          : (mesh.material as THREE.Material);
        return { geometry, material };
      }),
    ];
  }, [scene, kind]);
}

interface Spot {
  kind: Kind;
  variant: number;
  position: [number, number, number];
  rotation: number;
  scale: number;
}

/** Along both walls: a potted plant in each bay, ferns banked around each pilaster. */
function layout(plinths: PlinthBox[]): Spot[] {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const W = hall.halfWidth;
  const out: Spot[] = [];
  const fern = (x: number, z: number, scale: number) =>
    out.push({ kind: 'fern', variant: Math.floor(rnd() * 4), position: [x, 0, z], rotation: rnd() * Math.PI * 2, scale });

  let bay = 0;
  for (let z = hall.startZ - 2; z > hall.endZ + 1; z -= hall.bay, bay++) {
    for (const side of [-1, 1]) {
      // A few ferns have rooted where the floor meets the wall, here and there.
      if (rnd() < 0.4) {
        const n = 1 + Math.floor(rnd() * 3);
        const at = z - rnd() * hall.bay;
        for (let i = 0; i < n; i++) fern(side * (W - 0.4 - rnd() * 0.3), at + (rnd() - 0.5) * 1.2, 1.3 + rnd() * 0.8);
      }
      const c = z - hall.bay / 2;
      // Pots left where they were, not in every bay.
      if (c < hall.endZ + 1.5 || rnd() < 0.35) continue;
      const kind: Kind = (bay + (side > 0 ? 1 : 0)) % 2 ? 'urn' : 'leafy';
      out.push({
        kind,
        variant: 0,
        position: [side * (W - 0.6 - rnd() * 0.3), 0, c + (rnd() - 0.5) * 3],
        rotation: rnd() * Math.PI * 2,
        scale: kind === 'urn' ? 1.25 + rnd() * 0.25 : 1.45 + rnd() * 0.25,
      });
    }
  }

  // Ferns crowding the foot of each plinth, thicker at the back and corners.
  for (const p of plinths) {
    const n = 6 + Math.floor(rnd() * 4);
    const cos = Math.cos(p.rotationY);
    const sin = Math.sin(p.rotationY);
    for (let i = 0; i < n; i++) {
      // A point just outside the plinth's edge, in its own frame.
      const a = rnd() * Math.PI * 2;
      const front = Math.sin(a) > 0.3; // the side you approach from: keep it mostly clear
      if (front && rnd() > 0.2) continue;
      const ex = Math.cos(a) * (p.w / 2 + 0.12 + rnd() * 0.25);
      const ez = Math.sin(a) * (p.d / 2 + 0.12 + rnd() * 0.25);
      const lx = Math.max(-p.w / 2 - 0.4, Math.min(p.w / 2 + 0.4, ex));
      const lz = Math.max(-p.d / 2 - 0.4, Math.min(p.d / 2 + 0.4, ez));
      fern(p.x + lx * cos + lz * sin, p.z - lx * sin + lz * cos, (front ? 0.9 : 1.2) + rnd() * 0.8);
    }
  }
  return out;
}

const PLANT_LAYER = 1;

/** Length of hall drawn as one batch: small enough that batches out of view are skipped. */
const CHUNK = 12;

/**
 * One instanced mesh per (stretch of hall, kind, variant, part): a few dozen
 * draw calls for the whole planting instead of hundreds.
 */
function Batch({ part, spots }: { part: Part; spots: Spot[] }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(part.geometry, part.material, spots.length);
    const o = new THREE.Object3D();
    spots.forEach((s, i) => {
      o.position.set(...s.position);
      o.rotation.set(0, s.rotation, 0);
      o.scale.setScalar(s.scale);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.receiveShadow = true;
    // Kept out of the floor's reflection pass (which sees layer 0 only): it
    // would draw every leaf twice for a blurred hint at the wall's foot.
    m.layers.set(PLANT_LAYER);
    m.computeBoundingSphere();
    return m;
  }, [part, spots]);
  useEffect(() => () => {
    mesh.dispose();
  }, [mesh]);
  return <primitive object={mesh} />;
}

function Planting({ still }: { still: boolean }) {
  const plinths = usePlinths();
  const models = { urn: useParts('urn'), leafy: useParts('leafy'), fern: useParts('fern') };
  const batches = useMemo(() => {
    const groups = new Map<string, Spot[]>();
    for (const spot of layout(plinths)) {
      const chunk = Math.floor((hall.startZ - spot.position[2]) / CHUNK);
      const key = `${chunk}:${spot.kind}:${spot.variant % models[spot.kind].length}`;
      groups.set(key, [...(groups.get(key) ?? []), spot]);
    }
    return [...groups.entries()].flatMap(([key, spots]) => {
      const [, kind, variant] = key.split(':');
      return models[kind as Kind][Number(variant)].map((part, i) => ({ key: `${key}:${i}`, part, spots }));
    });
    // Models are stable once loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [models.urn, models.leafy, models.fern, plinths]);
  const camera = useThree((st) => st.camera);
  useEffect(() => {
    camera.layers.enable(PLANT_LAYER);
  }, [camera]);
  useFrame(({ clock }) => {
    if (!still) windTime.value = clock.elapsedTime;
  });
  return (
    <group>
      {batches.map((b) => (
        <Batch key={b.key} part={b.part} spots={b.spots} />
      ))}
    </group>
  );
}

/** Mounted a moment after the statues, so the greenery never delays them. */
export default function Plants({ still }: { still: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 2500);
    return () => clearTimeout(id);
  }, []);
  return ready ? (
    <>
      <Overgrowth />
      <Planting still={still} />
      <Ivy />
    </>
  ) : null;
}
