'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeElements } from '@react-three/fiber';

/**
 * Renaissance scientific instruments for the Instruments room (skills), built
 * in code: gilt brass that reflects the hall, turning slowly. Each is about
 * 1 unit tall with its base at y=0, so `height` scales it like a sculpture.
 *   astrolabe  -> research & product design (finding the way)
 *   armillary  -> design systems (a system of rings working together)
 *   globe      -> engineering (the whole mapped out)
 */
export type InstrumentKind = 'astrolabe' | 'armillary' | 'globe';

const brass = new THREE.MeshStandardMaterial({ color: '#c59a4a', metalness: 1, roughness: 0.28 });
const darkBrass = new THREE.MeshStandardMaterial({ color: '#6b4f27', metalness: 0.9, roughness: 0.42 });

export default function Instrument({ kind }: { kind: InstrumentKind }) {
  switch (kind) {
    case 'astrolabe':
      return <Astrolabe />;
    case 'armillary':
      return <Armillary />;
    case 'globe':
      return <CelestialGlobe />;
  }
}

/** A thin ring in the XY plane. */
function Ring({ r, tube = 0.012, material = brass, ...props }: { r: number; tube?: number; material?: THREE.Material } & ThreeElements['group']) {
  const geometry = useMemo(() => new THREE.TorusGeometry(r, tube, 10, 96), [r, tube]);
  return (
    <group {...props}>
      <mesh geometry={geometry} material={material} castShadow />
    </group>
  );
}

/** A turned column and foot, the shared stand. */
function Stand({ height }: { height: number }) {
  const profile = useMemo(() => {
    // Turned profile: foot, knop, slender column, collar.
    const pts = [
      [0, 0],
      [0.16, 0],
      [0.16, 0.025],
      [0.11, 0.045],
      [0.05, 0.07],
      [0.035, 0.12],
      [0.05, 0.16],
      [0.025, 0.2],
      [0.022, height - 0.03],
      [0.04, height - 0.015],
      [0.04, height],
      [0, height],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 40);
  }, [height]);
  return <mesh geometry={profile} material={darkBrass} castShadow receiveShadow />;
}

/* -------------------------------------------------------------------------- */

