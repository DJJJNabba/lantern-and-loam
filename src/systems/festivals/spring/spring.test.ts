/** Spring festival rules: deterministic scoring for First Flush and Mistblossom Viewing. */
import { describe, expect, it } from 'vitest';
import {
  CULTIVARS, CUPS, PICK_SECONDS, applyPick, consistent, cups, noseRound, sprigs, tasteScore, type Judgement, type PickRun,
} from './first_flush/logic';
import { PETAL_SECONDS, applyCatch, nearest, petalAt, petals, picnicGuests, type PetalRun } from './mistblossom_viewing/logic';

const pickRun = (seed: number, target?: number): PickRun => ({ seed, picked: [], score: 0, flags: 0, misses: 0, bud: false, streak: 0, best: 0, ...(target ? { target } : {}) });

describe('first flush: flag picking', () => {
  it('builds the same round from the same seed, different from another seed', () => {
    expect(sprigs(42)).toEqual(sprigs(42));
    expect(sprigs(42)).not.toEqual(sprigs(43));
    for (const s of sprigs(7)) expect(s.t1).toBeLessThanOrEqual(PICK_SECONDS);
  });

  it('scores flags +1, pairs and coarse -1, the first bud +3 and later buds 0', () => {
    const all = sprigs(1234);
    const run = pickRun(1234);
    const byKind = (k: string) => all.filter((s) => s.kind === k);
    const flag = byKind('flag')[0]!, pair = byKind('pair')[0]!, coarse = byKind('coarse')[0]!;
    const [bud1, bud2] = byKind('bud');
    expect(applyPick(run, all, flag.i, flag.t0 + 0.1)).toBe(1);
    expect(applyPick(run, all, pair.i, pair.t0 + 0.1)).toBe(-1);
    expect(applyPick(run, all, coarse.i, coarse.t0 + 0.1)).toBe(-1);
    expect(applyPick(run, all, bud1!.i, bud1!.t0)).toBe(3);
    if (bud2) expect(applyPick(run, all, bud2.i, bud2.t0)).toBe(0);
    expect(run.score).toBe(1 - 1 - 1 + 3);
    // Twice, or outside the ripe window: refused.
    expect(applyPick(run, all, flag.i, flag.t0 + 0.2)).toBeNull();
    const late = byKind('flag')[1]!;
    expect(applyPick(run, all, late.i, late.t1 + 1)).toBeNull();
  });

  it('a perfect picker can beat Wren (41-48), a careless one cannot', () => {
    for (const seed of [1, 2, 3, 99, 2024]) {
      const all = sprigs(seed);
      const perfect = pickRun(seed);
      for (const s of all) if (s.kind === 'flag' || s.kind === 'bud') applyPick(perfect, all, s.i, s.t0 + 0.2);
      expect(perfect.score).toBeGreaterThanOrEqual(48);
      const greedy = pickRun(seed);
      for (const s of all) applyPick(greedy, all, s.i, s.t0 + 0.2);
      expect(greedy.score).toBeLessThan(perfect.score - 10);
    }
  });

  it('children\'s race: three flags; a wrong pick costs two seconds', () => {
    const all = sprigs(5, 25);
    const run = pickRun(5, 3);
    const wrong = all.find((s) => s.kind === 'pair')!;
    applyPick(run, all, wrong.i, wrong.t0);
    const flags = all.filter((s) => s.kind === 'flag').slice(0, 3);
    for (const s of flags) applyPick(run, all, s.i, s.t0 + 0.1);
    expect(run.done).toBe(true);
    expect(run.time).toBeCloseTo(flags[2]!.t0 + 0.1 + 2, 1);
  });
});

