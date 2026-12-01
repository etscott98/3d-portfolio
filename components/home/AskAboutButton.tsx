'use client';

import { projectQuestions, summonCurator } from '@/lib/curatorChat';

/** Calls up the curator with a few questions about this project. */
export default function AskAboutButton({ title }: { title: string }) {
  return (
    <button
      type="button"
      onClick={() => summonCurator({ placeholder: `Ask about ${title}…`, suggestions: projectQuestions(title) })}
      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-gilt-300/80 hover:text-gilt-200"
    >
      <span aria-hidden className="font-display text-sm normal-case">❦</span>
      Ask about this
    </button>
  );
}