/** Engraved astrolabe face: degree ticks, hour numerals, almucantar circles. */
function astrolabeFace() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const cx = size / 2;
  // Brass plate with a soft radial sheen.
  const grad = g.createRadialGradient(cx * 0.8, cx * 0.7, 40, cx, cx, cx);
  grad.addColorStop(0, '#e0b867');
  grad.addColorStop(1, '#8a6427');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  g.strokeStyle = '#3d2a10';
  g.fillStyle = '#3d2a10';
  // Limb: degree scale.
  for (let i = 0; i < 360; i += 2) {
    const a = (i * Math.PI) / 180;
    const r1 = cx * 0.97;
    const r2 = cx * (i % 10 === 0 ? 0.88 : 0.92);
    g.lineWidth = i % 10 === 0 ? 3 : 1.5;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r1, cx + Math.sin(a) * r1);
    g.lineTo(cx + Math.cos(a) * r2, cx + Math.sin(a) * r2);
    g.stroke();
  }
  // Hour numerals.
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  g.font = '600 34px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    g.fillText(n, cx + Math.cos(a) * cx * 0.8, cx + Math.sin(a) * cx * 0.8);
  });
  // Plate: horizon and almucantar circles, offset like a real projection.
  g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const r = cx * (0.16 + i * 0.06);
    g.beginPath();
    g.arc(cx, cx - cx * 0.1 + i * cx * 0.025, r, 0, Math.PI * 2);
    g.stroke();
  }
  // Azimuth lines.
  g.lineWidth = 1.2;
  for (let i = -6; i <= 6; i++) {
    g.beginPath();
    g.ellipse(cx, cx * 0.62, Math.abs(i) * cx * 0.06 + 2, cx * 0.62, 0, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function Astrolabe() {
  const alidade = useRef<THREE.Group>(null);
  const rete = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const face = useMemo(() => {
    const map = astrolabeFace();
    // Less metallic than the frame, so the engraving reads in the dim hall.
    return new THREE.MeshStandardMaterial({ map, metalness: 0.45, roughness: 0.42, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.12 });
  }, []);
  const stars = useMemo(() => Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * Math.PI * 2 + 0.3, r: 0.17 + ((i * 37) % 9) * 0.012 })), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (alidade.current) alidade.current.rotation.z = t * 0.12;
    if (rete.current) rete.current.rotation.z = -t * 0.035;
    if (body.current) body.current.rotation.y = Math.sin(t * 0.18) * 0.25;
  });

  const R = 0.3;
  return (
    <group>
      <Stand height={0.3} />
      <group ref={body} position-y={0.3 + R + 0.06}>
        {/* Mater: the body, with an engraved face */}
        <mesh rotation-x={Math.PI / 2} material={darkBrass} castShadow>
          <cylinderGeometry args={[R + 0.02, R + 0.02, 0.03, 64]} />
        </mesh>
        <mesh position-z={0.016} material={face}>
          <circleGeometry args={[R, 64]} />
        </mesh>
        <Ring r={R + 0.02} tube={0.016} position-z={0.012} />
        {/* Throne and suspension ring on top */}
        <mesh position-y={R + 0.05} material={brass} castShadow>
          <boxGeometry args={[0.08, 0.07, 0.03]} />
        </mesh>
        <Ring r={0.035} tube={0.008} position-y={R + 0.11} />
        {/* Rete: the star map, turning slowly */}
        <group ref={rete} position-z={0.024}>
          <Ring r={R * 0.62} tube={0.006} position-y={R * 0.12} />
          <Ring r={R * 0.88} tube={0.005} />
          {stars.map((s, i) => (
            <mesh key={i} position={[Math.cos(s.a) * s.r, Math.sin(s.a) * s.r, 0]} rotation-z={s.a - Math.PI / 2} material={brass}>
              <coneGeometry args={[0.009, 0.06, 6]} />
            </mesh>
          ))}
        </group>
        {/* Alidade: the sighting rule, sweeping */}
        <group ref={alidade} position-z={0.034}>
          <mesh material={brass} castShadow>
            <boxGeometry args={[R * 2, 0.022, 0.008]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={brass}>
            <cylinderGeometry args={[0.018, 0.018, 0.02, 20]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */

function Armillary() {
  const rings = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (rings.current) rings.current.rotation.y = clock.elapsedTime * 0.1;
  });
  const R = 0.3;
  const latitude = (43.8 * Math.PI) / 180; // Florence
  return (
    <group>
      <Stand height={0.32} />
      <group position-y={0.32 + R + 0.04}>
        {/* Fixed frame: the horizon ring and the meridian */}
        <Ring r={R + 0.05} tube={0.018} rotation-x={Math.PI / 2} />
        <Ring r={R + 0.025} tube={0.014} />
        {/* Tilted to the latitude: the rotating sphere of rings */}
        <group rotation-z={Math.PI / 2 - latitude}>
          <mesh material={darkBrass}>
            <cylinderGeometry args={[0.006, 0.006, (R + 0.08) * 2, 8]} />
          </mesh>
          <group ref={rings}>
            <Ring r={R} rotation-x={Math.PI / 2} />
            {/* Ecliptic, 23.4 degrees to the equator, as a broad band */}
            <Ring r={R} tube={0.02} rotation-x={Math.PI / 2 + (23.4 * Math.PI) / 180} />
            <Ring r={R} rotation-y={0} />
            <Ring r={R} rotation-y={Math.PI / 2} />
            {/* Tropics and polar circles */}
            {[0.4, -0.4, 0.92, -0.92].map((y, i) => (
              <Ring key={i} r={R * Math.sqrt(1 - y * y)} tube={0.007} rotation-x={Math.PI / 2} position-y={R * y} />
            ))}
          </group>
          {/* The earth at the centre */}
          <mesh material={darkBrass} castShadow>
            <sphereGeometry args={[0.055, 32, 16]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */

/** Equirectangular star chart: midnight ground, gold stars and constellations. */
function starChart() {
  const w = 2048;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0d1630';
  g.fillRect(0, 0, w, h);
  // Graticule.
  g.strokeStyle = 'rgba(214, 178, 106, 0.35)';
  g.lineWidth = 2;
  for (let x = 0; x <= w; x += w / 24) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 0; y <= h; y += h / 12) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  // Ecliptic band.
  g.strokeStyle = 'rgba(232, 196, 120, 0.7)';
  g.lineWidth = 6;
  g.beginPath();
  for (let x = 0; x <= w; x += 8) g.lineTo(x, h / 2 + Math.sin((x / w) * Math.PI * 2) * h * 0.13);
  g.stroke();
  // Stars and constellation lines, from a fixed seed so it never changes.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#f3d28b';
  g.strokeStyle = 'rgba(243, 210, 139, 0.55)';
  g.lineWidth = 2;
  for (let k = 0; k < 26; k++) {
    const cx = rnd() * w;
    const cy = h * 0.12 + rnd() * h * 0.76;
    const pts = Array.from({ length: 3 + Math.floor(rnd() * 4) }, () => [cx + (rnd() - 0.5) * 220, cy + (rnd() - 0.5) * 160]);
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    for (const [x, y] of pts) {
      g.beginPath();
      g.arc(x, y, 4 + rnd() * 5, 0, Math.PI * 2);
      g.fill();
    }
  }
  for (let i = 0; i < 900; i++) {
    g.globalAlpha = 0.3 + rnd() * 0.7;
    g.beginPath();
    g.arc(rnd() * w, rnd() * h, 0.8 + rnd() * 1.8, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function CelestialGlobe() {
  const globe = useRef<THREE.Mesh>(null);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ map: starChart(), metalness: 0.35, roughness: 0.45 }), []);
  useFrame(({ clock }) => {
    if (globe.current) globe.current.rotation.y = clock.elapsedTime * 0.08;
  });
  const R = 0.27;
  return (
    <group>
      <Stand height={0.3} />
      <group position-y={0.3 + R + 0.05}>
        {/* Horizon ring on four short arms */}
        <Ring r={R + 0.05} tube={0.02} rotation-x={Math.PI / 2} />
        {/* Tilted axis, meridian ring, and the globe */}
        <group rotation-z={0.41}>
          <Ring r={R + 0.025} tube={0.012} />
          <mesh ref={globe} material={material} castShadow>
            <sphereGeometry args={[R, 64, 32]} />
          </mesh>
          <mesh material={darkBrass}>
            <cylinderGeometry args={[0.007, 0.007, (R + 0.06) * 2, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
