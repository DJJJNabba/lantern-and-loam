/**
 * Mistblossom Viewing rules (pure). Petal catch: petals drift down from the blossom on seeded paths; tap one before it
 * lands. A double petal (two stuck together) counts two. Nine catches make a wish. Picnic: the dish you share decides who
 * comes to sit on your mat.
 */
import { rand } from '../../core/rand';

export const PETAL_SECONDS = 40;
export const WISH = 9;
/** Catch radius in field units (x is scaled by ASPECT so the radius is round on screen). */
export const CATCH_R = 0.09;
export const ASPECT = 2.2;

export interface Petal { i: number; t0: number; fall: number; x0: number; amp: number; freq: number; phase: number; drift: number; double: boolean }

export function petals(seed: number, seconds = PETAL_SECONDS): Petal[] {
  const r = rand(seed ^ 0x9e7a);
  const out: Petal[] = [];
  let t = 0.2, i = 0;
  while (t < seconds - 2) {
    out.push({
      i: i++, t0: t, fall: 4.2 + r() * 3.2, x0: 0.06 + r() * 0.88, amp: 0.02 + r() * 0.06, freq: 1.2 + r() * 2.2,
      phase: r() * 6.28, drift: (r() - 0.5) * 0.18, double: r() < 0.1,
    });
    // Gusts: now and then several petals at once.
    t += r() < 0.12 ? 0.08 : 0.45 + r() * 0.75;
  }
  return out;
}

/** Normalised position (x 0..1 across, y 0..1 down; landed at y >= 1) at time t, or null before it falls. */
export function petalAt(p: Petal, t: number): { x: number; y: number; rot: number } | null {
  const k = (t - p.t0) / p.fall;
  if (k < 0) return null;
  return { x: p.x0 + p.amp * Math.sin(p.freq * (t - p.t0) + p.phase) + p.drift * k, y: -0.04 + 1.04 * k, rot: Math.sin(p.freq * 0.7 * (t - p.t0) + p.phase) * 0.9 };
}

export interface PetalRun { seed: number; caught: number[]; score: number }

/** Apply a catch at time t near point (x, y). Returns points or null. */
export function applyCatch(run: PetalRun, all: readonly Petal[], i: number, t: number, x: number, y: number): number | null {
  const p = all[i];
  if (!p || run.caught.includes(i)) return null;
  // Accept within a small time window (latency) where the petal was airborne and near the tap.
  for (const dt of [0, -0.15, 0.15, -0.3]) {
    const q = petalAt(p, t + dt);
    if (!q || q.y >= 1 || q.y < -0.04) continue;
    if (Math.hypot((q.x - x) * ASPECT, q.y - y) <= CATCH_R * 1.6) {
      run.caught.push(i);
      run.score += p.double ? 2 : 1;
      return p.double ? 2 : 1;
    }
  }
  return null;
}

/** Nearest airborne, uncaught petal to a tap. */
export function nearest(all: readonly Petal[], caught: readonly number[], t: number, x: number, y: number): Petal | null {
  let best: Petal | null = null, bd = CATCH_R;
  for (const p of all) {
    if (caught.includes(p.i)) continue;
    const q = petalAt(p, t);
    if (!q || q.y >= 1) continue;
    const d = Math.hypot((q.x - x) * ASPECT, q.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

export function petalRivals(r: () => number): { npc: string; score: number }[] {
  return [
    { npc: 'linnet', score: 14 + Math.floor(r() * 5) },
    { npc: 'juno', score: 12 + Math.floor(r() * 5) },
    { npc: 'anselm', score: 9 + Math.floor(r() * 4) },
    { npc: 'garrick', score: 7 },
    { npc: 'pim', score: 5 + Math.floor(r() * 3) }, // Pim never makes nine.
  ];
}

// ================================================================ picnic
export interface Guest { npc: string; why: string }
/** Who comes to sit with you, by what you share (dish tags), best first. Pure. */
export function picnicGuests(tags: readonly string[], price: number, category: string): Guest[] {
  const out: Guest[] = [];
  const add = (npc: string, why: string): void => { if (!out.some((g) => g.npc === npc)) out.push({ npc, why }); };
  const has = (t: string): boolean => tags.includes(t);
  if (category === 'tea' || has('tea') || has('drink')) { add('ysolde', 'tea'); add('wren', 'tea'); add('posy', 'tea'); }
  if (has('sweet') || has('dessert') || has('fruit')) { add('pim', 'sweet'); add('juno', 'sweet'); add('linnet', 'sweet'); }
  if (has('fish') || has('fish_dish')) { add('kesh', 'fish'); add('thessaly', 'fish'); add('garrick', 'fish'); }
  if (has('spicy')) { add('tobin', 'spicy'); add('sorrel', 'spicy'); add('nessa', 'spicy'); }
  if (has('savory') || has('rice') || has('noodles') || has('soup')) { add('bram', 'savory'); add('hale', 'savory'); add('ilka', 'savory'); }
  if (has('flower') || has('blossom') || has('festival.mistblossom_viewing')) { add('lune', 'blossom'); add('yew', 'blossom'); add('dorian', 'blossom'); }
  if (!out.length) { add('maribel', 'anything'); add('dorian', 'anything'); }
  // Better dishes draw more company.
  const n = price >= 250 ? 3 : price >= 100 ? 2 : 1;
  return out.slice(0, n);
}

export const GIFT_FROM: Record<string, string> = {
  wren: 'green_tea', maribel: 'mistblossom_dumplings', posy: 'sweet_bean_buns', lune: 'lantern_paper_pink', tobin: 'flag_ribbon',
  ysolde: 'white_tea', kesh: 'tea_smoked_eggs', juno: 'petal_garland', pim: 'sweet_bean_buns', odessa: 'rice_seeds',
};
export const GIFT_DEFAULT = ['sweet_bean_buns', 'mistblossom_dumplings', 'green_tea', 'petal_garland'];
