/**
 * Harvest Table — the children's Chestnut Roast (pure state machine). Six chestnuts on Berto's brazier. Each one
 * shivers, then POPS (its shell splits). Pull it off after the pop: quickly = perfect, a moment later = good; wait too
 * long and it smokes (burnt). Pull before the pop and it's raw. Deterministic from the seed.
 */
import { prng } from '../kit';

export type NutState = 'empty' | 'roasting' | 'pulled';
export type NutResult = 'raw' | 'perfect' | 'good' | 'burnt';

export interface Nut { state: NutState; t: number; popAt: number; result?: NutResult; refill: number }
export interface ChestnutRoast {
  seed: number;
  n: number;           // nuts placed so far (drives the seed stream)
  nuts: Nut[];
  t: number;
  duration: number;
  score: number;
  counts: Record<NutResult, number>;
  done: boolean;
  /** Refill emptied slots (chestnuts) or not (the egg race: three eggs, once). */
  refill: boolean;
}

export const SLOTS = 6;
export const ROUND_SECONDS = 40;
export const PERFECT = 0.7;   // s after the pop
export const GOOD = 1.6;      // s after the pop; later = burnt
export const SHIVER = 1.2;    // s before the pop
export const POINTS: Record<NutResult, number> = { raw: 0, perfect: 3, good: 2, burnt: 0 };

function place(st: ChestnutRoast, i: number): void {
  const r = prng(st.seed * 131 + st.n * 7919 + 3);
  st.n += 1;
  st.nuts[i] = { state: 'roasting', t: 0, popAt: 3 + r() * 4.5, refill: 0 };
}

export function createChestnutRoast(seed: number, duration = ROUND_SECONDS, slots = SLOTS, refill = true): ChestnutRoast {
  const st: ChestnutRoast = { seed, n: 0, nuts: [], t: 0, duration, score: 0, counts: { raw: 0, perfect: 0, good: 0, burnt: 0 }, done: false, refill };
  for (let i = 0; i < slots; i++) place(st, i);
  // stagger the first batch so they do not all pop together
  st.nuts.forEach((nut, i) => { nut.t = -i * 0.35; });
  return st;
}

/** What a nut looks like right now: for the UI and sfx. */
export function nutLook(n: Nut): 'empty' | 'raw' | 'shiver' | 'popped' | 'smoking' | 'charred' {
  if (n.state !== 'roasting') return 'empty';
  const d = n.t - n.popAt;
  if (d < -SHIVER) return 'raw';
  if (d < 0) return 'shiver';
  if (d < GOOD) return 'popped';
  return d < GOOD + 2.5 ? 'smoking' : 'charred';
}

/** Advance. Returns indices that popped this step (for the pop sfx). */
export function stepChestnutRoast(st: ChestnutRoast, dt: number): number[] {
  const popped: number[] = [];
  if (st.done) return popped;
  st.t += dt;
  st.nuts.forEach((n, i) => {
    if (n.state === 'roasting') {
      const before = n.t - n.popAt; n.t += dt;
      if (before < 0 && n.t - n.popAt >= 0) popped.push(i);
    } else if (n.state === 'pulled' || n.state === 'empty') {
      n.refill += dt;
      if (st.refill && n.refill >= 0.9 && st.t < st.duration - 2) place(st, i);
    }
  });
  if (st.t >= st.duration) {
    st.done = true;
    // anything left on the brazier at the bell: burnt ones count as burnt, the rest are simply left for Berto
    for (const n of st.nuts) if (n.state === 'roasting' && n.t - n.popAt >= GOOD) st.counts.burnt += 1;
  }
  if (!st.refill && st.nuts.every((n) => n.state !== 'roasting')) st.done = true;
  return popped;
}

export function pullNut(st: ChestnutRoast, i: number): NutResult | null {
  const n = st.nuts[i];
  if (st.done || !n || n.state !== 'roasting') return null;
  const d = n.t - n.popAt;
  const res: NutResult = d < 0 ? 'raw' : d < PERFECT ? 'perfect' : d < GOOD ? 'good' : 'burnt';
  n.state = 'pulled'; n.result = res; n.refill = 0;
  st.counts[res] += 1;
  st.score += POINTS[res];
  return res;
}

export const REPLAY_DT = 1 / 30;

/**
 * Rebuild a round from its seed and the list of pulls (slot + seconds since the start). Used by the authority to
 * score a run and by the client to stay in step with it. Pulls must be in time order (out-of-order ones are applied
 * at the current time).
 */
export function replayChestnut(seed: number, pulls: readonly { i: number; t: number }[], until = Infinity, slots = SLOTS, duration = ROUND_SECONDS, refill = true): ChestnutRoast {
  const st = createChestnutRoast(seed, duration, slots, refill);
  let k = 0;
  const end = Math.min(until, duration + REPLAY_DT);
  while (st.t < end && !st.done) {
    while (k < pulls.length && pulls[k]!.t <= st.t + 1e-9) { pullNut(st, pulls[k]!.i); k++; }
    stepChestnutRoast(st, Math.min(REPLAY_DT, end - st.t));
  }
  while (k < pulls.length && !st.done) { pullNut(st, pulls[k]!.i); k++; }
  return st;
}

/** The children's scores this year (Pim always overdoes it; Juno is careful). */
export function childScores(seed: number): Record<string, number> {
  const r = prng(seed * 17 + 5);
  return { pim: 12 + Math.floor(r() * 8), juno: 22 + Math.floor(r() * 9) };
}
