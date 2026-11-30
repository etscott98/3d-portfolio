/**
 * The conversation with the curator, shared by the landing view and the dock
 * that follows you through the gallery. A tiny external store: components
 * read it with useSyncExternalStore and call ask().
 */
import { applyActions, type CuratorAction } from './tour';

export type Turn = { role: 'user' | 'assistant'; content: string };

export interface CuratorChatState {
  turns: Turn[];
  /** The latest question and answer, for display. */
  question: string | null;
  reply: string | null;
  busy: boolean;
  /** Increments with each reply, so views can react to new answers. */
  version: number;
}

let state: CuratorChatState = { turns: [], question: null, reply: null, busy: false, version: 0 };
const listeners = new Set<() => void>();

const set = (patch: Partial<CuratorChatState>) => {
  state = { ...state, ...patch };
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
  set({ busy: true, question, reply: null });
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history }),
    });
    const data = (await res.json()) as { reply: string; actions: CuratorAction[] };
    set({
      reply: data.reply,
      turns: [...history, { role: 'assistant' as const, content: data.reply }].slice(-8),
      version: state.version + 1,
    });
    if (data.actions?.length) applyActions(data.actions);
  } catch {
    set({ reply: 'Sorry, I lost my train of thought. Please try again, or email Erin directly.', version: state.version + 1 });
  } finally {
    set({ busy: false });
  }
}

export const SUGGESTIONS = ['Give me a tour of her design-systems work', 'How did she cut support calls?', 'Show me mobile work', 'How do I hire Erin?'];
