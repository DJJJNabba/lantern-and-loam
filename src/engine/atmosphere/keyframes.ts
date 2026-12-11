/**
 * Time-of-day keyframes: the look of every hour on a clear outdoor day, before season and weather grades.
 * "Dusk is an event every day": rose-gold dawn -> cool morning -> neutral noon -> amber golden hour -> violet dusk ->
 * indigo night that is never black. Tune the numbers here; `npm run shot` the contact sheet (README) to see them.
 */
import { clamp, ease, lerp, type Rgb } from './math';
import type { Vec2 } from '@/core/types';

export interface TimeGrade {
  /** Scene light multiplier (renderer `ambient`). */
  ambient: Rgb;
  tint: Rgb;
  saturation: number;
  contrast: number;
  /** Cast shadow length (x sprite height) and strength. */
  shadowLength: number;
  shadowAlpha: number;
  bloom: number;
  vignette: number;
  windowGlow: number;
  /** Colour that fog/mist takes at this hour. */
  fogColor: Rgb;
  /** 0..1 how much of the day's dawn ground mist is present. */
  groundMist: number;
  waterShallow: Rgb;
  waterDeep: Rgb;
  waterSparkle: number;
}

export interface TimeKey extends TimeGrade { h: number }

/*
 * Grading rules (art direction, see README "Why the numbers look like this"):
 * 1. Mood lives in `ambient` (it only multiplies surfaces the sun/sky light). `tint` is applied AFTER lighting, to
 *    lantern pools and emissive pixels too, so it stays within a few percent of neutral: a green-starved tint turned
 *    every lamp-lit face pink.
 * 2. Never starve green. Stone, plaster and dirt are low-chroma; an ambient whose green sits far below red and blue
 *    turns them magenta. Keep G >= ~0.8 x max(R, B) by day and >= ~0.85 x R at dusk; the violet comes from blue.
 * 3. The sky colour (rose sunset, violet dusk) is carried by fog, water and bloom, not by recolouring the ground.
 * 4. Night saturation stays ~0.8 (lower turns amber pools beige, higher turns moonlit grass teal) so amber pools keep their colour; contrast <= 1 at night (contrast pivots at 0.5,
 *    so > 1 crushes an already-dark frame into mud).
 */
const NIGHT_DEEP: TimeGrade = {
  ambient: [0.29, 0.31, 0.64], tint: [0.98, 1.0, 1.04], saturation: 0.78, contrast: 0.98,
  shadowLength: 1.1, shadowAlpha: 0.1, bloom: 0.95, vignette: 0.36, windowGlow: 1,
  fogColor: [0.3, 0.36, 0.52], groundMist: 0, waterShallow: [0.16, 0.28, 0.46], waterDeep: [0.03, 0.07, 0.17], waterSparkle: 0.5,
};
const PRE_DAWN: TimeGrade = {
  ambient: [0.46, 0.44, 0.66], tint: [1.0, 1.0, 1.03], saturation: 0.86, contrast: 1.0,
  shadowLength: 1.0, shadowAlpha: 0.04, bloom: 0.85, vignette: 0.32, windowGlow: 0.9,
  fogColor: [0.5, 0.5, 0.62], groundMist: 0.9, waterShallow: [0.22, 0.32, 0.5], waterDeep: [0.05, 0.09, 0.2], waterSparkle: 0.35,
};

