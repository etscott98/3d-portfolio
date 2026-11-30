'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hall } from '@/lib/gallery';
import { GUST_GLSL, windTime } from './wind';

/**
 * Ivy on the walls: vines climbing from the floor and trailing down from the
 * cornice in every bay, grown procedurally and steered around the windows
 * and pilasters. Stems are thin tubes merged into one mesh; leaves are one
 * instanced mesh of five-lobed ivy leaves painted in code. Leaves flutter
 * a little in the gusts; the vines themselves hold still, as ivy does.
 */

const W = hall.halfWidth;
const H = hall.wallHeight;
const LAYER = 1; // Kept out of the floor reflection, like the potted plants.

interface Leaf {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  size: number;
  shade: number;
}

/** Bay spans between pilasters, and windows to grow around (right wall only). */
function bays() {
  const out: { z0: number; z1: number; window: boolean }[] = [];
  for (let z = hall.startZ - 2; z - hall.bay > hall.endZ; z -= hall.bay) out.push({ z0: z - hall.bay + 0.42, z1: z - 0.42, window: true });
  return out;
}

function grow(seed: number) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const leaves: Leaf[] = [];
  const stems: THREE.BufferGeometry[] = [];

  const inWindow = (side: number, z: number, y: number, c: number) => side > 0 && Math.abs(z - c) < 0.75 && y > 2.55 && y < 4.6;

  for (const side of [-1, 1]) {
    // Faces into the hall: the leaf plane's +Z turned to point away from the wall.
    const wallTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -side * (Math.PI / 2));
    for (const bay of bays()) {
      const c = (bay.z0 + bay.z1) / 2;
      // Two climbers from the floor near the pilasters, and a curtain from the cornice.
      // target: the heading each vine drifts back to (0 = straight up or down, ±π/2 = along the wall).
      const starts: { z: number; y: number; dir: number; length: number; target: number }[] = [
        { z: bay.z1 - 0.1 - rnd() * 0.4, y: 0.25, dir: 1, length: 2.6 + rnd() * 2.0, target: -0.25 },
        { z: bay.z0 + 0.1 + rnd() * 0.4, y: 0.25, dir: 1, length: 2.6 + rnd() * 2.0, target: 0.25 },
        { z: c + (rnd() - 0.5) * 2, y: 0.25, dir: 1, length: 1.2 + rnd() * 1.4, target: 0 },
        // A garland under the cornice, run along the bay from each end.
        { z: bay.z0 + 0.05, y: H - 0.42, dir: 1, length: (bay.z1 - bay.z0) * 0.7, target: Math.PI / 2 },
        { z: bay.z1 - 0.05, y: H - 0.5, dir: 1, length: (bay.z1 - bay.z0) * 0.7, target: -Math.PI / 2 },
      ];
      const trailing = 5 + Math.floor(rnd() * 4);
      for (let i = 0; i < trailing; i++) {
        starts.push({ z: bay.z0 + rnd() * (bay.z1 - bay.z0), y: H - 0.42 - rnd() * 0.1, dir: -1, length: 0.5 + rnd() * 2.0, target: 0 });
      }

      // Each vine is a wandering walk on the wall; many branch, some twice over.
      const queue = starts.map((st) => ({ ...st, angle: st.target, depth: 0 }));
      while (queue.length) {
        const v = queue.pop()!;
        const pts: THREE.Vector3[] = [];
        let z = v.z;
        let y = v.y;
        let a = v.angle;
        const step = 0.05;
        const n = Math.floor(v.length / step);
        for (let i = 0; i < n; i++) {
          // Wander, with a pull back toward the vine's heading.
          a += (rnd() - 0.5) * 0.5 - (a - v.target) * 0.08;
          let nz = z + Math.sin(a) * step;
          const ny = y + Math.cos(a) * step * v.dir;
          // Turn back from pilasters and windows instead of growing through them.
          if (nz < bay.z0 || nz > bay.z1 || inWindow(side, nz, ny, c)) {
            a = -a;
            nz = z;
            if (inWindow(side, nz, ny, c)) break;
          }
          if (ny < 0.2 || ny > H - 0.3) break;
          z = nz;
          y = ny;
          pts.push(new THREE.Vector3(side * (W - 0.012), y, z));
          const t = i / n;

          // Leaves: two to four per step, larger on old growth, smaller at the tip.
          const count = 2 + Math.floor(rnd() * 3);
          for (let k = 0; k < count; k++) {
            const size = (0.19 - 0.09 * t) * (0.75 + rnd() * 0.5) * (v.depth ? 0.85 : 1);
            const tilt = 0.25 + rnd() * 0.6; // lifted off the wall
            const roll = (v.dir > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 2.0; // tip up, or down when trailing
            const q = wallTurn
              .clone()
              .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll))
              .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -tilt));
            // Sit to one side of the stem, off the wall by enough not to clip it.
            const offZ = (k % 2 ? -1 : 1) * (0.02 + rnd() * 0.07);
            const off = 0.015 + size * 0.5 * Math.sin(tilt);
            const position = new THREE.Vector3(side * (W - off - k * 0.004), y + (rnd() - 0.3) * 0.07, z + offZ);
            if (inWindow(side, position.z, position.y, c)) continue;
            leaves.push({ position, quaternion: q, size, shade: rnd() });
          }

          if (v.depth < 3 && i > 6 && rnd() < 0.06) {
            // Off the garland, branches trail straight down.
            const garland = Math.abs(v.target) > 1;
            queue.push({
              z,
              y,
              dir: garland ? -1 : v.dir,
              target: garland ? 0 : v.target,
              angle: garland ? 0 : a + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.5),
              length: garland ? 0.4 + rnd() * 1.6 : (n - i) * step * (0.4 + rnd() * 0.4),
              depth: v.depth + 1,
            });
          }
        }
        if (pts.length > 3) {
          const curve = new THREE.CatmullRomCurve3(pts);
          const g = new THREE.TubeGeometry(curve, Math.max(4, Math.floor(pts.length / 2)), v.depth ? 0.005 : 0.008, 3, false);
          g.deleteAttribute('uv');
          stems.push(g);
        }
      }
    }
  }
  return { leaves, stem: mergeGeometries(stems) };
}

