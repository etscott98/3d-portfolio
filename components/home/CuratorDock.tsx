'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { scrollState } from '@/lib/scroll';
import { applyActions, getTour, subscribeTour } from '@/lib/tour';
import { ask, getCuratorChat, subscribeCuratorChat, type CuratorSummons } from '@/lib/curatorChat';
import { getReader, subscribeReader } from '@/lib/reader';
import CuratorOptions from './CuratorOptions';

/**
 * The curator, called up rather than always on screen. It opens when the
 * visitor asks for it (the header's Curator item, "/", or "Ask about this" on
 * a plaque) and on its own when it has something to say (an answer, or an
 * invitation when a tour ends). It closes again when dismissed, when a choice
 * is taken, or a while after a plain answer. On the landing view, the
 * curator's own field is used instead.
 */
export default function CuratorDock() {
  const chat = useSyncExternalStore(subscribeCuratorChat, getCuratorChat, getCuratorChat);
  const tour = useSyncExternalStore(subscribeTour, getTour, getTour);
  const reader = useSyncExternalStore(subscribeReader, getReader, getReader);
  const [open, setOpen] = useState(false);
  const [summons, setSummons] = useState<CuratorSummons>({});
  const [input, setInput] = useState('');
  const [lastSeen, setLastSeen] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const onLanding = () => scrollState.y < window.innerHeight * 0.9 && !getReader().open;

  // Summoned: focus the landing field if it's in view, otherwise open here.
  useEffect(() => {
    const onSummon = (e: Event) => {
      if (onLanding()) {
        window.dispatchEvent(new Event('curator:focus'));
        return;
      }
      setSummons((e as CustomEvent<CuratorSummons>).detail ?? {});
      setLastSeen(getCuratorChat().version); // open on the question, not the last answer
      setOpen(true);
      requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    };
    // "/" calls the curator from anywhere, unless the visitor is typing.
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !t.closest('input, textarea, [contenteditable]')) {
        e.preventDefault();
        onSummon(new CustomEvent('curator:open', { detail: {} }));
      } else if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('curator:open', onSummon);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('curator:open', onSummon);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Something new to say: an answer to a question asked here, or an
  // invitation (no question) when the visitor finishes reading somewhere in
  // the gallery. Answers to the landing view's questions stay there.
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    if (!chat.version) return;
    if (openRef.current || (chat.question === null && !onLanding())) setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.version]);

  // Plain answers fade after a while; choices stay until one is picked.
  const reply = chat.version > lastSeen && chat.reply;
  const hasOptions = !!reply && chat.options.length > 0;
  const focused = useRef(false);
  useEffect(() => {
    if (!open || !reply || hasOptions || chat.busy) return;
    const t = setTimeout(() => !focused.current && setOpen(false), 12000);
    return () => clearTimeout(t);
  }, [open, reply, hasOptions, chat.busy]);

  // Taking one of the curator's choices clears its reply; close with it.
  const hadReply = useRef(false);
  useEffect(() => {
    if (hadReply.current && !chat.reply && !chat.busy) setOpen(false);
    hadReply.current = !!chat.reply;
  }, [chat.reply, chat.busy]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    ask(input);
    setInput('');
    setSummons({});
  };

  const suggestions = !reply && !chat.busy ? (summons.suggestions ?? []) : [];

  return (
    <>
      <div
        data-curator-dock
        role="dialog"
        aria-label="The curator"
        aria-hidden={!open}
        className={`fixed inset-x-4 top-[4.5rem] z-[55] transition-all duration-300 md:inset-x-auto md:right-6 md:top-24 md:w-[28rem] lg:top-28 ${
          open ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
      >
        <div className="border border-gilt-400/40 bg-ink/95 shadow-[0_20px_60px_rgba(0,0,0,0.7)] backdrop-blur-sm">
          <div className="flex items-center justify-between px-4 pt-3">
            <p className="roman text-xs text-gilt-300">The curator</p>
            <button type="button" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className="text-lg leading-none text-ivory/40 hover:text-ivory" aria-label="Close the curator">
              ×
            </button>
          </div>

          <div aria-live="polite" className="px-4">
            {chat.busy ? (
              <p className="mt-2 animate-pulse font-display italic text-ivory/60">Considering “{chat.question}”…</p>
            ) : reply ? (
              <>
                <p className="mt-2 font-display text-base leading-snug text-ivory md:text-lg">{reply}</p>
                <div data-lenis-prevent className="max-h-[45svh] overflow-y-auto">
                  <CuratorOptions options={chat.options} compact />
                </div>
              </>
            ) : null}
          </div>

          <form
            onSubmit={onSubmit}
            onFocus={() => (focused.current = true)}
            onBlur={() => (focused.current = false)}
            className="m-4 mt-3 flex items-center gap-2 border border-gilt-400/50 bg-black/40 pl-3 focus-within:border-gilt-300"
          >
            <span aria-hidden className="font-display text-lg italic text-gilt-300">
              ❦
            </span>
            <label htmlFor="curator-dock-input" className="sr-only">
              Ask the curator
            </label>
            <input
              ref={inputRef}
              id="curator-dock-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={800}
              autoComplete="off"
              tabIndex={open ? 0 : -1}
              placeholder={reply ? 'Ask a follow-up…' : (summons.placeholder ?? 'Ask anything, or say what to show you…')}
              className="min-w-0 flex-1 bg-transparent py-3 text-sm text-ivory placeholder:text-ivory/45 focus:outline-none"
              disabled={chat.busy}
            />
            <button
              type="submit"
              tabIndex={open ? 0 : -1}
              disabled={chat.busy || !input.trim()}
              className="self-stretch bg-gilt-400/90 px-4 text-[11px] font-medium uppercase tracking-[0.2em] text-ink transition-colors hover:bg-gilt-300 disabled:bg-transparent disabled:text-gilt-300/60"
            >
              Ask
            </button>
          </form>

          {suggestions.length > 0 && (
            <ul className="-mt-1 flex flex-wrap gap-2 px-4 pb-4">
              {suggestions.map((q) => (
                <li key={q}>
                  <button
                    type="button"
                    tabIndex={open ? 0 : -1}
                    onClick={() => {
                      ask(q);
                      setSummons({});
                    }}
                    className="border border-ivory/15 px-3 py-1.5 text-left text-xs text-ivory/75 transition-colors hover:border-gilt-400/50 hover:text-ivory"
                  >
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* While the curator has filtered the gallery, a quiet way back to everything. */}
      {tour.stations && !reader.open && (
        <p className="fixed bottom-6 right-6 z-[54] flex items-baseline gap-3 border border-gilt-400/25 bg-ink/85 px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-ivory/55 max-md:left-4 max-md:right-4 max-md:bottom-4">
          <span className="truncate">
            Curated: <span className="text-gilt-300">{tour.title}</span>
          </span>
          <button type="button" onClick={() => applyActions([{ type: 'reset' }])} className="ml-auto shrink-0 text-ivory/75 hover:text-ivory">
            Show all
          </button>
        </p>
      )}
    </>
  );
}
