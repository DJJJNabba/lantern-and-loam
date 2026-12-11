/**
 * First Flush rules (pure, deterministic from a seed). Shared by the authority (scoring) and the client minigames.
 *
 * Flag picking: shoots grow on the potted bushes and are ripe for a moment each. A FLAG (a bud and one leaf) +1, a
 * PAIR (bud and two leaves: "three is greed") -1, a COARSE old leaf -1, a BUD 0 — except the first bud you pick goes
 * on Pekoe's saucer: +3. Missing a shoot costs nothing.
 *
 * Blind tasting: nine cups. Ysolde remarks on the four judgements in order — Leaf, Liquor, Nose, Return. Any two of
 * Leaf/Liquor/Nose name the cultivar exactly (each remark fits two cultivars, the pairs cross once); Return names the
 * grade. One point per correct half: 18 max.
 */

import { rand } from '../../core/rand';
export { rand };

// ================================================================ picking
export type Shoot = 'flag' | 'pair' | 'bud' | 'coarse';
export interface Sprig { i: number; slot: number; kind: Shoot; t0: number; t1: number }

export const PICK_SECONDS = 45;
export const BUSHES = 5;
export const SLOTS_PER_BUSH = 3;
export const SLOTS = BUSHES * SLOTS_PER_BUSH;
/** Grace on either side of a sprig's ripe window (latency, finger travel). */
export const PICK_GRACE = 0.25;

/** The whole round's sprigs, in spawn order. Same seed → same round on every client. */
export function sprigs(seed: number, seconds = PICK_SECONDS): Sprig[] {
  const r = rand(seed);
  const out: Sprig[] = [];
  const freeAt = new Array<number>(SLOTS).fill(0);
  let t = 0.4, i = 0;
  while (t < seconds - 0.6) {
    // Spawn pace rises a little through the round.
    const pace = 0.36 - 0.1 * (t / seconds);
    const choices = freeAt.map((f, s) => (f <= t ? s : -1)).filter((s) => s >= 0);
    if (choices.length) {
      const slot = choices[Math.floor(r() * choices.length)]!;
      const x = r();
      const kind: Shoot = x < 0.58 ? 'flag' : x < 0.8 ? 'pair' : x < 0.92 ? 'coarse' : 'bud';
      const life = 1.5 + r() * 0.9 - 0.35 * (t / seconds);
      out.push({ i: i++, slot, kind, t0: t, t1: Math.min(seconds, t + life) });
      freeAt[slot] = t + life + 0.25;
    }
    t += pace * (0.6 + r() * 0.8);
  }
  return out;
}

export function shootPoints(kind: Shoot, firstBud: boolean): number {
  return kind === 'flag' ? 1 : kind === 'pair' || kind === 'coarse' ? -1 : firstBud ? 3 : 0;
}

export interface PickRun { seed: number; picked: number[]; score: number; flags: number; misses: number; bud: boolean; streak: number; best: number; target?: number; done?: boolean; time?: number; penalty?: number }

/** Apply a pick (authority + client prediction). Returns the points or null if invalid. */
export function applyPick(run: PickRun, all: readonly Sprig[], i: number, t: number): number | null {
  const s = all[i];
  if (!s || run.picked.includes(i)) return null;
  if (t < s.t0 - PICK_GRACE || t > s.t1 + PICK_GRACE) return null;
  const first = s.kind === 'bud' && !run.bud;
  const pts = shootPoints(s.kind, first);
  run.picked.push(i);
  run.score += pts;
  if (s.kind === 'flag') { run.flags++; run.streak++; run.best = Math.max(run.best, run.streak); } else run.streak = 0;
  if (s.kind === 'pair' || s.kind === 'coarse') run.misses++;
  if (first) run.bud = true;
  // Children's race: first to `target` flags; every wrong pick costs 2 s.
  if (run.target) {
    if (s.kind !== 'flag' && s.kind !== 'bud') run.penalty = (run.penalty ?? 0) + 2;
    if (run.flags >= run.target && !run.done) { run.done = true; run.time = Math.round((t + (run.penalty ?? 0)) * 10) / 10; }
  }
  return pts;
}

/** Wren and Anselm's picking scores for the board (story: Wren 41–48, Anselm 30). */
export function pickRivals(r: () => number): { npc: string; score: number }[] {
  return [
    { npc: 'wren', score: 41 + Math.floor(r() * 8) },
    { npc: 'anselm', score: 28 + Math.floor(r() * 5) },
    { npc: 'tobin', score: 22 + Math.floor(r() * 9) },
    { npc: 'pim', score: 9 + Math.floor(r() * 12) },
  ];
}

// ================================================================ tasting
export const CULTIVARS = ['kettlewick', 'broadleaf', 'red_terrace', 'cloud_needle', 'silvertip', 'shade_jade'] as const;
export type Cultivar = (typeof CULTIVARS)[number];
export const CULTIVAR_NAMES: Record<Cultivar, string> = {
  kettlewick: 'Kettlewick Common', broadleaf: 'Broadleaf', red_terrace: 'Red Terrace',
  cloud_needle: 'Cloud Needle', silvertip: 'Silvertip', shade_jade: 'Shade Jade',
};
export const GRADES = ['Kitchen', 'Guest', 'Festival', 'Lantern'] as const;
export type Judgement = 'leaf' | 'liquor' | 'nose';

