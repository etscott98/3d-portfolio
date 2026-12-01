import Image from 'next/image';
import type { Visual } from '@/lib/curatorVisual';

/**
 * A choice's picture, printed in the gallery's palette: desaturated, warmed
 * toward sepia and washed with a gilt-to-shadow gradient, like a plate in an
 * old catalogue. It warms toward its true colour on hover; the real image is
 * in the case study. Tours show a small fanned stack.
 */
export default function CuratorThumb({ visual, compact }: { visual: Visual; compact?: boolean }) {
  const size = compact ? 'h-11 w-14' : 'h-14 w-[4.5rem]';
  const { srcs, initial } = visual;
  return (
    <span aria-hidden className={`relative mt-0.5 block shrink-0 ${size}`}>
      {srcs.length === 0 ? (
        <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gilt-400/30 via-ink to-black font-display text-2xl italic text-gilt-300/80 ring-1 ring-gilt-400/40">
          {initial}
        </span>
      ) : (
        srcs
          .slice()
          .reverse()
          .map((src, k, all) => {
            const depth = all.length - 1 - k; // 0 = front
            return (
              <span
                key={src}
                className="absolute inset-0 overflow-hidden bg-ink ring-1 ring-gilt-400/40 shadow-[0_4px_12px_rgba(0,0,0,0.6)] transition-transform duration-300"
                style={{ transform: depth ? `translate(${depth * 4}px, ${-depth * 4}px) rotate(${depth * 4}deg)` : undefined, opacity: depth ? 0.6 : 1 }}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="96px"
                  loading="eager"
                  className="object-cover object-top [filter:grayscale(1)_sepia(0.45)_contrast(1.08)_brightness(0.8)] transition-[filter] duration-500 group-hover:[filter:grayscale(0.2)_sepia(0.15)_contrast(1)_brightness(0.95)]"
                />
                <span className="absolute inset-0 bg-gradient-to-br from-gilt-300/35 via-transparent to-black/70 mix-blend-soft-light" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              </span>
            );
          })
      )}
    </span>
  );
}
