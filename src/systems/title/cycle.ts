/**
 * The title diorama's own slow day: golden hour -> dusk -> night -> dawn -> morning -> golden hour, as keyframes.
 * Pure (no game access) so it is unit-testable. `sampleCycle(p)` returns the look at phase p in [0, 1).
 */
export type Rgb = [number, number, number];

export interface TitleLook {
  /** Sky strip weights (sum ~1). */
  sky: { dusk: number; night: number; dawn: number; day: number };
  ambient: Rgb;
  tint: Rgb;
  saturation: number;
  contrast: number;
  fog: number;
  fogColor: Rgb;
  bloom: number;
  vignette: number;
  /** 0 day .. 1 night: drives lamps, windows, fireflies, the big lantern. */
  dark: number;
  stars: number;
  /** Warm horizon glow alpha and where it sits (-1 left .. 1 right). */
  horizon: number;
  horizonU: number;
  cloudShadow: number;
}

interface Key extends TitleLook { p: number }

const K = (p: number, o: Omit<Key, 'p'>): Key => ({ p, ...o });

/** Seconds for one full loop. */
export const CYCLE_SECONDS = 160;
/** Phase the title opens on: late golden hour, so the lanterns kindle one by one while the logo eases in. */
export const START_PHASE = 0.975;

export const KEYS: readonly Key[] = [
  K(0.0, { sky: { dusk: 1, night: 0, dawn: 0, day: 0 }, ambient: [1.04, 0.84, 0.74], tint: [1.02, 0.99, 0.98], saturation: 1.02, contrast: 1.04, fog: 0.14, fogColor: [0.98, 0.76, 0.66], bloom: 0.85, vignette: 0.32, dark: 0.5, stars: 0.12, horizon: 0.9, horizonU: -0.45, cloudShadow: 0 }),
  K(0.11, { sky: { dusk: 0.45, night: 0.55, dawn: 0, day: 0 }, ambient: [0.6, 0.52, 0.8], tint: [0.99, 1.0, 1.03], saturation: 0.9, contrast: 1.05, fog: 0.16, fogColor: [0.62, 0.48, 0.7], bloom: 0.95, vignette: 0.36, dark: 0.82, stars: 0.55, horizon: 0.35, horizonU: -0.5, cloudShadow: 0 }),
  K(0.22, { sky: { dusk: 0, night: 1, dawn: 0, day: 0 }, ambient: [0.32, 0.33, 0.66], tint: [0.98, 1.0, 1.04], saturation: 0.8, contrast: 0.98, fog: 0.2, fogColor: [0.32, 0.36, 0.56], bloom: 1.0, vignette: 0.4, dark: 1, stars: 1, horizon: 0, horizonU: -0.5, cloudShadow: 0 }),
  K(0.56, { sky: { dusk: 0, night: 1, dawn: 0, day: 0 }, ambient: [0.32, 0.33, 0.66], tint: [0.98, 1.0, 1.04], saturation: 0.8, contrast: 0.98, fog: 0.26, fogColor: [0.32, 0.36, 0.56], bloom: 1.0, vignette: 0.4, dark: 1, stars: 1, horizon: 0, horizonU: 0.4, cloudShadow: 0 }),
  K(0.67, { sky: { dusk: 0, night: 0.5, dawn: 0.5, day: 0 }, ambient: [0.58, 0.54, 0.74], tint: [1.0, 0.99, 1.02], saturation: 0.9, contrast: 1.04, fog: 0.34, fogColor: [0.6, 0.54, 0.72], bloom: 0.9, vignette: 0.36, dark: 0.8, stars: 0.5, horizon: 0.3, horizonU: 0.45, cloudShadow: 0 }),
  K(0.76, { sky: { dusk: 0, night: 0, dawn: 1, day: 0 }, ambient: [1.0, 0.83, 0.78], tint: [1.03, 0.99, 0.98], saturation: 1.02, contrast: 1.03, fog: 0.38, fogColor: [1.0, 0.86, 0.84], bloom: 0.7, vignette: 0.28, dark: 0.35, stars: 0.05, horizon: 0.85, horizonU: 0.45, cloudShadow: 0 }),
  K(0.86, { sky: { dusk: 0, night: 0, dawn: 0.35, day: 0.65 }, ambient: [1.02, 0.96, 0.94], tint: [1.02, 0.99, 0.99], saturation: 1.04, contrast: 1.02, fog: 0.18, fogColor: [0.95, 0.92, 0.92], bloom: 0.4, vignette: 0.22, dark: 0.04, stars: 0, horizon: 0.2, horizonU: 0.3, cloudShadow: 0.35 }),
  K(0.93, { sky: { dusk: 0.4, night: 0, dawn: 0, day: 0.6 }, ambient: [1.1, 0.88, 0.72], tint: [1.05, 0.98, 0.94], saturation: 1.08, contrast: 1.03, fog: 0.1, fogColor: [0.98, 0.8, 0.7], bloom: 0.6, vignette: 0.26, dark: 0.12, stars: 0, horizon: 0.6, horizonU: -0.4, cloudShadow: 0.25 }),
];

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerp3 = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Wrap any phase into [0, 1). */
export const wrapPhase = (p: number): number => ((p % 1) + 1) % 1;

export function sampleCycle(phase: number): TitleLook {
  const p = wrapPhase(phase);
  let i = KEYS.length - 1;
  for (let k = 0; k < KEYS.length; k++) if (KEYS[k].p <= p) i = k;
  const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length];
  const span = (b.p > a.p ? b.p : b.p + 1) - a.p;
  const t = smooth(Math.max(0, Math.min(1, (p - a.p + (p < a.p ? 1 : 0)) / span)));
  return {
    sky: { dusk: lerp(a.sky.dusk, b.sky.dusk, t), night: lerp(a.sky.night, b.sky.night, t), dawn: lerp(a.sky.dawn, b.sky.dawn, t), day: lerp(a.sky.day, b.sky.day, t) },
    ambient: lerp3(a.ambient, b.ambient, t), tint: lerp3(a.tint, b.tint, t),
    saturation: lerp(a.saturation, b.saturation, t), contrast: lerp(a.contrast, b.contrast, t),
    fog: lerp(a.fog, b.fog, t), fogColor: lerp3(a.fogColor, b.fogColor, t),
    bloom: lerp(a.bloom, b.bloom, t), vignette: lerp(a.vignette, b.vignette, t),
    dark: lerp(a.dark, b.dark, t), stars: lerp(a.stars, b.stars, t),
    horizon: lerp(a.horizon, b.horizon, t), horizonU: lerp(a.horizonU, b.horizonU, t),
    cloudShadow: lerp(a.cloudShadow, b.cloudShadow, t),
  };
}

/** Night progress 0..1 while the moon is up (phase 0.12 .. 0.72), else -1. */
export function moonProgress(phase: number): number {
  const p = wrapPhase(phase);
  return p >= 0.1 && p <= 0.74 ? (p - 0.1) / 0.64 : -1;
}

/**
 * Kindling threshold of lamp i of n: lower lamps light first at dusk and the highest go out first at dawn.
 * Returns 0..1 brightness for the given darkness.
 */
export function lampLevel(i: number, n: number, dark: number): number {
  const th = 0.3 + 0.45 * (i / Math.max(1, n - 1));
  return Math.max(0, Math.min(1, (dark - th) / 0.06));
}

/** Named phases for screenshots and the `titletime` URL param. */
export const PHASES: Record<string, number> = { golden: 0.95, dusk: 0.02, night: 0.35, dawn: 0.77, morning: 0.87 };
