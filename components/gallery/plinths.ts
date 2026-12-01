import { allPieces } from '@/lib/gallery';
import { useStatue } from './Sculpture';

export interface PlinthBox {
  /** Floor centre. */
  x: number;
  z: number;
  /** Full width (local x) and depth (local z), including the moulded foot. */
  w: number;
  d: number;
  h: number;
  rotationY: number;
}

/**
 * Every plinth in the hall with its real size. Scanned statues size their
 * plinth from the model's footprint (see Sculpture.tsx), so this loads the
 * same (cached) light models. Suspends until they are in.
 */
export function usePlinths(): PlinthBox[] {
  return allPieces.flatMap((p) => {
    if (!p.plinth) return [];
    // allPieces is a fixed list, so the hook order never changes.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const footprint = p.model ? useStatue(p.model).footprint : null;
    const w = footprint ? footprint[0] * p.height + 0.3 : 0.62;
    const d = footprint ? footprint[1] * p.height + 0.3 : 0.62;
    return [{ x: p.position[0], z: p.position[2], w: w + 0.1, d: d + 0.1, h: p.plinth, rotationY: p.rotationY ?? 0 }];
  });
}
