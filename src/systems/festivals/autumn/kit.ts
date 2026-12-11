/**
 * Small pure helpers shared by the autumn and winter festival activities (owner: festivals-b).
 * No game imports: everything here is deterministic and unit-testable.
 */

/** 32-bit FNV-1a hash of a string (stable across clients and runs). */
export function hashStr(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** Deterministic pick from a list keyed by a string. */
export function pickBy<T>(list: readonly T[], key: string): T {
  return list[hashStr(key) % list.length]!;
}

/** Mulberry32: a tiny seeded PRNG returning [0,1). */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Fisher-Yates shuffle with a seeded PRNG (returns a new array). */
export function shuffled<T>(list: readonly T[], rnd: () => number): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}

/** Rank players by score (desc), ties broken by id; returns ids in place order. */
export function rankScores(scores: Record<string, number>): string[] {
  return Object.keys(scores).sort((a, b) => (scores[b]! - scores[a]!) || (a < b ? -1 : 1));
}
