'use client';

import { goTo } from '@/lib/tour';

/** Takes the visitor back to the landing view and focuses the curator's field. */
export default function AskCuratorButton() {
  return (
    <button
      type="button"
      onClick={() => {
        goTo('entrance', () => window.dispatchEvent(new Event('curator:focus')));
      }}
      className="group inline-flex items-center gap-3 border border-gilt-400/40 px-5 py-3 text-sm uppercase tracking-[0.2em] text-gilt-300 transition-colors hover:bg-gilt-400/10 hover:text-gilt-200"
    >
      Ask the curator
      <span className="inline-block transition-transform group-hover:-translate-y-0.5">↑</span>
    </button>
  );
}
