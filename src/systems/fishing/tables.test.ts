import { describe, expect, it } from 'vitest';
import type { Season, Weather } from '@/core/types';
import fishDefs from '@/content/fish/roster';
import fishItems from '@/content/items/wild_fish';
import { candidates, canBite, EASY_FISH, junkChance, rollCatch, rollTrap, rollTreasure, baitWaitMult, biteWait, type CatchContext } from './tables';
import { catchQuality, catchXp, sizeCm, sizeFraction } from './quality';
import { prng } from './tension';

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const WEATHERS: Weather[] = ['clear', 'cloudy', 'mist', 'rain', 'storm', 'snow', 'wind'];
const TAGS = new Map(fishItems.map((i) => [i.id, i.tags ?? []]));
const tags = (id: string) => TAGS.get(id) ?? [];
const rng = (seed: number) => ({ next: prng(seed) });

/** Where each water kind is reachable in the world (wilds.md §1). */
const PLACES: { map: string; region: string; water: string }[] = [
  { map: 'kettlewick', region: 'village', water: 'river' }, { map: 'cedarhush', region: 'forest', water: 'river' },
  { map: 'terrace_road', region: 'village', water: 'river' },
  { map: 'mirror_tarn', region: 'lake', water: 'lake' }, { map: 'mirror_tarn', region: 'lake', water: 'tarn_deep' },
  { map: 'farm', region: 'farm', water: 'pond' }, { map: 'farm', region: 'farm', water: 'paddy' },
  { map: 'paddies', region: 'paddies', water: 'pond' }, { map: 'paddies', region: 'paddies', water: 'paddy' },
  { map: 'steamrest', region: 'springs', water: 'spring' }, { map: 'depths:14', region: 'depths', water: 'cave' },
];
const ctx = (o: Partial<CatchContext> & Pick<CatchContext, 'water' | 'mapId'>): CatchContext => ({
  season: 'spring', minutes: 600, weather: 'clear', level: 0, tags, ...o,
});

describe('catch tables with the real FishDefs', () => {
  it('every non-legendary fish can be caught somewhere, some time, at some skill', () => {
    for (const f of fishDefs) {
      if (f.legendary) continue;
      let found = false;
      for (const pl of PLACES) {
        if (!f.waters.includes(pl.water)) continue;
        for (const season of SEASONS) for (const weather of WEATHERS) for (let m = 360; m < 1560 && !found; m += 30) {
          const c = ctx({ water: pl.water, mapId: pl.map, region: pl.region, season, weather, minutes: m, level: 10 });
          if (candidates(fishDefs, c).some((x) => x.fish.id === f.id)) found = true;
        }
      }
      expect(found, f.id).toBe(true);
    }
  });

  it('legendaries bite only in their window, at their skill, and once per save', () => {
    const petal = fishDefs.find((f) => f.id === 'old_petalback')!;
    const here = ctx({ water: 'lake', mapId: 'mirror_tarn', season: 'spring', minutes: 400, level: 9 });
    expect(canBite(petal, here)).toBe(true);
    expect(canBite(petal, { ...here, level: 5 })).toBe(false);
    expect(canBite(petal, { ...here, minutes: 800 })).toBe(false);
    expect(canBite(petal, { ...here, caughtLegends: new Set(['old_petalback']) })).toBe(false);
    expect(canBite(petal, { ...here, mapId: 'kettlewick' })).toBe(false);
  });

  it('no reachable water, season, hour and weather ever comes up empty', () => {
    const gaps: string[] = [];
    for (const pl of PLACES) for (const season of SEASONS) for (const weather of WEATHERS) for (let m = 360; m < 1560; m += 60) {
      for (const level of [0, 10]) {
        const c = ctx({ water: pl.water, mapId: pl.map, region: pl.region, season, weather, minutes: m, level });
        // a rod bite always lands something (fish, else junk)
        expect(rollCatch(fishDefs, c, rng(m + level)).kind, `${pl.map}/${pl.water}`).not.toBe('none');
        if (!candidates(fishDefs, c).length) gaps.push(`${pl.water}:${season}:L${level}`);
      }
    }
    // Known fishless cases (junk still bites): frozen winter paddies, the deep tarn before Fishing 5, and autumn
    // paddies outside night/mist (a data gap reported to wilddata: no daytime autumn paddy fish).
    const allowed = ['paddy:winter', 'tarn_deep:spring:L0', 'tarn_deep:summer:L0', 'tarn_deep:autumn:L0', 'tarn_deep:winter:L0', 'paddy:autumn'];
    for (const g of new Set(gaps)) expect(allowed.some((a) => g.startsWith(a)), g).toBe(true);
  });

  it('template maps match by prefix: depths:14 is depths', () => {
    const c = ctx({ water: 'cave', mapId: 'depths:14', season: 'winter', level: 6 });
    expect(candidates(fishDefs, c).map((x) => x.fish.id)).toContain('lampmoss_loach');
    expect(candidates(fishDefs, { ...c, mapId: 'dev.pond' }).length).toBe(0);
  });

  it('weather and time windows filter: storm eels, night fish, mist fish', () => {
    const river = (o: Partial<CatchContext>) => candidates(fishDefs, ctx({ water: 'river', mapId: 'kettlewick', season: 'summer', level: 10, ...o })).map((x) => x.fish.id);
    expect(river({ weather: 'storm' })).toContain('thunderhead_eel');
    expect(river({ weather: 'clear' })).not.toContain('thunderhead_eel');
    expect(river({ minutes: 1300 })).toContain('glowgill_minnow');
    expect(river({ minutes: 700 })).not.toContain('glowgill_minnow');
    expect(river({ weather: 'mist' })).toContain('veilfin');
  });
});