describe('first flush: blind tasting', () => {
  it('any two of Leaf, Liquor and Nose name exactly one cultivar; one alone names two', () => {
    const js: Judgement[] = ['leaf', 'liquor', 'nose'];
    for (const c of CULTIVARS) {
      for (const a of js) {
        expect(consistent([a], c)).toHaveLength(2);
        for (const b of js) if (a !== b) expect(consistent([a, b], c)).toEqual([c]);
      }
    }
  });

  it('nine deterministic cups; hard cups give one remark and Posy shouts; perfect answers score 18', () => {
    const cs = cups(77);
    expect(cs).toEqual(cups(77));
    expect(cs).toHaveLength(CUPS);
    for (const [k, cup] of cs.entries()) {
      if (k >= 6) { expect(cup.said).toHaveLength(1); expect(consistent(cup.said, cup.cultivar)).toContain(cup.posy); }
      else expect(consistent(cup.said, cup.cultivar)).toEqual([cup.cultivar]);
    }
    const perfect = { seed: 77, tc: 0, answers: cs.map((c) => ({ c: c.cultivar, g: c.grade })) };
    expect(tasteScore(perfect)).toBe(18);
    const halves = { seed: 77, tc: 0, answers: cs.map((c) => ({ c: c.cultivar, g: (c.grade + 1) % 4 })) };
    expect(tasteScore(halves)).toBe(9);
  });

  it('Teacraft 3+ greys out a wrong cultivar, never the right one', () => {
    for (const cup of cups(5, 3)) { expect(cup.grey).toBeDefined(); expect(cup.grey).not.toBe(cup.cultivar); }
    for (const cup of cups(5, 0)) expect(cup.grey).toBeUndefined();
  });

  it('nose guess: three options, the answer among them', () => {
    const r = noseRound(11);
    expect(r.options).toHaveLength(3);
    expect(r.options).toContain(r.answer);
    expect(noseRound(11)).toEqual(r);
  });
});

describe('mistblossom: petal catch', () => {
  it('petals fall on seeded paths and land within the round', () => {
    const ps = petals(3);
    expect(ps).toEqual(petals(3));
    for (const p of ps) { expect(petalAt(p, p.t0 - 1)).toBeNull(); expect(petalAt(p, p.t0 + p.fall + 0.01)!.y).toBeGreaterThanOrEqual(1); }
    expect(ps.at(-1)!.t0).toBeLessThan(PETAL_SECONDS);
  });

  it('a tap on a petal in the air catches it once; double petals count two; landed petals cannot be caught', () => {
    const ps = petals(9);
    const run: PetalRun = { seed: 9, caught: [], score: 0 };
    const p = ps.find((x) => !x.double)!;
    const t = p.t0 + p.fall * 0.5;
    const q = petalAt(p, t)!;
    expect(nearest(ps, [], t, q.x, q.y)?.i).toBeDefined();
    expect(applyCatch(run, ps, p.i, t, q.x, q.y)).toBe(1);
    expect(applyCatch(run, ps, p.i, t, q.x, q.y)).toBeNull();
    const d = ps.find((x) => x.double);
    if (d) { const td = d.t0 + d.fall * 0.3; const qd = petalAt(d, td)!; expect(applyCatch(run, ps, d.i, td, qd.x, qd.y)).toBe(2); }
    const l = ps[ps.length - 2]!;
    const tl = l.t0 + l.fall + 1;
    expect(applyCatch(run, ps, l.i, tl, 0.5, 1)).toBeNull();
    // A tap far from the petal misses.
    const m = ps.find((x) => !run.caught.includes(x.i) && !x.double)!;
    const tm = m.t0 + m.fall * 0.5, qm = petalAt(m, tm)!;
    expect(applyCatch(run, ps, m.i, tm, qm.x > 0.5 ? 0.05 : 0.95, qm.y)).toBeNull();
  });

  it('nine catches are possible in every round (enough petals)', () => {
    for (const seed of [1, 2, 3]) expect(petals(seed).length).toBeGreaterThan(30);
  });
});

describe('mistblossom: picnic', () => {
  it('the dish decides who sits with you; better dishes draw more company', () => {
    expect(picnicGuests(['tea', 'drink'], 300, 'tea').map((g) => g.npc)).toEqual(['ysolde', 'wren', 'posy']);
    expect(picnicGuests(['sweet'], 60, 'cooked').map((g) => g.npc)).toEqual(['pim']);
    expect(picnicGuests(['fish_dish', 'savory'], 150, 'cooked').map((g) => g.npc)).toEqual(['kesh', 'thessaly']);
    expect(picnicGuests([], 10, 'cooked')[0]!.npc).toBe('maribel');
  });
});
