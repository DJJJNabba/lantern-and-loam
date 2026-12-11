/**
 * Temporary atmosphere looks for cutscenes: named presets blended over the live sky with a weight 0..1, written each
 * frame through `atmosphere.override` (src/engine/atmosphere). Local only; cleared when the scene ends.
 */
import type { AtmosphereState } from '@/core/render';
import type { RGB } from '@/core/types';

type Look = Partial<AtmosphereState>;

/** Named looks for `{ do: 'atmosphere', preset }`. */
export const ATMO_PRESETS: Record<string, Look> = {
  /** Gold-to-violet evening. */
  dusk: { ambient: [0.72, 0.5, 0.8], tint: [1.04, 0.9, 0.95], bloom: 0.6, vignette: 0.35, saturation: 0.95, shadowAlpha: 0.15, windowGlow: 0.9, cloudShadow: 0 },
  /** Full night. */
  night: { ambient: [0.3, 0.3, 0.62], tint: [0.86, 0.92, 1.1], bloom: 0.7, vignette: 0.45, shadowAlpha: 0, windowGlow: 1, cloudShadow: 0 },
  /** The awakening hush: blue dusk, still air, a little mist, strong bloom so spirit light blooms. */
  hush: {
    ambient: [0.34, 0.38, 0.64], tint: [0.9, 0.98, 1.08], bloom: 0.72, vignette: 0.5, saturation: 0.86, fogDensity: 0.32,
    fogColor: [0.36, 0.5, 0.62], wind: 0, gust: 0, cloudShadow: 0, shadowAlpha: 0, rain: 0, windowGlow: 1,
  },
  /** Pale morning. */
  dawn: { ambient: [0.96, 0.78, 0.86], tint: [1.04, 0.95, 0.96], bloom: 0.45, vignette: 0.25, fogDensity: 0.25, fogColor: [0.85, 0.82, 0.88] },
  /** Wind and weather drop away (keep the time of day). */
  still: { wind: 0, gust: 0, rain: 0, cloudShadow: 0 },
  /** Memory / dream: desaturated, soft vignette. */
  memory: { saturation: 0.45, contrast: 0.92, tint: [1.05, 1.0, 0.92], vignette: 0.6, bloom: 0.5 },
};

const RGB_KEYS = ['ambient', 'tint', 'fogColor'] as const;
const NUM_KEYS = ['saturation', 'contrast', 'fogDensity', 'cloudShadow', 'wind', 'gust', 'bloom', 'vignette', 'shadowAlpha', 'windowGlow', 'waterSparkle', 'rain'] as const;

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** Blend a look over a base state: every key of `look` interpolated from `base` by weight `w`. */
export function blendLook(base: Readonly<Partial<AtmosphereState>>, look: Look, w: number, out: Record<string, unknown> = {}): Look {
  for (const k of RGB_KEYS) {
    const t = look[k];
    if (!t) continue;
    const b = (base[k] as RGB | undefined) ?? t;
    out[k] = [lerp(b[0], t[0], w), lerp(b[1], t[1], w), lerp(b[2], t[2], w)];
  }
  for (const k of NUM_KEYS) {
    const t = look[k];
    if (typeof t !== 'number') continue;
    const b = typeof base[k] === 'number' ? (base[k] as number) : t;
    out[k] = lerp(b, t, w);
  }
  return out as Look;
}

/** Copy the tweenable keys of a state (the base a look blends from). */
export function snapshotLook(s: Readonly<Partial<AtmosphereState>> | null | undefined): Look {
  const out: Record<string, unknown> = {};
  if (!s) return out;
  for (const k of RGB_KEYS) { const v = s[k]; if (v) out[k] = [v[0], v[1], v[2]]; }
  for (const k of NUM_KEYS) { const v = s[k]; if (typeof v === 'number') out[k] = v; }
  return out as Look;
}

/** Merge two looks (b wins). */
export function mergeLook(a: Look, b: Look): Look { return { ...a, ...b }; }