describe('bait and junk', () => {
  const pond = ctx({ water: 'pond', mapId: 'farm', season: 'spring', minutes: 600 });
  const w = (c: CatchContext, id: string) => candidates(fishDefs, c).find((x) => x.fish.id === id)?.weight ?? 0;

  it('bran ball doubles steady/bulldog fish; hopper bait doubles darters/leapers', () => {
    const bran = { ...pond, bait: { id: 'bait.bran', value: 2 } };
    expect(w(bran, 'gilt_crucian')).toBe(w(pond, 'gilt_crucian') * 2);
    expect(w(bran, 'blushing_bitterling')).toBe(w(pond, 'blushing_bitterling'));
    const hop = { ...pond, bait: { id: 'bait.surface', value: 2 } };
    expect(w(hop, 'blushing_bitterling')).toBe(w(pond, 'blushing_bitterling') * 2);
  });

  it('glowmoss opens night windows an hour early and favours night fish', () => {
    const dusk = ctx({ water: 'river', mapId: 'kettlewick', season: 'summer', minutes: 1150 });
    expect(w(dusk, 'glowgill_minnow')).toBe(0);
    const glow = { ...dusk, bait: { id: 'bait.glow', value: 2 } };
    expect(w(glow, 'glowgill_minnow')).toBe(16);
  });

  it('dewcap paste lets mist fish bite on cloudy and rainy days at reduced weight', () => {
    const cloudy = ctx({ water: 'lake', mapId: 'mirror_tarn', season: 'summer', weather: 'cloudy', level: 5 });
    expect(w(cloudy, 'veilfin')).toBe(0);
    expect(w({ ...cloudy, bait: { id: 'bait.mist', value: 0.5 } }, 'veilfin')).toBe(2.5);
    expect(w({ ...cloudy, weather: 'clear', bait: { id: 'bait.mist', value: 0.5 } }, 'veilfin')).toBe(0);
  });

  it('sinker dough favours deep, large and legendary fish', () => {
    const deep = ctx({ water: 'tarn_deep', mapId: 'mirror_tarn', minutes: 1400, level: 10 });
    const sd = { ...deep, bait: { id: 'bait.deep', value: 1.5 } };
    expect(w(sd, 'tarn_sleeper')).toBe(w(deep, 'tarn_sleeper') * 1.5);
    expect(w(sd, 'deepmother')).toBe(w(deep, 'deepmother') * 1.5);
  });

  it('bait shortens the bite wait (worms halve it), skill trims it', () => {
    expect(baitWaitMult({ id: 'bait.basic', value: 0.5 })).toBe(0.5);
    expect(baitWaitMult({ id: 'bait.bran', value: 2 })).toBe(0.6);
    expect(baitWaitMult(null)).toBe(1);
    let plain = 0, worms = 0;
    for (let i = 0; i < 200; i++) { plain += biteWait(rng(i), 0, null); worms += biteWait(rng(i), 0, { id: 'bait.basic', value: 0.5 }); }
    expect(worms / plain).toBeCloseTo(0.5, 1);
  });

  it('junk: 8 % at level 0, −1 %/level, never under 2 %', () => {
    expect(junkChance(0)).toBeCloseTo(0.08);
    expect(junkChance(3)).toBeCloseTo(0.05);
    expect(junkChance(10)).toBeCloseTo(0.02);
    let junk = 0;
    for (let i = 0; i < 4000; i++) if (rollCatch(fishDefs, pond, rng(i)).kind === 'junk') junk++;
    expect(junk / 4000).toBeGreaterThan(0.05);
    expect(junk / 4000).toBeLessThan(0.11);
    for (let i = 0; i < 300; i++) expect(rollCatch(fishDefs, { ...pond, noJunk: true }, rng(i)).kind).toBe('fish');
  });

  it('treasure rolls only known items', () => {
    const t = rollTreasure((id) => id === 'loam_worms' || id === 'copper_ore', rng(3));
    expect(t.length).toBeGreaterThan(0);
    for (const x of t) expect(['loam_worms', 'copper_ore']).toContain(x.id);
  });
});

