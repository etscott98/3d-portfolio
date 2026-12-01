'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { hall } from '@/lib/gallery';
import { usePlinths } from './plinths';

/**
 * Neglect: moss and leaf litter creeping out from the foot of the walls and
 * gathered around each plinth, and damp, mossy staining rising up the
 * plaster. Each is a textured decal whose edge is cut by noise in world
 * space, so patches have organic outlines and never show a rectangle.
 * Textures: Poly Haven (CC0) forest_leaves_02 and worn_mossy_plasterwall.
 */

const W = hall.halfWidth;
const LENGTH = hall.startZ - hall.endZ;
const MID_Z = (hall.startZ + hall.endZ) / 2;
const LAYER = 1; // Out of the floor reflection.
const T = '/textures/hall';

/** Value-noise fbm in GLSL. */
const NOISE = /* glsl */ `
  float ogHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ogNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(ogHash(i), ogHash(i + vec2(1, 0)), u.x), mix(ogHash(i + vec2(0, 1)), ogHash(i + vec2(1, 1)), u.x), u.y);
  }
  float ogFbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * ogNoise(p); p *= 2.03; a *= 0.5; }
    return v;
  }`;

type Shape = 'strip' | 'round' | 'band';

/**
 * A decal material. Texture coordinates come from world position (so
 * neighbouring patches tile seamlessly); `shape` says how coverage falls off
 * across the decal's own UVs, and noise breaks up the edge.
 */
function decal(maps: Record<string, THREE.Texture>, shape: Shape, tint: THREE.ColorRepresentation, scale: number) {
  const m = new THREE.MeshStandardMaterial({
    ...maps,
    color: tint,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const wall = shape === 'band';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOgWorld;\nvarying vec2 vOgUv;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vec3 ogW = (modelMatrix * vec4(position, 1.0)).xyz;
        vOgWorld = ogW;
        vOgUv = uv;
        vec2 ogP = ${wall ? 'ogW.zy' : 'ogW.xz'} * ${scale.toFixed(3)};
        vMapUv = ogP; vNormalMapUv = ogP; vRoughnessMapUv = ogP;`,
      );
    const fall =
      shape === 'strip'
        ? 'vOgUv.x' // 1 at the wall
        : shape === 'round'
          ? '1.0 - length(vOgUv - 0.5) * 2.0'
          : '1.0 - vOgUv.y'; // 1 at the floor
    const noise = wall ? 'ogFbm(vec2(vOgWorld.z * 0.9, vOgWorld.y * 0.35))' : 'ogFbm(vOgWorld.xz * 0.75)';
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOgWorld;\nvarying vec2 vOgUv;\n' + NOISE)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          float shape = clamp(${fall}, 0.0, 1.0);
          float n = ${noise};
          float cover = shape * 1.35 + (n - 0.5) * 1.4 - 0.3;
          diffuseColor.a *= smoothstep(0.0, 0.22, cover) * ${wall ? '0.85' : '1.0'};
        }`,
      );
  };
  m.customProgramCacheKey = () => `overgrowth-${shape}-${scale}`;
  return m;
}

function useMaps(slug: string) {
  const maps = useTexture({ map: `${T}/${slug}_color.webp`, normalMap: `${T}/${slug}_normal.webp`, roughnessMap: `${T}/${slug}_rough.webp` });
  return useMemo(() => {
    maps.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of Object.values(maps)) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
    }
    return maps;
  }, [maps]);
}

export default function Overgrowth() {
  const moss = useMaps('forest_leaves_02');
  const damp = useMaps('worn_mossy_plasterwall');
  const plinths = usePlinths();

  const { strip, round, band } = useMemo(
    () => ({
      strip: decal(moss, 'strip', '#c9c6ad', 0.55),
      round: decal(moss, 'round', '#c9c6ad', 0.55),
      band: decal(damp, 'band', '#a2957f', 0.4),
    }),
    [moss, damp],
  );
  useEffect(
    () => () => {
      strip.dispose();
      round.dispose();
      band.dispose();
    },
    [strip, round, band],
  );

  const layer = (o: THREE.Object3D | null) => o?.layers.set(LAYER);

  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side} rotation-y={side < 0 ? Math.PI : 0} position-z={side < 0 ? 2 * MID_Z : 0}>
          {/* Moss and litter along the foot of the wall. */}
          <mesh ref={layer} rotation-x={-Math.PI / 2} position={[W - 1.1, 0.004, MID_Z]} material={strip} receiveShadow>
            <planeGeometry args={[2.2, LENGTH]} />
          </mesh>
          {/* Damp rising up the plaster. */}
          <mesh ref={layer} rotation-y={-Math.PI / 2} position={[W - 0.003, 1.1, MID_Z]} material={band} receiveShadow>
            <planeGeometry args={[LENGTH, 2.2]} />
          </mesh>
        </group>
      ))}
      {/* Gathered around each plinth. */}
      {plinths.map((p, i) => (
        <mesh key={i} ref={layer} rotation={[-Math.PI / 2, 0, p.rotationY]} position={[p.x, 0.005, p.z]} material={round} receiveShadow>
          <planeGeometry args={[Math.max(p.w, p.d) + 2.4, Math.max(p.w, p.d) + 2.4]} />
        </mesh>
      ))}
    </group>
  );
}
