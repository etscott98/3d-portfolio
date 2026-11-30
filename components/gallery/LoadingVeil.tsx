'use client';

import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { getLenis } from '@/lib/scroll';

/**
 * Covers the page while the hall's models download. Progress is real (from
 * three's loading manager). It always lifts after a few seconds, so a slow or
 * failed model never traps the visitor.
 */
export default function LoadingVeil() {
  const { progress, active, total } = useProgress();
  const [gone, setGone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 6000);
    return () => clearTimeout(t);
  }, []);

  // Latch: once the first load finishes, later loads (detailed models streaming
  // in as you approach) must never bring the veil back or pause scrolling.
  const [finished, setFinished] = useState(false);
  const loaded = timedOut || (total > 0 && !active && progress >= 100);
  useEffect(() => {
    if (loaded) setFinished(true);
  }, [loaded]);
  const done = finished || loaded;

  useEffect(() => {
    const lenis = getLenis();
    if (!done) {
      lenis?.stop();
      return;
    }
    lenis?.start();
    const t = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(t);
  }, [done]);

  if (gone) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center bg-ink transition-opacity duration-700 ${
        done ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <p className="roman mb-6 text-sm text-ivory/60">The gallery is opening</p>
      <div className="h-px w-48 overflow-hidden bg-ivory/10">
        <div
          className="h-full origin-left bg-gilt-400 transition-transform duration-300"
          style={{ transform: `scaleX(${Math.max(0.04, progress / 100)})` }}
        />
      </div>
      <p className="mt-4 font-display text-2xl tabular-nums text-gilt-300">{Math.round(progress)}%</p>
    </div>
  );
}
