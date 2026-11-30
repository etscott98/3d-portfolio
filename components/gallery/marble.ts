import * as THREE from 'three';

/**
 * Procedural marble: a standard PBR material with veining computed in the
 * shader from world position. No textures to download, no UVs needed (the
 * scans have none), and every surface shares one compiled program.
 */
export interface MarbleOptions {
  base: THREE.ColorRepresentation;
  vein: THREE.ColorRepresentation;
  /** Vein frequency; higher means tighter veining. */
  scale?: number;
  /** How strongly veins show (0 to 1). */
  veinStrength?: number;
  roughness?: number;
  /** Draws a tile grid on top (for the floor). */
  tiles?: number;
  /**
   * Soft sheen at grazing angles. Marble is slightly translucent, so its edges
   * glow rather than going dark; a warm sheen stands in for that cheaply.
   */
  sheen?: number;
  /**
   * Depth of the fine crystalline grain bumped into the surface, in metres
   * (0 for none; real marble is about half a millimetre). Up close, marble
   * isn't smooth: it has a sugary micro-texture that catches light.
   */
  grain?: number;
}

const NOISE = /* glsl */ `
  varying vec3 vMarbleWorld;
  uniform vec3 uVein;
  uniform float uScale;
  uniform float uVeinStrength;
  uniform float uTiles;
  uniform float uGrain;

  float mHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float mNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(mHash(i + vec3(0,0,0)), mHash(i + vec3(1,0,0)), f.x),
                   mix(mHash(i + vec3(0,1,0)), mHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(mHash(i + vec3(0,0,1)), mHash(i + vec3(1,0,1)), f.x),
                   mix(mHash(i + vec3(0,1,1)), mHash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float mFbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * mNoise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  // Returns vein amount (0 to 1): thin turbulent lines plus soft cloudiness.
  float marbleVein(vec3 p) {
    float t = mFbm(p * 1.7);
    float lines = abs(sin((p.x * 0.8 + p.y * 1.3 + p.z * 0.6 + t * 6.0) * 1.6));
    float vein = 1.0 - smoothstep(0.0, 0.09, lines);
    float cloud = smoothstep(0.35, 0.85, mFbm(p * 0.6 + 7.0)) * 0.35;
    return clamp(vein * 0.85 + cloud, 0.0, 1.0);
  }
`;

export function createMarble({
  base,
  vein,
  scale = 1.6,
  veinStrength = 0.55,
  roughness = 0.38,
  tiles = 0,
  sheen = 0,
  grain = 0,
}: MarbleOptions) {
  const mat: THREE.MeshStandardMaterial = sheen
    ? new THREE.MeshPhysicalMaterial({ color: base, roughness, metalness: 0, sheen, sheenColor: '#fff0dc', sheenRoughness: 0.85 })
    : new THREE.MeshStandardMaterial({ color: base, roughness, metalness: 0 });
  const uniforms = {
    uVein: { value: new THREE.Color(vein) },
    uScale: { value: scale },
    uVeinStrength: { value: veinStrength },
    uTiles: { value: tiles },
    uGrain: { value: grain },
  };

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMarbleWorld;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 marbleWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          marbleWp = instanceMatrix * marbleWp;
        #endif
        vMarbleWorld = (modelMatrix * marbleWp).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 mp = vMarbleWorld * uScale;
        float mv = marbleVein(mp) * uVeinStrength;
        diffuseColor.rgb = mix(diffuseColor.rgb, uVein, mv);
        if (uTiles > 0.0) {
          vec2 g = abs(fract(vMarbleWorld.xz / uTiles) - 0.5);
          float grout = smoothstep(0.492, 0.499, max(g.x, g.y));
          // Alternate tile tone, checkerboard style.
          vec2 cell = floor(vMarbleWorld.xz / uTiles);
          float checker = mod(cell.x + cell.y, 2.0);
          diffuseColor.rgb *= mix(1.0, 0.72, checker);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02), grout * 0.8);
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        if (uGrain > 0.0) {
          // Bump from a fine 3D noise "height", using screen-space derivatives
          // (the same method as three's bump maps, without a texture).
          vec3 gp = vMarbleWorld * 55.0;
          // Fade the grain out where it would be finer than a pixel, so it
          // reads as texture up close and never as noise from a distance.
          float fade = 1.0 - smoothstep(0.25, 0.8, length(fwidth(gp)));
          float gh = (mNoise(gp) * 0.7 + mNoise(gp * 2.3) * 0.3) * fade;
          vec3 sPos = -vViewPosition;
          vec3 sx = dFdx(sPos);
          vec3 sy = dFdy(sPos);
          vec3 r1 = cross(sy, normal);
          vec3 r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec3 grad = sign(det) * (dFdx(gh) * r1 + dFdy(gh) * r2);
          normal = normalize(abs(det) * normal - grad * uGrain);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + mv * 0.25, 0.0, 1.0);`,
      );
  };
  // Every marble shares one shader program; uniforms differ per material.
  mat.customProgramCacheKey = () => 'marble-v2';
  return mat;
}

// Statues read as near-white Carrara: faint veining, soft sheen.
const STATUE = { base: '#e6dfd4', vein: '#a39a8e', scale: 2.4, veinStrength: 0.1, roughness: 0.5, sheen: 0.15, grain: 0.0005 } as const;

/** Statue marble that also uses a model's own normal map (for low-poly scans). */
const withNormals = new WeakMap<THREE.Texture, THREE.MeshStandardMaterial>();
export function statueMarble(normalMap?: THREE.Texture | null, normalScale?: THREE.Vector2) {
  if (!normalMap) return marbles().statue;
  let m = withNormals.get(normalMap);
  if (!m) {
    m = createMarble(STATUE);
    m.normalMap = normalMap;
    if (normalScale) m.normalScale.copy(normalScale);
    withNormals.set(normalMap, m);
  }
  return m;
}

/** Shared material instances; create once, reuse everywhere. */
let cache: ReturnType<typeof buildMaterials> | null = null;
function buildMaterials() {
  return {
    statue: createMarble(STATUE),
    plinth: createMarble({ base: '#2a2420', vein: '#8a7a62', scale: 2.2, veinStrength: 0.35, roughness: 0.3 }),
    column: createMarble({ base: '#d9cfbf', vein: '#7d7365', scale: 0.9, veinStrength: 0.45, roughness: 0.5 }),
    floor: createMarble({ base: '#3b332b', vein: '#6e6152', scale: 1.3, veinStrength: 0.3, roughness: 0.22, tiles: 2 }),
  };
}
export function marbles() {
  if (!cache) cache = buildMaterials();
  return cache;
}
