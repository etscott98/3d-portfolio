import Link from 'next/link';

const links = [
  { label: 'Works', href: '/#work' },
  { label: 'About', href: '/#about' },
  { label: 'Contact', href: '/#contact' },
];

export default function Navigation() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-ink/90 to-transparent">
      <nav className="pointer-events-auto mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:h-20 md:px-8">
        <Link href="/" className="font-display text-xl tracking-wide text-ivory md:text-2xl">
          Erin Scott
        </Link>
        <ul className="flex gap-5 md:gap-8">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="roman text-xs text-ivory/70 transition-colors hover:text-gilt-300 md:text-sm"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
