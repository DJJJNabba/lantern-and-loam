import { describe, expect, it } from 'vitest';
import annual from '@/content/crops/annual';
import perennial from '@/content/crops/perennial';
import type { CropDef } from '@/core/schema/farm';
import {
  cropFrame, daysToRipe, frameLayout, growNight, isRipe, ripeAt, rollQuality, rollYield, seasonChange, graceNight,
  stageIndex, sumStages, type CropState, type GrowEnv,
} from './growth';

const ALL: CropDef[] = [...annual, ...perennial];
const def = (id: string): CropDef => { const d = ALL.find((c) => c.id === id); if (!d) throw new Error(id); return d; };

function rng(seed = 1): () => number {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; };
}
const env = (o: Partial<GrowEnv> = {}): GrowEnv => ({
  season: 'spring', glasshouse: false, watered: true, flooded: true, lit: false, misty: false, speed: 0, rand: rng(), ...o,
});

/** Nights until ripe from planting under a constant environment (cap 200). */
function nightsToRipe(d: CropDef, e: Partial<GrowEnv> = {}, start?: Partial<CropState>): number {
  let s: CropState = { crop: d.id, days: 0, ...start };
  const E = env({ season: (d.seasons[0] ?? 'spring'), ...e });
  for (let n = 1; n <= 200; n++) {
    s = { ...s, ...growNight(d, s, E) };
    if (isRipe(d, s, E.season, E.glasshouse, E.speed)) return n;
  }
  return Infinity;
}

