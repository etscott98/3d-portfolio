'use client';

import { Suspense, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { allPieces, stations } from '@/lib/gallery';
import Corridor, { preloadCorridor } from './Corridor';
import Sculpture, { preloadSculptures, preloadPaintings } from './Sculpture';
import CameraRig from './CameraRig';
import MarbleEnvironment from './MarbleEnvironment';
import Effects from './Effects';
import { getQuality, type Quality } from '@/lib/quality';

preloadSculptures(allPieces.flatMap((p) => (p.model ? [p.model] : [])));

preloadCorridor();
preloadPaintings(allPieces.flatMap((p) => (p.painting ? [p.painting.src] : [])));

const INK = '#0c0a08';

/**
 * The 3D gallery, fixed behind the page. Renders on demand: frames are drawn only
 * while the camera or light is moving, so an idle page costs almost nothing.
 */
export default function GalleryCanvas() {
  const [dpr, setDpr] = useState(1.5);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [quality] = useState<Quality>(getQuality);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(mq.matches);
    // Full retina sharpness on desktop; phones cap at 1.5x to save fill rate.
    // Rendering is on demand, so this only costs anything while moving.
    // (An FPS monitor would misread the idle on-demand canvas as a slow device.)
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setDpr(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  }, []);

  return (
    <Canvas
      frameloop="demand"
      dpr={dpr}
      shadows={{ type: THREE.PCFSoftShadowMap }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 42, near: 0.1, far: 60, position: [0, 1.7, 0] }}
      onCreated={({ gl }) => {
        // Tone mapping happens in the post-processing chain (AgX), not here.
        gl.toneMapping = THREE.NoToneMapping;
      }}
      fallback={<div className="h-full w-full bg-gradient-to-b from-[#1a1410] to-ink" />}
    >
      <color attach="background" args={[INK]} />
      <fog attach="fog" args={[INK, 10, 38]} />

      {/* Soft reflections do most of the fill now; keep direct fill low. */}
      <MarbleEnvironment />
      <hemisphereLight args={['#f3dcc0', '#120d09', 0.3]} />
      {/* Evening light falling through the high windows on the right. */}
      <directionalLight position={[6, 7, 2]} intensity={0.45} color="#ffd9a8" />

      <CameraRig reduceMotion={reduceMotion} shadowSize={quality === 'high' ? 2048 : 1024} />
      <Suspense fallback={null}>
        <Corridor />
      </Suspense>
      {allPieces.map((piece, i) => (
        // Each piece loads on its own, so one slow file never blocks the hall.
        <Suspense key={i} fallback={null}>
          <Sculpture piece={piece} station={stations.findIndex((s) => s.piece === piece)} />
        </Suspense>
      ))}
      <Effects quality={quality} />
    </Canvas>
  );
}
