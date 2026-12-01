/**
 * The curator's actions on the page: rearrange the walk, jump to a room, or
 * restore everything. The API route decides which actions to take (Claude
 * tool calls); this module applies them in the browser.
 *
 * Rearranging works on the server-rendered sections: chosen sections get a CSS
 * `order`, the rest are hidden, and StationTracker re-measures, so the camera
 * walks the new route through the hall.
 */
import { getLenis } from './scroll';
import { fadeTo } from './transition';
import type { ChapterId } from './projectData';
// Circular with reader.ts, which is safe: each only calls the other at runtime.
import { openCase, startTour } from './reader';

export type CuratorAction =
  | { type: 'arrange'; stations: string[]; title: string }
  | { type: 'go_to'; station: string }
  | { type: 'reset' }
  | { type: 'open'; project: string; chapter?: ChapterId }
  | { type: 'tour'; title: string; stops: { project: string; chapter?: ChapterId; note?: string }[] };

/** A choice the curator offers; its action runs only when the visitor picks it. */
export interface CuratorOption {
  label: string;
  detail: string;
  action: CuratorAction;
}

/** Sections that always stay put: the landing and the contact. */
export const FIXED_STATIONS = ['entrance', 'contact'];

export interface TourState {
  /** Station ids currently shown, in order, or null for the full walk. */
  stations: string[] | null;
  title: string | null;
}

let state: TourState = { stations: null, title: null };
const listeners = new Set<() => void>();

export const getTour = () => state;
export function subscribeTour(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function setTour(next: TourState) {
  state = next;
  for (const fn of listeners) fn();
  // StationTracker listens for this to re-measure the sections.
  window.dispatchEvent(new Event('gallery:arranged'));
}

const sectionFor = (id: string) => document.querySelector<HTMLElement>(`[data-station="${id}"]`);

/** Scroll so the camera is at a station (the start of its dwell), at once: callers fade around it. */
export function arriveAt(id: string) {
  const el = sectionFor(id);
  const lenis = getLenis();
  if (!el || !lenis) return;
  const span = Math.max(0, el.offsetHeight - window.innerHeight);
  const y = el.getBoundingClientRect().top + window.scrollY + span * 0.3;
  // force: still walk there when page scrolling is paused (e.g. under the reader).
  lenis.scrollTo(y, { immediate: true, force: true });
}

export function applyActions(actions: CuratorAction[]) {
  for (const a of actions) {
    if (a.type === 'reset') {
      document.querySelectorAll<HTMLElement>('[data-station]').forEach((el) => {
        el.style.order = '';
        el.hidden = false;
      });
      setTour({ stations: null, title: null });
    } else if (a.type === 'arrange') {
      const chosen = a.stations.filter((id) => !FIXED_STATIONS.includes(id) && sectionFor(id));
      if (!chosen.length) continue;
      const title = a.title;
      fadeTo(() => {
      document.querySelectorAll<HTMLElement>('[data-station]').forEach((el) => {
        const id = el.dataset.station!;
        if (id === 'entrance') el.style.order = '0';
        else if (id === 'contact') el.style.order = '999';
        else {
          const i = chosen.indexOf(id);
          el.hidden = i < 0;
          el.style.order = i < 0 ? '' : String(i + 1);
        }
      });
      setTour({ stations: chosen, title });
      arriveAt(chosen[0]);
      });
    } else if (a.type === 'open') {
      openCase({ project: a.project, chapter: a.chapter });
    } else if (a.type === 'tour') {
      startTour(a.title, a.stops);
    } else if (a.type === 'go_to') {
      goTo(a.station);
    }
  }
}

/** Take the visitor to a station: a fade, not a walk down the hall. */
export function goTo(station: string, after?: () => void) {
  return fadeTo(() => {
    if (sectionFor(station)?.hidden) applyActions([{ type: 'reset' }]);
    arriveAt(station);
  }, after);
}

/** Follow an in-page #anchor link (header links) with the same fade. */
export function goToAnchor(hash: string) {
  const el = document.getElementById(hash.replace(/^#/, ''));
  const station = el?.closest<HTMLElement>('[data-station]')?.dataset.station ?? el?.dataset.station;
  if (!station) return false;
  history.replaceState(null, '', `#${el!.id}`);
  goTo(station);
  return true;
}
