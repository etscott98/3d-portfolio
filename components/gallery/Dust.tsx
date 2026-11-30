'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

/**
 * Floating dust: soft round motes drifting slowly. Each sprite fades to
 * exactly zero at its edge (so no square halos under post-processing), and
 * size on screen is capped so motes near the camera don't become blobs.
 */
export default function Dust({
  count,
  box,
  center,
  size = 1,
  opacity = 0.5,
  color = '#f5dfb8',
  speed = 1,
  brightness,
}: {
  count: number;
  /** Width, height, depth of the volume. */
  box: [number, number, number];
  center: [number, number, number];
  size?: number;
  opacity?: number;
  color?: string;
  speed?: number;
  /** Optional per-frame brightness (e.g. the passing-cloud sunlight). */
  brightness?: (t: number) => number;
}) {
  const dpr = useThree((s) => s.viewport.dpr);
  const { geometry, material } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = center[0] + (rnd() - 0.5) * box[0];
      pos[i * 3 + 1] = center[1] + (rnd() - 0.5) * box[1];
      pos[i * 3 + 2] = center[2] + (rnd() - 0.5) * box[2];
      seed[i] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: size },
        uOpacity: { value: opacity },
        uColor: { value: new THREE.Color(color) },
        uSpeed: { value: speed },
        uDpr: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime; uniform float uSize; uniform float uSpeed; uniform float uDpr;
        varying float vAlpha;
        void main() {
          float t = uTime * uSpeed;
          float ph = aSeed * 6.2831;
          // Slow, lazy drift in every direction, different for each mote.
          vec3 p = position + vec3(
            sin(t * 0.13 + ph) * 0.35 + sin(t * 0.05 + ph * 2.0) * 0.2,
            sin(t * 0.09 + ph * 1.7) * 0.25,
            cos(t * 0.11 + ph) * 0.35);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = -mv.z;
          // Twinkle as motes turn through the light.
          float twinkle = 0.55 + 0.45 * sin(t * (0.6 + aSeed) + ph * 3.0);
          // Fade out far away, right at the lens, and up high, where motes
          // against the dark vault would read as stars.
          vAlpha = twinkle * smoothstep(26.0, 8.0, dist) * smoothstep(0.4, 1.4, dist) * smoothstep(4.0, 2.8, p.y);
          gl_PointSize = clamp(uSize * (0.6 + aSeed) * 26.0 / max(dist, 0.1), 1.0, 9.0) * uDpr;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uOpacity;
        varying float vAlpha;
        void main() {
          // Soft round falloff that reaches exactly zero at the edge.
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = 1.0 - smoothstep(0.0, 1.0, d);
          a *= a;
          if (a < 0.003) discard;
          gl_FragColor = vec4(uColor * a * vAlpha * uOpacity, 1.0);
        }`,
    });
    return { geometry: g, material: m };
    // The dust is built once; props are fixed per instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    material.uniforms.uTime.value = t;
    material.uniforms.uDpr.value = dpr;
    material.uniforms.uOpacity.value = opacity * (brightness ? brightness(t) : 1);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
