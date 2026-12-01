'use client';

import { usePathname } from 'next/navigation';
import { summonCurator } from '@/lib/curatorChat';

/** The curator's place in the header: calls it up from anywhere in the gallery. */
export default function CuratorNavButton() {
  if (usePathname() !== '/') return null;
  return (
    <button
      type="button"
      onClick={() => summonCurator()}
      title="Ask the curator (press /)"
      aria-label="Ask the curator"
      className="roman group flex items-center gap-1.5 border border-gilt-400/40 px-2 py-1 text-xs sm:px-2.5 text-gilt-300 transition-colors hover:border-gilt-300 hover:bg-gilt-400/10 hover:text-gilt-200 md:text-sm"
    >
      <span aria-hidden className="font-display transition-transform group-hover:rotate-12">
        ❦
      </span>
      <span className="hidden sm:inline">Curator</span>
    </button>
  );
}
