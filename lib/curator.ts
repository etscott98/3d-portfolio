import 'server-only';
import type Anthropic from '@anthropic-ai/sdk';
import { stations } from './gallery';
import { projectData, projectOrder, workGroups, CHAPTER_IDS, type ChapterId } from './projectData';
import { FIXED_STATIONS, type CuratorAction } from './tour';

/**
 * What the curator knows about the rooms it can rearrange, and the tools it
 * uses to do so. Kept in one place so the prompt, the tool schemas and the
 * offline fallback agree.
 */

/** Rooms the curator may show, hide and reorder. */
export const ROOMS = stations.map((s) => s.id).filter((id) => !FIXED_STATIONS.includes(id));
/** Rooms it may send the visitor to. */
export const DESTINATIONS = stations.map((s) => s.id);

/** One line per room: id, what's in it, and search keywords. */
export const ROOM_CATALOG: Record<string, { label: string; keywords: string[] }> = {
  ...Object.fromEntries(
    workGroups.map((g) => {
      const projects = g.projects.map((id) => projectData[id]);
      return [
        `work-${g.id}`,
        {
          label: `${g.title} (${g.kind === 'client' ? 'client work' : 'side project'}${projects.some((p) => p.wip) ? ', in progress' : ''}): ${projects.map((p) => `${p.title}: ${p.subtitle}`).join('; ')}`,
          keywords: [g.title, g.kind === 'side' ? 'side project' : 'client', ...projects.flatMap((p) => [p.title, ...p.tags, ...p.tools])],
        },
      ];
    }),
  ),
  tools: { label: 'Skills and tools: design process, design systems, front-end and back-end stack', keywords: ['skills', 'tools', 'stack', 'code', 'figma', 'react', 'developer'] },
  testimonials: { label: 'Testimonials from engineers and founders she worked with', keywords: ['testimonial', 'reference', 'review', 'worked with', 'colleague', 'say about'] },
  about: { label: 'About Erin: bio, philosophy and career timeline, with her portrait', keywords: ['about', 'who', 'bio', 'background', 'experience', 'career', 'philosophy'] },
  entrance: { label: 'The landing view, where the visitor started', keywords: ['start', 'home', 'top'] },
  contact: { label: 'Contact details: email, LinkedIn, GitHub', keywords: ['contact', 'hire', 'email', 'reach', 'linkedin', 'available', 'work together'] },
};

/** Case studies the curator may open or tour (not placeholders). */
export const READABLE = projectOrder.filter((id) => !projectData[id].wip);

export const CURATOR_INSTRUCTIONS = `You are the curator of Erin Scott's online portfolio, a walk through a Renaissance sculpture gallery where each room presents part of her work. You guide each visitor to what they want to see.

Your tools, from lightest to deepest:
- go_to: walk the visitor to one room ("how do I contact her", "tell me about Erin").
- arrange_gallery: show only the relevant rooms, most relevant first, like search results ("show me mobile work", "just side projects").
- open_case_study: open one case study beside its statue, at the most relevant chapter ("how did she cut support calls?" -> flologic, outcome).
- start_tour: a guided sequence of 2 to 5 chapters across projects, each with a one-sentence note on why it answers the visitor's question ("show me her design-systems work", "how does she approach research?"). Use it when an answer spans projects.
- reset_gallery: restore the full walk when they ask for everything or to start over.
Use at most one tool per reply. For a plain question you can answer without moving anything, just answer. The visitor can always exit a tour or close a case study, so be decisive.

Rooms:
${Object.entries(ROOM_CATALOG)
  .map(([id, r]) => `- ${id}: ${r.label}`)
  .join('\n')}

Case studies and their chapters (use these exact ids):
${READABLE.map((id) => `- ${id}: ${projectData[id].chapters.map((c) => `${c.id} (${c.summary})`).join('; ')}`).join('\n')}

Answer from the portfolio content below. Be warm and brief: one or two short sentences, plain text, no markdown. Tour notes are one sentence each. Refer to Erin as "Erin" or "she". If something isn't covered, say so and suggest emailing her. When you use a tool, you may say a brief sentence first. If no tool can express what the visitor asked for, say so instead of guessing. Do not include internal or system XML tags in your response.

Portfolio content follows.`;

export const CURATOR_TOOLS: Anthropic.Tool[] = [
  {
    name: 'arrange_gallery',
    description:
      "Rearrange the visitor's walk through the gallery to show only the given rooms, in the given order (most relevant first). The landing and contact rooms always stay. Use for any request to see, find or filter work.",
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        rooms: { type: 'array', items: { type: 'string', enum: ROOMS }, description: 'Room ids to show, most relevant first.' },
        title: { type: 'string', description: 'A short heading for this selection, 2 to 5 words, e.g. "Mobile work".' },
      },
      required: ['rooms', 'title'],
      additionalProperties: false,
    },
  },
  {
    name: 'go_to',
    description: 'Walk the visitor straight to one room without changing what is shown.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: { room: { type: 'string', enum: DESTINATIONS } },
      required: ['room'],
      additionalProperties: false,
    },
  },
  {
    name: 'open_case_study',
    description: 'Open one case study beside its statue, scrolled to the most relevant chapter.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        project: { type: 'string', enum: READABLE },
        chapter: { type: 'string', enum: CHAPTER_IDS, description: 'The chapter to open at; must exist for that project.' },
      },
      required: ['project', 'chapter'],
      additionalProperties: false,
    },
  },
  {
    name: 'start_tour',
    description: 'Start a guided tour: 2 to 5 chapters across case studies, in order, each with a one-sentence note on why it is relevant.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'A short title for the tour, 2 to 5 words, e.g. "Design systems".' },
        stops: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              project: { type: 'string', enum: READABLE },
              chapter: { type: 'string', enum: CHAPTER_IDS },
              note: { type: 'string', description: "One sentence: why this stop answers the visitor's question." },
            },
            required: ['project', 'chapter', 'note'],
            additionalProperties: false,
          },
        },
      },
      required: ['title', 'stops'],
      additionalProperties: false,
    },
  },
  {
    name: 'reset_gallery',
    description: 'Restore the full gallery walk with every room in its original order.',
    strict: true,
    input_schema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
];

