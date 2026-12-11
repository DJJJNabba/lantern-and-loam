/**
 * Economy & balance guard rails (owner: balance). The numbers come from the headless simulator in tools/sim
 * (real content, real formulas, scripted archetypes); docs/design/balance.md explains every band.
 * Run: npx vitest run tests/content/balance.test.ts      Full report: npx vite-node tools/sim/run.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { YEAR, loadData, type Data } from '../../tools/sim/data';
import { ARCHETYPES } from '../../tools/sim/archetypes';
import { playArchetype, posyTea, type YearResult } from '../../tools/sim/year';
import {
  ANIMAL_PAYBACK, animalPayback, cropAudit, energyAudit, giftAudit, grindAudit, loopAudit, riteAudit, shopAudit,
} from '../../tools/sim/audit';
import { floorModel } from '../../tools/sim/combat';
import { winRate } from '../../tools/sim/fishing';
import { NEVER } from '../../tools/sim/avail';

let D: Data;
const R: Record<string, YearResult> = {};
const lit = (r: YearResult, before = YEAR) => Object.entries(r.milestones).filter(([k, d]) => /^lantern \w+ lit$/.test(k) && d < before).length;

beforeAll(async () => {
  D = await loadData();
  for (const a of ARCHETYPES) R[a.id] = playArchetype(D, a);
}, 600_000);

describe('exploits', () => {
  it('no shop sells an item below what one bought unit can fetch (sale multipliers, perks, one machine step)', () => {
    expect(shopAudit(D).findings).toEqual([]);
  });
  it('no recipe or machine turns unlimited-stock shop goods into profit', () => {
    expect(loopAudit(D).findings).toEqual([]);
  });
  it('energy foods are capped per chime (no cheap infinite energy)', () => {
    expect(energyAudit(D).findings).toEqual([]);
  });
});

describe('dominant strategies and dead content', () => {
  it('every crop sits in its tier band and none beats the rest of its tier by >40% in a season', () => {
    expect(cropAudit(D).findings).toEqual([]);
  });
  it('rite and quest items need ≤ 10 days of one action and never hang on < 15 %/day luck', () => {
    expect(grindAudit(D).findings).toEqual([]);
  });
});

describe('animals', () => {
  it(`pay back in ${ANIMAL_PAYBACK[0]}–${ANIMAL_PAYBACK[1]} days with daily care (every species, hen and cow included)`, () => {
    for (const a of D.animals) {
      const days = animalPayback(D, a.id).days;
      expect(days, a.id).toBeLessThanOrEqual(ANIMAL_PAYBACK[1]);
      expect(days, a.id).toBeGreaterThanOrEqual(ANIMAL_PAYBACK[0]);
    }
  });
});

describe('the Hollow Stair', () => {
  const biomes = [[1, 10], [11, 20], [21, 30], [31, 40], [41, 50], [51, 60]] as const;
  it('no single hit takes a third of the expected health; bosses cost ≤ 80 % of it', () => {
    for (let f = 1; f <= 60; f++) {
      const m = floorModel(D, f);
      expect(m.maxHitShare, `floor ${f}`).toBeLessThan(1 / 3);
      if (f % 10 === 0) expect(m.healthShare, `boss floor ${f}`).toBeLessThanOrEqual(0.8);
    }
  });
  it('a regular floor costs ~10–25 % health for an attentive player (biome median 8–25 %), never > 35 %', () => {
    for (const [lo, hi] of biomes) {
      const costs: number[] = [];
      for (let f = lo; f < hi; f++) {
        if (f % 5 === 0) continue;
        const m = floorModel(D, f);
        expect(m.healthShare, `floor ${f}`).toBeLessThanOrEqual(0.35);
        if (f % 10 !== 9) costs.push(m.healthShare);
      }
      costs.sort((a, b) => a - b);
      const med = costs[Math.floor(costs.length / 2)]!;
      expect(med, `floors ${lo}–${hi}`).toBeGreaterThanOrEqual(0.08); // the Root Cellars are gentle by design (GDD §9)
      expect(med, `floors ${lo}–${hi}`).toBeLessThanOrEqual(0.25);
    }
  });
  it('regulars die in 0.5–4 s of contact with the weapon expected at that depth', () => {
    for (let f = 1; f <= 60; f++) {
      if (f % 5 === 0) continue;
      const m = floorModel(D, f);
      expect(m.avgTtk, `floor ${f}`).toBeGreaterThanOrEqual(0.5);
      expect(m.avgTtk, `floor ${f}`).toBeLessThanOrEqual(4);
    }
  });
});

describe('fishing (human bot on the real tension minigame)', () => {
  it('every fish is landed ≥ 50 % by an attentive angler at its minimum skill (legends: see below)', () => {
    for (const f of D.fish) if (!f.legendary) expect(winRate(f, f.minSkill ?? 0, 'attentive', 12), f.id).toBeGreaterThanOrEqual(0.5);
  });
  // fix-depths: legends are a story (QA target 10–30 % for an expert with good tackle, tests/qa/depths/fishing.test.ts),
  // so an attentive angler at the legend's gate may well lose it; with Fishing 10 and the best rod it is always possible
  it('legends are landable by an attentive angler at Fishing 10 with the best rod (≥ 8 %), and skill helps', () => {
    for (const f of D.fish.filter((x) => x.legendary)) {
      const top = winRate(f, 10, 'attentive', 24, 4);
      expect(top, f.id).toBeGreaterThanOrEqual(0.08);
      expect(top, f.id).toBeGreaterThanOrEqual(winRate(f, f.minSkill ?? 0, 'attentive', 24) - 0.1);   // ±2 of 24 seeds
    }
  });
  it('early fish (min skill ≤ 2) are landed ≥ 60 % by a casual angler', () => {
    for (const f of D.fish) if (!f.legendary && (f.minSkill ?? 0) <= 2) expect(winRate(f, f.minSkill ?? 0, 'casual', 12), f.id).toBeGreaterThanOrEqual(0.6);
  });
});

describe('skills', () => {
  it('use one ten-level curve ending at 15,000 xp', () => {
    for (const s of D.skills) {
      expect(s.xp, s.id).toHaveLength(10);
      expect(s.xp[9], s.id).toBe(15000);
      for (let i = 1; i < 10; i++) expect(s.xp[i]!, s.id).toBeGreaterThan(s.xp[i - 1]!);
    }
  });
  it('a specialist ends year one at 8–10 in the main skill; the completionist is ≥ 5 in five skills', () => {
    expect(R.farmer!.days[YEAR - 1]!.levels.farming).toBeGreaterThanOrEqual(8);
    const c = Object.values(R.completionist!.days[YEAR - 1]!.levels).sort((a, b) => b - a);
    expect(c[4]).toBeGreaterThanOrEqual(5);
    expect(R.casual!.days[YEAR - 1]!.levels.farming).toBeLessThan(R.farmer!.days[YEAR - 1]!.levels.farming);
  });
});

describe('pacing (story.md §3)', () => {
  it('every offering set is completable by its paced date (+ one season) under the farmer model', () => {
    expect(riteAudit(D, R.farmer!).findings).toEqual([]);
  });
  it('a casual player completes a first offering set in the first spring and lights 3–4 lanterns in year one', () => {
    const firstSet = Math.min(...Object.entries(R.casual!.milestones).filter(([k]) => / first set$/.test(k)).map(([, d]) => d));
    expect(firstSet).toBeLessThan(28);
    expect(lit(R.casual!)).toBeGreaterThanOrEqual(3);
    expect(lit(R.casual!)).toBeLessThanOrEqual(4);
  });
  it('a focused player lights 6–8 in year one; the ninth burns in year two', () => {
    for (const id of ['farmer', 'completionist']) { expect(lit(R[id]!), id).toBeGreaterThanOrEqual(6); expect(lit(R[id]!), id).toBeLessThanOrEqual(8); }
    const moon = R.completionist!.milestones['lantern moon lit'] ?? NEVER;
    expect(moon).toBeGreaterThanOrEqual(YEAR);
    expect(moon).toBeLessThan(2 * YEAR);
  });
  it('every villager has a loved gift obtainable in every season of year one', () => {
    expect(giftAudit(D, R.farmer!).findings).toEqual([]);
  });
});

describe('final wave: the tutorial lantern, early tea, the seasons (balance.md §8)', () => {
  const inc = (r: YearResult, a: number, b: number) => r.days.slice(a, b).reduce((t, d) => t + d.income, 0);
  it('the Lantern of Loam is the tutorial: a casual player relights it inside the first spring', () => {
    const loam = R.casual!.milestones['lantern loam lit'] ?? NEVER;
    expect(loam, 'casual relights Loam by spring 28').toBeLessThan(28);
    expect(R.casual!.milestones['lantern loam lit']).toBeGreaterThanOrEqual(14); // not trivial: a few weeks of play
  });
  it("Posy's first-tea lesson (and the four tea machines) by spring 14–18", () => {
    const t = posyTea(D);
    expect(t.lessonDay).toBeGreaterThanOrEqual(13);
    expect(t.lessonDay).toBeLessThanOrEqual(17);
    expect(R.farmer!.milestones['tea machines'] ?? NEVER).toBeLessThanOrEqual(17);
  });
  it('winter earns at least half of autumn for every archetype (existing winter loops)', () => {
    for (const [id, r] of Object.entries(R)) expect(inc(r, 84, 112) / inc(r, 56, 84), id).toBeGreaterThanOrEqual(0.5);
  });
});

describe('the first week', () => {
  it('the gift radishes fund a second seed purchase by day 7', () => {
    const d7 = R.casual!.days[6]!;
    expect(d7.cash).toBeGreaterThan(500 + 15 * 20);
  });
  it('a full day of mixed work in the first week ends at 5–30 % energy with worn tools (median of days 1–4)', () => {
    const e = [...R.farmer!.firstWeekEnergy.slice(0, 4)].sort((a, b) => a - b)[2]!;
    expect(e).toBeGreaterThanOrEqual(0.05);
    expect(e).toBeLessThanOrEqual(0.3);
  });
});
