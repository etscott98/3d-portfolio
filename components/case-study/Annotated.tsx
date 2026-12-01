import Image from 'next/image';
import type { Block } from '@/lib/projectData';
import { STAGE_BG, Zoomable } from './FigureView';

type Annotated = Extract<Block, { kind: 'annotated' }>;

/**
 * Screens set side by side with their notes in the site's own type: a before
 * and an after joined by a gilt arrow, or one screen with its notes beside it.
 * Phones get a rounded display in a thin bezel; panels a rounded, lifted card.
 */
export default function AnnotatedView({ block, compact }: { block: Annotated; compact: boolean }) {
  const { items, screen, caption } = block;
  const pair = items.length === 2;
  const mount =
    screen === 'phone'
      ? // A phone's display: rounded corners in proportion, a near-black bezel and a glint of edge.
        'rounded-[9%/4.2%] shadow-[0_0_0_5px_#080706,0_0_0_6px_rgba(255,255,255,0.1),0_30px_50px_-18px_rgba(0,0,0,0.9)]'
      : 'rounded-lg ring-1 ring-white/10 shadow-[0_24px_44px_-18px_rgba(0,0,0,0.85),0_8px_16px_-10px_rgba(0,0,0,0.6)]';

  const Item = ({ i }: { i: number }) => {
    const it = items[i];
    const after = pair && i === 1;
    return (
      <div className={!pair && !compact ? 'md:grid md:grid-cols-[1.7fr_1fr] md:items-center md:gap-8' : ''}>
        <div>
          <p className={`roman mb-3 text-[11px] ${after ? 'text-gilt-300' : 'text-ivory/50'}`}>{it.label}</p>
          <Zoomable figure={{ src: it.src, alt: it.alt }} className={`w-full transition-transform duration-500 hover:-translate-y-0.5 ${screen === 'phone' ? (compact ? 'mx-auto max-w-[200px]' : 'mx-auto max-w-[250px]') : ''}`}>
            <Image src={it.src} alt={it.alt} width={1200} height={1200} sizes={compact ? '280px' : '(max-width: 768px) 90vw, 440px'} className={`h-auto w-full overflow-hidden ${mount}`} />
          </Zoomable>
        </div>
        {it.notes && (
          <ul className={`space-y-1.5 ${!pair && !compact ? 'mt-4 md:mt-8' : 'mt-4'}`}>
            {it.notes.map((n) => (
              <li key={n} className={`flex gap-2.5 leading-snug text-ivory/70 ${compact ? 'text-xs' : 'text-sm'}`}>
                <span aria-hidden className="mt-[0.45em] h-1 w-1 shrink-0 rotate-45 bg-gilt-400" />
                {n}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <figure className="cs-fig">
      <div className={`overflow-hidden rounded-xl ring-1 ring-inset ring-gilt-400/15 ${compact ? 'px-4 py-6' : 'px-6 py-10 md:px-10 md:py-12'}`} style={{ background: STAGE_BG }}>
        {pair ? (
          <div className={`grid items-start ${compact ? 'grid-cols-[1fr_auto_1fr] gap-3' : 'gap-8 md:grid-cols-[1fr_auto_1fr] md:gap-6'}`}>
            <Item i={0} />
            {/* A fine gilt arrow: from before to after. */}
            <svg aria-hidden viewBox="0 0 48 12" className={`self-center text-gilt-300/70 ${compact ? 'w-6' : 'mx-auto w-10 rotate-90 md:w-12 md:rotate-0'}`}>
              <path d="M0 6h45M40 1l6 5-6 5" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
            <Item i={1} />
          </div>
        ) : (
          items.map((_, i) => <Item key={i} i={i} />)
        )}
      </div>
      {caption && (
        <figcaption className={`mt-3 flex gap-3 ${compact ? 'text-[0.95rem]' : 'text-base md:text-lg'}`}>
          <span aria-hidden className="cs-fig-label mt-[0.2em] shrink-0 text-[10px] uppercase tracking-[0.22em] text-gilt-300/80" />
          <span className="border-l border-gilt-400/30 pl-3 font-display italic leading-snug text-ivory/70">{caption}</span>
        </figcaption>
      )}
    </figure>
  );
}
