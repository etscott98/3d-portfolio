import type { ReactNode } from 'react';
import { stations } from '@/lib/gallery';

/**
 * One stop in the hall. The section is tall so the camera has scroll distance
 * to travel; the plaque is sticky and fades by the --p that StationTracker
 * sets. The plaque sits opposite the piece; on phones it docks at the bottom.
 */
export default function Station({
  id,
  anchor,
  children,
  height = 'h-[340vh]',
  width = 'md',
  dock = 'middle',
}: {
  id: string;
  /** Optional #anchor for navigation links. */
  anchor?: string;
  children: ReactNode;
  height?: string;
  /** Plaque width: md for most rooms, xl for the landing, wide for lists. */
  width?: 'md' | 'lg' | 'xl' | 'wide';
  /** 'bottom' keeps the centre of the screen clear for the scene. */
  dock?: 'middle' | 'bottom';
}) {
  const index = stations.findIndex((s) => s.id === id);
  if (index < 0) throw new Error(`Unknown station: ${id}`);
  const station = stations[index];
  const align =
    station.side === 'right' ? 'md:justify-start' : station.side === 'left' ? 'md:justify-end' : 'md:justify-center';

  return (
    <section
      id={anchor ?? id}
      data-station={id}
      data-first={index === 0 ? '' : undefined}
      data-last={index === stations.length - 1 ? '' : undefined}
      className={`station relative ${height}`}
    >
      <div
        className={`sticky top-0 flex h-[100svh] items-end justify-center px-4 pb-8 md:px-16 ${dock === 'bottom' ? 'md:pb-28' : 'md:items-center md:pb-0'} ${align}`}
      >
        <div
          className={`plaque w-full border border-gilt-400/20 bg-ink/80 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.6)] md:p-10 ${
            { md: 'max-w-md', lg: 'max-w-xl', xl: 'max-w-2xl', wide: 'max-w-5xl' }[width]
          }`}
        >
          <p className="roman mb-3 text-xs text-gilt-300/80 md:mb-4">
            {station.room.numeral} · {station.room.name}
          </p>
          {children}
        </div>
      </div>
    </section>
  );
}