/** Hours run 5..29 (00:00-02:00 are 24..26). Keys must be sorted by `h`. */
export const TIME_KEYS: readonly TimeKey[] = [
  { h: 5, ...PRE_DAWN },
  { // dawn: rose-gold, low; long shadows to the west, ground mist (the rose lives mostly in the mist)
    h: 6, ambient: [1.0, 0.83, 0.78], tint: [1.03, 0.99, 0.98], saturation: 1.02, contrast: 1.02,
    shadowLength: 2.4, shadowAlpha: 0.3, bloom: 0.55, vignette: 0.22, windowGlow: 0.45,
    fogColor: [1.0, 0.86, 0.84], groundMist: 1, waterShallow: [0.34, 0.5, 0.62], waterDeep: [0.1, 0.16, 0.32], waterSparkle: 0.75,
  },
  {
    h: 7, ambient: [1.0, 0.93, 0.88], tint: [1.02, 1.0, 0.98], saturation: 1.02, contrast: 1.02,
    shadowLength: 1.8, shadowAlpha: 0.38, bloom: 0.4, vignette: 0.18, windowGlow: 0.08,
    fogColor: [0.96, 0.92, 0.9], groundMist: 0.85, waterShallow: [0.32, 0.6, 0.68], waterDeep: [0.09, 0.22, 0.36], waterSparkle: 0.8,
  },
  { // cool, fresh morning
    h: 8.5, ambient: [0.98, 1.0, 1.04], tint: [0.99, 1.0, 1.02], saturation: 1.03, contrast: 1.02,
    shadowLength: 1.1, shadowAlpha: 0.42, bloom: 0.28, vignette: 0.14, windowGlow: 0,
    fogColor: [0.85, 0.9, 0.93], groundMist: 0.25, waterShallow: [0.31, 0.66, 0.7], waterDeep: [0.08, 0.24, 0.38], waterSparkle: 0.8,
  },
  { // neutral, bright noon; short shadows
    h: 12, ambient: [1.03, 1.02, 1.0], tint: [1, 1, 1], saturation: 1.03, contrast: 1.03,
    shadowLength: 0.45, shadowAlpha: 0.44, bloom: 0.22, vignette: 0.12, windowGlow: 0,
    fogColor: [0.85, 0.88, 0.88], groundMist: 0, waterShallow: [0.3, 0.66, 0.68], waterDeep: [0.08, 0.24, 0.38], waterSparkle: 0.85,
  },
  {
    h: 15.5, ambient: [1.04, 1.0, 0.94], tint: [1.01, 1.0, 0.99], saturation: 1.04, contrast: 1.03,
    shadowLength: 0.95, shadowAlpha: 0.45, bloom: 0.26, vignette: 0.14, windowGlow: 0,
    fogColor: [0.88, 0.87, 0.84], groundMist: 0, waterShallow: [0.31, 0.64, 0.68], waterDeep: [0.09, 0.22, 0.36], waterSparkle: 0.9,
  },
  { // golden hour: amber, long shadows to the east, warm rim
    h: 17.5, ambient: [1.1, 0.95, 0.74], tint: [1.03, 1.0, 0.95], saturation: 1.05, contrast: 1.04,
    shadowLength: 1.8, shadowAlpha: 0.5, bloom: 0.5, vignette: 0.2, windowGlow: 0.12,
    fogColor: [0.98, 0.84, 0.66], groundMist: 0, waterShallow: [0.32, 0.56, 0.6], waterDeep: [0.1, 0.19, 0.32], waterSparkle: 1,
  },
  { // sunset: warm peach-rose light, sky colour in fog and water; windows start to glow
    h: 19, ambient: [0.98, 0.8, 0.75], tint: [1.02, 0.99, 0.99], saturation: 0.98, contrast: 1.03,
    shadowLength: 2.6, shadowAlpha: 0.34, bloom: 0.7, vignette: 0.24, windowGlow: 0.6,
    fogColor: [0.92, 0.7, 0.72], groundMist: 0.1, waterShallow: [0.36, 0.42, 0.56], waterDeep: [0.1, 0.12, 0.26], waterSparkle: 0.75,
  },
  { // violet dusk: cool lavender ambient (blue carries the violet, green holds), windows and lanterns on
    h: 20.25, ambient: [0.6, 0.52, 0.8], tint: [0.99, 1.0, 1.03], saturation: 0.9, contrast: 1.0,
    shadowLength: 2.0, shadowAlpha: 0.06, bloom: 0.85, vignette: 0.3, windowGlow: 0.95,
    fogColor: [0.56, 0.5, 0.68], groundMist: 0.2, waterShallow: [0.24, 0.32, 0.52], waterDeep: [0.06, 0.08, 0.22], waterSparkle: 0.5,
  },
  { // night: deep indigo, never black
    h: 21.5, ambient: [0.32, 0.33, 0.66], tint: [0.98, 1.0, 1.04], saturation: 0.8, contrast: 0.99,
    shadowLength: 1.0, shadowAlpha: 0.07, bloom: 0.95, vignette: 0.36, windowGlow: 1,
    fogColor: [0.32, 0.37, 0.54], groundMist: 0.2, waterShallow: [0.17, 0.29, 0.47], waterDeep: [0.04, 0.07, 0.18], waterSparkle: 0.45,
  },
  { h: 24, ...NIGHT_DEEP, groundMist: 0.4 },
  { h: 29, ...PRE_DAWN },
];

