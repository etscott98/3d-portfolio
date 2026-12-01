'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { easing } from 'maath';
import { scrollState, subscribeScroll } from '@/lib/scroll';
import { stations, stationPose, pieceCenter, WALK_AROUND, type Station, type Vec3 } from '@/lib/gallery';

/** Distance (world units) at which damped motion snaps to its goal. */
const EPS = 0.0005;
/** Default dwell sway, in degrees, for wall pieces and fixed views. */
const SWAY = 50;

/** A station's orbit as [from, to] radians, 0 being straight in front. */
function orbitRange(s: Station): [number, number] {
  const freestanding = s.piece && !s.camera && s.piece.position[0] === 0;
  const o = s.orbit ?? (freestanding ? WALK_AROUND : SWAY);
  const [a, b] = Array.isArray(o) ? o : [-o / 2, o / 2];
  return [THREE.MathUtils.degToRad(a), THREE.MathUtils.degToRad(b)];
}
/** How much closer the camera moves halfway through a dwell (fraction of distance). */
const DOLLY = 0.14;

const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const v = (a: Vec3) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Drives the camera from scrollState. While dwelling on a station the camera
 * orbits its piece (and leans in a little) as you scroll: most of the way
 * around a free-standing sculpture, a gentle sway elsewhere. Between stations
 * it walks, glancing down the hall.
 * Also moves the key and rim lights to the active piece. The canvas renders
 * on demand, so this only asks for frames while something is still moving.
 */
