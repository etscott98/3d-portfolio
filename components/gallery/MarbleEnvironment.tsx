'use client';

import { Environment, Lightformer } from '@react-three/drei';

/**
 * Soft reflections for the marble, generated in the browser once at load
 * (no HDR download). Only standard materials use it: the statues, plinths and
 * frames. The courtyard scan is unlit and unaffected.
 *
 * A warm overhead panel stands in for the evening sky above the patio, a warm
 * side panel for lamplight in the arcade, and a cool panel for a rim.
 */
export default function MarbleEnvironment() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.8}>
      <Lightformer form="rect" intensity={1.6} color="#ffe6c4" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
      <Lightformer form="rect" intensity={2.2} color="#ffd4a0" position={[-6, 2.5, 3]} scale={[5, 4, 1]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={1.4} color="#b9c6ff" position={[6, 3, -4]} scale={[4, 5, 1]} target={[0, 1, 0]} />
      <Lightformer form="ring" intensity={0.8} color="#ffffff" position={[0, 2, 7]} scale={3} target={[0, 1, 0]} />
    </Environment>
  );
}
