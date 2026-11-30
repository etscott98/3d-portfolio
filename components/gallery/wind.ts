/** The draught's clock, shared by every swaying plant and vine (see Plants.tsx). */
export const windTime = { value: 0 };

/**
 * Gusts roll down the hall from the entrance every half minute or so; between
 * them the air is nearly still. GLSL, given the plant's root position and t.
 */
export const GUST_GLSL = /* glsl */ `
  float windGust(vec3 root, float t) {
    return 0.3 + 0.7 * pow(0.5 + 0.5 * sin(t * 0.16 + root.z * 0.09), 3.0);
  }`;
