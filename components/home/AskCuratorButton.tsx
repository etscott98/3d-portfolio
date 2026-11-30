'use client';

import { getLenis } from '@/lib/scroll';

/** Takes the visitor back to the landing view and focuses the curator's field. */
export default function AskCuratorButton() {
  return (
    <button
      type="button"
      onClick={() => {
        getLenis()?.scrollTo(0, { duration: 2.4, onComplete: () => window.dispatchEvent(new Event('curator:focus')) });
      }}
      className="group inline-flex items-center gap-3 border border-gilt-400/40 px-5 py-3 text-sm uppercase tracking-[0.2em] text-gilt-300 transition-colors hover:bg-gilt-400/10 hover:text-gilt-200"
    >
      Ask the curator
      <span className="inline-block transition-transform group-hover:-translate-y-0.5">↑</span>
    </button>
  );
}
