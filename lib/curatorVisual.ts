/**
 * A small picture for each of the curator's choices: the first image in the
 * chapter it opens, the covers along a tour, or the cover of the room it walks
 * to. Shown toned to the gallery's palette; the real image waits in the case
 * study itself.
 */
import type { CuratorAction } from './tour';
import { projectData, workGroups, type ChapterId } from './projectData';

export interface Visual {
  /** Up to three image paths, front first. Empty when there's nothing real to show. */
  srcs: string[];
  /** A letter for the gilt plate shown when there's no image. */
  initial: string;
}

const real = (src?: string) => (src && !src.endsWith('placeholder.svg') ? src : undefined);

/** The first figure in a chapter, or the project's cover. */
function imageFor(project: string, chapter?: ChapterId) {
  const p = projectData[project];
  if (!p) return undefined;
  const ch = chapter ? p.chapters.find((c) => c.id === chapter) : undefined;
  for (const b of ch?.blocks ?? []) {
    if (b.kind === 'figure' && real(b.figure.src)) return b.figure.src;
    if (b.kind === 'gallery') {
      const f = b.figures.find((x) => real(x.src));
      if (f) return f.src;
    }
  }
  return real(p.cover.src);
}

function projectsAt(station: string) {
  return workGroups.find((g) => `work-${g.id}` === station)?.projects ?? [];
}

export function visualFor(action: CuratorAction, label: string): Visual {
  let srcs: (string | undefined)[] = [];
  let initial = label.trim().charAt(0).toUpperCase();
  switch (action.type) {
    case 'open':
      srcs = [imageFor(action.project, action.chapter)];
      initial = projectData[action.project]?.title.charAt(0) ?? initial;
      break;
    case 'tour':
      srcs = action.stops.map((s) => imageFor(s.project, s.chapter));
      break;
    case 'go_to': {
      const ids = projectsAt(action.station);
      srcs = ids.map((id) => imageFor(id));
      if (action.station === 'about') srcs = ['/assets/images/profile/portrait-face.webp'];
      break;
    }
    case 'arrange':
      srcs = action.stations.flatMap(projectsAt).map((id) => imageFor(id));
      break;
  }
  return { srcs: [...new Set(srcs.filter((s): s is string => !!s))].slice(0, 3), initial };
}