describe('growth timelines match the data', () => {
  it('single-harvest annuals ripen after the sum of their stages, watered every day', () => {
    for (const id of ['radish', 'cabbage', 'buckwheat', 'squash', 'carrot', 'turnip']) {
      const d = def(id);
      expect(nightsToRipe(d), id).toBe(sumStages(d));
    }
    expect(nightsToRipe(def('radish'))).toBe(4);
    expect(nightsToRipe(def('cabbage'))).toBe(12);
  });

  it('paddy crops need flooding, logs and bushes never need water', () => {
    expect(nightsToRipe(def('rice'), { watered: false, flooded: true })).toBe(12);
    expect(nightsToRipe(def('rice'), { watered: true, flooded: false })).toBe(Infinity);
    expect(nightsToRipe(def('cedar_cap'), { watered: false, flooded: false })).toBe(sumStages(def('cedar_cap')));
    expect(nightsToRipe(def('tea_kettlewick'), { watered: false, flooded: false })).toBe(28);
  });

  it('a dry day is a lost day', () => {
    const d = def('radish');
    let s: CropState = { crop: 'radish', days: 0 };
    s = { ...s, ...growNight(d, s, env({ watered: false })) };
    expect(s.days).toBe(0);
    expect(s.need).toBe(1);
    expect(s.wd ?? 0).toBe(0);
  });

  it('regrowers show the picked frame and ripen again after regrowDays', () => {
    const d = def('scallion');
    expect(nightsToRipe(d)).toBe(7);
    let s: CropState = { crop: d.id, days: 7, picked: true, regrow: d.regrowDays };
    const L = frameLayout(d);
    expect(cropFrame(d, s, L, 'spring', false)).toBe(L.picked);
    let n = 0;
    while (!isRipe(d, s, 'spring') && n < 20) { s = { ...s, ...growNight(d, s, env()) }; n++; }
    expect(n).toBe(d.regrowDays);
    expect(cropFrame(d, s, L, 'spring', false)).toBe(L.ripe);
  });

  it('speed tonics cut whole days (rounded down, min 1)', () => {
    const cab = def('cabbage');
    expect(ripeAt(cab, 0.1)).toBe(11);
    expect(ripeAt(cab, 0.25)).toBe(9);
    expect(nightsToRipe(cab, { speed: 0.25 })).toBe(9);
    expect(ripeAt(def('radish'), 0.1)).toBe(3); // min one day
    // frames still walk every stage on the shortened schedule
    const seen = new Set<number>();
    for (let d = 0; d <= 9; d++) seen.add(stageIndex(cab, d, 0.25));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('mist-loving crops grow faster on mist days, cloudmelon slower', () => {
    const cab = def('cabbage'); // mist 0.3 -> +1 day with p = 0.15
    const tries = 400;
    let fast = 0, slow = 0;
    for (let i = 0; i < tries; i++) fast += nightsToRipe(cab, { misty: true, rand: rng(i + 1) });
    expect(fast / tries).toBeLessThan(12);
    expect(fast / tries).toBeGreaterThan(9);
    const melon = def('cloudmelon');
    for (let i = 0; i < tries; i++) slow += nightsToRipe(melon, { misty: true, rand: rng(i + 7) });
    expect(slow / tries).toBeGreaterThan(sumStages(melon) * 1.2);
  });

  it('needs_light crops only grow on lit tiles (or in the glasshouse)', () => {
    const j = def('jasmine');
    expect(nightsToRipe(j, { lit: false })).toBe(Infinity);
    expect(nightsToRipe(j, { lit: true })).toBe(sumStages(j));
  });

  it('out-of-season annuals do not grow; the glasshouse grows anything', () => {
    expect(nightsToRipe(def('radish'), { season: 'summer' })).toBe(Infinity);
    expect(nightsToRipe(def('radish'), { season: 'winter', glasshouse: true })).toBe(4);
  });
});

describe('seasons, dormancy, frost', () => {
  it('annuals die when the next season is not theirs; multi-season crops survive', () => {
    expect(seasonChange(def('radish'), { crop: 'radish', days: 2 }, 'summer', { glasshouse: false, lit: false })).toEqual({ dead: true });
    expect(seasonChange(def('rice'), { crop: 'rice', days: 2 }, 'summer', { glasshouse: false, lit: false })).toEqual({});
    expect(seasonChange(def('radish'), { crop: 'radish', days: 2 }, 'summer', { glasshouse: true, lit: false })).toEqual({});
  });

  it('lantern light buys a week of grace, then frost takes it', () => {
    const d = def('radish');
    let s: CropState = { crop: 'radish', days: 1, ...seasonChange(d, { crop: 'radish', days: 1 }, 'summer', { glasshouse: false, lit: true }) };
    expect(s.grace).toBe(7);
    // still grows while the grace lasts
    s = { ...s, ...growNight(d, s, env({ season: 'summer' })) };
    expect(s.days).toBe(2);
    for (let i = 0; i < 7; i++) s = { ...s, ...graceNight(d, s, 'summer') };
    expect(s.dead).toBe(true);
  });

  it('bushes never die, mature in any season, rest (dormant) outside their flushes', () => {
    const t = def('tea_cloud_needle'); // spring only
    expect(seasonChange(t, { crop: t.id, days: 3 }, 'summer', { glasshouse: false, lit: false })).toEqual({});
    let s: CropState = { crop: t.id, days: 0 };
    for (let i = 0; i < 28; i++) s = { ...s, ...growNight(t, s, env({ season: 'winter', watered: false })) };
    expect(s.days).toBe(28);
    expect(isRipe(t, s, 'winter')).toBe(false);
    const L = frameLayout(t);
    expect(cropFrame(t, s, L, 'winter', false)).toBe(L.dormant);
    expect(isRipe(t, s, 'spring')).toBe(true);
    // picked bushes do not regrow off-season
    const picked: CropState = { ...s, picked: true, regrow: 4 };
    expect(growNight(t, picked, env({ season: 'summer' }))).toEqual({});
  });
});

describe('harvest rolls', () => {
  it('quality distribution follows economy.md §10', () => {
    const N = 20000;
    const count = (q: Parameters<typeof rollQuality>[0]) => {
      const r = rng(42), out = [0, 0, 0, 0];
      for (let i = 0; i < N; i++) out[rollQuality(q, r)]++;
      return out.map((c) => c / N);
    };
    const base = { level: 0, fert: 0, mist: 0, pest: 0, cared: false };
    expect(count(base)).toEqual([1, 0, 0, 0]);
    const l10 = count({ ...base, level: 10 });
    expect(l10[1]).toBeGreaterThan(0.27); expect(l10[1]).toBeLessThan(0.33);
    expect(l10[2]).toBeGreaterThan(0.08); expect(l10[2]).toBeLessThan(0.12);
    expect(l10[3]).toBe(0);
    expect(count({ ...base, fert: 3 })).toEqual([0, 0, 0, 1]);
    const loam = count({ ...base, fert: 1, level: 5 });
    expect(loam[0]).toBe(0);
    expect(loam[3]).toBeGreaterThan(0); // superb + 1 step
    const mist = count({ ...base, mist: 0.45 });
    expect(mist[1]).toBeGreaterThan(0.4); expect(mist[1]).toBeLessThan(0.5);
    const avg = (d: number[]) => d.reduce((a, p, i) => a + p * [1, 1.25, 1.5, 2][i]!, 0);
    expect(avg(count({ ...base, level: 1 }))).toBeLessThan(1.06);
    expect(avg(count({ ...base, level: 5, fert: 1 }))).toBeGreaterThan(1.2);
  });

  it('yield stays in min..max (+1 extra)', () => {
    const d = def('rice');
    const r = rng(3);
    const ys = new Set<number>();
    for (let i = 0; i < 500; i++) ys.add(rollYield(d, r));
    const y = d.yield!;
    for (const v of ys) { expect(v).toBeGreaterThanOrEqual(y.min); expect(v).toBeLessThanOrEqual(y.max + (y.extraChance ? 1 : 0)); }
  });

  it('days to ripe and frames for every crop sheet layout', () => {
    for (const d of ALL) {
      const L = frameLayout(d);
      expect(L.ripe).toBe(d.stages.length);
      expect(daysToRipe(d, { crop: d.id, days: 0 })).toBe(sumStages(d));
      expect(cropFrame(d, { crop: d.id, days: sumStages(d) }, L, d.seasons[0] ?? 'spring', !d.seasons.length)).toBe(L.ripe);
    }
  });
});
