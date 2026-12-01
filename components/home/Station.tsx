import type { ReactNode } from 'react';
import { stations } from '@/lib/gallery';

/**
 * One stop in the hall. The section is tall so the camera has scroll distance
 * to travel; the plaque is sticky and fades by the --p that StationTracker
 * sets. On wide screens the plaque is centred in the half of the screen
 * opposite the piece (or centred outright for full-width rooms); on phones it
 * docks at the bottom.
 */
export default function Station({
  id,
  anchor,
  children,
  height = 'h-[340vh]',
  width = 'md',
  dock = 'middle',
  eyebrow = true,
}: {
  id: string;
  /** Optional #anchor for navigation links. */
  anchor?: string;
  children: ReactNode;
  height?: string;
  /** Plaque width: md for most rooms, xl for the landing, wide for lists (capped by its half of the screen). */
  width?: 'md' | 'lg' | 'xl' | 'wide';
  /** 'bottom' keeps the centre of the screen clear for the scene. */
  dock?: 'middle' | 'bottom';
  /** Show the room's numeral and name above the plaque. */
  eyebrow?: boolean;
}) {
  const index = stations.findIndex((s) => s.id === id);
  if (index < 0) throw new Error(`Unknown station: ${id}`);
  const station = stations[index];
  const sided = station.side !== 'center';
  // The half of the screen the plaque takes: opposite the piece.
  const column = !sided ? 'md:w-full' : station.side === 'right' ? 'md:mr-auto md:w-1/2' : 'md:ml-auto md:w-1/2';

  return (
    <section
      id={anchor ?? id}
      data-station={id}
      data-first={index === 0 ? '' : undefined}
      data-last={index === stations.length - 1 ? '' : undefined}
      className={`station relative ${height}`}
    >
      <div
        className={`sticky top-0 flex h-[100svh] items-end px-4 pb-8 md:px-0 ${dock === 'bottom' ? 'md:pb-28' : 'md:items-center md:pb-0'}`}
      >
        <div className={`flex w-full justify-center md:px-10 lg:px-14 ${column}`}>
          <div
            className={`plaque w-full border border-gilt-400/20 bg-ink/80 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.6)] md:p-10 lg:p-12 ${
              { md: 'max-w-xl', lg: 'max-w-xl', xl: 'max-w-2xl', wide: 'max-w-5xl' }[width]
            }`}
          >
            {eyebrow && (
              <p className="roman mb-3 text-xs text-gilt-300/80 md:mb-4">
                {station.room.numeral} · {station.room.name}
              </p>
            )}
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
