import Anthropic from '@anthropic-ai/sdk';
import { knowledgeBase } from '@/lib/knowledge';
import { site } from '@/lib/content';
import { CURATOR_INSTRUCTIONS, CURATOR_TOOLS, offlineCurate, shapeOptions, toOption, type CuratorOption } from '@/lib/curator';

/**
 * The curator. Claude Haiku 5.5 (the cheapest current Claude model) answers
 * from the site's own content. Rather than moving the visitor, it says what's
 * relevant and offers choices (the offer_options tool, lib/curator.ts); each
 * choice carries its page action, applied in the browser only when picked.
 * One API call per question: the offered choices are the end of the turn.
 *
 * Response: { reply: string, options: { label, detail, action }[] }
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
const json = (body: { reply: string; options: CuratorOption[] }, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!allow(ip)) return json({ reply: 'You have asked a lot of questions. Please try again in a little while.', options: [] }, 429);

  const messages = parseMessages(await req.json().catch(() => null));
  if (!messages) return json({ reply: 'Invalid request.', options: [] }, 400);

  if (!process.env.ANTHROPIC_API_KEY) {
    return json(offlineCurate(messages[messages.length - 1].content as string));
  }

  let reply = '';
  const options: CuratorOption[] = [];
  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1200,
      // Short answers and simple choices: skip thinking to keep cost and latency down.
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
      return json({ reply: `I can't help with that one. For anything else, email ${site.email}.`, options: [] });
    }
    for (const block of response.content) {
      if (block.type === 'text') reply += block.text;
      if (block.type === 'tool_use' && block.name === 'offer_options') {
        const raw = (block.input as { options?: unknown[] }).options ?? [];
        for (const o of raw.slice(0, 8)) {
          const option = toOption(o);
          if (option) options.push(option);
        }
      }
    }
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return json({ reply: 'The curator is busy right now. Please try again in a moment.', options: [] }, 503);
    }
    console.error('curator error', err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return json({ reply: `Something went wrong. You can reach Erin at ${site.email}.`, options: [] }, 500);
  }

  options.splice(0, options.length, ...shapeOptions(options));
  return json({ reply: reply.trim() || (options.length ? 'Here is what I found. Which would you like to see?' : 'Here you are.'), options });
}
