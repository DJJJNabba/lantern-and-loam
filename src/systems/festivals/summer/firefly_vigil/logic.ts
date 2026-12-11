/**
 * Firefly Vigil rules (pure). The count: five quiet moments by the river. In each, a handful of fireflies blink —
 * some once, some two or three times, some close together. Count the FIREFLIES, not the blinks. At midnight everyone
 * says their number; closest to Linnet's true count is lucky for a week. "Enough" is always an allowed answer.
 */
import { rand } from '../../core/rand';

export const MOMENTS = 5;
export const WATCH = 7;
export const BLINK = 0.42;
export const ENOUGH = 99;

export interface Fly { x: number; y: number; blinks: number[] }
export interface Moment { flies: Fly[] }

export function moments(seed: number): Moment[] {
  const r = rand(seed ^ 0xf1ef);
  const out: Moment[] = [];
  for (let m = 0; m < MOMENTS; m++) {
    const n = 3 + Math.floor(r() * (4 + m * 1.4));
    const flies: Fly[] = [];
    for (let i = 0; i < n; i++) {
      // Every third firefly hides close beside another (attention, not reflexes).
      const near = i > 0 && i % 3 === 0 ? flies[Math.floor(r() * flies.length)]! : null;
      const x = near ? Math.min(0.95, Math.max(0.05, near.x + (r() - 0.5) * 0.08)) : 0.06 + r() * 0.88;
      const y = near ? Math.min(0.9, Math.max(0.1, near.y + (r() - 0.5) * 0.12)) : 0.12 + r() * 0.7;
      const k = 1 + Math.floor(r() * r() * 3.2);
      const blinks: number[] = [];
      for (let b = 0; b < k; b++) blinks.push(Math.round((0.4 + r() * (WATCH - 1.2)) * 100) / 100);
      blinks.sort((a, b2) => a - b2);
      flies.push({ x, y, blinks });
    }
    out.push({ flies });
  }
  return out;
}

export const trueCount = (seed: number): number => moments(seed).reduce((s, m) => s + m.flies.length, 0);

export interface CountRun { seed: number; guesses: number[]; enough: boolean }

/** Distance from the true count (lower is better), or ENOUGH. Unanswered moments count as zero. */
export function countScore(run: Readonly<CountRun>): number {
  if (run.enough) return ENOUGH;
  const said = run.guesses.reduce((s, g) => s + g, 0);
  return Math.min(ENOUGH - 1, Math.abs(said - trueCount(run.seed)));
}

/** Brightness 0..1 of a firefly at time t into its moment. */
export function glowAt(f: Fly, t: number): number {
  let v = 0;
  for (const b of f.blinks) {
    const d = t - b;
    if (d >= -0.08 && d <= BLINK) v = Math.max(v, d < 0 ? 1 + d / 0.08 : 1 - d / BLINK);
  }
  return v;
}

export const countRivals = (r: () => number): { npc: string; score: number }[] => [
  { npc: 'juno', score: 1 + Math.floor(r() * 2) },
  { npc: 'odessa', score: 1 + Math.floor(r() * 3) },
  { npc: 'anselm', score: 3 + Math.floor(r() * 4) },
  { npc: 'hale', score: ENOUGH },
  { npc: 'pim', score: ENOUGH - 1 },
];
