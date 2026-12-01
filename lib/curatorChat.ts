/**
 * The conversation with the curator, shared by the landing view and the dock
 * that follows you through the gallery. A tiny external store: components
 * read it with useSyncExternalStore and call ask().
 */
import { applyActions, type CuratorOption } from './tour';
import { projectData, projectOrder } from './projectData';

export type Turn = { role: 'user' | 'assistant'; content: string };

export interface CuratorChatState {
  turns: Turn[];
  /** The latest question and answer, for display. */
  question: string | null;
  reply: string | null;
  /** Choices offered with the latest reply; nothing happens until one is picked. */
  options: CuratorOption[];
  busy: boolean;
  /** Increments with each reply, so views can react to new answers. */
  version: number;
}

let state: CuratorChatState = { turns: [], question: null, reply: null, options: [], busy: false, version: 0 };
const listeners = new Set<() => void>();

const set = (patch: Partial<CuratorChatState>) => {
  state = { ...state, ...patch };
  // Lets the landing view tuck away its tagline to make room for the answer.
  document.documentElement.toggleAttribute('data-curator-active', !!(state.busy || state.reply));
  for (const fn of listeners) fn();
};

export const getCuratorChat = () => state;
export function subscribeCuratorChat(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export async function ask(text: string) {
  const question = text.trim();
  if (!question || state.busy) return;
  const history: Turn[] = [...state.turns, { role: 'user', content: question }];
  set({ busy: true, question, reply: null, options: [] });
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history }),
    });
    const data = (await res.json()) as { reply: string; options?: CuratorOption[] };
    const options = data.options ?? [];
    // The assistant turn records what was offered, so follow-ups have context.
    const offered = options.length ? ` [Offered: ${options.map((o) => o.label).join('; ')}]` : '';
    set({
      reply: data.reply,
      options,
      turns: [...history, { role: 'assistant' as const, content: data.reply + offered }].slice(-8),
      version: state.version + 1,
    });
  } catch {
    set({ reply: 'Sorry, I lost my train of thought. Please try again, or email Erin directly.', version: state.version + 1 });
  } finally {
    set({ busy: false });
  }
}

/** Case studies already opened this visit, so invitations suggest something new. */
const seen = new Set<string>();
export const markSeen = (project: string) => seen.add(project);

/**
 * The curator meets the visitor where they are: after a tour ends or a case
 * study closes, it offers what to see next without moving them anywhere.
 * Built from the site's own data, so it needs no API call.
 */
export function invite(message: string) {
  const fresh = projectOrder.filter((id) => !projectData[id].wip && !seen.has(id));
  const options: CuratorOption[] = fresh.slice(0, 3).map((id) => ({
    label: projectData[id].title,
    detail: projectData[id].subtitle,
    action: { type: 'open', project: id },
  }));
  options.push({ label: 'Get in touch', detail: 'Email, LinkedIn and GitHub.', action: { type: 'go_to', station: 'contact' } });
  set({
    question: null,
    reply: `${message} Where to next? Pick one, ask me anything, or keep walking.`,
    options,
    version: state.version + 1,
  });
}

/** The visitor picks an offered option: run its action, and remember the choice. */
export function choose(option: CuratorOption) {
  applyActions([option.action]);
  const turns = [...state.turns];
  const last = turns[turns.length - 1];
  if (last?.role === 'assistant') turns[turns.length - 1] = { ...last, content: `${last.content} [Visitor chose: ${option.label}]` };
  set({ options: [], turns, reply: null, question: null });
}

export const SUGGESTIONS = ['Give me a tour of her design-systems work', 'How did she cut support calls?', 'Show me mobile work', 'How do I hire Erin?'];

/** What the curator panel opens with: a placeholder and a few questions to start from. */
export interface CuratorSummons {
  placeholder?: string;
  suggestions?: string[];
}

/**
 * Call the curator from anywhere. On the landing view this focuses its own
 * field; elsewhere it opens the curator panel (CuratorDock).
 */
export function summonCurator(summons: CuratorSummons = {}) {
  window.dispatchEvent(new CustomEvent<CuratorSummons>('curator:open', { detail: summons }));
}

/** Questions worth asking about one project. */
export function projectQuestions(title: string) {
  return [`What was Erin's role on ${title}?`, `What was the hardest problem in ${title}?`, `What changed because of ${title}?`];
}
