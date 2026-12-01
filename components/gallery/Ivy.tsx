'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hall } from '@/lib/gallery';
import { usePlinths, type PlinthBox } from './plinths';
import { GUST_GLSL, windTime } from './wind';

/**
 * Ivy reclaiming the gallery. Vines are grown procedurally over flat
 * surfaces (wall bays, pilaster fronts, plinth faces) and steered around the
 * windows; how much each surface gets varies, from bare plaster to a pilaster
 * swallowed whole, so it reads as years of neglect rather than decoration.
 *
 * Leaves are real photographs (cut from a Poly Haven scan by
 * scripts/build-ivy-leaves.mjs), drawn as instanced cards with a normal map,
 * layered so the inner ones sit darker in the shade of the outer ones.
 */

const W = hall.halfWidth;
const H = hall.wallHeight;
const LAYER = 1; // Kept out of the floor reflection, like the potted plants.
const CHUNK = 12; // Metres of hall per draw batch, so batches out of view are skipped.
const CELLS = 8; // Leaf photos in the sprite sheet.

/** A flat surface vines can grow on: a rectangle in (u, v), facing `normal`. */
interface Surface {
  origin: THREE.Vector3;
  u: THREE.Vector3; // along the surface
  v: THREE.Vector3; // up
  normal: THREE.Vector3;
  size: [number, number];
  /** Places vines may not grow (windows), in (u, v). */
  avoid?: (u: number, v: number) => boolean;
}

interface Seed {
  u: number;
  v: number;
  /** Heading in radians: 0 grows up, π down, ±π/2 along. */
  heading: number;
  length: number;
  /** Chance per step of branching. */
  branch: number;
  /** Leaves per step. */
  density: number;
}

interface Leaf {
  matrix: THREE.Matrix4;
  cell: number;
  shade: number;
  hue: number;
  z: number;
}

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Grow vines from seeds over a surface, adding leaves and stem curves. */
function growOn(surface: Surface, seeds: Seed[], rnd: () => number, leaves: Leaf[], stems: THREE.BufferGeometry[]) {
  const { origin, u: U, v: V, normal: N, size } = surface;
  const base = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(U, V, N));
  const at = (u: number, v: number, out: number) => origin.clone().addScaledVector(U, u).addScaledVector(V, v).addScaledVector(N, out);
  const blocked = (u: number, v: number) => u < 0.02 || u > size[0] - 0.02 || v < 0.02 || v > size[1] - 0.02 || !!surface.avoid?.(u, v);

  const queue = seeds.map((s) => ({ ...s, angle: s.heading, depth: 0 }));
  const q = new THREE.Quaternion();
  const roll = new THREE.Quaternion();
  const tiltQ = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const X = new THREE.Vector3(1, 0, 0);
  let guard = 0;

  while (queue.length && guard++ < 4000) {
    const vine = queue.pop()!;
    let { u, v, angle } = vine;
    const step = 0.055;
    const n = Math.floor(vine.length / step);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) {
      // Wander, with a pull back toward the vine's heading.
      angle += (rnd() - 0.5) * 0.55 - Math.atan2(Math.sin(angle - vine.heading), Math.cos(angle - vine.heading)) * 0.07;
      const nu = u + Math.sin(angle) * step;
      const nv = v + Math.cos(angle) * step;
      if (blocked(nu, nv)) {
        // Turn away and try again next step; give up if hemmed in.
        angle += Math.PI * (0.4 + rnd() * 0.4) * (rnd() < 0.5 ? 1 : -1);
        if (rnd() < 0.15) break;
        continue;
      }
      u = nu;
      v = nv;
      pts.push(at(u, v, 0.008));
      const age = 1 - i / n; // old growth near the root: bigger leaves

      for (let k = 0; k < vine.density; k++) {
        // Layered: the first leaves hug the surface, later ones stand proud of it.
        const layer = rnd();
        const s = (0.09 + 0.08 * age) * (0.7 + rnd() * 0.6);
        const tilt = 0.3 + layer * 0.7 + rnd() * 0.2;
        const lu = u + (rnd() - 0.5) * 0.16;
        const lv = v + (rnd() - 0.5) * 0.12;
        if (blocked(lu, lv)) continue;
        // Leaves turn their faces out toward the light; tips droop on curtains.
        const r = (Math.abs(vine.heading) > 2 ? Math.PI : 0) + (rnd() - 0.5) * 1.6;
        q.copy(base).multiply(roll.setFromAxisAngle(Z, r)).multiply(tiltQ.setFromAxisAngle(X, tilt));
        const out = 0.006 + 0.3 * s * Math.sin(tilt) + layer * 0.06;
        const m = new THREE.Matrix4().compose(at(lu, lv, out), q, scale.set(rnd() < 0.5 ? s : -s, s, s));
        leaves.push({ matrix: m, cell: Math.floor(rnd() * CELLS), shade: layer, hue: rnd(), z: origin.z + U.z * lu });
      }

      if (vine.depth < 3 && i > 6 && rnd() < vine.branch) {
        const side = rnd() < 0.5 ? -1 : 1;
        const along = Math.abs(Math.sin(vine.heading)) > 0.9;
        const heading = along && rnd() < 0.7 ? Math.PI : vine.heading + side * (0.5 + rnd() * 0.6);
        queue.push({
          ...vine,
          u,
          v,
          // Branches off a run along the cornice hang down; others fan out.
          heading,
          angle: heading,
          length: (n - i) * step * (0.35 + rnd() * 0.5) + 0.3,
          depth: vine.depth + 1,
        });
      }
    }
    if (pts.length > 3) {
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(3, pts.length >> 1), vine.depth ? 0.005 : 0.011, 3, false);
      g.deleteAttribute('uv');
      stems.push(g);
    }
  }
}

