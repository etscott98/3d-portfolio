'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { allPieces, stations } from '@/lib/gallery';
import Corridor, { preloadCorridor } from './Corridor';
import Sculpture, { preloadSculptures } from './Sculpture';
import Plants from './Plants';
import CameraRig from './CameraRig';
import MarbleEnvironment from './MarbleEnvironment';
import Effects from './Effects';
import { sunlight } from './Corridor';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { getQuality, type Quality } from '@/lib/quality';

preloadSculptures(allPieces.flatMap((p) => (p.model ? [p.model] : [])));

preloadCorridor();

const INK = '#0c0a08';

/**
 * The 3D gallery, fixed behind the page. Renders on demand: frames are drawn
 * while the camera moves, plus a gentle 30 fps for drifting dust and moving
 * sunlight (paused in hidden tabs, off with reduced motion).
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
      {/* Evening light falling through the high windows on the right; moves with the clouds. */}
      <Sun />

      <AmbientMotion enabled={!reduceMotion} />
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
      {/* Greenery along the walls: desktop only, loaded after the statues. */}
      {quality === 'high' && (
        <Suspense fallback={null}>
          <Plants still={reduceMotion} />
        </Suspense>
      )}
      <Effects quality={quality} />
    </Canvas>
  );
}

/** The window light: dims and warms as clouds pass (see sunlight()). */
function Sun() {
  const ref = useRef<THREE.DirectionalLight>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.intensity = 0.45 * sunlight(clock.elapsedTime);
  });
  return <directionalLight ref={ref} position={[6, 7, 2]} intensity={0.45} color="#ffd9a8" />;
}

/**
 * Keeps the light and dust moving: asks for frames at up to 30 fps while the
 * tab is visible (8 fps once idle). Off for visitors who prefer reduced
 * motion, so their canvas still only draws when they scroll.
 */
function AmbientMotion({ enabled }: { enabled: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!enabled) return;
    // 30 fps while the visitor is active; 8 fps after 45 s without input, so
    // a page left open in the background stays light on the battery.
    let last = performance.now();
    let timer: ReturnType<typeof setInterval> | null = null;
    let rate = 0;
    const tick = () => {
      const want = performance.now() - last > 45_000 ? 8 : 30;
      if (want !== rate) restart(want);
      invalidate();
    };
    const restart = (fps: number) => {
      if (timer) clearInterval(timer);
      rate = fps;
      timer = setInterval(tick, 1000 / fps);
    };
    const start = () => {
      if (!timer && document.visibilityState === 'visible') restart(30);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
      rate = 0;
    };
    const active = () => {
      last = performance.now();
      if (rate === 8) restart(30);
    };
    const onVisibility = () => (document.visibilityState === 'visible' ? start() : stop());
    start();
    const events = ['pointermove', 'wheel', 'keydown', 'touchstart', 'scroll'] as const;
    for (const e of events) window.addEventListener(e, active, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      for (const e of events) window.removeEventListener(e, active);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, invalidate]);
  return null;
}
