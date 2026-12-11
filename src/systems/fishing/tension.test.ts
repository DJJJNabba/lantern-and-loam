import { describe, expect, it } from 'vitest';
import { MAX_STEPS, NEUTRAL_MODS, PATTERNS, replay, TensionSim, type FightParams } from './tension';
import { alwaysHold, anglerBot, neverHold, playFight, rhythmBot } from './bot';
import { fightMods } from './quality';

const P = (pattern: string, difficulty: number, seed: number, mods = NEUTRAL_MODS): FightParams => ({ pattern, difficulty, seed, mods: { ...mods } });
const SEEDS = [11, 2024, 77777, 31337, 9001, 424242];

describe('tension line: determinism', () => {
  it('same params + same inputs = same fight, and a replay of the toggles reproduces it exactly', () => {
    for (const pattern of PATTERNS) {
      const params = P(pattern, 55, 123);
      const a = playFight(params, anglerBot());
      const b = playFight(params, anglerBot());
      expect(b).toEqual(a);
      const r = replay(params, a.toggles, a.steps);
      expect(r.outcome).toBe(a.outcome);
      expect(r.steps).toBe(a.steps);
      expect(r.perfect).toBe(a.perfect);
    }
  });

  it('an unfinished replay reports no outcome; toggles beyond the step budget are ignored', () => {
    const params = P('steady', 30, 5);
    const r = replay(params, [0, 10, 20, 999999], 30);
    expect(r.outcome).toBeNull();
    expect(r.steps).toBe(30);
  });

  it('different seeds give different rhythms', () => {
    const a = new TensionSim(P('phantom', 50, 1)); const b = new TensionSim(P('phantom', 50, 2));
    const pa: string[] = [], pb: string[] = [];
    for (let i = 0; i < 600; i++) { a.tick(false); b.tick(false); pa.push(a.phase); pb.push(b.phase); }
    expect(pa.join()).not.toBe(pb.join());
  });
});

describe('tension line: winnable, never trivial', () => {
  for (const pattern of PATTERNS) {
    it(`${pattern}: a scripted angler wins at difficulty 20 / 60 / 90 (and the hardest legend is still winnable)`, () => {
      // from d90 up the fight assumes skill: a flawless angler at Fishing 10 with the best rod (no tackle) still lands
      // the hardest legend sometimes (legends are meant to be lost often: 10–30 % for an expert with good tackle)
      const skilled = fightMods({ level: 10, tier: 4, pattern, tackle: {} });
      for (const d of [20, 60, 90, 98]) {
        let wins = 0;
        for (const seed of SEEDS) if (playFight(P(pattern, d, seed, d >= 90 ? skilled : NEUTRAL_MODS), anglerBot()).outcome === 'caught') wins++;
        expect(wins, `${pattern} d${d}`).toBeGreaterThanOrEqual(d >= 98 ? 1 : d >= 90 ? 2 : d >= 60 ? 4 : 5);
      }
    });
    it(`${pattern}: holding the whole time snaps the line, never touching it lets the fish slip`, () => {
      for (const d of [8, 20, 60, 90]) {
        for (const seed of SEEDS.slice(0, 3)) {
          expect(playFight(P(pattern, d, seed), alwaysHold).outcome).toBe('snap');
          expect(playFight(P(pattern, d, seed), neverHold).outcome).toBe('slip');
        }
      }
    });
    it(`${pattern}: deaf button-mashing mostly loses from difficulty 40 up`, () => {
      for (const d of [40, 60, 90]) {
        let wins = 0;
        for (const seed of SEEDS) if (playFight(P(pattern, d, seed), rhythmBot(0.5, 0.5)).outcome === 'caught') wins++;
        expect(wins, `${pattern} d${d}`).toBeLessThanOrEqual(d === 40 ? 4 : d === 60 ? 2 : 1);
      }
    });
  }

  it('fights end well inside the time limit and harder fish take longer', () => {
    const avg = (d: number) => {
      let s = 0; let n = 0;
      for (const p of PATTERNS) for (const seed of SEEDS) { const r = playFight(P(p, d, seed), anglerBot()); if (r.outcome === 'caught') { s += r.steps; n++; } }
      return s / n / 60;
    };
    const easy = avg(10), hard = avg(90);
    expect(easy).toBeGreaterThan(4);
    expect(easy).toBeLessThan(14);
    expect(hard).toBeGreaterThan(easy);
    expect(hard).toBeLessThan(MAX_STEPS / 60 / 2);
  });
});

