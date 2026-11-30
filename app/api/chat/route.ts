import Anthropic from '@anthropic-ai/sdk';
import { knowledgeBase } from '@/lib/knowledge';
import { site } from '@/lib/content';
import { CURATOR_INSTRUCTIONS, CURATOR_TOOLS, offlineCurate, toAction } from '@/lib/curator';
import type { CuratorAction } from '@/lib/tour';

/**
 * The curator. Claude Haiku 5.5 (the cheapest current Claude model) answers
 * from the site's own content and can rearrange the gallery through tools
 * (lib/curator.ts). Tool calls are not run here: they become page actions,
 * returned to the browser with the reply, and applied by lib/tour.ts.
 *
 * Response: { reply: string, actions: CuratorAction[] }
 * Env: ANTHROPIC_API_KEY (without it, a keyword-matching offline demo answers).
 */

const MODEL = 'claude-haiku-5-5';
const MAX_TURNS = 12;
const MAX_CHARS = 800;

// Simple per-IP limit. It is per server instance, which is enough to blunt
// abuse of a portfolio chat; use a shared store if you need a hard cap.
const hits = new Map<string, { count: number; reset: number }>();
const LIMIT = 20;
const WINDOW_MS = 20 * 60 * 1000;
function allow(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now > h.reset) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  if (h.count >= LIMIT) return false;
  h.count++;
  return true;
}

type ChatTurn = { role: 'user' | 'assistant'; content: string };

function parseMessages(body: unknown): Anthropic.MessageParam[] | null {
  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const turns = raw.slice(-MAX_TURNS) as ChatTurn[];
  for (const t of turns) {
    if ((t?.role !== 'user' && t?.role !== 'assistant') || typeof t.content !== 'string') return null;
    if (!t.content.trim() || t.content.length > MAX_CHARS * 3) return null;
  }
  // Conversations must start with the visitor and end with their question.
  while (turns.length && turns[0].role !== 'user') turns.shift();
  const last = turns[turns.length - 1];
  if (!last || last.role !== 'user' || last.content.length > MAX_CHARS) return null;
  return turns.map((t) => ({ role: t.role, content: t.content }));
}

const client = new Anthropic();
const json = (body: { reply: string; actions: CuratorAction[] }, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!allow(ip)) return json({ reply: 'You have asked a lot of questions. Please try again in a little while.', actions: [] }, 429);

  const messages = parseMessages(await req.json().catch(() => null));
  if (!messages) return json({ reply: 'Invalid request.', actions: [] }, 400);

  if (!process.env.ANTHROPIC_API_KEY) {
    return json(offlineCurate(messages[messages.length - 1].content as string));
  }

  const actions: CuratorAction[] = [];
  // Text from each round. After a tool call the curator tends to restate its
  // first sentence, so only the last round that said anything is shown.
  const rounds: string[] = [];
  try {
    // A short tool loop: the curator may call one tool, sees "done", then
    // finishes its sentence. Two rounds at most.
    for (let round = 0; round < 2; round++) {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 600,
        // Short answers and simple tool choices: skip thinking to keep cost and latency down.
        thinking: { type: 'disabled' },
        system: [
          { type: 'text', text: CURATOR_INSTRUCTIONS },
          // The knowledge base is identical on every request, so cache it.
          { type: 'text', text: knowledgeBase, cache_control: { type: 'ephemeral' } },
        ],
        tools: CURATOR_TOOLS,
        messages,
      });

      if (response.stop_reason === 'refusal') {
        return json({ reply: `I can't help with that one. For anything else, email ${site.email}.`, actions: [] });
      }
      const text = response.content
        .flatMap((b) => (b.type === 'text' && b.text.trim() ? [b.text.trim()] : []))
        .join(' ');
      if (text) rounds.push(text);

      const calls = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use');
      if (response.stop_reason !== 'tool_use' || calls.length === 0) break;

      const results: Anthropic.ToolResultBlockParam[] = calls.map((call) => {
        const action = toAction(call.name, call.input);
        if (action) actions.push(action);
        return {
          type: 'tool_result',
          tool_use_id: call.id,
          content: action ? 'Done: the gallery has been updated for the visitor.' : 'That did not match any room.',
          is_error: !action,
        };
      });
      messages.push({ role: 'assistant', content: response.content }, { role: 'user', content: results });
    }
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return json({ reply: 'The curator is busy right now. Please try again in a moment.', actions: [] }, 503);
    }
    console.error('curator error', err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return json({ reply: `Something went wrong. You can reach Erin at ${site.email}.`, actions: [] }, 500);
  }

  return json({ reply: rounds[rounds.length - 1] || 'Here you are.', actions });
}
