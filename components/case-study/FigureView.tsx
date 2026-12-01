'use client';

import Image from 'next/image';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Figure, Frame } from '@/lib/projectData';

/**
 * A case-study image, mounted to suit what it is (see Figure.frame):
 *
 * - stage:  cut-outs float in a pool of warm light, with a real drop shadow
 *           that follows their edges.
 * - window: desktop screenshots sit in a slim, dark window frame.
 * - photo:  photographed mockups get rounded corners, a soft vignette and a
 *           touch of the gallery's warmth.
 * - paper:  sketches and diagrams are printed onto a parchment mat (their
 *           white paper multiplies into it); very tall sheets show their top
 *           and fade, the whole sheet a click away.
 *
 * Every image opens full size in a viewer. Captions are numbered (Fig. I, II…)
 * by a CSS counter within each case study (.cs-figures in globals.css).
 */

const SHADOW = 'shadow-[0_28px_60px_-24px_rgba(0,0,0,0.85),0_10px_24px_-12px_rgba(0,0,0,0.6)]';

function Mount({ frame, crop, compact, children }: { frame: Frame; crop?: boolean; compact: boolean; children: ReactNode }) {
  switch (frame) {
    case 'stage':
      return (
        <div
          className={`relative overflow-hidden rounded-xl ring-1 ring-inset ring-gilt-400/15 ${compact ? 'px-4 py-6' : 'px-6 py-10 md:px-12 md:py-14'}`}
          style={{ background: STAGE_BG }}
        >
          <div className="[&_img]:[filter:drop-shadow(0_18px_22px_rgba(0,0,0,0.55))_drop-shadow(0_4px_6px_rgba(0,0,0,0.4))]">{children}</div>
        </div>
      );
    case 'window':
      return (
        <div className={`overflow-hidden rounded-lg bg-[#14110e] ring-1 ring-ivory/10 ${SHADOW}`}>
          <div aria-hidden className="flex h-6 items-center gap-1.5 border-b border-black/40 bg-gradient-to-b from-[#26211c] to-[#1c1814] px-3">
            <span className="h-2 w-2 rounded-full bg-ivory/20" />
            <span className="h-2 w-2 rounded-full bg-ivory/15" />
            <span className="h-2 w-2 rounded-full bg-ivory/10" />
          </div>
          {children}
        </div>
      );
    case 'photo':
      return (
        <div className={`relative overflow-hidden rounded-xl ring-1 ring-ivory/10 ${SHADOW}`}>
          {children}
          {/* Vignette and a breath of warm light, as if lit in the gallery. */}
          <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.4))]" />
          <span aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-br from-gilt-300/15 via-transparent to-transparent mix-blend-soft-light" />
        </div>
      );
    case 'paper':
      return (
        <div className={`rounded-md bg-[#ece4d3] ${compact ? 'p-2.5' : 'p-4 md:p-6'} ${SHADOW}`}>
          <div className={`relative overflow-hidden rounded-sm [&_img]:mix-blend-multiply ${crop ? 'aspect-[4/3]' : ''}`}>
            {children}
            {crop && (
              <>
                <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#ece4d3] to-transparent" />
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-ivory/80">
                  View the whole sheet
                </span>
              </>
            )}
          </div>
        </div>
      );
  }
}

function Viewer({ figure, onClose }: { figure: Figure; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={figure.alt}
      data-lenis-prevent
      onClick={onClose}
      className="fixed inset-0 z-[80] flex flex-col items-center overflow-y-auto bg-black/95 p-4 backdrop-blur-md md:p-10"
    >
      <button type="button" onClick={onClose} className="fixed right-4 top-4 z-10 border border-ivory/20 bg-ink/80 px-3 py-1.5 text-xs uppercase tracking-[0.2em] text-ivory/80 hover:text-ivory md:right-8 md:top-8">
        Close ×
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element -- full original, at its own size */}
      <img src={figure.src} alt={figure.alt} className="my-auto h-auto max-w-full rounded-md shadow-2xl" onClick={(e) => e.stopPropagation()} />
      {figure.caption && <p className="mt-4 max-w-2xl text-center font-display text-lg italic text-ivory/75">{figure.caption}</p>}
    </div>,
    document.body,
  );
}

/** Anything that opens a figure full size when clicked. */
export function Zoomable({ figure, className, children }: { figure: Figure; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`View larger: ${figure.alt}`} className={`block cursor-zoom-in ${className ?? ''}`}>
        {children}
      </button>
      {open && <Viewer figure={figure} onClose={() => setOpen(false)} />}
    </>
  );
}

export const STAGE_BG =
  'radial-gradient(ellipse 70% 60% at 50% 38%, rgba(201,164,92,0.16), transparent 70%), radial-gradient(ellipse 90% 40% at 50% 100%, rgba(0,0,0,0.55), transparent 70%), linear-gradient(180deg, #17120e, #0d0a08)';

export default function FigureView({ figure, compact, sizes }: { figure: Figure; compact: boolean; sizes: string }) {
  const [open, setOpen] = useState(false);
  const frame = figure.frame ?? 'window';
  return (
    <figure className="cs-fig">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View larger: ${figure.alt}`}
        className="group block w-full cursor-zoom-in text-left transition-transform duration-500 hover:-translate-y-0.5"
      >
        <Mount frame={frame} crop={figure.crop} compact={compact}>
          <Image
            src={figure.src}
            alt={figure.alt}
            width={1600}
            height={1000}
            sizes={sizes}
            className={`w-full ${figure.crop ? 'h-full object-cover object-top' : 'h-auto'}`}
            unoptimized={figure.src.endsWith('.svg')}
          />
        </Mount>
      </button>
      {figure.caption && (
        <figcaption className={`mt-3 flex gap-3 ${compact ? 'text-[0.95rem]' : 'text-base md:text-lg'}`}>
          <span aria-hidden className="cs-fig-label mt-[0.2em] shrink-0 text-[10px] uppercase tracking-[0.22em] text-gilt-300/80" />
          <span className="border-l border-gilt-400/30 pl-3 font-display italic leading-snug text-ivory/70">{figure.caption}</span>
        </figcaption>
      )}
      {open && <Viewer figure={figure} onClose={() => setOpen(false)} />}
    </figure>
  );
}
