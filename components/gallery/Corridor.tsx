'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTexture, Sparkles, MeshReflectorMaterial } from '@react-three/drei';
import { hall } from '@/lib/gallery';
import { marbles } from './marble';
import { getQuality } from '@/lib/quality';

/**
 * The gallery: a long barrel-vaulted corridor after the Uffizi in Florence.
 * Surfaces use tiling CC0 photo textures (Poly Haven), so they stay crisp at
 * any distance; repeated architecture (pilasters, ribs, windows) is instanced.
 */
const T = '/textures/hall';
const LENGTH = hall.startZ - hall.endZ;
const MID_Z = (hall.startZ + hall.endZ) / 2;
const W = hall.halfWidth;
const H = hall.wallHeight;
/** Emissive colours above 1.0 feed the bloom pass. */
const WINDOW_GLOW = new THREE.Color('#e0a468').multiplyScalar(2.2);
const windowMaterial = new THREE.MeshBasicMaterial({ color: WINDOW_GLOW.clone(), toneMapped: false, fog: false });

/**
 * Clouds passing the sun: a slow, smooth brightness signal (about 0.55 to 1)
 * shared by the window glow, the light shafts and the sunlight, so they all
 * breathe together. Several out-of-step waves, so it never looks periodic.
 */
export function sunlight(t: number) {
  const c = Math.sin(t * 0.11) * 0.5 + Math.sin(t * 0.047 + 1.7) * 0.35 + Math.sin(t * 0.23 + 0.4) * 0.15;
  return 0.78 + 0.22 * c;
}
const ARCH_GLOW = new THREE.Color('#f0c58c').multiplyScalar(2.6);
/** Where the windows are: high on the right wall, centred in each bay. */
const WINDOW_Y = 2.75;
const windowZs = () => {
  const out: number[] = [];
  for (let z = hall.startZ - 2; z > hall.endZ + 1; z -= hall.bay) out.push(z - hall.bay / 2);
  return out;
};

/** Loads a colour/normal/roughness set and tiles it `repeat` times. */
function usePbr(slug: string, repeat: [number, number], tint: THREE.ColorRepresentation, normalScale = 1) {
  const maps = useTexture({
    map: `${T}/${slug}_color.webp`,
    normalMap: `${T}/${slug}_normal.webp`,
    roughnessMap: `${T}/${slug}_rough.webp`,
  });
  return useMemo(() => {
    const set = Object.fromEntries(
      Object.entries(maps).map(([k, tex]) => {
        // Clone so each surface can tile at its own scale (the image is shared).
        const t = tex.clone();
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(repeat[0], repeat[1]);
        t.anisotropy = 8;
        t.colorSpace = k === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.needsUpdate = true;
        return [k, t];
      }),
    ) as typeof maps;
    return new THREE.MeshStandardMaterial({
      ...set,
      color: tint,
      normalScale: new THREE.Vector2(normalScale, normalScale),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maps]);
}

export default function Corridor() {
  // Floor tiles are about 2 m to a texture repeat; plaster about 3 m.
  const floor = usePbr('floor_tiles_06', [W, LENGTH / 2], '#b9ab98', 0.6);
  // Florentine scheme: cream plaster with grey pietra serena stone trim,
  // as in the Uffizi and Brunelleschi's churches.
  const walls = usePbr('beige_wall_001', [LENGTH / 3, H / 3], '#b3a38f');
  const vault = usePbr('beige_wall_001', [(Math.PI * W) / 3, LENGTH / 3], '#a19280');
  const stone = usePbr('beige_wall_001', [1, 3], '#6f6c68', 1.4);

  const vaultGeometry = useMemo(() => {
    // Half of a cylinder: the theta range -90..90deg covers the +Z half, and
    // rotating -90deg about X turns that half upward and the axis along -Z.
    const g = new THREE.CylinderGeometry(W, W, LENGTH, 48, 1, true, -Math.PI / 2, Math.PI);
    g.rotateX(-Math.PI / 2);
    g.scale(1, hall.vaultRise / W, 1);
    return g;
  }, []);

  return (
    <group>
      {/* Floor: polished marble with soft reflections on desktop. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, MID_Z]} receiveShadow material={getQuality() === 'high' ? undefined : floor}>
        <planeGeometry args={[W * 2, LENGTH]} />
        {getQuality() === 'high' && (
          <MeshReflectorMaterial
            map={floor.map}
            normalMap={floor.normalMap}
            normalScale={floor.normalScale}
            roughnessMap={floor.roughnessMap}
            color={floor.color}
            roughness={0.85}
            metalness={0}
            blur={[500, 120]}
            resolution={512}
            mixBlur={1.2}
            mixStrength={2.2}
            mixContrast={1}
            depthScale={0.6}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            mirror={0.4}
          />
        )}
      </mesh>

      {/* Walls */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * W, H / 2, MID_Z]} rotation-y={-side * (Math.PI / 2)} material={walls} receiveShadow>
          <planeGeometry args={[LENGTH, H]} />
        </mesh>
      ))}

      {/* Barrel vault, seen from inside */}
      <mesh geometry={vaultGeometry} position={[0, H, MID_Z]} material={vault} material-side={THREE.BackSide} />

      {/* Cornices and skirting along both walls */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (W - 0.15), H - 0.05, MID_Z]} material={stone}>
            <boxGeometry args={[0.36, 0.28, LENGTH]} />
          </mesh>
          <mesh position={[side * (W - 0.03), 0.15, MID_Z]} material={marbles().plinth}>
            <boxGeometry args={[0.1, 0.3, LENGTH]} />
          </mesh>
        </group>
      ))}

      <Bays stone={stone} />
      <LightShafts />
      <EndWalls wall={walls} stone={stone} />

      {/* Dust in the window light: one draw call for the whole hall. */}
      <Sparkles
        count={900}
        // Kept below the vault: dust against the dark ceiling reads as stars.
        scale={[W * 2, 3.8, LENGTH]}
        position={[0, 2.1, MID_Z]}
        size={1.4}
        speed={0.12}
        opacity={0.3}
        color="#f5dfb8"
        noise={0.8}
      />
      {/* Brighter motes where the beams cross the hall, catching the light. */}
      <Sparkles
        count={700}
        scale={[W * 1.1, 3.6, LENGTH]}
        position={[W * 0.35, 2.4, MID_Z]}
        size={2.2}
        speed={0.18}
        opacity={0.55}
        color="#ffe2b0"
        noise={1}
      />
    </group>
  );
}

