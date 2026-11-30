'use client';

import { useEffect, useRef } from 'react';
import { scrollState, subscribeScroll, emitScroll } from '@/lib/scroll';
import { stations } from '@/lib/gallery';

/**
 * Connects the DOM sections to the camera path.
 *
 * Measures every <section data-station>, and on each scroll update:
 *  - sets --p (0 to 1 through the section) so CSS can fade its plaque
 *  - works out which two stations the camera is between, and how far
 *  - updates the room label in the corner
 * It writes straight to the DOM and to scrollState; nothing re-renders.
 */
/** The part of each section where the camera dwells on its piece (matches the plaque fade). */
const DWELL_IN = 0.18;
const DWELL_OUT = 0.82;

/** Walking between two stations (by station index), t from 0 to 1. */
function walk(from: number, to: number, t: number) {
  const tt = Math.min(1, Math.max(0, t));
  Object.assign(scrollState, { from, to, t: tt, qFrom: 1, qTo: 0, active: tt < 0.5 ? from : to });
}

export default function StationTracker() {
  const numeralRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Sections in on-screen order, each with the index of its station. The
    // curator can hide and reorder sections, so this follows the DOM, not
    // the order of the stations array.
    let sections: { el: HTMLElement; top: number; span: number; station: number }[] = [];
    let lastRoom = '';

    const measure = () => {
      const vh = window.innerHeight;
      sections = [...document.querySelectorAll<HTMLElement>('[data-station]')]
        .filter((el) => !el.hidden)
        .map((el) => {
          const top = el.getBoundingClientRect().top + window.scrollY;
          const span = Math.max(1, el.offsetHeight - vh);
          return { el, top, span, station: stations.findIndex((s) => s.id === el.dataset.station) };
        })
        .filter((s) => s.station >= 0)
        .sort((a, b) => a.top - b.top);
      update();
    };

    const update = () => {
      if (!sections.length) return;
      const y = scrollState.y;

      const vh = window.innerHeight;
      sections.forEach((s, idx) => {
        const p = Math.min(1, Math.max(0, (y - s.top) / s.span));
        s.el.style.setProperty('--p', p.toFixed(4));
        const last = idx === sections.length - 1;
        const visible = y + vh > s.top && (p < 1 || last);
        if (visible !== s.el.hasAttribute('data-visible')) s.el.toggleAttribute('data-visible', visible);
      });

      // Camera path. In the middle of each section (DWELL_IN..DWELL_OUT, while
      // its plaque is up) the camera dwells on the piece and the orbit phase
      // runs 0 -> 1. Across the boundary between sections it walks from one
      // station's end pose to the next station's start pose.
      const at = (i: number, q: number) => sections[i].top + sections[i].span * q;
      let i = 0;
      while (i < sections.length - 1 && y >= sections[i + 1].top) i++;
      const p = (y - sections[i].top) / sections[i].span;
      const last = sections.length - 1;
      if (p < DWELL_IN && i > 0) {
        walk(sections[i - 1].station, sections[i].station, (y - at(i - 1, DWELL_OUT)) / (at(i, DWELL_IN) - at(i - 1, DWELL_OUT)));
      } else if (p > DWELL_OUT && i < last) {
        walk(sections[i].station, sections[i + 1].station, (y - at(i, DWELL_OUT)) / (at(i + 1, DWELL_IN) - at(i, DWELL_OUT)));
      } else {
        const q = Math.min(1, Math.max(0, (p - DWELL_IN) / (DWELL_OUT - DWELL_IN)));
        const st = sections[i].station;
        Object.assign(scrollState, { from: st, to: st, t: 0, qFrom: q, qTo: q, active: st });
      }

      // Room label
      const st = stations[scrollState.active];
      const key = st.room.numeral;
      if (key !== lastRoom && numeralRef.current && nameRef.current) {
        lastRoom = key;
        numeralRef.current.textContent = st.room.numeral;
        nameRef.current.textContent = st.room.name;
      }
      if (barRef.current) {
        const total = at(last, 0.5) || 1;
        barRef.current.style.transform = `scaleX(${Math.min(1, y / total).toFixed(4)})`;
      }
    };

    measure();
    const unsub = subscribeScroll(update);
    // Re-measure when layout changes (images loading, fonts, resize).
    const ro = new ResizeObserver(() => {
      measure();
      emitScroll();
    });
    ro.observe(document.body);
    window.addEventListener('resize', measure);
    // The curator rearranged the rooms.
    const onArranged = () => {
      measure();
      emitScroll();
    };
    window.addEventListener('gallery:arranged', onArranged);
    return () => {
      window.removeEventListener('gallery:arranged', onArranged);
      unsub();
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed bottom-6 left-6 z-30 hidden items-center gap-4 text-ivory/70 md:flex"
    >
      <span ref={numeralRef} className="roman w-8 text-right text-lg text-gilt-300">
        I
      </span>
      <span className="relative block h-px w-24 overflow-hidden bg-ivory/15">
        <span ref={barRef} className="absolute inset-0 origin-left scale-x-0 bg-gilt-400" />
      </span>
      <span ref={nameRef} className="roman text-xs">
        Atrium
      </span>
    </div>
  );
}