/** A five-lobed ivy leaf, painted once: deep green, paler veins, darker edge. */
function leafTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size * 0.56; // where the stalk joins
  // Lobes: tip, two side lobes, two small basal lobes; a notch at the stalk.
  const lobes = [
    [Math.PI / 2, 1],
    [Math.PI / 2 + 1.15, 0.72],
    [Math.PI / 2 - 1.15, 0.72],
    [Math.PI / 2 + 2.25, 0.5],
    [Math.PI / 2 - 2.25, 0.5],
  ];
  const radius = (th: number) => {
    let r = 0.22;
    for (const [a, l] of lobes) {
      const d = Math.atan2(Math.sin(th - a), Math.cos(th - a));
      r = Math.max(r, l * Math.exp(-((d / 0.5) ** 2)) + 0.18);
    }
    return r * size * 0.42;
  };
  ctx.beginPath();
  for (let i = 0; i <= 180; i++) {
    const th = (i / 180) * Math.PI * 2;
    const r = radius(th);
    // Canvas y runs down; the leaf's tip points up.
    ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(th) * r, cy - Math.sin(th) * r);
  }
  ctx.closePath();
  const fill = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.45);
  fill.addColorStop(0, '#5d7a38');
  fill.addColorStop(0.7, '#3f5a26');
  fill.addColorStop(1, '#2c4219');
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(190, 210, 150, 0.45)';
  ctx.lineCap = 'round';
  for (const [a, l] of lobes) {
    ctx.lineWidth = 3.2 * (l as number);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const r = radius(a as number) * 0.92;
    ctx.quadraticCurveTo(cx + Math.cos(a as number) * r * 0.5 + 4, cy - Math.sin(a as number) * r * 0.5, cx + Math.cos(a as number) * r, cy - Math.sin(a as number) * r);
    ctx.stroke();
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function leafMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55, metalness: 0 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;\n' + GUST_GLSL)
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        {
          vec3 root = (modelMatrix * instanceMatrix[3]).xyz;
          float ph = root.y * 3.1 + root.z * 2.3;
          float gust = windGust(root, uWindTime);
          // Leaves lift and settle on their stalks; the tip moves most.
          float lift = (position.y + 0.1) * (0.05 + 0.12 * gust) * sin(uWindTime * (1.6 + fract(ph) * 0.8) + ph);
          transformed.z += lift;
        }`,
      );
  };
  m.customProgramCacheKey = () => 'ivy-leaf';
  return m;
}

/** The clock is advanced by the potted plants (and held still with reduced motion). */
export default function Ivy() {
  const { leaves, stems } = useMemo(() => {
    const { leaves: list, stem } = grow(29);
    // Leaf plane: 1 × 1, stalk at the origin (the texture's join point).
    const plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.06, 0);
    const mesh = new THREE.InstancedMesh(plane, leafMaterial(), list.length);
    const m = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    const color = new THREE.Color();
    list.forEach((l, i) => {
      mesh.setMatrixAt(i, m.compose(l.position, l.quaternion, scale.setScalar(l.size)));
      // A tint over the painted leaf: from deep shade to young, yellower leaves.
      mesh.setColorAt(i, color.setHSL(0.17 + l.shade * 0.1, 0.35, 0.62 + l.shade * 0.3));
    });
    mesh.receiveShadow = true;
    mesh.layers.set(LAYER);
    mesh.computeBoundingSphere();
    const stemMesh = new THREE.Mesh(stem, new THREE.MeshStandardMaterial({ color: '#4a3b28', roughness: 0.9 }));
    stemMesh.layers.set(LAYER);
    return { leaves: mesh, stems: stemMesh };
  }, []);

  useEffect(
    () => () => {
      leaves.geometry.dispose();
      (leaves.material as THREE.MeshStandardMaterial).map?.dispose();
      (leaves.material as THREE.Material).dispose();
      leaves.dispose();
      stems.geometry.dispose();
      (stems.material as THREE.Material).dispose();
    },
    [leaves, stems],
  );

  return (
    <>
      <primitive object={stems} />
      <primitive object={leaves} />
    </>
  );
}
