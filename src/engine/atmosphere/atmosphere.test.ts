import { describe, expect, it } from 'vitest';
import { Rng } from '@/kernel';
import { SEASONS, type Weather } from '@/core/types';
import { Composer, INDOOR_NIGHT, NIGHT_FLOOR, type ComposeInput } from './compose';
import { Director } from './director';
import { TIME_KEYS, dayHour, sampleTime, shadowDirection, swapFade, MOON_SWAP } from './keyframes';
import { luma } from './math';
import { blendSeasonGrade, seasonBlend, seasonalHour, SEASON_GRADES } from './season';
import { WEATHERS, blendWeather, stepWeights, weightsOf } from './weather';
import { WEATHER_TABLES, addDays, pickWeather, weatherDistribution } from './weather-table';
import { chooseAmbience, musicCandidates, musicLayers } from './sound';
import { Particles } from './particles';

const input = (o: Partial<ComposeInput> = {}): ComposeInput => ({
  hour: 12, season: 'spring', dayPos: 10, weights: weightsOf('clear'), dawnMist: 0, zoneMist: 0, sky: true, kind: 'outdoor', time: 0, flash: 0, ...o,
});

describe('time-of-day keyframes', () => {
  it('hits every key exactly', () => {
    for (const k of TIME_KEYS) {
      const g = sampleTime(k.h % 24);
      expect(g.ambient[0]).toBeCloseTo(k.ambient[0], 5);
      expect(g.windowGlow).toBeCloseTo(k.windowGlow, 5);
      expect(g.shadowLength).toBeCloseTo(k.shadowLength, 5);
    }
  });

  it('interpolates smoothly (no jumps between 1-minute samples)', () => {
    let prev = sampleTime(5);
    let maxStep = 0;
    for (let m = 5 * 60 + 1; m <= 26 * 60; m++) {
      const g = sampleTime((m / 60) % 24);
      for (let c = 0; c < 3; c++) maxStep = Math.max(maxStep, Math.abs(g.ambient[c] - prev.ambient[c]), Math.abs(g.tint[c] - prev.tint[c]));
      maxStep = Math.max(maxStep, Math.abs(g.windowGlow - prev.windowGlow), Math.abs(g.shadowLength - prev.shadowLength) / 3);
      prev = { ...g, ambient: [...g.ambient], tint: [...g.tint] } as typeof g;
    }
    expect(maxStep).toBeLessThan(0.02);
  });

  it('is midway between two keys halfway between them', () => {
    const a = TIME_KEYS[3], b = TIME_KEYS[4];
    const g = sampleTime((a.h + b.h) / 2);
    expect(g.ambient[1]).toBeCloseTo((a.ambient[1] + b.ambient[1]) / 2, 5);
  });

  it('night is indigo, never black, and darker than day', () => {
    for (let h = 5; h <= 26; h += 0.25) {
      const g = sampleTime(h % 24);
      expect(luma(g.ambient)).toBeGreaterThan(0.3);
    }
    const night = sampleTime(23), noon = sampleTime(12);
    expect(night.ambient[2]).toBeGreaterThan(night.ambient[0]); // blue-leaning
    expect(luma(noon.ambient)).toBeGreaterThan(luma(night.ambient) * 2);
  });

  it('golden hour is warm, dusk is violet, dawn is rose', () => {
    const gold = sampleTime(17.5), dusk = sampleTime(20.25), dawn = sampleTime(6);
    expect(gold.ambient[0]).toBeGreaterThan(gold.ambient[2] * 1.4);
    expect(dusk.ambient[2]).toBeGreaterThan(dusk.ambient[1]);
    expect(dusk.ambient[0]).toBeGreaterThan(dusk.ambient[1]);
    expect(dawn.ambient[0]).toBeGreaterThan(dawn.ambient[2]);
    expect(dusk.windowGlow).toBeGreaterThan(0.9);
    expect(sampleTime(12).windowGlow).toBe(0);
  });

  it('maps clock hours onto the 5..29 axis', () => {
    expect(dayHour(1)).toBe(25);
    expect(dayHour(6)).toBe(6);
    expect(dayHour(23.5)).toBe(23.5);
  });

  it('sweeps the sun east -> west with long dawn/dusk shadows and |y| >= 0.35', () => {
    for (let h = 5; h < 29; h += 0.1) {
      const d = shadowDirection(h % 24);
      expect(Math.abs(d.y)).toBeGreaterThanOrEqual(0.35);
      expect(Math.hypot(d.x, d.y)).toBeLessThan(1.02);
    }
    expect(shadowDirection(6.5).x).toBeLessThan(-0.7); // sun in the east -> shadows fall west
    expect(shadowDirection(18.5).x).toBeGreaterThan(0.7);
    expect(Math.abs(shadowDirection(13.1).x)).toBeLessThan(0.15);
    expect(swapFade(MOON_SWAP)).toBe(0);
    expect(sampleTime(6).shadowLength).toBeGreaterThan(sampleTime(12).shadowLength * 3);
  });
});