/** Every surface in the hall, and how far the ivy has got on it. */
function plan(plinths: PlinthBox[]) {
  const rnd = rng(41);
  const leaves: Leaf[] = [];
  const stems: THREE.BufferGeometry[] = [];

  for (let zp = hall.startZ - 2; zp - hall.bay > hall.endZ; zp -= hall.bay) {
    for (const side of [-1, 1]) {
      const N = new THREE.Vector3(-side, 0, 0);
      const z0 = zp - 0.33;
      const len = hall.bay - 0.66;
      const c = len / 2;
      // Windows (right wall): leave the glass clear.
      const avoid = side > 0 ? (u: number, v: number) => Math.abs(u - c) < 0.68 && v > 2.62 && v < 4.5 : undefined;
      const wall: Surface = { origin: new THREE.Vector3(side * (W - 0.004), 0, z0), u: new THREE.Vector3(0, 0, -1), v: new THREE.Vector3(0, 1, 0), normal: N, size: [len, H - 0.32], avoid };

      // Bare, a foothold, or taken over.
      const roll = rnd();
      const seeds: Seed[] = [];
      if (roll > 0.22) {
        const heavy = roll > 0.62;
        // From the corners where wall meets pilaster: the classic foothold.
        for (const u of [0.1, len - 0.1]) {
          if (rnd() < (heavy ? 0.95 : 0.6))
            seeds.push({ u, v: 0.1, heading: (u < c ? 1 : -1) * 0.3, length: heavy ? 3 + rnd() * 1.8 : 1.2 + rnd() * 1.6, branch: heavy ? 0.09 : 0.05, density: heavy ? 3 : 2 });
        }
        // A curtain from the cornice, hung off a run along it.
        if (heavy || rnd() < 0.5) {
          const from = rnd() < 0.5;
          seeds.push({ u: from ? 0.1 : len - 0.1, v: H - 0.45, heading: (from ? 1 : -1) * (Math.PI / 2), length: len * (0.5 + rnd() * 0.5), branch: heavy ? 0.13 : 0.07, density: 2 });
        }
        if (heavy && rnd() < 0.6) seeds.push({ u: c + (rnd() - 0.5) * 2, v: 0.1, heading: 0, length: 1.5 + rnd() * 2, branch: 0.06, density: 2 });
      }
      growOn(wall, seeds, rnd, leaves, stems);

      // Some pilasters are swallowed whole, base to capital.
      if (rnd() < 0.4) {
        const pil: Surface = { origin: new THREE.Vector3(side * (W - 0.225), 0, zp + 0.31), u: new THREE.Vector3(0, 0, -1), v: new THREE.Vector3(0, 1, 0), normal: N, size: [0.62, H - 0.45] };
        growOn(pil, [0.15, 0.47].map((u) => ({ u, v: 0.1, heading: 0, length: 2.5 + rnd() * 2.2, branch: 0.1, density: 3 })), rnd, leaves, stems);
      }
    }
  }

  // Plinths: ivy has started up a face or two of most of them.
  const up = new THREE.Vector3(0, 1, 0);
  for (const p of plinths) {
    const rot = new THREE.Quaternion().setFromAxisAngle(up, p.rotationY);
    const faces: { n: [number, number, number]; u: [number, number, number]; w: number; off: number }[] = [
      { n: [0, 0, 1], u: [1, 0, 0], w: p.w, off: p.d / 2 },
      { n: [1, 0, 0], u: [0, 0, -1], w: p.d, off: p.w / 2 },
      { n: [0, 0, -1], u: [-1, 0, 0], w: p.w, off: p.d / 2 },
      { n: [-1, 0, 0], u: [0, 0, 1], w: p.d, off: p.w / 2 },
    ];
    for (const f of faces) {
      if (rnd() < 0.45) continue;
      const N = new THREE.Vector3(...f.n).applyQuaternion(rot);
      const U = new THREE.Vector3(...f.u).applyQuaternion(rot);
      const origin = new THREE.Vector3(p.x, 0, p.z).addScaledVector(N, f.off + 0.002).addScaledVector(U, -f.w / 2);
      const u = rnd() < 0.5 ? 0.06 : f.w - 0.06; // from a corner
      growOn(
        { origin, u: U, v: up, normal: N, size: [f.w, p.h - 0.06] },
        [{ u, v: 0.04, heading: (u < f.w / 2 ? 1 : -1) * (0.4 + rnd() * 0.5), length: 0.5 + rnd() * 0.9, branch: 0.08, density: 2 }],
        rnd,
        leaves,
        stems,
      );
    }
  }

  return { leaves, stem: stems.length ? mergeGeometries(stems) : null };
}

