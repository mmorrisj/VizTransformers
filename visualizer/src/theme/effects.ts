/**
 * Two rendering modes. Low-effects is for machines without a graphics card: no
 * post-processing or fog, flat materials, lower pixel ratio. Everything that
 * teaches must stay legible in both.
 */
export type EffectsMode = 'full' | 'low';

export interface EffectsSettings {
  bloom: boolean;
  fog: boolean;
  /** Lit, glossy materials (true) or flat unlit colour (false). */
  litMaterials: boolean;
  maxPixelRatio: number;
  antialias: boolean;
}

export const effects: Record<EffectsMode, EffectsSettings> = {
  full: { bloom: true, fog: true, litMaterials: true, maxPixelRatio: 2, antialias: true },
  low: { bloom: false, fog: false, litMaterials: false, maxPixelRatio: 1, antialias: false },
};

export const look = {
  bloom: { intensity: 0.35, threshold: 0.82, smoothing: 0.25, radius: 0.6 },
  fog: { near: 26, far: 70 },
  light: { ambient: 0.75, key: 1.6, keyPosition: [6, 10, 12] as const, fill: 0.5, fillPosition: [-8, 4, -6] as const },
  camera: { fov: 34, /** Narrower views widen the angle so the sides are never cut off. */ referenceAspect: 1.35, position: [0, 2, 20] as const, target: [0, 0, 0] as const, minDistance: 3, maxDistance: 60, /** Pixels the pointer must drag before the learner has taken hold of the camera. */ dragThreshold: 4 },
  /** Emissive strength. Values above 1 are what bloom picks up. */
  glow: { bar: 0.75, quiet: 0.12, lit: 0.45, packet: 1.2 },
  opacity: { weights: 0.42, weightsSolid: 0.85, dim: 0.22, edge: 0.55 },
  material: { roughness: 0.4, metalness: 0.1 },
  /** Low-effects mode: flat brightness = base + gain x glow strength, capped at 1. */
  lowMode: { base: 0.5, gain: 0.7 },
} as const;