/** Pilasters, vault ribs and high windows, repeated every bay. */
function Bays({ stone }: { stone: THREE.Material }) {
  const pilasters = useRef<THREE.InstancedMesh>(null);
  const capitals = useRef<THREE.InstancedMesh>(null);
  const ribs = useRef<THREE.InstancedMesh>(null);
  const windows = useRef<THREE.InstancedMesh>(null);

  const zs = useMemo(() => {
    const out: number[] = [];
    for (let z = hall.startZ - 2; z > hall.endZ + 1; z -= hall.bay) out.push(z);
    return out;
  }, []);

  const geo = useMemo(() => {
    const rib = new THREE.TorusGeometry(W - 0.06, 0.13, 8, 40, Math.PI);
    rib.scale(1, hall.vaultRise / W, 1);
    // An arched window: a rectangle with a round top.
    const s = new THREE.Shape();
    s.moveTo(-0.55, 0);
    s.lineTo(-0.55, 1.1);
    s.absarc(0, 1.1, 0.55, Math.PI, 0, true);
    s.lineTo(0.55, 0);
    return {
      pilaster: new THREE.BoxGeometry(0.22, H, 0.62).translate(0, H / 2, 0),
      capital: new THREE.BoxGeometry(0.34, 0.26, 0.82),
      rib,
      window: new THREE.ShapeGeometry(s, 16),
    };
  }, []);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    let p = 0;
    let c = 0;
    zs.forEach((z, i) => {
      for (const side of [-1, 1]) {
        o.position.set(side * (W - 0.11), 0, z);
        o.rotation.set(0, 0, 0);
        o.updateMatrix();
        pilasters.current!.setMatrixAt(p++, o.matrix);
        // Base and capital.
        for (const y of [0.13, H - 0.25]) {
          o.position.set(side * (W - 0.16), y, z);
          o.updateMatrix();
          capitals.current!.setMatrixAt(c++, o.matrix);
        }
      }
      o.position.set(0, H, z);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      ribs.current!.setMatrixAt(i, o.matrix);
      // Windows high on the right wall, centred between pilasters.
      o.position.set(W - 0.02, 2.75, z - hall.bay / 2);
      o.rotation.set(0, -Math.PI / 2, 0);
      o.updateMatrix();
      windows.current!.setMatrixAt(i, o.matrix);
    });
    for (const m of [pilasters, capitals, ribs, windows]) {
      m.current!.instanceMatrix.needsUpdate = true;
      m.current!.computeBoundingSphere();
    }
  }, [zs]);

  return (
    <>
      <instancedMesh ref={pilasters} args={[geo.pilaster, stone, zs.length * 2]} />
      <instancedMesh ref={capitals} args={[geo.capital, stone, zs.length * 4]} />
      <instancedMesh ref={ribs} args={[geo.rib, stone, zs.length]} />
      {/* Dusk sky beyond the glass, brighter than white so it blooms; dims as clouds pass. */}
      <instancedMesh ref={windows} args={[geo.window, windowMaterial, zs.length]} />
    </>
  );
}

/**
 * Evening light falling through each window: two crossed planes per shaft
 * with a soft gradient, drawn additively. Instanced, so one draw call.
 */