function useLeafMaterial() {
  const maps = useTexture({ map: '/textures/ivy/leaves_color.webp', normalMap: '/textures/ivy/leaves_normal.webp' });
  return useMemo(() => {
    maps.map.colorSpace = THREE.SRGBColorSpace;
    maps.map.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ ...maps, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.62, normalScale: new THREE.Vector2(0.9, 0.9) });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aCell;\nuniform float uWindTime;\n' + GUST_GLSL)
        .replace(
          '#include <uv_vertex>',
          /* glsl */ `#include <uv_vertex>
          {
            // This leaf's photo in the 4 x 2 sprite sheet.
            vec2 cellUv = (uv + vec2(mod(aCell, 4.0), 1.0 - floor(aCell / 4.0))) / vec2(4.0, 2.0);
            vMapUv = cellUv;
            vNormalMapUv = cellUv;
          }`,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `#include <begin_vertex>
          {
            vec3 root = (modelMatrix * instanceMatrix[3]).xyz;
            float ph = root.y * 3.1 + root.z * 2.3 + root.x;
            float gust = windGust(root, uWindTime);
            // Leaves stir on their stalks in the draught; the tip moves most.
            transformed.z += (position.y + 0.2) * (0.03 + 0.08 * gust) * sin(uWindTime * (1.3 + fract(ph) * 0.7) + ph);
          }`,
        );
    };
    m.customProgramCacheKey = () => 'ivy-photo-leaf';
    return m;
  }, [maps]);
}

/** The draught's clock is advanced by the potted plants (and held still with reduced motion). */
export default function Ivy() {
  const plinths = usePlinths();
  const material = useLeafMaterial();

  const { batches, stems } = useMemo(() => {
    const { leaves, stem } = plan(plinths);
    // Leaf card: 1 × 1, the stalk joining at (0.5, 0.3), as in the sprite sheet.
    const card = new THREE.PlaneGeometry(1, 1).translate(0, 0.2, 0);
    const color = new THREE.Color();
    const groups = new Map<number, Leaf[]>();
    for (const l of leaves) {
      const k = Math.floor((hall.startZ - l.z) / CHUNK);
      groups.set(k, [...(groups.get(k) ?? []), l]);
    }
    const out = [...groups.values()].map((list) => {
      const geometry = card.clone();
      geometry.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(list.map((l) => l.cell)), 1));
      const mesh = new THREE.InstancedMesh(geometry, material, list.length);
      list.forEach((l, i) => {
        mesh.setMatrixAt(i, l.matrix);
        // Inner leaves sit in the shade of the outer ones; some are younger and yellower.
        const b = 0.42 + 0.58 * l.shade;
        mesh.setColorAt(i, color.setRGB(b * (0.92 + l.hue * 0.12), b, b * (0.8 + (1 - l.hue) * 0.15)));
      });
      mesh.receiveShadow = true;
      mesh.layers.set(LAYER);
      mesh.computeBoundingSphere();
      return mesh;
    });
    let stemMesh: THREE.Mesh | null = null;
    if (stem) {
      stemMesh = new THREE.Mesh(stem, new THREE.MeshStandardMaterial({ color: '#3b2f22', roughness: 0.95 }));
      stemMesh.layers.set(LAYER);
    }
    card.dispose();
    return { batches: out, stems: stemMesh, count: leaves.length };
  }, [plinths, material]);

  useEffect(
    () => () => {
      for (const b of batches) {
        b.geometry.dispose();
        b.dispose();
      }
      stems?.geometry.dispose();
      (stems?.material as THREE.Material | undefined)?.dispose();
    },
    [batches, stems],
  );

  return (
    <>
      {stems && <primitive object={stems} />}
      {batches.map((b, i) => (
        <primitive key={i} object={b} />
      ))}
    </>
  );
}
