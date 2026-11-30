'use client';

import { EffectComposer, N8AO, Bloom, ToneMapping, SMAA, BrightnessContrast } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { Quality } from '@/lib/quality';

/**
 * Post-processing:
 * - N8AO ambient occlusion darkens creases and contact points (drapery folds,
 *   where a statue meets its plinth, the foot of each pilaster), which is most
 *   of what makes the scene read as solid rather than pasted together.
 * - Bloom lets the windows and the far archway glow and spill light.
 * - AgX tone mapping gives a filmic response to bright and dark.
 * The canvas renders on demand, so none of this costs anything while idle.
 */
export default function Effects({ quality }: { quality: Quality }) {
  const high = quality === 'high';
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {high ? (
        // Half resolution with depth-aware upsampling: at 2x pixel density
        // that is still full 1x detail, for about a quarter of the cost.
        <N8AO aoRadius={0.9} distanceFalloff={0.6} intensity={3} quality="medium" halfRes depthAwareUpsampling color="#140c06" />
      ) : (
        <N8AO aoRadius={0.9} distanceFalloff={0.6} intensity={2.4} quality="performance" halfRes color="#140c06" />
      )}
      {/* Threshold above 1: only true light sources (windows, the arch) bloom, not lit marble. */}
      <Bloom mipmapBlur luminanceThreshold={1.15} luminanceSmoothing={0.15} intensity={high ? 1.1 : 0.8} radius={0.75} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      {/* AgX is gentle on highlights; restore a little punch. */}
      <BrightnessContrast brightness={0.02} contrast={0.14} />
      <SMAA />
    </EffectComposer>
  );
}