function LightShafts() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const zs = useMemo(windowZs, []);
  const { geometry, material } = useMemo(() => {
    const len = 7.5;
    // Two crossed planes, so the shaft has volume from any angle.
    const a = new THREE.PlaneGeometry(1.15, len).translate(0, -len / 2, 0);
    const b = a.clone().rotateY(Math.PI / 2);
    const merged = new THREE.BufferGeometry();
    const pos = [a, b].flatMap((g) => Array.from(g.getAttribute('position').array));
    const uv = [a, b].flatMap((g) => Array.from(g.getAttribute('uv').array));
    const idx = [...Array.from(a.index!.array), ...Array.from(b.index!.array).map((i) => i + a.getAttribute('position').count)];
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    merged.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color('#ffc98a') }, uStrength: { value: 0.11 }, uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv; varying float vZ;
        void main() {
          vUv = uv;
          vec4 world = instanceMatrix * vec4(position, 1.0);
          vZ = world.z;
          gl_Position = projectionMatrix * modelViewMatrix * world;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uStrength; uniform float uTime; varying vec2 vUv; varying float vZ;
        void main() {
          float edge = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
          float along = pow(vUv.y, 1.6) * smoothstep(0.0, 0.08, 1.0 - vUv.y);
          // Cloud shadows sweep down the hall, so neighbouring windows differ.
          float cloud = 0.7 + 0.3 * sin(vZ * 0.21 + uTime * 0.09) * sin(vZ * 0.07 - uTime * 0.05 + 1.3);
          // Faint moving streaks inside the beam, like light through drifting dust.
          float streaks = 0.88 + 0.12 * sin(vUv.x * 22.0 + vUv.y * 3.0 + uTime * 0.35);
          gl_FragColor = vec4(uColor * edge * along * uStrength * cloud * streaks, 1.0);
        }`,
    });
    return { geometry: merged, material: mat };
  }, []);

  const o = useMemo(() => new THREE.Object3D(), []);
  const place = (angle: number) => {
    zs.forEach((z, i) => {
      // From the middle of the window, slanting down and across the hall.
      o.position.set(W - 0.1, WINDOW_Y + 0.9, z);
      o.rotation.set(0, 0, angle);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => place(-0.85));

  // The sun moves: the beams swing slowly and breathe with passing clouds.
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    material.uniforms.uTime.value = t;
    material.uniforms.uStrength.value = 0.11 * sunlight(t);
    windowMaterial.color.copy(WINDOW_GLOW).multiplyScalar(0.75 + 0.25 * sunlight(t));
    place(-0.85 + Math.sin(t * 0.02) * 0.05);
  });

  return <instancedMesh ref={ref} args={[geometry, material, zs.length]} frustumCulled={false} />;
}

/** The entrance wall behind the camera, and the far wall with its lit archway. */
function EndWalls({ wall, stone }: { wall: THREE.Material; stone: THREE.Material }) {
  const shapes = useMemo(() => {
    const outline = (hole: boolean) => {
      const s = new THREE.Shape();
      s.moveTo(-W, 0);
      s.lineTo(W, 0);
      s.lineTo(W, H);
      // Follow the vault's elliptical profile.
      s.absellipse(0, H, W, hall.vaultRise, 0, Math.PI, false);
      s.lineTo(-W, 0);
      if (hole) {
        const h = new THREE.Path();
        h.moveTo(-1.3, 0);
        h.lineTo(-1.3, 2.6);
        h.absarc(0, 2.6, 1.3, Math.PI, 0, true);
        h.lineTo(1.3, 0);
        s.holes.push(h);
      }
      return new THREE.ShapeGeometry(s, 32);
    };
    const arch = new THREE.Shape();
    arch.moveTo(-1.3, 0);
    arch.lineTo(-1.3, 2.6);
    arch.absarc(0, 2.6, 1.3, Math.PI, 0, true);
    arch.lineTo(1.3, 0);
    return { start: outline(false), end: outline(true), arch: new THREE.ShapeGeometry(arch, 24) };
  }, []);

  return (
    <>
      <mesh geometry={shapes.start} position-z={hall.startZ} rotation-y={Math.PI} material={wall} />
      <group position-z={hall.endZ}>
        <mesh geometry={shapes.end} material={wall} />
        {/* Moulded frame around the arch */}
        <mesh position={[0, 2.6, 0.05]} material={stone}>
          <torusGeometry args={[1.42, 0.12, 8, 32, Math.PI]} />
        </mesh>
        <mesh geometry={shapes.arch} position-z={-0.8}>
          <meshBasicMaterial color={ARCH_GLOW} toneMapped={false} fog={false} />
        </mesh>
        <pointLight position={[0, 2.2, 1]} color="#ffcf8f" intensity={16} distance={16} decay={2} />
      </group>
    </>
  );
}

export function preloadCorridor() {
  for (const slug of ['floor_tiles_06', 'beige_wall_001'])
    for (const m of ['color', 'normal', 'rough']) useTexture.preload(`${T}/${slug}_${m}.webp`);
}