describe('seasons', () => {
  it('cross-fades the palette row over the last 4 days', () => {
    expect(seasonBlend('spring', 10).mix).toBe(0);
    expect(seasonBlend('spring', 24).mix).toBe(0);
    expect(seasonBlend('spring', 26).mix).toBeCloseTo(0.5, 5);
    expect(seasonBlend('spring', 28).mix).toBe(1);
    const b = seasonBlend('winter', 27);
    expect(b.row).toBe('season.winter');
    expect(b.nextRow).toBe('season.spring');
    expect(b.mix).toBeGreaterThan(0.5);
  });

  it('is continuous across the season boundary', () => {
    for (const s of SEASONS) {
      const end = seasonBlend(s, 28), start = seasonBlend(end.next, 0);
      // weight of the next season's row at the very end == weight of that row at the start of the next season
      expect(end.mix).toBe(1);
      expect(start.mix).toBe(0);
      expect(start.row).toBe(end.nextRow);
      const ge = blendSeasonGrade(s, end.next, end.mix), gs = blendSeasonGrade(end.next, start.next, start.mix);
      expect(ge.saturation).toBeCloseTo(gs.saturation, 6);
      expect(ge.ambient[2]).toBeCloseTo(gs.ambient[2], 6);
    }
  });

  it('is monotonic within the fade window', () => {
    let last = -1;
    for (let d = 23; d <= 28; d += 0.1) { const m = seasonBlend('autumn', d).mix; expect(m).toBeGreaterThanOrEqual(last); last = m; }
  });

  it('shifts only the evening', () => {
    expect(seasonalHour(8, SEASON_GRADES.winter.eveningShift)).toBe(8);
    expect(seasonalHour(19, 0.6)).toBeCloseTo(19.6, 5);
  });
});

describe('weather blend', () => {
  it('cross-fades over ~20 s and always sums to 1', () => {
    const w = weightsOf('clear');
    for (let i = 0; i < 600; i++) {
      stepWeights(w, 'rain', 1 / 60, 20);
      const sum = WEATHERS.reduce((a, k) => a + w[k], 0);
      expect(sum).toBeCloseTo(1, 6);
    }
    expect(w.rain).toBeCloseTo(0.5, 2);
    for (let i = 0; i < 700; i++) stepWeights(w, 'rain', 1 / 60, 20);
    expect(w.rain).toBe(1);
  });

  it('mist is foggy, storms are dark and wet, snow is bright', () => {
    expect(blendWeather(weightsOf('mist')).fog).toBeGreaterThanOrEqual(0.5);
    expect(blendWeather(weightsOf('storm')).rain).toBe(1);
    const c = new Composer();
    const noonClear = luma(c.compose(input({ weights: weightsOf('clear') })).ambient);
    const noonStorm = luma(c.compose(input({ weights: weightsOf('storm') })).ambient);
    const noonSnow = luma(c.compose(input({ weights: weightsOf('snow') })).ambient);
    expect(noonStorm).toBeLessThan(noonClear * 0.7);
    expect(noonSnow).toBeGreaterThan(noonClear * 0.95);
  });
});