describe('traps', () => {
  it('baited traps always catch from the trap table; unbaited ones are half junk; the Trapper never gets junk', () => {
    let junk = 0, none = 0;
    for (let i = 0; i < 400; i++) {
      const b = rollTrap('pond', true, rng(i));
      expect(b?.kind).toBe('trap');
      expect(['glass_shrimp', 'paddy_snail']).toContain(b!.id);
      const u = rollTrap('pond', false, rng(i + 1000));
      if (!u) none++; else if (u.kind === 'junk') junk++;
      const t = rollTrap('pond', false, rng(i + 2000), { trapper: true });
      expect(t?.kind).toBe('trap');
    }
    expect(none).toBe(0);
    expect(junk / 400).toBeGreaterThan(0.38);
    expect(junk / 400).toBeLessThan(0.62);
    expect(rollTrap('cave', true, rng(1))?.id).toBe('blind_crayfish');
    expect(rollTrap('spring', true, rng(1))?.id).toBe('steam_shrimp');
  });
});

describe('size, quality, xp', () => {
  const loach = fishDefs.find((f) => f.id === 'pebble_loach')!;
  it('sizes stay inside the fish range; skill skews them bigger', () => {
    let lo = 0, hi = 0;
    for (let i = 0; i < 500; i++) {
      const a = sizeCm(loach, sizeFraction(rng(i), 0, false));
      const b = sizeCm(loach, sizeFraction(rng(i), 10, false));
      expect(a).toBeGreaterThanOrEqual(6); expect(a).toBeLessThanOrEqual(12);
      lo += a; hi += b;
    }
    expect(hi).toBeGreaterThan(lo * 1.1);
  });
  it('radiant needs a perfect fight; perfect + skill raise quality', () => {
    let rad = 0, perfQ = 0, plainQ = 0;
    for (let i = 0; i < 400; i++) {
      if (catchQuality(rng(i), { frac: 1, level: 10, perfect: false, tier: 4 }) === 3) rad++;
      perfQ += catchQuality(rng(i), { frac: 0.5, level: 3, perfect: true, tier: 1 });
      plainQ += catchQuality(rng(i), { frac: 0.5, level: 3, perfect: false, tier: 1 });
    }
    expect(rad).toBe(0);
    expect(perfQ).toBeGreaterThan(plainQ);
  });
  it('xp comes from FishDef.xp (×2 fine+, ×5 legendary; balance.md §7.2.2), else crafting.md §9', () => {
    expect(catchXp(loach, 0)).toBe(loach.xp);
    expect(catchXp(loach, 1)).toBe(loach.xp * 2);
    expect(catchXp({ difficulty: 50, xp: 30, legendary: true }, 1)).toBe(300);
    expect(catchXp({ difficulty: 55 }, 0)).toBe(21);
    expect(catchXp({ difficulty: 55 }, 1)).toBe(42);
    expect(catchXp({ difficulty: 85, legendary: true }, 0)).toBe(155);
  });
  it('the first catches of a new angler are always easy (gentle on-ramp)', () => {
    const ctx = { water: 'river', mapId: 'kettlewick', season: 'summer' as const, minutes: 1300, weather: 'storm' as const, level: 10 };
    const all = candidates(fishDefs, ctx);
    expect(all.some((c) => c.fish.difficulty > EASY_FISH)).toBe(true);
    const gentle = candidates(fishDefs, { ...ctx, gentle: true });
    expect(gentle.length).toBeGreaterThan(0);
    for (const c of gentle) expect(c.fish.difficulty, c.fish.id).toBeLessThanOrEqual(EASY_FISH);
  });
});
