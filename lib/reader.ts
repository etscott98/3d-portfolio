/**
 * The in-gallery case-study reader and curated tours.
 *
 * openCase() walks the visitor to a project's statue and opens its case study
 * in a panel beside it. While the panel is open, page scrolling pauses and
 * reading progress drives the camera's orbit around the statue instead.
 *
 * startTour() strings several (project, chapter) stops together with a
 * curator's note on each; the reader shows Previous / Next / Exit tour.
 */
import { stations } from './gallery';
import { projectData, stationForProject, type ChapterId } from './projectData';
import { emitScroll, getLenis, scrollState } from './scroll';
import { arriveAt } from './tour';
import { fadeTo } from './transition';
import { invite, markSeen } from './curatorChat';

export interface TourStop {
  project: string;
  chapter?: ChapterId;
  /** The curator's note: why this stop matters to the visitor's question. */
  note?: string;
}

export interface ReaderState {
  open: TourStop | null;
  tour: { title: string; stops: TourStop[]; index: number } | null;
}

let state: ReaderState = { open: null, tour: null };
const listeners = new Set<() => void>();

export const getReader = () => state;
export function subscribeReader(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function set(next: ReaderState) {
  state = next;
  document.documentElement.toggleAttribute('data-reading', !!next.open);
  for (const fn of listeners) fn();
}

/** Orbit phase for the statue being read (0 to 1), from the reader's scroll position. */
export function setReadingProgress(q: number) {
  if (!scrollState.reading) return;
  scrollState.reading.q = Math.min(1, Math.max(0, q));
  emitScroll();
}

/** Open a case study beside its statue, optionally at one chapter. */
export function openCase(stop: TourStop) {
  if (!projectData[stop.project]) return;
  const stationId = stationForProject(stop.project);
  const station = stations.findIndex((s) => s.id === stationId);
  const open = () => {
    if (stationId) arriveAt(stationId);
    // Reading drives the camera; the page itself holds still under the panel.
    scrollState.reading = station >= 0 ? { station, q: 0.15 } : null;
    getLenis()?.stop();
    markSeen(stop.project);
    set({ ...state, open: stop });
  };
  // Already looking at this statue (e.g. the next chapter of a tour): stay. Elsewhere: fade there.
  const here = scrollState.reading?.station ?? scrollState.active;
  if (station === here && (scrollState.reading || scrollState.t === 0)) open();
  else fadeTo(open);
}

export function closeReader() {
  scrollState.reading = null;
  getLenis()?.start();
  emitScroll();
  set({ ...state, open: null });
}

export function startTour(title: string, stops: TourStop[]) {
  const valid = stops.filter((s) => projectData[s.project]);
  if (!valid.length) return;
  state = { ...state, tour: { title, stops: valid, index: 0 } };
  openCase(valid[0]);
}

export function tourStep(delta: number) {
  if (state.tour) tourGo(state.tour.index + delta);
}

/** Jump to a stop of the current tour by its index. */
export function tourGo(i: number) {
  const tour = state.tour;
  if (!tour) return;
  const index = Math.min(tour.stops.length - 1, Math.max(0, i));
  state = { ...state, tour: { ...tour, index } };
  openCase(tour.stops[index]);
}

/**
 * The visitor is done reading (Close, Exit tour, End tour, Escape). Close the
 * reader and have the curator offer what's next, right where they stand.
 */
export function finishReading() {
  const { tour, open } = state;
  state = { ...state, tour: null };
  closeReader();
  invite(tour ? `That was the ${tour.title} tour.` : open ? `That was ${projectData[open.project].title}.` : '');
}

/** The clear opt-out: end the tour and close the reader. */
export const exitTour = finishReading;
