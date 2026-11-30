'use client';

import type { ReactNode } from 'react';
import { openCase } from '@/lib/reader';

/** Opens a case study in the gallery reader, beside its statue. */
export default function ExploreButton({ project, className, children }: { project: string; className?: string; children: ReactNode }) {
  return (
    <button type="button" onClick={() => openCase({ project })} className={className}>
      {children}
    </button>
  );
}
