'use client';

import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { scrollState, subscribeScroll } from '@/lib/scroll';
import { applyActions, getTour, subscribeTour } from '@/lib/tour';
import { ask, getCuratorChat, subscribeCuratorChat } from '@/lib/curatorChat';
import { getReader, subscribeReader } from '@/lib/reader';
import CuratorOptions from './CuratorOptions';

/**
 * The curator follows you through the gallery: once you leave the landing
 * view, a compact bar stays on screen so you can ask from any room. New
 * answers appear in a bubble beside it. It shares the conversation with the
 * landing view.
 */
export default function CuratorDock() {
  const chat = useSyncExternalStore(subscribeCuratorChat, getCuratorChat, getCuratorChat);
  const tour = useSyncExternalStore(subscribeTour, getTour, getTour);
  const reader = useSyncExternalStore(subscribeReader, getReader, getReader);
  const [scrolledIn, setScrolledIn] = useState(false);
  // Shown once the landing view is behind you, and always while reading
  // (the landing curator is hidden then, and replies need somewhere to go).
  const shown = scrolledIn || !!reader.open;
  const [input, setInput] = useState('');
  const [bubble, setBubble] = useState(false);

  // Appear once the landing view has scrolled away (it has its own curator).
  useEffect(() => {
    const check = () => setScrolledIn(scrollState.y > window.innerHeight * 0.9);
    check();
    return subscribeScroll(check);
  }, []);

  // Show each new answer. Plain answers fade after a while; answers with
  // choices stay until the visitor picks one or dismisses them.
  const hasOptions = chat.options.length > 0;
  useEffect(() => {
    if (!chat.version || !shown) return;
    setBubble(true);
    if (hasOptions) return;
    const t = setTimeout(() => setBubble(false), 9000);
    return () => clearTimeout(t);
  }, [chat.version, shown, hasOptions]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(input);
    setInput('');
  };

  return (
    <div
      data-curator-dock
      className={`fixed inset-x-4 top-16 z-[55] flex flex-col transition-all duration-500 md:inset-x-auto md:bottom-6 md:right-6 md:top-auto md:w-[28rem] ${
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0 md:translate-y-3'
      }`}
      aria-hidden={!shown}
    >
      {/* Answer bubble: below the bar on phones, above it on desktop. */}
      {(chat.busy || (bubble && chat.reply)) && (
        <div className="order-last mt-2 border border-gilt-400/30 bg-ink/95 p-4 shadow-2xl md:order-first md:mb-2 md:mt-0" aria-live="polite">
          {chat.busy ? (
            <p className="animate-pulse font-display italic text-ivory/60">Considering “{chat.question}”…</p>
          ) : (
            <div>
              <div className="flex gap-3">
                <p className="flex-1 font-display text-base leading-snug text-ivory">{chat.reply}</p>
                <button type="button" onClick={() => setBubble(false)} className="self-start text-ivory/40 hover:text-ivory" aria-label="Dismiss">
                  ×
                </button>
              </div>
              <div data-lenis-prevent className="max-h-[45svh] overflow-y-auto">
                <CuratorOptions options={chat.options} compact />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col md:flex-col-reverse">
        <form onSubmit={onSubmit} className="flex items-center gap-2 border border-gilt-400/50 bg-ink/90 pl-3 shadow-[0_10px_40px_rgba(0,0,0,0.6)] backdrop-blur-sm focus-within:border-gilt-300">
          <span aria-hidden className="font-display text-lg italic text-gilt-300">
            ❦
          </span>
          <label htmlFor="curator-dock-input" className="sr-only">
            Ask the curator
          </label>
          <input
            id="curator-dock-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={800}
            autoComplete="off"
            tabIndex={shown ? 0 : -1}
            placeholder="Ask the curator…"
            className="min-w-0 flex-1 bg-transparent py-3 text-sm text-ivory placeholder:text-ivory/45 focus:outline-none"
            disabled={chat.busy}
          />
          <button
            type="submit"
            tabIndex={shown ? 0 : -1}
            disabled={chat.busy || !input.trim()}
            className="self-stretch bg-gilt-400/90 px-4 text-[11px] font-medium uppercase tracking-[0.2em] text-ink transition-colors hover:bg-gilt-300 disabled:bg-transparent disabled:text-gilt-300/60"
          >
            Ask
          </button>
        </form>
        {tour.stations && (
          <p className="mt-1.5 flex items-baseline justify-between bg-ink/80 px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-ivory/55 md:mb-1.5 md:mt-0">
            <span className="truncate">
              Curated: <span className="text-gilt-300">{tour.title}</span>
            </span>
            <button type="button" tabIndex={shown ? 0 : -1} onClick={() => applyActions([{ type: 'reset' }])} className="ml-3 shrink-0 text-ivory/75 hover:text-ivory">
              Show all
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
