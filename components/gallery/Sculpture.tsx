'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useGLTF, useTexture } from '@react-three/drei';
import type { Piece, PlaceholderKind } from '@/lib/gallery';
import { scrollState, subscribeScroll } from '@/lib/scroll';
import { marbles, statueMarble } from './marble';
import { getQuality } from '@/lib/quality';

/** The detailed version of a sculpture lives next to the light one. */
export const hdUrl = (url: string) => url.replace(/\.glb$/, '-hd.glb');

/**
 * True once the camera is within one stop of `station`, and stays true: the
 * detailed model loads as you approach and is kept after you pass.
 */
function useApproached(station: number) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (station < 0 || near) return;
    const check = () => {
      if (
        Math.abs(scrollState.from - station) <= 1 ||
        Math.abs(scrollState.to - station) <= 1 ||
        scrollState.reading?.station === station
      )
        setNear(true);
    };
    check();
    return subscribeScroll(check);
  }, [station, near]);
  return near;
}

/** One piece: a scanned sculpture on a plinth, a painting on an easel, or a placeholder. */
export default function Sculpture({ piece, station = -1 }: { piece: Piece; station?: number }) {
  const { position, rotationY = 0, plinth = 0 } = piece;
  return (
    <group position={position} rotation-y={rotationY}>
      {piece.painting ? (
        <EaselPainting src={piece.painting.src} aspect={piece.painting.aspect} height={piece.height} ledge={plinth} />
      ) : piece.model ? (
        <ScannedModel url={piece.model} height={piece.height} plinth={plinth} station={station} />
      ) : piece.placeholder ? (
        <Placeholder kind={piece.placeholder} height={piece.height} plinth={plinth} />
      ) : null}
    </group>
  );
}

function ScannedModel({ url, height, plinth, station }: { url: string; height: number; plinth: number; station: number }) {
  const light = useStatue(url);
  const approached = useApproached(station);
  const w = light.footprint[0] * height;
  const d = light.footprint[1] * height;
  const lightMesh = <StatueMesh statue={light} />;
  return (
    <>
      {plinth > 0 && <Plinth width={w + 0.3} depth={d + 0.3} height={plinth} />}
      <group position-y={plinth} scale={height}>
        {/* Detailed versions are 3-7 MB; phones and low-power devices keep the light one. */}
        {approached && getQuality() === 'high' ? (
          // Keep showing the light model until the detailed one has loaded.
          <Suspense fallback={lightMesh}>
            <HdStatue url={hdUrl(url)} />
          </Suspense>
        ) : (
          lightMesh
        )}
      </group>
    </>
  );
}

function HdStatue({ url }: { url: string }) {
  return <StatueMesh statue={useStatue(url)} />;
}

function StatueMesh({ statue }: { statue: ReturnType<typeof useStatue> }) {
  return (
    <mesh geometry={statue.geometry} material={statue.material} matrixAutoUpdate={false} matrix={statue.matrix} castShadow receiveShadow />
  );
}

/** Loads a statue GLB: one mesh, 1 unit tall, with or without its own normals. */
function useStatue(url: string) {
  // meshopt-compressed GLB; drei wires up the decoder.
  const gltf = useGLTF(url, false, true);
  return useMemo(() => {
    let mesh: THREE.Mesh | undefined;
    gltf.scene.traverse((o) => {
      if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh;
    });
    if (!mesh) throw new Error(`No mesh in ${url}`);
    const geometry = mesh.geometry as THREE.BufferGeometry;
    // Light versions ship without normals to save bytes.
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
    // The node carries the quantization scale/offset; keep it as a matrix.
    mesh.updateWorldMatrix(true, false);
    const matrix = mesh.matrixWorld.clone();
    geometry.computeBoundingBox();
    const size = geometry.boundingBox!.clone().applyMatrix4(matrix).getSize(new THREE.Vector3());
    const src = mesh.material as THREE.MeshStandardMaterial;
    return {
      geometry,
      matrix,
      footprint: [size.x, size.z] as const,
      material: statueMarble(src?.normalMap, src?.normalScale),
    };
  }, [gltf, url]);
}

const wood = new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 0.8 });
const gilt = new THREE.MeshStandardMaterial({ color: '#a8894f', metalness: 0.6, roughness: 0.4 });

