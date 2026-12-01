import Link from 'next/link';
import { site } from '@/lib/content';
import CuratorNavButton from './CuratorNavButton';
import NavLink from './NavLink';

const links = [
  { label: 'Works', href: '/#work' },
  { label: 'About', href: '/#about' },
  { label: 'Contact', href: '/#contact' },
];

export default function Navigation() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-ink/90 to-transparent">
      <nav className="pointer-events-auto mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:h-20 md:px-8 lg:h-24">
        {/* Name, role and motto: the gallery's title card, kept up here so the landing plaque holds only the curator. */}
        <Link href="/" className="group block">
          <span className="block font-display text-xl leading-none tracking-wide text-ivory md:text-2xl">{site.name}</span>
          <span className="mt-1.5 block whitespace-nowrap text-[0.6rem] uppercase leading-none tracking-[0.12em] sm:tracking-[0.2em] md:tracking-[0.3em] text-gilt-300 md:text-[0.65rem]">
            {site.role}
          </span>
          <span className="mt-2 hidden font-display text-sm italic leading-none text-ivory/60 lg:block">
            {site.tagline.join(' ')}
          </span>
        </Link>
        <ul className="flex items-center gap-2 sm:gap-5 md:gap-8">
          {links.map((l) => (
            <li key={l.href}>
              <NavLink
                href={l.href}
                className="roman text-[11px] text-ivory/70 transition-colors hover:text-gilt-300 sm:text-xs md:text-sm"
              >
                {l.label}
              </NavLink>
            </li>
          ))}
          <li>
            <CuratorNavButton />
          </li>
        </ul>
      </nav>
    </header>
  );
}
