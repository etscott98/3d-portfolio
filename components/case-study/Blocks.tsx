import type { Block, Chapter, Stat } from '@/lib/projectData';
import FigureView from './FigureView';
import AnnotatedView from './Annotated';

export { FigureView };

/**
 * Renders case-study chapters. Shared by the in-gallery reader (compact) and
 * the full case-study page, so both read like the same catalogue.
 */

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
export const numeral = (i: number) => NUMERALS[i] ?? String(i + 1);

/** Inline text with **bold** and *italic*. */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('**') ? (
          <strong key={i} className="font-medium text-ivory">
            {part.slice(2, -2)}
          </strong>
        ) : part.startsWith('*') ? (
          <em key={i}>{part.slice(1, -1)}</em>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function Stats({ items, compact = false }: { items: Stat[]; compact?: boolean }) {
  return (
    <dl className={`grid gap-px overflow-hidden border border-gilt-400/20 bg-gilt-400/20 ${items.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {items.map((s, i) => (
        <div key={i} className={`bg-ink ${compact ? 'p-3' : 'p-5'}`}>
          <dt className={`font-display leading-none text-gilt-300 ${compact ? 'text-2xl' : 'text-4xl'}`}>{s.value}</dt>
          <dd className={`mt-2 leading-snug text-ivory/65 ${compact ? 'text-xs' : 'text-sm'}`}>{s.label}</dd>
        </div>
      ))}
    </dl>
  );
}

export function BlockView({ block, compact = false }: { block: Block; compact?: boolean }) {
  const sizes = compact ? '(max-width: 768px) 100vw, 640px' : '(max-width: 768px) 100vw, 900px';
  switch (block.kind) {
    case 'lead':
      return (
        <p className={`font-display leading-snug text-ivory ${compact ? 'text-xl' : 'text-2xl md:text-[1.75rem]'}`}>
          <Inline text={block.text} />
        </p>
      );
    case 'p':
      return (
        <p className="leading-relaxed text-ivory/75">
          <Inline text={block.text} />
        </p>
      );
    case 'list':
      return (
        <ul className="space-y-3">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-3 leading-relaxed text-ivory/75">
              <span aria-hidden className="mt-2.5 h-1 w-1 shrink-0 rotate-45 bg-gilt-400" />
              <span>
                {item.term && <strong className="font-medium text-ivory">{item.term} </strong>}
                <Inline text={item.text} />
              </span>
            </li>
          ))}
        </ul>
      );
    case 'cards':
      return (
        <ol className={`grid gap-px border border-ivory/10 bg-ivory/10 ${compact ? '' : 'md:grid-cols-2'}`}>
          {block.items.map((item, i) => (
            <li key={i} className={`bg-ink ${compact ? 'p-4' : 'p-6 md:[&:last-child:nth-child(odd)]:col-span-2'}`}>
              <p className="font-display text-sm italic text-gilt-300">{String(i + 1).padStart(2, '0')}</p>
              <h4 className={`mt-1 font-display leading-tight text-ivory ${compact ? 'text-lg' : 'text-xl'}`}>{item.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-ivory/70">
                <Inline text={item.text} />
              </p>
              {item.result && (
                <p className="mt-3 border-l border-gilt-400/50 pl-3 text-sm italic text-gilt-200/90">
                  <Inline text={item.result} />
                </p>
              )}
            </li>
          ))}
        </ol>
      );
    case 'compare':
      return (
        <div className={`grid gap-px border border-ivory/10 bg-ivory/10 ${compact ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
          {[block.before, block.after].map((side, i) => (
            <div key={i} className={`bg-ink ${compact ? 'p-4' : 'p-6'} ${i === 1 ? 'bg-gradient-to-br from-gilt-400/[0.07] to-transparent' : ''}`}>
              <p className={`roman text-[11px] ${i === 1 ? 'text-gilt-300' : 'text-ivory/45'}`}>{side.label}</p>
              <h4 className="mt-1 font-display text-xl text-ivory">{side.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-ivory/70">
                <Inline text={side.text} />
              </p>
            </div>
          ))}
        </div>
      );
    case 'quote':
      return (
        <blockquote className={`border-l border-gilt-400/60 pl-5 ${compact ? '' : 'md:pl-8'}`}>
          <p className={`font-display italic leading-snug text-ivory ${compact ? 'text-xl' : 'text-2xl md:text-3xl'}`}>
            <Inline text={block.text} />
          </p>
          {block.by && <footer className="mt-2 text-xs uppercase tracking-[0.2em] text-ivory/45">{block.by}</footer>}
        </blockquote>
      );
    case 'callout':
      return (
        <aside className="border border-gilt-400/25 bg-gilt-400/[0.05] p-5">
          {block.title && <p className="roman text-xs text-gilt-300">{block.title}</p>}
          <p className="mt-1 leading-relaxed text-ivory/80">
            <Inline text={block.text} />
          </p>
        </aside>
      );
    case 'stats':
      return <Stats items={block.items} compact={compact} />;
    case 'figure':
      return <FigureView figure={block.figure} compact={compact} sizes={sizes} />;
    case 'gallery':
      return (
        <div className={`grid items-start ${compact ? 'gap-3' : 'gap-6'} ${block.figures.length > 1 && !compact ? 'md:grid-cols-2' : ''} ${compact && block.figures.length > 1 ? 'grid-cols-2' : ''}`}>
          {block.figures.map((f, i) => (
            <FigureView key={i} figure={f} compact={compact} sizes={compact ? '320px' : '(max-width: 768px) 100vw, 450px'} />
          ))}
        </div>
      );
    case 'annotated':
      return <AnnotatedView block={block} compact={compact} />;
    case 'video':
      return (
        <figure className="cs-fig">
          <div className="overflow-hidden rounded-xl ring-1 ring-ivory/10 shadow-[0_28px_60px_-24px_rgba(0,0,0,0.85),0_10px_24px_-12px_rgba(0,0,0,0.6)]">
            <video src={block.src} className="block h-auto w-full" autoPlay muted loop playsInline preload="metadata" />
          </div>
          {block.caption && (
            <figcaption className={`mt-3 flex gap-3 ${compact ? 'text-[0.95rem]' : 'text-base md:text-lg'}`}>
              <span aria-hidden className="cs-fig-label mt-[0.2em] shrink-0 text-[10px] uppercase tracking-[0.22em] text-gilt-300/80" />
              <span className="border-l border-gilt-400/30 pl-3 font-display italic leading-snug text-ivory/70">{block.caption}</span>
            </figcaption>
          )}
        </figure>
      );
  }
}

/** One chapter: numeral, title, and its blocks. `id` attributes let the reader and curator jump to it. */
export function ChapterView({ chapter, index, compact = false }: { chapter: Chapter; index: number; compact?: boolean }) {
  return (
    <section id={`chapter-${chapter.id}`} data-chapter={chapter.id} className="scroll-mt-24">
      <header className={compact ? 'mb-5' : 'mb-8'}>
        <p className="roman text-xs text-gilt-300">Chapter {numeral(index)}</p>
        <h3 className={`mt-1 font-display leading-tight text-ivory ${compact ? 'text-2xl' : 'text-3xl md:text-4xl'}`}>{chapter.title}</h3>
      </header>
      <div className={compact ? 'space-y-5' : 'space-y-8'}>
        {chapter.blocks.map((block, i) => (
          <BlockView key={i} block={block} compact={compact} />
        ))}
      </div>
    </section>
  );
}
