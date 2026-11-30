/**
 * Rendering quality tier, decided once per visit. "high" turns on the full
 * pipeline (ambient occlusion, floor reflections, 2K shadows); "low" keeps the
 * look but drops the expensive passes for phones and low-power machines.
 */
export type Quality = 'high' | 'low';

let cached: Quality | null = null;
export function getQuality(): Quality {
  if (cached) return cached;
  if (typeof window === 'undefined') return 'high';
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = window.innerWidth < 768;
  const weak = (navigator.hardwareConcurrency ?? 8) <= 4;
  cached = coarse || small || weak ? 'low' : 'high';
  return cached;
}
