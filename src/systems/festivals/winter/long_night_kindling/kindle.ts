/**
 * Long Night Kindling — the carried flame (pure). You carry a taper lit from Yew's brazier along the lamplighter's
 * round. The flame burns down slowly; any lit lantern (or the brazier) tops it up. Wind gusts come on a seeded
 * schedule, telegraphed by the chimes: stand still to shelter the flame; walking through a gust drains it fast. A
 * flame that gutters must be relit at any lit lantern. Calm: no fail state, only "gutters" counted.
 */
import { prng } from '../../autumn/kit';

export const BURN_SECONDS = 34;       // full flame to nothing, walking in still air
export const GUST_DRAIN = 5;          // × burn rate while moving through a gust
export const SHELTER_DRAIN = 0.6;     // × burn rate while still (sheltering)
export const GUST_WARN = 1.6;         // s of chimes before the gust
export const GUST_LEN = 3.2;
export const RELIGHT_RANGE = 22;      // px from a lit lantern / brazier
export const KINDLE_RANGE = 20;       // px from an unlit post to light it

export interface Gust { at: number; len: number; dir: number }
export interface Flame {
  seed: number;
  t: number;
  flame: number;     // 0..1
  gutters: number;
  lit: number;
  gusts: Gust[];
}

/** Gust schedule for `seconds` from a seed: every 12–20 s. */
export function gustSchedule(seed: number, seconds = 900): Gust[] {
  const r = prng(seed * 7 + 11); const out: Gust[] = [];
  let t = 8 + r() * 6;
  while (t < seconds) { out.push({ at: t, len: GUST_LEN * (0.8 + r() * 0.5), dir: r() < 0.5 ? -1 : 1 }); t += 12 + r() * 8; }
  return out;
}

export function createFlame(seed: number): Flame {
  return { seed, t: 0, flame: 1, gutters: 0, lit: 0, gusts: gustSchedule(seed) };
}

/** 'calm' | 'warn' (chimes, gust soon) | 'gust'. */
export function windAt(f: Flame, t = f.t): 'calm' | 'warn' | 'gust' {
  for (const g of f.gusts) {
    if (t >= g.at && t < g.at + g.len) return 'gust';
    if (t >= g.at - GUST_WARN && t < g.at) return 'warn';
    if (g.at > t + GUST_WARN) break;
  }
  return 'calm';
}

/**
 * Advance. `moving`: the carrier walked this step. `nearLit`: within RELIGHT_RANGE of a lit lantern/brazier.
 * Returns 'guttered' when the flame went out this step, 'relit' when it was relit from nothing.
 */
export function stepFlame(f: Flame, dt: number, moving: boolean, nearLit: boolean): 'guttered' | 'relit' | null {
  f.t += dt;
  if (nearLit) { const was = f.flame; f.flame = 1; return was <= 0 ? 'relit' : null; }
  if (f.flame <= 0) return null;
  const w = windAt(f);
  const rate = (1 / BURN_SECONDS) * (w === 'gust' ? (moving ? GUST_DRAIN : SHELTER_DRAIN) : moving ? 1 : 0.5);
  f.flame = Math.max(0, f.flame - rate * dt);
  if (f.flame <= 0) { f.gutters += 1; return 'guttered'; }
  return null;
}

/** Can the carrier light a post now? */
export function canKindle(f: Flame): boolean { return f.flame > 0; }

export function kindled(f: Flame): void { f.lit += 1; f.flame = 1; }

/** Which verse of the Kindling Song (0..8) the village has reached after `lit` of `total` posts. -1 before any. */
export function verseFor(lit: number, total: number): number {
  if (lit <= 0 || total <= 0) return -1;
  return Math.min(8, Math.floor(((lit - 1) * 9) / total));
}

/** Split the Kindling Song lore text into its nine verses + the chorus. */
export function songVerses(text: string): { verses: string[][]; chorus: string[] } {
  const stanzas = text.split('\n\n').map((s) => s.split('\n').filter(Boolean));
  const chorusIdx = stanzas.findIndex((s) => s[0]?.startsWith('(all)'));
  const chorus = chorusIdx >= 0 ? stanzas[chorusIdx]!.map((l) => l.replace(/^\(all\)\s*/, '')) : ['Nine for the nine, and the lanterns alight —', 'light kept, light kept, through the long of the night.'];
  const verses = stanzas.filter((_, i) => i !== chorusIdx).slice(0, 9);
  return { verses, chorus };
}
