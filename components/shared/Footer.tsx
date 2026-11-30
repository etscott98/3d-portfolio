import { site } from '@/lib/content';
import { allPieces } from '@/lib/gallery';

export default function Footer() {
  const credits = [...allPieces.flatMap((p) => (p.credit ? [p.credit] : [])), 'Surface textures: Poly Haven (CC0).'];
  return (
    <footer className="relative z-10 border-t border-ivory/10 bg-ink px-4 py-12 text-sm text-ivory/50 md:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 md:flex-row md:justify-between">
        <div>
          <p className="font-display text-xl text-ivory">{site.name}</p>
          <p className="mt-1">{site.role}</p>
          <ul className="mt-4 flex gap-5">
            <li>
              <a className="hover:text-gilt-300" href={`mailto:${site.email}`}>
                Email
              </a>
            </li>
            <li>
              <a className="hover:text-gilt-300" href={site.links.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </li>
            <li>
              <a className="hover:text-gilt-300" href={site.links.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
            </li>
          </ul>
        </div>
        {credits.length > 0 && (
          <div className="max-w-xl">
            <p className="roman text-xs text-ivory/40">In the collection</p>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed">
              {credits.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="mx-auto mt-10 max-w-7xl text-xs text-ivory/30">© {new Date().getFullYear()} {site.name}</p>
    </footer>
  );
}
