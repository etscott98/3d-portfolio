'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { goToAnchor } from '@/lib/tour';

/** A header link: on the gallery page, #anchors fade to their room instead of scrolling the length of the hall. */
export default function NavLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        const [path, hash] = href.split('#');
        if (hash && (path || '/') === pathname && goToAnchor(hash)) e.preventDefault();
      }}
    >
      {children}
    </Link>
  );
}
