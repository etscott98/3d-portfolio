/**
 * Scroll state shared between the DOM and the 3D scene.
 *
 * This lives outside React on purpose: scroll fires every frame, and putting
 * it in React state would re-render the page on every frame (the old site's
 * main source of jank). Lenis writes here; the camera rig and the plaques read
 * it inside their own frame loops.
 */
import type Lenis from 'lenis';

export const scrollState = {
  /** Smoothed scroll position in px. */
  y: 0,
  /** Lenis velocity (px per frame), useful for motion effects. */
  velocity: 0,
  /**
   * Camera path. The camera is at station `from` (orbit phase `qFrom`, 0 to 1)
   * blending toward station `to` (phase `qTo`) by `t`. While dwelling on a
   * station, from === to and t = 0; while walking, qFrom = 1 and qTo = 0.
   */
  from: 0,
  to: 0,
  t: 0,
  qFrom: 0,
  qTo: 0,
  /** Index of the station nearest the camera. */
  active: 0,
  /**
   * While a case study is open beside its statue, reading drives the camera
   * instead of the page scroll: station index and orbit phase (0 to 1).
   */
  reading: null as { station: number; q: number } | null,
  /** Frames left in which the camera should cut straight to its pose (set by fadeTo). */
  snap: 0,
};

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeScroll(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitScroll() {
  for (const fn of listeners) fn();
}

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => {
  lenis = l;
};
export const getLenis = () => lenis;
