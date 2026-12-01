'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { projectData } from '@/lib/projectData';
import { finishReading, getReader, setReadingProgress, subscribeReader, tourGo, tourStep, type TourStop } from '@/lib/reader';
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

  // Leaving the gallery (e.g. "Full page") closes the reader, which hands
  // page scrolling back; otherwise the next page would stay frozen.
  useEffect(
    () => () => {
      if (getReader().open) finishReading();
    },
    [],
  );

  // Jump to the requested chapter (or the top) whenever the stop changes.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !stop) return;
    const target = stop.chapter ? el.querySelector<HTMLElement>(`[data-chapter="${stop.chapter}"]`) : null;
    el.scrollTo({ top: target ? target.offsetTop - 16 : 0, behavior: 'instant' as ScrollBehavior });
    setReadingProgress(0.15 + 0.7 * (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)));
  }, [stop]);

  // While reading, the page is held still, so the wheel scrolls the case
  // study wherever the cursor is (over the statue, or where the plaque was),
  // and the reader takes focus so keys scroll it straight away.
  useEffect(() => {
    if (!stop) return;
    const el = scroller.current;
    el?.focus({ preventScroll: true });
    const onWheel = (e: WheelEvent) => {
      // Anything with its own scrolling (the reader itself, the image viewer, the curator) keeps the wheel.
      if (!el || (e.target as HTMLElement).closest?.('[data-lenis-prevent]')) return;
      e.preventDefault();
      el.scrollBy({ top: e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY });
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [stop]);

  // Escape closes (and ends a tour: the opt-out is always one key away).
  useEffect(() => {
    if (!stop) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && finishReading();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stop, reader.tour]);

  // The chapter being read, for the index: the last one whose heading has scrolled into the top of the panel.
  const [current, setCurrent] = useState<string | null>(null);
  const spy = () => {
    const el = scroller.current;
    if (!el) return;
    let at: string | null = null;
    for (const sec of el.querySelectorAll<HTMLElement>('[data-chapter]')) if (sec.offsetTop - el.scrollTop <= 80) at = sec.dataset.chapter!;
    setCurrent(at);
  };
  useEffect(() => {
    requestAnimationFrame(spy);
  }, [stop]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    // Reading progress turns the statue through most of its orbit.
    setReadingProgress(0.15 + 0.7 * (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)));
    spy();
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
          {/* Tour banner: makes it unmistakable that this is a guided tour, and where you are in it. */}
          {tour && (
            <div className="border-b border-gilt-400/30 bg-gradient-to-r from-gilt-400/[0.14] to-gilt-400/[0.04] px-5 py-3 md:px-8 md:pt-20">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-[0.2em] text-gilt-200">
                  <span className="text-gilt-300/80">Curated tour · </span>
                  {tour.title}
                </p>
                <p className="shrink-0 text-xs uppercase tracking-[0.2em] text-ivory/60">
                  Stop {tour.index + 1} of {tour.stops.length}
                </p>
              </div>
              {/* Stops: numbered markers joined by a line; click to jump. */}
              <ol className="mt-3 flex items-center">
                {tour.stops.map((s, i) => (
                  <li key={i} className="flex flex-1 items-center last:flex-none">
                    <button
                      type="button"
                      onClick={() => tourGo(i)}
                      aria-current={i === tour.index ? 'step' : undefined}
                      title={projectData[s.project]?.title}
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-display text-sm transition-colors ${
                        i === tour.index
                          ? 'border-gilt-300 bg-gilt-400 text-ink'
                          : i < tour.index
                            ? 'border-gilt-400/60 text-gilt-200 hover:bg-gilt-400/20'
                            : 'border-ivory/25 text-ivory/60 hover:border-gilt-400/60 hover:text-gilt-200'
                      }`}
                    >
                      {numeral(i)}
                    </button>
                    {i < tour.stops.length - 1 && <span className={`mx-1 h-px flex-1 ${i < tour.index ? 'bg-gilt-400/60' : 'bg-ivory/15'}`} />}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Header */}
          <div className={`border-b border-ivory/10 px-5 pb-4 pt-5 md:px-8 ${tour ? 'md:pt-5' : 'md:pt-24'}`}>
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
                onClick={finishReading}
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

            {/* Chapter index: wraps rather than scrolls, so every chapter stays in view; the one being read is gilt. */}
            <nav aria-label="Chapters" className="mt-4">
              <ol className="flex flex-wrap gap-x-5 gap-y-2">
                {project.chapters.map((c, i) => {
                  const active = (current ?? stop.chapter) === c.id;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => jump(c.id)}
                        aria-current={active ? 'true' : undefined}
                        className={`group flex items-baseline gap-1.5 text-xs transition-colors ${active ? 'text-gilt-100' : 'text-ivory/55 hover:text-ivory'}`}
                      >
                        <span className={`font-display text-sm italic ${active ? 'text-gilt-300' : 'text-gilt-300/60'}`}>{numeral(i)}</span>
                        <span className={`border-b pb-0.5 transition-colors ${active ? 'border-gilt-400/80' : 'border-transparent group-hover:border-ivory/30'}`}>{c.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>

          {/* Body: scrolls on its own; its progress turns the statue. */}
          <div ref={scroller} onScroll={onScroll} data-lenis-prevent tabIndex={-1} className="cs-figures relative flex-1 overflow-y-auto px-5 py-6 outline-none md:px-8">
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

          {/* Footer: on a tour, large Previous / Next buttons that say where they go. */}
          {tour ? (
            <div className="grid grid-cols-[auto_1fr] gap-3 border-t border-gilt-400/30 px-5 py-4 md:px-8">
              <button
                type="button"
                onClick={() => tourStep(-1)}
                disabled={tour.index === 0}
                className="border border-ivory/25 px-4 py-3 text-xs uppercase tracking-[0.18em] text-ivory/80 transition-colors hover:border-ivory/60 hover:text-ivory disabled:opacity-30"
              >
                ← Previous
              </button>
              {tour.index < tour.stops.length - 1 ? (
                <button
                  type="button"
                  onClick={() => tourStep(1)}
                  className="group flex items-center justify-between gap-3 bg-gilt-400 px-5 py-3 text-left text-ink transition-colors hover:bg-gilt-300"
                >
                  <span className="min-w-0">
                    <span className="block text-[10px] uppercase tracking-[0.2em] text-ink/70">Next stop</span>
                    <span className="block truncate font-display text-lg leading-tight">{stopLabel(tour.stops[tour.index + 1], stop.project)}</span>
                  </span>
                  <span className="text-xl transition-transform group-hover:translate-x-1">→</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishReading}
                  className="flex items-center justify-between gap-3 bg-gilt-400 px-5 py-3 text-left text-ink transition-colors hover:bg-gilt-300"
                >
                  <span>
                    <span className="block text-[10px] uppercase tracking-[0.2em] text-ink/70">Last stop</span>
                    <span className="block font-display text-lg leading-tight">Finish the tour</span>
                  </span>
                  <span className="text-xl">✓</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 border-t border-ivory/10 px-5 py-3 text-xs uppercase tracking-[0.18em] md:px-8">
              <Link href={`/case-study/${stop.project}`} className="text-gilt-300 hover:text-gilt-200">
                Full page ↗
              </Link>
              <button type="button" onClick={finishReading} className="text-ivory/60 hover:text-ivory">
                Back to the gallery
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** What the Next button says: the project, or the chapter when staying in the same project. */
function stopLabel(next: TourStop, current: string) {
  const p = projectData[next.project];
  if (!p) return '';
  const chapter = p.chapters.find((c) => c.id === next.chapter);
  if (next.project === current && chapter) return chapter.title;
  return chapter ? `${p.title}: ${chapter.title}` : p.title;
}
