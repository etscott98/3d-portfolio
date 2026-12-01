'use client';

import type { ReactNode } from 'react';
import { openCase } from '@/lib/reader';

/** Opens a case study in the gallery reader, beside its statue. */
export default function ExploreButton({
  project,
  className,
  children,
  'aria-label': label,
}: {
  project: string;
  className?: string;
  children: ReactNode;
  'aria-label'?: string;
}) {
  return (
    <button type="button" onClick={() => openCase({ project })} className={className} aria-label={label}>
      {children}
    </button>
  );
}
