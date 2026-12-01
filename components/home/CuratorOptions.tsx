'use client';

import type { CuratorOption } from '@/lib/tour';
import { choose } from '@/lib/curatorChat';
import { visualFor } from '@/lib/curatorVisual';
import CuratorThumb from './CuratorThumb';

const KIND: Record<CuratorOption['action']['type'], string> = {
  open: 'Read',
  tour: 'Tour',
  arrange: 'Show',
  go_to: 'Go',
  reset: 'Reset',
};

/** The curator's offered choices. Nothing happens until one is picked. */
export default function CuratorOptions({ options, compact = false }: { options: CuratorOption[]; compact?: boolean }) {
  if (!options.length) return null;
  return (
    <ul className={`mt-3 divide-y divide-ivory/10 border-y border-ivory/10 ${compact ? '' : 'md:mt-4'}`}>
      {options.map((o, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => choose(o)}
            className={`group flex w-full items-start gap-4 text-left transition-colors hover:bg-gilt-400/[0.06] ${compact ? 'px-1 py-2.5' : 'px-2 py-3'} ${
              o.action.type === 'tour' ? 'border-l-2 border-gilt-400/70 bg-gilt-400/[0.07]' : ''
            }`}
          >
            <CuratorThumb visual={visualFor(o.action, o.label)} compact={compact} />
            <span className="flex-1">
              <span className="block text-[10px] uppercase tracking-[0.18em] text-gilt-300/80">
                {o.action.type === 'tour' ? `Guided tour · ${o.action.stops.length} stops` : KIND[o.action.type]}
              </span>
              <span className={`block font-display leading-tight text-ivory group-hover:text-gilt-100 ${compact ? 'text-base' : 'text-lg'}`}>{o.label}</span>
              {o.detail && <span className="mt-0.5 block text-xs leading-snug text-ivory/55">{o.detail}</span>}
            </span>
            <span aria-hidden className="mt-1 text-gilt-300 transition-transform group-hover:translate-x-1">
              →
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
