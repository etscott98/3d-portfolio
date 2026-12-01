/**
 * Moving between parts of the gallery by link: rather than walking the
 * visitor the whole way (disorienting over a long hall), dim to black, jump,
 * and come back up already there.
 */
import { scrollState, emitScroll } from './scroll';

const OUT = 260;
const IN = 420;

let veil: HTMLDivElement | null = null;
let busy: Promise<void> = Promise.resolve();

function getVeil() {
  if (veil) return veil;
  veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  Object.assign(veil.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '45', // over the gallery and plaques; the header stays put as an anchor
    background: '#0b0907',
    opacity: '0',
    pointerEvents: 'none',
    transition: `opacity ${OUT}ms ease-in`,
  });
  document.body.appendChild(veil);
  return veil;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const frames = (n: number) => new Promise<void>((r) => {
  const step = (k: number) => (k ? requestAnimationFrame(() => step(k - 1)) : r());
  step(n);
});

/** Fade out, run `jump` (move the scroll, open things), snap the camera there, fade back in. */
export function fadeTo(jump: () => void, after?: () => void) {
  busy = busy.then(async () => {
    const v = getVeil();
    v.style.transition = `opacity ${OUT}ms ease-in`;
    v.style.opacity = '1';
    await wait(OUT);
    jump();
    // The camera cuts rather than glides to its new place.
    scrollState.snap = 3;
    emitScroll();
    await frames(3);
    await wait(60);
    v.style.transition = `opacity ${IN}ms ease-out`;
    v.style.opacity = '0';
    after?.();
    await wait(IN);
  });
  return busy;
}