/** Turns a tool call into a page action, validating it against the room lists. */
export function toAction(name: string, input: unknown): CuratorAction | null {
  const i = (input ?? {}) as Record<string, unknown>;
  if (name === 'arrange_gallery' && Array.isArray(i.rooms)) {
    const rooms = i.rooms.filter((r): r is string => typeof r === 'string' && ROOMS.includes(r));
    const title = typeof i.title === 'string' ? i.title.slice(0, 60) : 'Selected work';
    return rooms.length ? { type: 'arrange', stations: [...new Set(rooms)], title } : null;
  }
  if (name === 'go_to' && typeof i.room === 'string' && DESTINATIONS.includes(i.room)) return { type: 'go_to', station: i.room };
  if (name === 'reset_gallery') return { type: 'reset' };
  if (name === 'open_case_study' && typeof i.project === 'string' && READABLE.includes(i.project)) {
    return { type: 'open', project: i.project, chapter: validChapter(i.project, i.chapter) };
  }
  if (name === 'start_tour' && Array.isArray(i.stops)) {
    const stops = (i.stops as Record<string, unknown>[])
      .filter((s) => typeof s?.project === 'string' && READABLE.includes(s.project as string))
      .slice(0, 6)
      .map((s) => ({
        project: s.project as string,
        chapter: validChapter(s.project as string, s.chapter),
        note: typeof s.note === 'string' ? s.note.slice(0, 240) : undefined,
      }));
    const title = typeof i.title === 'string' ? i.title.slice(0, 60) : 'A curated tour';
    return stops.length ? { type: 'tour', title, stops } : null;
  }
  return null;
}

/** The requested chapter if that project has it, otherwise its first chapter. */
function validChapter(project: string, chapter: unknown): ChapterId {
  const chapters = projectData[project].chapters;
  return chapters.find((c) => c.id === chapter)?.id ?? chapters[0].id;
}

/**
 * Offline stand-in for when no API key is set: matches keywords so the
 * rearranging can be tried locally. Clearly labelled in its reply.
 */
export function offlineCurate(question: string): { reply: string; actions: CuratorAction[] } {
  const q = question.toLowerCase();
  const note = ' (Offline demo: add ANTHROPIC_API_KEY for the real curator.)';
  if (/\b(everything|all|reset|start over|full)\b/.test(q)) return { reply: 'Here is the whole collection again.' + note, actions: [{ type: 'reset' }] };
  // "results of the dashboard", "how did FloLogic turn out": open that chapter.
  const named = READABLE.find((id) => q.includes(id) || q.includes(projectData[id].title.toLowerCase().split(' ')[0]) || (id === 'admintool' && q.includes('support tool')));
  const wants = (['outcome', 'research', 'process', 'lessons', 'role', 'problem', 'solution'] as const).find((c) =>
    ({ outcome: /result|outcome|impact|turn out/, research: /research|finding|discover/, process: /process|wireframe|flow/, lessons: /lesson|differently|learn/, role: /role|responsib/, problem: /problem|challenge|why/, solution: /solution|design(ed)?|built/ })[c].test(q),
  );
  if (named && wants) {
    return { reply: `Opening ${projectData[named].title} at that chapter.${note}`, actions: [{ type: 'open', project: named, chapter: validChapter(named, wants) }] };
  }
  for (const dest of ['contact', 'about'] as const) {
    if (ROOM_CATALOG[dest].keywords.some((k) => q.includes(k))) return { reply: `Let me take you there.${note}`, actions: [{ type: 'go_to', station: dest }] };
  }
  const STOP = new Set(['show', 'the', 'and', 'any', 'anything', 'with', 'what', 'just', 'only', 'her', 'erin', 'me', 'work', 'some', 'about', 'has', 'have', 'did']);
  // Crude stemming: "projects" matches "project".
  const words = q
    .split(/\W+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => w.replace(/s$/, ''));
  const scored = ROOMS.map((id) => {
    const hay = (ROOM_CATALOG[id].label + ' ' + ROOM_CATALOG[id].keywords.join(' ')).toLowerCase();
    return { id, score: words.filter((w) => new RegExp(`\\b${w}`).test(hay)).length };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return { reply: "I couldn't find a room for that." + note, actions: [] };
  const title = question.replace(/^(show me|find|what|any|anything)\s+/i, '').replace(/[?.!]+$/, '').slice(0, 40);
  return {
    reply: `I found ${scored.length} room${scored.length > 1 ? 's' : ''} for that.${note}`,
    actions: [{ type: 'arrange', stations: scored.map((r) => r.id), title: title.charAt(0).toUpperCase() + title.slice(1) }],
  };
}
