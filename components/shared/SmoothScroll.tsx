'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import { scrollState, emitScroll, getLenis, setLenis } from '@/lib/scroll';

/**
 * The single scroll engine for the site. Lenis smooths wheel input; every
 * scroll update goes into scrollState (no React state) and notifies listeners.
 */
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = new Lenis({
      autoRaf: true,
      // Higher lerp means less smoothing. With reduced motion, follow input exactly.
      lerp: reduceMotion ? 1 : 0.1,
      smoothWheel: !reduceMotion,
      // In-page links fade rather than scroll (lib/tour.ts goToAnchor).
      anchors: false,
    });
    setLenis(lenis);

    const onScroll = () => {
      scrollState.y = lenis.scroll;
      scrollState.velocity = lenis.velocity;
      emitScroll();
    };
    lenis.on('scroll', onScroll);
    onScroll();

    return () => {
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  // New page: scrolling on (a paused gallery must never freeze the next page),
  // and start at the top unless we were sent to an anchor.
  useEffect(() => {
    getLenis()?.start();
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