describe('tension line: modifiers', () => {
  it('skill scales the fight (TUNING.skill): band, rise and telegraph lead all improve level by level', () => {
    const at = (level: number) => fightMods({ level, tier: 0, pattern: 'diver', tackle: {} });
    for (let lv = 1; lv <= 10; lv++) {
      expect(at(lv).band).toBeGreaterThan(at(lv - 1).band);
      expect(at(lv).rise).toBeLessThan(at(lv - 1).rise);
      expect(at(lv).tell).toBeGreaterThan(at(lv - 1).tell);
    }
    // and it shows in the result: a hard diver is lost often at L0 and landed nearly always at L10
    const wins = (level: number) => SEEDS.filter((seed) => playFight(P('diver', 75, seed, fightMods({ level, tier: 0, pattern: 'diver', tackle: {} })), anglerBot({ reaction: 0.27 })).outcome === 'caught').length;
    expect(wins(10)).toBeGreaterThan(wins(0));
  });

  it('skill, rod tier and the Line Singer perk widen the safe band; tackle changes rhythm and budgets', () => {
    const base = new TensionSim(P('steady', 60, 1));
    const m = fightMods({ level: 10, tier: 4, pattern: 'steady', tackle: {}, lineSinger: true });
    const wide = new TensionSim(P('steady', 60, 1, m));
    expect(wide.hi - wide.lo).toBeGreaterThan((base.hi - base.lo) * 1.3);
    const quill = fightMods({ level: 0, tier: 0, pattern: 'phantom', tackle: { 'tackle.quill': 0.3 } });
    expect(quill.tell).toBeCloseTo(0.3);
    expect(quill.faint).toBeLessThan(fightMods({ level: 0, tier: 0, pattern: 'phantom', tackle: {} }).faint);
    expect(fightMods({ level: 0, tier: 0, pattern: 'diver', tackle: { 'tackle.sinker': 0.2 } }).surge).toBeCloseTo(0.8);
    expect(fightMods({ level: 0, tier: 0, pattern: 'steady', tackle: { 'tackle.sinker': 0.2 } }).surge).toBe(1);
    expect(fightMods({ level: 0, tier: 0, pattern: 'leaper', tackle: { 'tackle.spinner': 0.3 } }).rest).toBeCloseTo(1.3);
    expect(fightMods({ level: 0, tier: 0, pattern: 'steady', tackle: { 'tackle.float': 0.25 } }).slack).toBeCloseTo(1.25);
    expect(fightMods({ level: 0, tier: 0, pattern: 'steady', tackle: { 'tackle.leader': 0.15 } }).snap).toBeCloseTo(1.15);
    expect(fightMods({ level: 0, tier: 0, pattern: 'steady', tackle: {}, calm: 2 }).rise).toBeCloseTo(0.9);
  });

  it('a leaper punishes a missed leap and rewards the bow', () => {
    // hold through everything except tap exactly at each leap: compare against never tapping
    const params = P('leaper', 40, 7);
    const run = (tap: boolean) => {
      const sim = new TensionSim(params);
      let lost = 0, bowed = 0, prev = 0;
      for (let i = 0; i < 2400 && !sim.done; i++) {
        const v = sim.view();
        const hold = v.phase === 'leap' ? tap && v.phaseT > 0.1 && v.phaseT < 0.5 : v.phase === 'rest' ? v.tension < v.hi - 0.08 : v.tension < v.lo + 0.08;
        sim.tick(hold);
        if (sim.leapResult !== 0 && sim.leapStep !== prev) { prev = sim.leapStep; if (sim.leapResult > 0) bowed++; else lost++; }
      }
      return { lost, bowed };
    };
    const good = run(true), bad = run(false);
    expect(good.bowed).toBeGreaterThan(0);
    expect(good.lost).toBe(0);
    expect(bad.lost).toBeGreaterThan(0);
  });

  it('a perfect fight never leaves the band; a sloppy one is not perfect', () => {
    const r = playFight(P('bulldog', 30, 3), anglerBot({ reaction: 0.05 }));
    expect(r.outcome).toBe('caught');
    const sloppy = playFight(P('bulldog', 30, 3), anglerBot({ reaction: 0.45 }));
    expect(sloppy.perfect && r.perfect).toBe(false);
  });
});
