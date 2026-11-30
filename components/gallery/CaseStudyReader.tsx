'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { projectData } from '@/lib/projectData';
import { closeReader, exitTour, getReader, setReadingProgress, subscribeReader, tourStep } from '@/lib/reader';
import { ChapterView, Stats, numeral } from '@/components/case-study/Blocks';

/**
 * A case study, read in the gallery: a catalogue panel beside the statue
 * (a sheet from the bottom on phones). Scrolling the panel turns the statue.
 * On a curated tour it shows the curator's note and Previous / Next / Exit.
 */
export default function CaseStudyReader() {
  const reader = useSyncExternalStore(subscribeReader, getReader, getReader);
  const scroller = useRef<HTMLDivElement>(null);
  const stop = reader.open;
  const project = stop ? projectData[stop.project] : null;

  // Jump to the requested chapter (or the top) whenever the stop changes.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !stop) return;
    const target = stop.chapter ? el.querySelector<HTMLElement>(`[data-chapter="${stop.chapter}"]`) : null;
    el.scrollTo({ top: target ? target.offsetTop - 16 : 0, behavior: 'instant' as ScrollBehavior });
    setReadingProgress(0.15 + 0.7 * (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)));
  }, [stop]);

  // Escape closes (and ends a tour: the opt-out is always one key away).
  useEffect(() => {
    if (!stop) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (reader.tour ? exitTour() : closeReader());
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stop, reader.tour]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    // Reading progress turns the statue through most of its orbit.
    setReadingProgress(0.15 + 0.7 * (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)));
  };

  const jump = (chapter: string) => {
    const el = scroller.current;
    const target = el?.querySelector<HTMLElement>(`[data-chapter="${chapter}"]`);
    if (el && target) el.scrollTo({ top: target.offsetTop - 16, behavior: 'smooth' });
  };

  const tour = reader.tour;
  return (
    <div
      aria-hidden={!project}
      className={`fixed inset-x-0 bottom-0 z-50 h-[78svh] transition-transform duration-500 ease-out md:inset-y-0 md:left-auto md:right-0 md:h-auto md:w-[min(40rem,52vw)] ${
        project ? 'translate-y-0 md:translate-x-0' : 'pointer-events-none translate-y-full md:translate-x-full md:translate-y-0'
      }`}
    >
      {project && stop && (
        <div role="dialog" aria-label={`${project.title} case study`} className="flex h-full flex-col border-t border-gilt-400/30 bg-ink/95 shadow-[0_0_80px_rgba(0,0,0,0.7)] backdrop-blur md:border-l md:border-t-0">
          {/* Header */}
          <div className="border-b border-ivory/10 px-5 pb-4 pt-5 md:px-8 md:pt-24">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="roman text-xs text-gilt-300">
                  {project.client} · {project.year}
                  {project.wip ? ' · in progress' : ''}
                </p>
                <h2 className="mt-1 font-display text-3xl leading-tight text-ivory md:text-4xl">{project.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => (tour ? exitTour() : closeReader())}
                className="shrink-0 border border-ivory/15 px-3 py-1.5 text-xs uppercase tracking-[0.18em] text-ivory/70 hover:border-ivory/40 hover:text-ivory"
              >
                {tour ? 'Exit tour' : 'Close'} ✕
              </button>
            </div>

            {stop.note && (
              <p className="mt-4 border-l border-gilt-400/60 pl-3 font-display text-lg italic leading-snug text-gilt-100">
                <span className="roman not-italic text-[11px] text-gilt-300">Curator&rsquo;s note · </span>
                {stop.note}
              </p>
            )}

            {/* Chapter index */}
            <nav aria-label="Chapters" className="-mx-1 mt-4 flex gap-1 overflow-x-auto pb-1">
              {project.chapters.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => jump(c.id)}
                  className={`shrink-0 border px-2.5 py-1 text-xs transition-colors ${
                    stop.chapter === c.id ? 'border-gilt-400/60 text-gilt-200' : 'border-ivory/10 text-ivory/60 hover:border-ivory/30 hover:text-ivory'
                  }`}
                >
                  <span className="font-display italic text-gilt-300/80">{numeral(i)}</span> {c.title}
                </button>
              ))}
            </nav>
          </div>

          {/* Body: scrolls on its own; its progress turns the statue. */}
          <div ref={scroller} onScroll={onScroll} data-lenis-prevent className="relative flex-1 overflow-y-auto px-5 py-6 md:px-8">
            <p className="font-display text-xl leading-snug text-ivory/85">{project.subtitle}</p>
            <p className="mt-4 leading-relaxed text-ivory/70">{project.summary}</p>
            <div className="mt-6">
              <Stats items={project.impacts} compact />
            </div>
            <div className="mt-10 space-y-14">
              {project.chapters.map((c, i) => (
                <ChapterView key={c.id} chapter={c} index={i} compact />
              ))}
            </div>
            <div className="mt-14 border-t border-ivory/10 pt-6">
              <Link href={`/case-study/${stop.project}`} className="group inline-flex items-center gap-3 text-sm uppercase tracking-[0.2em] text-gilt-300 hover:text-gilt-200">
                Open the full case study
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </div>
          </div>

          {/* Footer: full page link, and tour controls with a clear exit. */}
          <div className="flex items-center justify-between gap-3 border-t border-ivory/10 px-5 py-3 text-xs uppercase tracking-[0.18em] md:px-8">
            {tour ? (
              <>
                <button type="button" onClick={() => tourStep(-1)} disabled={tour.index === 0} className="text-ivory/70 hover:text-ivory disabled:opacity-30">
                  ← Previous
                </button>
                <span className="truncate text-center text-ivory/50">
                  {tour.title} · Stop {tour.index + 1} of {tour.stops.length}
                </span>
                {tour.index < tour.stops.length - 1 ? (
                  <button type="button" onClick={() => tourStep(1)} className="text-gilt-300 hover:text-gilt-200">
                    Next →
                  </button>
                ) : (
                  <button type="button" onClick={exitTour} className="text-gilt-300 hover:text-gilt-200">
                    End tour
                  </button>
                )}
              </>
            ) : (
              <>
                <Link href={`/case-study/${stop.project}`} className="text-gilt-300 hover:text-gilt-200">
                  Full page ↗
                </Link>
                <button type="button" onClick={closeReader} className="text-ivory/60 hover:text-ivory">
                  Back to the gallery
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
