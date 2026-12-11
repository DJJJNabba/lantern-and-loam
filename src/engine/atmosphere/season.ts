/**
 * Season grading: a gentle colour grade per season, a shift of the evening keyframes (winter dusk comes earlier,
 * summer later) and the seasonal palette-row cross-fade over the last days of a season.
 */
import { DAYS_PER_SEASON, SEASONS, type Season } from '@/core/types';
import { clamp, ease, lerp, smoothstep, type Rgb } from './math';

export interface SeasonGrade {
  /** Multiplies the time-of-day ambient. */
  ambient: Rgb;
  /** Multiplies the colour-grade tint. */
  tint: Rgb;
  saturation: number;
  contrast: number;
  /** Added to water sparkle. */
  sparkle: number;
  /** Hours the afternoon/evening keyframes are pulled earlier (+) or pushed later (-). */
  eveningShift: number;
  /** Multiplies dawn ground mist (spring/autumn mornings are mistier). */
  groundMist: number;
}

export const SEASON_GRADES: Readonly<Record<Season, SeasonGrade>> = {
  spring: { ambient: [1.0, 1.0, 1.0], tint: [1.0, 1.01, 0.99], saturation: 1.04, contrast: 1.0, sparkle: 0, eveningShift: 0, groundMist: 1.2 },
  summer: { ambient: [1.02, 1.01, 0.98], tint: [1.0, 1.0, 0.99], saturation: 1.03, contrast: 1.02, sparkle: 0.1, eveningShift: -0.35, groundMist: 0.6 },
  autumn: { ambient: [1.01, 0.99, 0.96], tint: [1.01, 1.0, 0.98], saturation: 0.98, contrast: 1.02, sparkle: 0, eveningShift: 0.3, groundMist: 1.25 },
  winter: { ambient: [0.98, 1.0, 1.06], tint: [0.97, 0.99, 1.05], saturation: 0.86, contrast: 0.98, sparkle: 0.05, eveningShift: 0.6, groundMist: 0.8 },
};

/** Days before the end of a season over which the palette row cross-fades into the next season. */
export const SEASON_FADE_DAYS = 4;

export const nextSeason = (s: Season): Season => SEASONS[(SEASONS.indexOf(s) + 1) % SEASONS.length];

/**
 * Position in the season in days (0 at 06:00 of day 1 .. 28 at the very end of day 28) -> palette rows and mix.
 * The mix eases from 0 at `28 - SEASON_FADE_DAYS` to 1 at the end of the season, so the morning of day 1 of the next
 * season (mix 0 of the new row) matches the night before (mix 1 towards it).
 */
export function seasonBlend(season: Season, dayPos: number, fadeDays = SEASON_FADE_DAYS): { row: string; next: Season; nextRow: string; mix: number } {
  const next = nextSeason(season);
  const mix = ease(clamp((dayPos - (DAYS_PER_SEASON - fadeDays)) / fadeDays));
  return { row: `season.${season}`, next, nextRow: `season.${next}`, mix };
}

/** Season grade cross-faded towards the next season by `mix`. Writes into `out`. */
export function blendSeasonGrade(a: Season, b: Season, mix: number, out?: SeasonGrade): SeasonGrade {
  const A = SEASON_GRADES[a], B = SEASON_GRADES[b];
  const o = out ?? { ambient: [1, 1, 1], tint: [1, 1, 1], saturation: 1, contrast: 1, sparkle: 0, eveningShift: 0, groundMist: 1 };
  for (let i = 0; i < 3; i++) { o.ambient[i] = lerp(A.ambient[i], B.ambient[i], mix); o.tint[i] = lerp(A.tint[i], B.tint[i], mix); }
  o.saturation = lerp(A.saturation, B.saturation, mix);
  o.contrast = lerp(A.contrast, B.contrast, mix);
  o.sparkle = lerp(A.sparkle, B.sparkle, mix);
  o.eveningShift = lerp(A.eveningShift, B.eveningShift, mix);
  o.groundMist = lerp(A.groundMist, B.groundMist, mix);
  return o;
}

/**
 * Hour used to sample the keyframes: mornings are untouched, the evening is shifted by `shift` hours (ramping in
 * between 12:00 and 17:00 so there is never a jump).
 */
export const seasonalHour = (dayHour: number, shift: number): number => dayHour + shift * smoothstep(12, 17, dayHour);