describe('composer', () => {
  it('keeps nights readable even in a storm', () => {
    const c = new Composer();
    for (const w of WEATHERS) {
      const s = c.compose(input({ hour: 1, weights: weightsOf(w) }));
      for (let k = 0; k < 3; k++) expect(s.ambient[k]).toBeGreaterThanOrEqual(NIGHT_FLOOR[k] - 1e-9);
    }
  });

  it('has dawn ground mist only on misty mornings, and denser in mist zones', () => {
    const c = new Composer();
    expect(c.compose(input({ hour: 6.2, dawnMist: 1 })).fogDensity).toBeGreaterThan(0.25);
    expect(c.compose(input({ hour: 6.2, dawnMist: 0 })).fogDensity).toBe(0);
    expect(c.compose(input({ hour: 12, dawnMist: 1 })).fogDensity).toBe(0);
    const plain = c.compose(input({ weights: weightsOf('mist') })).fogDensity;
    const zone = c.compose(input({ weights: weightsOf('mist'), zoneMist: 1 })).fogDensity;
    expect(zone).toBeGreaterThan(plain);
  });

  it('indoor maps use the map ambient and no sky effects', () => {
    const c = new Composer();
    const s = c.compose(input({ sky: false, kind: 'indoor', mapAmbient: [0.5, 0.4, 0.3], weights: weightsOf('mist'), hour: 21 }));
    // At night the room dims towards its lamps (INDOOR_NIGHT); by day it is exactly the map ambient.
    for (let k = 0; k < 3; k++) { expect(s.ambient[k]).toBeLessThan([0.5, 0.4, 0.3][k]); expect(s.ambient[k]).toBeGreaterThanOrEqual([0.5, 0.4, 0.3][k] * INDOOR_NIGHT[k] - 1e-9); }
    const noon = new Composer().compose(input({ sky: false, kind: 'indoor', mapAmbient: [0.5, 0.4, 0.3], hour: 12 }));
    expect([...noon.ambient]).toEqual([0.5, 0.4, 0.3]);
    expect(s.indoor).toBe(true);
    expect(s.fogDensity).toBe(0);
    expect(s.cloudShadow).toBe(0);
    expect(s.windowGlow).toBeGreaterThan(0.9);
    expect(c.darkness).toBeGreaterThanOrEqual(0.75);
  });

  it('darkness rises through dusk', () => {
    const c = new Composer();
    const at = (h: number) => { c.compose(input({ hour: h })); return c.darkness; };
    expect(at(12)).toBe(0);
    expect(at(17.5)).toBe(0);
    expect(at(20.25)).toBeGreaterThan(0.5);
    expect(at(23)).toBe(1);
  });
});

describe('director', () => {
  it('blends a weather change over ~20 s, snaps on request, fires lightning in storms', () => {
    const d = new Director();
    d.random = () => 0.5;
    let thunder = 0;
    d.onThunder = () => thunder++;
    const i = { hour: 12, season: 'summer' as const, dayPos: 3, dayIndex: 3, weather: 'clear' as Weather, sky: true, kind: 'outdoor' as const, zoneMist: 0, seed: 1, reduceMotion: false };
    d.update(1 / 60, i);
    i.weather = 'storm';
    for (let k = 0; k < 600; k++) d.update(1 / 60, i);
    expect(d.weights.storm).toBeGreaterThan(0.4);
    expect(d.weights.storm).toBeLessThan(0.6);
    let maxFlash = 0;
    for (let k = 0; k < 60 * 40; k++) maxFlash = Math.max(maxFlash, d.update(1 / 60, i).flash);
    expect(maxFlash).toBeGreaterThan(0.5);
    expect(thunder).toBeGreaterThan(0);
    i.weather = 'snow';
    d.snap();
    d.update(1 / 60, i);
    expect(d.weights.snow).toBe(1);
  });

  it('applies overrides without corrupting its own state', () => {
    const d = new Director();
    const i = { hour: 12, season: 'spring' as const, dayPos: 3, dayIndex: 3, weather: 'clear' as Weather, sky: true, kind: 'outdoor' as const, zoneMist: 0, seed: 1, reduceMotion: false };
    d.overrideState = { ambient: [0.2, 0.2, 0.2] };
    expect(d.update(0.016, i).ambient).toEqual([0.2, 0.2, 0.2]);
    expect(d.darkness).toBe(1);
    d.overrideState = null;
    expect(d.update(0.016, i).ambient[0]).toBeGreaterThan(0.9);
  });

  it('most mornings are misty, deterministically', () => {
    let misty = 0;
    for (let k = 0; k < 2000; k++) if (Director.dawnMist(k, 7) > 0.3) misty++;
    expect(misty / 2000).toBeGreaterThan(0.6);
    expect(misty / 2000).toBeLessThan(0.8);
    expect(Director.dawnMist(42, 7)).toBe(Director.dawnMist(42, 7));
  });
});

