'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { applyActions, getTour, subscribeTour } from '@/lib/tour';
import { ask, getCuratorChat, subscribeCuratorChat, SUGGESTIONS } from '@/lib/curatorChat';
import CuratorOptions from './CuratorOptions';

/**
 * The curator, featured on the landing view: ask a question and it answers
 * in a line or two, and may rearrange the gallery (filter and reorder the
 * rooms like search results, or walk you straight to one).
 */
export default function Curator() {
  const chat = useSyncExternalStore(subscribeCuratorChat, getCuratorChat, getCuratorChat);
  const tour = useSyncExternalStore(subscribeTour, getTour, getTour);
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // "Ask the curator" buttons elsewhere on the page focus this field.
  useEffect(() => {
    const focus = () => inputRef.current?.focus({ preventScroll: true });
    window.addEventListener('curator:focus', focus);
    return () => window.removeEventListener('curator:focus', focus);
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(input);
    setInput('');
  };

  return (
    <div>
      <p className="roman text-xs text-gilt-300">The curator</p>
      {/* The opening question; once the conversation starts, the answer takes its place. */}
      {!chat.busy && !chat.reply && chat.turns.length === 0 && (
        <h2 className="mt-1 font-display text-2xl leading-tight text-ivory md:text-3xl">What would you like to see?</h2>
      )}

      {/* The conversation reads top-down, like a chat: answer above, field below. */}
      <div aria-live="polite">
        {chat.busy ? (
          <div className="mt-2">
            <p className="text-xs uppercase tracking-[0.18em] text-ivory/40">You asked: {chat.question}</p>
            <p className="mt-1 animate-pulse font-display text-lg italic text-ivory/50">The curator is considering…</p>
          </div>
        ) : chat.reply ? (
          <div className="mt-2">
            {chat.question && <p className="text-xs uppercase tracking-[0.18em] text-ivory/40">You asked: {chat.question}</p>}
            <p className="mt-1 font-display text-lg leading-snug text-ivory md:text-xl">{chat.reply}</p>
            <div data-lenis-prevent className="max-h-[42svh] overflow-y-auto">
              <CuratorOptions options={chat.options} />
            </div>
          </div>
        ) : null}
      </div>

      <form
        onSubmit={onSubmit}
        className="mt-4 flex items-center gap-3 border border-gilt-400/50 bg-black/50 pl-4 shadow-[0_0_40px_rgba(201,164,92,0.12)] transition-shadow focus-within:border-gilt-300 focus-within:shadow-[0_0_50px_rgba(201,164,92,0.25)]"
      >
        <label htmlFor="curator-input" className="sr-only">
          Ask the curator
        </label>
        <span aria-hidden className="font-display text-2xl italic text-gilt-300">
          ❦
        </span>
        <input
          id="curator-input"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={800}
          autoComplete="off"
          placeholder={chat.reply ? 'Ask a follow-up…' : 'Ask anything, or say what to show you…'}
          className="min-w-0 flex-1 bg-transparent py-4 text-base text-ivory placeholder:text-ivory/40 focus:outline-none md:text-lg"
          disabled={chat.busy}
        />
        <button
          type="submit"
          disabled={chat.busy || !input.trim()}
          className="self-stretch bg-gilt-400/90 px-5 text-xs font-medium uppercase tracking-[0.2em] text-ink transition-colors hover:bg-gilt-300 disabled:bg-transparent disabled:text-gilt-300/60"
        >
          {chat.busy ? '…' : 'Ask'}
        </button>
      </form>
      {!chat.busy && !chat.reply && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => ask(s)}
                className="border border-ivory/20 px-3 py-1.5 text-sm text-ivory/75 transition-colors hover:border-gilt-400/60 hover:text-gilt-200"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}

      {tour.stations && (
        <p className="mt-3 flex flex-wrap items-baseline gap-x-3 text-xs uppercase tracking-[0.18em] text-ivory/50">
          <span>
            Curated: <span className="text-gilt-300">{tour.title}</span> · {tour.stations.length}{' '}
            {tour.stations.length === 1 ? 'room' : 'rooms'}
          </span>
          <button type="button" onClick={() => applyActions([{ type: 'reset' }])} className="text-ivory/70 underline-offset-4 hover:text-ivory hover:underline">
            Show everything
          </button>
        </p>
      )}
    </div>
  );
}
