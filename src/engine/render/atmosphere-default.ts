import type { AtmosphereState } from '@/core/render';

/** A neutral clear-day atmosphere; used until the atmosphere director supplies one. */
export const DEFAULT_ATMOSPHERE: AtmosphereState = {
  ambient: [1, 1, 1],
  sunDir: { x: 0.35, y: 0.6 },
  shadowLength: 0.55,
  shadowAlpha: 0.45,
  tint: [1, 1, 1],
  saturation: 1,
  contrast: 1,
  fogDensity: 0,
  fogColor: [0.8, 0.85, 0.86],
  fogDrift: { x: 4, y: 1 },
  cloudShadow: 0,
  cloudDrift: { x: 6, y: 2 },
  wind: 0.2,
  gust: 0.2,
  bloom: 0.5,
  vignette: 0.2,
  flash: 0,
  seasonRow: 'season.spring',
  waterShallow: [0.29, 0.64, 0.66],
  waterDeep: [0.08, 0.18, 0.3],
  waterSparkle: 0.5,
  rain: 0,
  windowGlow: 0,
  indoor: false,
};