/** Map a clock hour (0..24, wrapping after midnight) onto the 5..29 keyframe axis. */
export const dayHour = (hour: number): number => {
  const h = ((hour % 24) + 24) % 24;
  return h < 5 ? h + 24 : h;
};

const RGB_KEYS = ['ambient', 'tint', 'fogColor', 'waterShallow', 'waterDeep'] as const;
const NUM_KEYS = ['saturation', 'contrast', 'shadowLength', 'shadowAlpha', 'bloom', 'vignette', 'windowGlow', 'groundMist', 'waterSparkle'] as const;

export function newTimeGrade(): TimeGrade {
  return {
    ambient: [0, 0, 0], tint: [0, 0, 0], saturation: 0, contrast: 0, shadowLength: 0, shadowAlpha: 0, bloom: 0, vignette: 0,
    windowGlow: 0, fogColor: [0, 0, 0], groundMist: 0, waterShallow: [0, 0, 0], waterDeep: [0, 0, 0], waterSparkle: 0,
  };
}

/** Blend weight between keys: linear, softened halfway towards smoothstep so keys do not read as corners. */
const soften = (t: number): number => lerp(t, ease(t), 0.5);

/** Sample the keyframes at a (clock) hour. Writes into `out` (no allocation). */
export function sampleTime(hour: number, keys: readonly TimeKey[] = TIME_KEYS, out: TimeGrade = newTimeGrade()): TimeGrade {
  const h = clamp(dayHour(hour), keys[0].h, keys[keys.length - 1].h);
  let i = 0;
  while (i < keys.length - 2 && h > keys[i + 1].h) i++;
  const a = keys[i], b = keys[i + 1];
  const t = soften(b.h === a.h ? 0 : (h - a.h) / (b.h - a.h));
  for (const k of RGB_KEYS) { const o = out[k], x = a[k], y = b[k]; o[0] = lerp(x[0], y[0], t); o[1] = lerp(x[1], y[1], t); o[2] = lerp(x[2], y[2], t); }
  for (const k of NUM_KEYS) out[k] = lerp(a[k], b[k], t);
  return out;
}

/** Sun sets / moon takes over at this hour (shadows are faded to 0 around it so the direction swap is invisible). */
export const MOON_SWAP = 20.75;
const SUN_RISE = 5.5;

/**
 * Direction shadows fall (unit vector, |y| >= 0.35 as the renderer requires). The sun sweeps east -> west, so shadows
 * point west at dawn, down-ish at noon, east at dusk. After MOON_SWAP the moon repeats the sweep through the night.
 */
export function shadowDirection(hour: number, out: Vec2 = { x: 0, y: 1 }): Vec2 {
  const h = dayHour(hour);
  const t = h < MOON_SWAP ? clamp((h - SUN_RISE) / (MOON_SWAP - SUN_RISE)) : clamp((h - MOON_SWAP) / (29 - MOON_SWAP));
  const x = -Math.cos(Math.PI * t);
  const y = 0.4 + 0.3 * Math.sin(Math.PI * t);
  const l = Math.hypot(x, y);
  out.x = x / l; out.y = Math.max(0.35, y / l);
  return out;
}

/** 0 at the sun/moon swap, 1 half an hour away: multiplies shadowAlpha. */
export const swapFade = (hour: number): number => {
  const h = dayHour(hour);
  return clamp(Math.abs(h - MOON_SWAP) / 0.5);
};