export default function CameraRig({ reduceMotion, shadowSize = 2048 }: { reduceMotion: boolean; shadowSize?: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const aspect = size.width / Math.max(1, size.height);

  const poses = useMemo(
    () =>
      stations.map((s) => {
        const p = stationPose(s, aspect);
        return {
          position: v(p.position),
          target: v(p.target),
          pivot: v(p.pivot),
          orbit: reduceMotion ? ([0, 0] as [number, number]) : orbitRange(s),
        };
      }),
    [aspect, reduceMotion],
  );

  // What the lights point at for each station.
  const lightTargets = useMemo(
    () => stations.map((s, i) => (s.piece ? v(pieceCenter(s.piece)) : poses[i].target.clone().setY(1.2))),
    [poses],
  );

  const scratch = useMemo(
    () => ({ aPos: new THREE.Vector3(), aLook: new THREE.Vector3(), bPos: new THREE.Vector3(), bLook: new THREE.Vector3(), ahead: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3() }),
    [],
  );
  const goalPos = useRef(new THREE.Vector3());
  const goalLook = useRef(new THREE.Vector3());
  const look = useRef(poses[0].target.clone());
  const pointer = useRef(new THREE.Vector2());
  const spot = useRef<THREE.SpotLight>(null);
  const spotGoal = useRef(new THREE.Vector3());
  const rim = useRef<THREE.SpotLight>(null);
  const rimGoal = useRef(new THREE.Vector3());
  const first = useRef(true);

  // The reader panel covers the right of the screen, so frame pieces on the left.
  const readingPoses = useMemo(
    () =>
      stations.map((s, i) => {
        const p = stationPose({ ...s, side: 'left' }, aspect);
        return { ...poses[i], position: v(p.position), target: v(p.target), pivot: v(p.pivot) };
      }),
    [aspect, poses],
  );

  /** Camera pose at station i, phase q (0..1) of its dwell orbit. */
  const poseAt = (i: number, q: number, pos: THREE.Vector3, lookAt: THREE.Vector3, reading = false) => {
    const p = (reading ? readingPoses : poses)[i];
    const angle = THREE.MathUtils.lerp(p.orbit[0], p.orbit[1], q);
    const lean = 1 - DOLLY * Math.sin(Math.PI * q) * (p.orbit[0] !== p.orbit[1] ? 1 : 0);
    pos.subVectors(p.position, p.pivot).applyAxisAngle(UP, angle).multiplyScalar(lean).add(p.pivot);
    lookAt.subVectors(p.target, p.pivot).applyAxisAngle(UP, angle).add(p.pivot);
  };

  // Re-render when scroll or pointer changes; otherwise the canvas stays idle.
  useEffect(() => {
    const unsub = subscribeScroll(() => invalidate());
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reduceMotion) return;
      pointer.current.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      invalidate();
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      unsub();
      window.removeEventListener('pointermove', onPointer);
    };
  }, [invalidate, reduceMotion]);

  useEffect(() => {
    camera.fov = aspect < 0.9 ? 58 : 42;
    camera.updateProjectionMatrix();
    invalidate();
  }, [aspect, camera, invalidate]);

  useFrame((_, dt) => {
    // Reading a case study: hold on its statue and orbit with reading progress.
    const r = scrollState.reading;
    const { from, to, t, qFrom, qTo } = r ? { from: r.station, to: r.station, t: 0, qFrom: r.q, qTo: r.q } : scrollState;
    const reading = !!r;
    const e = smootherstep(t);
    poseAt(from, qFrom, scratch.aPos, scratch.aLook, reading);
    poseAt(to, qTo, scratch.bPos, scratch.bLook, reading);
    goalPos.current.lerpVectors(scratch.aPos, scratch.bPos, e);
    goalLook.current.lerpVectors(scratch.aLook, scratch.bLook, e);

    if (from !== to) {
      // Walking: glance down the hall mid-walk, and rise slightly with each step.
      const glance = Math.sin(Math.PI * e) * 0.7;
      scratch.ahead.set(goalPos.current.x * 0.3, goalPos.current.y, goalPos.current.z - 7);
      goalLook.current.lerp(scratch.ahead, glance);
      goalPos.current.y += Math.sin(Math.PI * e) * 0.1;
    }
    // Mouse look: lean toward the cursor and turn the head to glance at it,
    // in the camera's own frame so it feels the same at every angle.
    const { fwd, right } = scratch;
    fwd.subVectors(goalLook.current, goalPos.current);
    const dist = fwd.length();
    right.crossVectors(fwd, UP).normalize();
    const px = pointer.current.x;
    const py = pointer.current.y;
    goalPos.current.addScaledVector(right, px * 0.2);
    goalPos.current.y -= py * 0.09;
    goalLook.current.addScaledVector(right, px * dist * 0.065);
    goalLook.current.y -= py * dist * 0.035;

    // damp3 returns true while still moving and snaps once within EPS, so the
    // canvas stops drawing as soon as everything has settled.
    const d = Math.min(dt, 0.05);
    let moving = false;
    const snap = scrollState.snap > 0;
    if (snap) scrollState.snap--;
    if (first.current || reduceMotion || snap) {
      camera.position.copy(goalPos.current);
      look.current.copy(goalLook.current);
      first.current = false;
    } else {
      moving = easing.damp3(camera.position, goalPos.current, 0.18, d, Infinity, undefined, EPS) || moving;
      moving = easing.damp3(look.current, goalLook.current, 0.22, d, Infinity, undefined, EPS) || moving;
    }
    camera.lookAt(look.current);

    // Key light: high, between the viewer and the active piece.
    const target = lightTargets[scrollState.active];
    spotGoal.current.lerpVectors(target, goalPos.current, 0.4).setY(4.3);
    if (spot.current && snap) {
      spot.current.position.copy(spotGoal.current);
      spot.current.target.position.copy(target);
    }
    if (rim.current && snap) {
      rimGoal.current.subVectors(target, goalPos.current).setY(0).normalize().multiplyScalar(1.6).add(target);
      rimGoal.current.y = target.y + 2.2;
      rim.current.position.copy(rimGoal.current);
      rim.current.target.position.copy(target);
    }
    if (spot.current) {
      moving = easing.damp3(spot.current.position, spotGoal.current, 0.35, d, Infinity, undefined, EPS) || moving;
      moving = easing.damp3(spot.current.target.position, target, 0.35, d, Infinity, undefined, EPS) || moving;
      spot.current.target.updateMatrixWorld();
    }
    // Rim light: behind the piece, opposite the camera, so a cool edge
    // separates the figure from the wall behind it.
    rimGoal.current.subVectors(target, goalPos.current).setY(0).normalize().multiplyScalar(1.6).add(target);
    rimGoal.current.y = target.y + 2.2;
    if (rim.current) {
      moving = easing.damp3(rim.current.position, rimGoal.current, 0.35, d, Infinity, undefined, EPS) || moving;
      moving = easing.damp3(rim.current.target.position, target, 0.35, d, Infinity, undefined, EPS) || moving;
      rim.current.target.updateMatrixWorld();
    }
    if (moving || snap) invalidate();
  });

  return (
    <>
      {/* Soft key: a wide, feathered pool rather than a hot spot, so carved detail isn't washed out. */}
      <spotLight
        ref={spot}
        position={[0, 4.3, -5]}
        angle={0.62}
        penumbra={1}
        intensity={30}
        decay={2}
        color="#ffe6c4"
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={6}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
      />
      <spotLight ref={rim} position={[0, 3, -10]} angle={0.7} penumbra={1} intensity={12} decay={2} color="#c8d4ff" />
    </>
  );
}
