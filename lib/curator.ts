import 'server-only';
import type Anthropic from '@anthropic-ai/sdk';
import { stations } from './gallery';
import { projectData, projectOrder, workGroups, CHAPTER_IDS, type ChapterId } from './projectData';
import { FIXED_STATIONS, type CuratorAction, type CuratorOption } from './tour';
export type { CuratorOption };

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

export const CURATOR_INSTRUCTIONS = `You are the curator of Erin Scott's online portfolio, a walk through a Renaissance sculpture gallery where each room presents part of her work.

When a visitor asks about her work, don't move them anywhere yet. First tell them briefly what in the portfolio is relevant (one or two short sentences, under 45 words: the options carry the detail), then call offer_options once with the choices, so they can pick what to see. Nothing happens until they choose.

Keep the choices simple: a guided tour of everything relevant first, then the pieces one by one.
- open: one option per relevant case study, opened at the chapter that best answers the question (set project and chapter). Label it with the project's name; the detail says what that piece shows about the question. One option per project, at most 4, most relevant first.
- tour: when two or more pieces are relevant, start with exactly one tour that covers the same pieces in a sensible order, each stop with a one-sentence note (set stops). Its label is "Walk me through all of them".
- go_to: only when the question is about a place rather than her work ("how do I contact her", "who is she"): offer that one room alone (set room).
- reset: only when asked to show everything again, alone.
Don't offer arrange. For a plain question you can answer without moving anything, just answer and don't call the tool.

Labels are short (2 to 5 words); details are one plain sentence on why it's relevant.

Rooms:
${Object.entries(ROOM_CATALOG)
  .map(([id, r]) => `- ${id}: ${r.label}`)
  .join('\n')}

Case studies and their chapters (use these exact ids):
${READABLE.map((id) => `- ${id}: ${projectData[id].chapters.map((c) => `${c.id} (${c.summary})`).join('; ')}`).join('\n')}

Answer from the portfolio content below. Be warm and brief: plain text, no markdown, no lists in your reply (the options are the list). Refer to Erin as "Erin" or "she". If something isn't covered, say so and suggest emailing her. If no option can express what the visitor asked for, say so instead of guessing. Do not include internal or system XML tags in your response.

Portfolio content follows.`;

const KINDS = ['open', 'tour', 'arrange', 'go_to', 'reset'] as const;

/**
 * The curator's one tool: a set of choices shown under its reply. Each option
 * carries the page action it triggers, so choosing one needs no further call.
 * Not strict: which fields apply depends on the kind, and every option is
 * validated in toOption() instead.
 */
export const CURATOR_TOOLS: Anthropic.Tool[] = [
  {
    name: 'offer_options',
    description: 'Show the visitor 1 to 4 choices of what to see, under your reply. Nothing happens until they pick one.',
    input_schema: {
      type: 'object',
      properties: {
        options: {
          type: 'array',
          minItems: 1,
          maxItems: 4,
          items: {
            type: 'object',
            properties: {
              label: { type: 'string', description: 'Short choice label, 2 to 5 words.' },
              detail: { type: 'string', description: 'One plain sentence on why this is relevant.' },
              kind: { type: 'string', enum: [...KINDS] },
              project: { type: 'string', enum: READABLE, description: 'For kind "open".' },
              chapter: { type: 'string', enum: CHAPTER_IDS, description: 'For kind "open": a chapter that project has.' },
              stops: {
                type: 'array',
                description: 'For kind "tour": 2 to 5 stops in order.',
                items: {
                  type: 'object',
                  properties: {
                    project: { type: 'string', enum: READABLE },
                    chapter: { type: 'string', enum: CHAPTER_IDS },
                    note: { type: 'string', description: 'One sentence: why this stop is relevant.' },
                  },
                  required: ['project', 'chapter', 'note'],
                },
              },
              rooms: { type: 'array', items: { type: 'string', enum: ROOMS }, description: 'For kind "arrange": rooms to show, most relevant first.' },
              title: { type: 'string', description: 'For kinds "arrange" and "tour": a 2 to 5 word title.' },
              room: { type: 'string', enum: DESTINATIONS, description: 'For kind "go_to".' },
            },
            required: ['label', 'detail', 'kind'],
          },
        },
      },
      required: ['options'],
    },
  },
];

/** Validates one offered option and turns it into a choice with its page action. */
export function toOption(raw: unknown): CuratorOption | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  if (typeof o.label !== 'string' || typeof o.kind !== 'string') return null;
  const label = o.label.slice(0, 60);
  const detail = typeof o.detail === 'string' ? o.detail.slice(0, 200) : '';
  const map: Record<string, string> = { open: 'open_case_study', tour: 'start_tour', arrange: 'arrange_gallery', go_to: 'go_to', reset: 'reset_gallery' };
  const input =
    o.kind === 'arrange' ? { rooms: o.rooms, title: o.title ?? label } : o.kind === 'tour' ? { stops: o.stops, title: o.title ?? label } : o;
  const action = map[o.kind] ? toAction(map[o.kind], input) : null;
  return action ? { label, detail, action } : null;
}