/** Each judgement splits the six cultivars into three pairs; any two judgements cross in exactly one cultivar. */
export const TRAITS: Record<Judgement, { text: string; tag: string; fits: [Cultivar, Cultivar] }[]> = {
  leaf: [
    { tag: 'needles', text: 'Long needles. Wiry. They would thread a loom.', fits: ['cloud_needle', 'silvertip'] },
    { tag: 'broad', text: 'Broad and leathery. A leaf with opinions.', fits: ['broadleaf', 'red_terrace'] },
    { tag: 'curled', text: 'Small, curled tight as a sleeping fist.', fits: ['kettlewick', 'shade_jade'] },
  ],
  liquor: [
    { tag: 'pale gold', text: 'Pale gold in the white cup. Barely there.', fits: ['silvertip', 'kettlewick'] },
    { tag: 'copper', text: 'Copper. A sunset somebody left in a bowl.', fits: ['cloud_needle', 'red_terrace'] },
    { tag: 'jade', text: 'Deep jade. One could lose a ring in it.', fits: ['broadleaf', 'shade_jade'] },
  ],
  nose: [
    { tag: 'chestnut', text: 'On the lid: toasted chestnut.', fits: ['cloud_needle', 'broadleaf'] },
    { tag: 'hay & greens', text: 'On the lid: hay, and greens just steamed.', fits: ['silvertip', 'shade_jade'] },
    { tag: 'malt', text: 'On the lid: malt. Bread crust.', fits: ['red_terrace', 'kettlewick'] },
  ],
};
export const RETURN_TEXT: readonly string[] = [
  'It does not come back. Honest tea.',
  'It comes back briefly. A polite visitor.',
  'It comes back warm and stays to talk.',
  'It comes back up the throat a full minute later. ...Hm.',
];

export function traitOf(c: Cultivar, j: Judgement): { text: string; tag: string } {
  return TRAITS[j].find((t) => t.fits.includes(c))!;
}
/** Cultivars consistent with the given judgements. */
export function consistent(js: readonly Judgement[], c: Cultivar): Cultivar[] {
  return CULTIVARS.filter((x) => js.every((j) => traitOf(x, j).tag === traitOf(c, j).tag));
}

export interface Cup {
  cultivar: Cultivar;
  grade: number;
  /** Judgements Ysolde remarks on (two, or one on the hard cups where Posy shouts). */
  said: Judgement[];
  /** Posy's heckle on a hard cup (right two times in three). */
  posy?: Cultivar;
  /** Greyed wrong answer for Teacraft 3+. */
  grey?: Cultivar;
}

export const CUPS = 9;

export function cups(seed: number, teacraft = 0): Cup[] {
  const r = rand(seed ^ 0x51ed);
  const out: Cup[] = [];
  const js: Judgement[] = ['leaf', 'liquor', 'nose'];
  for (let k = 0; k < CUPS; k++) {
    const cultivar = CULTIVARS[Math.floor(r() * CULTIVARS.length)]!;
    const grade = Math.min(3, Math.floor(r() * r() * 4.4));
    const hard = k >= 6;
    const a = js[Math.floor(r() * 3)]!;
    const rest = js.filter((j) => j !== a);
    const said: Judgement[] = hard ? [a] : [a, rest[Math.floor(r() * 2)]!];
    const cup: Cup = { cultivar, grade, said };
    if (hard) {
      const fits = consistent(said, cultivar);
      const wrong = fits.find((c) => c !== cultivar)!;
      cup.posy = r() < 0.67 ? cultivar : wrong;
    }
    if (teacraft >= 3) {
      const ruled = CULTIVARS.filter((c) => c !== cultivar && consistent(said, cultivar).includes(c));
      const pool = ruled.length ? ruled : CULTIVARS.filter((c) => c !== cultivar);
      cup.grey = pool[Math.floor(r() * pool.length)]!;
    }
    out.push(cup);
  }
  return out;
}

export interface TasteRun { seed: number; tc: number; answers: { c: Cultivar; g: number }[] }

export function tasteScore(run: { seed: number; tc: number; answers: readonly { c: string; g: number }[] }): number {
  const cs = cups(run.seed, run.tc);
  let s = 0;
  run.answers.forEach((a, k) => {
    const cup = cs[k];
    if (!cup) return;
    if (a.c === cup.cultivar) s++;
    if (a.g === cup.grade) s++;
  });
  return s;
}

export function tasteRivals(r: () => number): { npc: string; score: number }[] {
  return [
    { npc: 'wren', score: 13 + Math.floor(r() * 3) },
    { npc: 'posy', score: 12 + Math.floor(r() * 4) },
    { npc: 'dorian', score: 2 + Math.floor(r() * 4) },
  ];
}

// ================================================================ nose guess
export const NOSE_TEAS = [
  { id: 'green_tea', name: 'Green Tea', smell: 'spring grass and chestnuts' },
  { id: 'black_tea', name: 'Black Tea', smell: 'malt, like fresh bread' },
  { id: 'oolong_tea', name: 'Oolong Tea', smell: 'orchids and toasted honey' },
  { id: 'white_tea', name: 'White Tea', smell: 'melon and hay, very faint' },
] as const;

export function noseRound(seed: number): { answer: number; options: number[] } {
  const r = rand(seed ^ 0xbeef);
  const answer = Math.floor(r() * NOSE_TEAS.length);
  const opts = [answer];
  while (opts.length < 3) { const x = Math.floor(r() * NOSE_TEAS.length); if (!opts.includes(x)) opts.push(x); }
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [opts[i], opts[j]] = [opts[j]!, opts[i]!]; }
  return { answer, options: opts };
}