describe('weather tables', () => {
  it('follows the season tables over 10,000 days', () => {
    for (const s of SEASONS) {
      const dist = weatherDistribution(new Rng(`dist:${s}`), s, 10_000);
      const t = WEATHER_TABLES[s];
      const total = WEATHERS.reduce((a, k) => a + t[k], 0);
      for (const k of WEATHERS) expect(Math.abs(dist[k] - t[k] / total)).toBeLessThan(0.02);
    }
  });

  it('has the right character per season (also with persistence)', () => {
    const d = (s: (typeof SEASONS)[number]) => weatherDistribution(new Rng(`chain:${s}`), s, 10_000, true);
    const sp = d('spring'), su = d('summer'), au = d('autumn'), wi = d('winter');
    expect(sp.mist).toBeGreaterThan(0.15);
    expect(au.mist).toBeGreaterThan(0.15);
    expect(su.storm).toBeGreaterThan(sp.storm * 3);
    expect(wi.snow).toBeGreaterThan(0.2);
    expect(sp.snow + su.snow + au.snow).toBe(0);
    expect(wi.rain + wi.storm).toBe(0);
  });

  it('is deterministic for the same seed and differs between seeds', () => {
    const seq = (seed: string) => Array.from({ length: 60 }, (_, k) => pickWeather(new Rng(seed).stream(`w:${k}`), 'spring'));
    expect(seq('a')).toEqual(seq('a'));
    expect(seq('a')).not.toEqual(seq('b'));
  });

  it('forces festival days clear', () => {
    const r = new Rng(3);
    for (let k = 0; k < 200; k++) expect(pickWeather(r, 'summer', { festival: true })).toBe('clear');
  });

  it('adds days across seasons and years', () => {
    expect(addDays({ year: 1, season: 'spring', day: 28 }, 1)).toEqual({ year: 1, season: 'summer', day: 1 });
    expect(addDays({ year: 1, season: 'winter', day: 28 }, 1)).toEqual({ year: 2, season: 'spring', day: 1 });
  });
});

describe('sound direction', () => {
  const ctx = (o: Partial<Parameters<typeof chooseAmbience>[0]> = {}) => ({
    hour: 12, season: 'spring' as const, weights: weightsOf('clear'), kind: 'outdoor' as const, sky: true, water: 0, darkness: 0, ...o,
  });
  it('birds by day, crickets at night, rain in rain, stream near water', () => {
    expect(chooseAmbience(ctx()).birds).toBeGreaterThan(0.5);
    expect(chooseAmbience(ctx()).crickets).toBeUndefined();
    expect(chooseAmbience(ctx({ hour: 22, season: 'summer' })).crickets).toBeGreaterThan(0.5);
    expect(chooseAmbience(ctx({ weights: weightsOf('rain') }))['rain.light']).toBeGreaterThan(0.5);
    expect(chooseAmbience(ctx({ water: 1 })).stream).toBeGreaterThan(0.5);
    expect(chooseAmbience(ctx({ kind: 'cave', sky: false }))['cave.drips']).toBeGreaterThan(0);
    expect(chooseAmbience(ctx({ kind: 'indoor', sky: false })).birds).toBeUndefined();
  });
  it('picks music with fallbacks and layers', () => {
    expect(musicCandidates(ctx({ season: 'autumn' }))).toEqual(['autumn.day', 'village', 'spring.day']);
    expect(musicCandidates(ctx({ hour: 22 }))[0]).toBe('night');
    expect(musicCandidates(ctx({ mapMusic: 'festival' }))).toEqual(['festival']);
    expect(musicLayers(ctx({ hour: 22, darkness: 1, weights: weightsOf('storm') }))).toEqual({ night: 1, rain: 1, lanterns_lit: 1 });
  });
});

describe('particles', () => {
  const pctx = (o: Record<string, unknown> = {}) => ({
    view: { x: 0, y: 0, w: 480, h: 270 }, weights: weightsOf('clear'), wind: 0.2, gust: 0.2, hour: 12, season: 'summer' as const, dayPos: 5,
    darkness: 0, fog: 0, groundMist: 0, sky: true, density: 1, lamps: [], lampCount: 0, ...o,
  });
  it('rains in rain, snows in snow, nothing indoors, fireflies on summer nights', () => {
    const p = new Particles();
    const run = (c: ReturnType<typeof pctx>) => { p.clear(); for (let k = 0; k < 240; k++) p.update(1 / 60, c); return { ...p.counts }; };
    expect(run(pctx({ weights: weightsOf('rain') })).rain).toBeGreaterThan(150);
    expect(run(pctx({ weights: weightsOf('snow'), season: 'winter' })).snow).toBeGreaterThan(150);
    const indoor = run(pctx({ weights: weightsOf('storm'), sky: false }));
    expect(indoor.rain + indoor.snow + indoor.mist).toBe(0);
    expect(run(pctx({ hour: 22, darkness: 1 })).firefly).toBeGreaterThan(15);
    expect(run(pctx({ hour: 22, darkness: 1, season: 'winter' })).firefly).toBe(0);
    expect(run(pctx({ weights: weightsOf('rain'), density: 0.5 })).rain).toBeLessThan(run(pctx({ weights: weightsOf('rain') })).rain);
  });
});
