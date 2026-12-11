/**
 * Weather grades (how each weather modifies the time-of-day look) and the smooth weather blend used when the weather
 * changes (default ~20 s). Pure data + maths; the director owns the live blend.
 */
import type { Weather } from '@/core/types';
import { clamp, type Rgb } from './math';

export const WEATHERS: readonly Weather[] = ['clear', 'cloudy', 'mist', 'rain', 'storm', 'snow', 'wind'];

export interface WeatherGrade {
  /** Multiplies ambient (by day; at night it is pulled towards 1 so night stays readable). */
  ambient: Rgb;
  /** Multiplies tint. */
  tint: Rgb;
  saturation: number;
  contrast: number;
  /** Multiplies shadow alpha. */
  shadow: number;
  /** Fog density from the weather itself and how far the fog colour moves towards `fogTint`. */
  fog: number;
  fogTint: Rgb;
  fogTintMix: number;
  /** Ground-mist multiplier (rain washes the dawn mist out, mist days keep it). */
  groundMist: number;
  /** Cloud-shadow strength by day. */
  clouds: number;
  wind: number;
  gust: number;
  bloom: number;
  vignette: number;
  /** Multiplies water sparkle. */
  sparkle: number;
  rain: number;
  /** Multiplies window glow by day (gloomy days light windows early). */
  gloom: number;
}

const G = (o: Partial<WeatherGrade>): WeatherGrade => ({
  ambient: [1, 1, 1], tint: [1, 1, 1], saturation: 1, contrast: 1, shadow: 1, fog: 0, fogTint: [0.82, 0.86, 0.88], fogTintMix: 0,
  groundMist: 1, clouds: 0, wind: 0.22, gust: 0.25, bloom: 0, vignette: 0, sparkle: 1, rain: 0, gloom: 0, ...o,
});

export const WEATHER_GRADES: Readonly<Record<Weather, WeatherGrade>> = {
  clear: G({ clouds: 0.5 }),
  cloudy: G({ ambient: [0.82, 0.85, 0.91], tint: [0.99, 1.0, 1.02], saturation: 0.84, contrast: 0.97, shadow: 0.3, clouds: 0.45, wind: 0.35, gust: 0.35, sparkle: 0.45, gloom: 0.15 }),
  mist: G({
    ambient: [0.86, 0.89, 0.94], tint: [0.98, 1.0, 1.02], saturation: 0.72, contrast: 0.94, shadow: 0.18, fog: 0.64,
    fogTint: [0.82, 0.87, 0.9], fogTintMix: 0.35, groundMist: 1.3, clouds: 0, wind: 0.08, gust: 0.06, bloom: 0.05, vignette: 0.04, sparkle: 0.25, gloom: 0.35,
  }),
  rain: G({
    ambient: [0.7, 0.73, 0.83], tint: [0.98, 1.0, 1.03], saturation: 0.8, contrast: 1.0, shadow: 0.08, fog: 0.2,
    fogTint: [0.6, 0.66, 0.74], fogTintMix: 0.6, groundMist: 0.3, clouds: 0, wind: 0.5, gust: 0.55, bloom: 0.15, vignette: 0.08, sparkle: 0.06, rain: 0.8, gloom: 0.5,
  }),
  storm: G({
    ambient: [0.52, 0.54, 0.68], tint: [0.98, 0.99, 1.03], saturation: 0.74, contrast: 1.06, shadow: 0, fog: 0.26,
    fogTint: [0.46, 0.5, 0.6], fogTintMix: 0.7, groundMist: 0.2, clouds: 0, wind: 0.92, gust: 1, bloom: 0.2, vignette: 0.16, sparkle: 0, rain: 1, gloom: 0.85,
  }),
  snow: G({
    ambient: [1.0, 1.02, 1.08], tint: [0.96, 0.99, 1.06], saturation: 0.8, contrast: 0.95, shadow: 0.3, fog: 0.14,
    fogTint: [0.9, 0.93, 0.98], fogTintMix: 0.6, groundMist: 0.5, clouds: 0, wind: 0.2, gust: 0.2, bloom: 0.12, vignette: 0.02, sparkle: 0.5, gloom: 0.2,
  }),
  wind: G({ saturation: 1.02, clouds: 0.7, wind: 0.85, gust: 0.9, sparkle: 1.1 }),
};

export type WeatherWeights = Record<Weather, number>;

export const weightsOf = (w: Weather): WeatherWeights => {
  const o = {} as WeatherWeights;
  for (const k of WEATHERS) o[k] = k === w ? 1 : 0;
  return o;
};

/**
 * Move `weights` towards the one-hot `target` by dt / seconds (a linear cross-fade that always sums to 1).
 * Returns true while still blending.
 */
export function stepWeights(weights: WeatherWeights, target: Weather, dt: number, seconds: number): boolean {
  const step = seconds <= 0 ? 1 : clamp(dt / seconds);
  let moving = false;
  // Fade everything else down proportionally; the target takes what is released.
  const tw = weights[target];
  if (tw >= 1) { for (const k of WEATHERS) weights[k] = k === target ? 1 : 0; return false; }
  const nt = Math.min(1, tw + step);
  const rest = 1 - tw;
  const scale = rest > 0 ? (1 - nt) / rest : 0;
  for (const k of WEATHERS) {
    if (k === target) weights[k] = nt;
    else weights[k] *= scale;
    if (k !== target && weights[k] > 1e-4) moving = true;
  }
  return moving && nt < 1;
}

/** Weighted blend of the weather grades. Writes into `out`. */
export function blendWeather(weights: WeatherWeights, out: WeatherGrade = G({})): WeatherGrade {
  const rgbKeys = ['ambient', 'tint', 'fogTint'] as const;
  const numKeys = ['saturation', 'contrast', 'shadow', 'fog', 'fogTintMix', 'groundMist', 'clouds', 'wind', 'gust', 'bloom', 'vignette', 'sparkle', 'rain', 'gloom'] as const;
  for (const k of rgbKeys) { out[k][0] = 0; out[k][1] = 0; out[k][2] = 0; }
  for (const k of numKeys) out[k] = 0;
  let total = 0;
  for (const w of WEATHERS) total += weights[w] || 0;
  if (total <= 0) return blendWeather(weightsOf('clear'), out);
  for (const w of WEATHERS) {
    const f = (weights[w] || 0) / total;
    if (!f) continue;
    const g = WEATHER_GRADES[w];
    for (const k of rgbKeys) { out[k][0] += g[k][0] * f; out[k][1] += g[k][1] * f; out[k][2] += g[k][2] * f; }
    for (const k of numKeys) out[k] += g[k] * f;
  }
  return out;
}