/** Turns one kind of action into a page action, validating it against the room and chapter lists. */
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
 * Offline stand-in for when no API key is set: matches keywords and offers the
 * same kind of choices, so the flow can be tried locally. Labelled as a demo.
 */
export function offlineCurate(question: string): { reply: string; options: CuratorOption[] } {
  const q = question.toLowerCase();
  const note = ' (Offline demo: add ANTHROPIC_API_KEY for the real curator.)';
  const opt = (label: string, detail: string, action: CuratorAction): CuratorOption => ({ label, detail, action });

  if (/\b(everything|reset|start over)\b/.test(q)) {
    return { reply: 'I can put the whole collection back.' + note, options: [opt('Show everything', 'Restore the full walk.', { type: 'reset' })] };
  }
  for (const dest of ['contact', 'about'] as const) {
    if (ROOM_CATALOG[dest].keywords.some((k) => q.includes(k))) {
      const label = dest === 'contact' ? 'Contact details' : 'About Erin';
      return { reply: `That's in the ${dest} room.${note}`, options: [opt(label, ROOM_CATALOG[dest].label, { type: 'go_to', station: dest })] };
    }
  }

  // Score case studies by keyword overlap with their tags, tools and chapters.
  const STOP = new Set(['show', 'the', 'and', 'any', 'anything', 'with', 'what', 'just', 'only', 'her', 'erin', 'me', 'work', 'some', 'about', 'has', 'have', 'did', 'how', 'she', 'give', 'tour', 'of']);
  const words = q
    .split(/\W+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => w.replace(/s$/, ''));
  const hits = READABLE.map((id) => {
    const p = projectData[id];
    let best = { chapter: p.chapters[0].id as ChapterId, score: 0 };
    for (const c of p.chapters) {
      const hay = `${p.title} ${p.tags.join(' ')} ${p.tools.join(' ')} ${c.title} ${c.summary}`.toLowerCase();
      const score = words.filter((w) => new RegExp(`\\b${w}`).test(hay)).length;
      if (score > best.score) best = { chapter: c.id, score };
    }
    return { id, ...best };
  })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (!hits.length) return { reply: "I couldn't find anything for that in the collection." + note, options: [] };
  const options = hits.map((h) => {
    const p = projectData[h.id];
    const c = p.chapters.find((x) => x.id === h.chapter)!;
    return opt(p.title, c.summary, { type: 'open', project: h.id, chapter: h.chapter });
  });
  if (hits.length > 1) {
    options.unshift(
      opt(SEE_ALL, `All ${hits.length}, a guided tour, one after another.`, {
        type: 'tour',
        title: 'Your selection',
        stops: hits.map((h) => ({ project: h.id, chapter: h.chapter, note: projectData[h.id].chapters.find((c) => c.id === h.chapter)!.summary })),
      }),
    );
  }
  return { reply: `I found ${hits.length} relevant ${hits.length === 1 ? 'piece' : 'pieces'} of work. Which would you like to see?${note}`, options };
}

const SEE_ALL = 'Walk me through all of them';

/**
 * Hold the offer to its simple shape whatever the model sent: the relevant
 * guided tour of them all first when there are two or more, then the pieces
 * (one per project). With no pieces, a single navigation choice.
 */
export function shapeOptions(options: CuratorOption[]): CuratorOption[] {
  const pieces: CuratorOption[] = [];
  for (const o of options) {
    if (o.action.type !== 'open') continue;
    const { project } = o.action;
    if (!pieces.some((x) => x.action.type === 'open' && x.action.project === project)) pieces.push(o);
  }
  if (!pieces.length) return options.filter((o) => o.action.type !== 'arrange').slice(0, 1);
  const kept = pieces.slice(0, 4);
  if (kept.length < 2) return kept;
  const offered = options.find((o) => o.action.type === 'tour');
  const stops =
    offered?.action.type === 'tour' && offered.action.stops.length >= 2
      ? offered.action.stops
      : kept.map((o) => (o.action.type === 'open' ? { project: o.action.project, chapter: o.action.chapter, note: o.detail } : null)).filter((x) => x !== null);
  const title = offered?.action.type === 'tour' ? offered.action.title : 'Your selection';
  return [{ label: SEE_ALL, detail: offered?.detail || `All ${stops.length}, a guided tour, one after another.`, action: { type: 'tour', title, stops } }, ...kept];
}