/** A picture in a gilt frame, resting on a painter's easel with its ledge at `ledge`. */
function EaselPainting({ src, aspect, height, ledge }: { src: string; aspect: number; height: number; ledge: number }) {
  const texture = useTexture(src);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const width = height * aspect;
  const border = 0.09;
  const lean = 0.12;
  const legLength = ledge + height + 0.45;

  return (
    <group>
      {/* Easel: two front legs and a back leg, leaning together. */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          material={wood}
          castShadow
          position={[side * (width / 2 - 0.08), legLength / 2, 0.02]}
          rotation={[-lean, 0, side * 0.04]}
        >
          <boxGeometry args={[0.05, legLength, 0.05]} />
        </mesh>
      ))}
      <mesh material={wood} position={[0, legLength / 2 - 0.05, -0.32]} rotation-x={0.32}>
        <boxGeometry args={[0.05, legLength, 0.05]} />
      </mesh>
      {/* Ledge the painting rests on. */}
      <mesh material={wood} position={[0, ledge, 0.08]}>
        <boxGeometry args={[width + 0.25, 0.05, 0.12]} />
      </mesh>

      {/* The painting, leaning back with the easel. */}
      <group position={[0, ledge + 0.03 + height / 2 + border, 0.08 - Math.sin(lean) * (height / 2)]} rotation-x={-lean}>
        <mesh material={gilt} position-z={-0.03} castShadow>
          <boxGeometry args={[width + border * 2, height + border * 2, 0.06]} />
        </mesh>
        <mesh material={gilt} position-z={0.005}>
          <boxGeometry args={[width + 0.03, height + 0.03, 0.02]} />
        </mesh>
        <mesh position-z={0.017}>
          <planeGeometry args={[width, height]} />
          {/* A touch of emissive keeps the portrait legible at dusk. */}
          <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.18} roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

function Placeholder({ kind, height, plinth }: { kind: PlaceholderKind; height: number; plinth: number }) {
  const geometry = useMemo(() => placeholderGeometry(kind), [kind]);
  return (
    <>
      {plinth > 0 && <Plinth width={height * 0.9 + 0.3} depth={height * 0.9 + 0.3} height={plinth} />}
      <mesh geometry={geometry} material={marbles().statue} position-y={plinth} scale={height} castShadow receiveShadow />
    </>
  );
}

/** Placeholder forms, each 1 unit tall with the base at y=0. */
function placeholderGeometry(kind: PlaceholderKind): THREE.BufferGeometry {
  switch (kind) {
    case 'column': {
      // A broken column fragment: fluted shaft on a square base.
      const pts: THREE.Vector2[] = [];
      pts.push(new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0.24, 0.08));
      pts.push(new THREE.Vector2(0.2, 0.1), new THREE.Vector2(0.18, 0.14));
      pts.push(new THREE.Vector2(0.17, 0.95), new THREE.Vector2(0.15, 1), new THREE.Vector2(0, 1));
      return new THREE.LatheGeometry(pts, 20);
    }
    case 'sphere':
      return new THREE.SphereGeometry(0.5, 48, 32).translate(0, 0.5, 0);
    case 'icosahedron':
      return new THREE.IcosahedronGeometry(0.5, 0).translate(0, 0.5, 0);
    case 'torus':
      return new THREE.TorusKnotGeometry(0.28, 0.09, 120, 16).translate(0, 0.5, 0);
    case 'cone':
    default:
      return new THREE.ConeGeometry(0.4, 1, 6).translate(0, 0.5, 0);
  }
}

const plinthGeometry = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const capGeometry = new THREE.BoxGeometry(1, 0.05, 1).translate(0, 0.025, 0);

function Plinth({ width, depth, height }: { width: number; depth: number; height: number }) {
  const m = marbles();
  return (
    <group>
      <mesh geometry={plinthGeometry} material={m.plinth} scale={[width, height, depth]} castShadow receiveShadow />
      {/* A slightly wider cap and foot give it a moulded edge. */}
      <mesh geometry={capGeometry} material={m.plinth} scale={[width + 0.08, 1, depth + 0.08]} position-y={height - 0.05} receiveShadow />
      <mesh geometry={capGeometry} material={m.plinth} scale={[width + 0.1, 1.6, depth + 0.1]} />
    </group>
  );
}

export function preloadSculptures(urls: string[]) {
  for (const u of urls) useGLTF.preload(u, false, true);
}

export function preloadPaintings(urls: string[]) {
  for (const u of urls) useTexture.preload(u);
}
