'use client';

import dynamic from 'next/dynamic';
import LoadingVeil from './LoadingVeil';

// three.js and the scene load in their own chunk, after the page's HTML.
const GalleryCanvas = dynamic(() => import('./GalleryCanvas'), { ssr: false });

/** Fixed 3D hall behind the home page, with vignette and grain on top. */
export default function GalleryBackdrop() {
  return (
    <>
      <div aria-hidden className="fixed inset-0 z-0">
        <GalleryCanvas />
        {/* Vignette and film grain in CSS: cheaper than a post-processing pass. */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(6,5,4,0.85)_100%)]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>
      <LoadingVeil />
    </>
  );
}
