import { describe, expect, it } from 'vitest';
import { chooseAmbience, chooseMusic, dayPhase, specialiseAmbience, floorOfMap, SoundDirector, type SoundCtx } from './sound';
import type { Game } from '@/core';
import { weightsOf } from './weather';

const ctx = (o: Partial<SoundCtx> = {}): SoundCtx => ({
  hour: 12, season: 'spring', weights: weightsOf('clear'), kind: 'outdoor', sky: true, water: 0, darkness: 0, mapId: 'farm', ...o,
});
const first = (c: SoundCtx) => chooseMusic(c).ids[0];

describe('the score: phases', () => {
  it('dawn only on fair mornings, dusk is the lantern hour (earlier in winter), then night', () => {
    expect(dayPhase(6.5, 'spring', weightsOf('clear'))).toBe('dawn');
    expect(dayPhase(6.5, 'spring', weightsOf('mist'))).toBe('dawn');
    expect(dayPhase(6.5, 'spring', weightsOf('rain'))).toBe('day');
    expect(dayPhase(7.6, 'spring', weightsOf('clear'))).toBe('day');
    expect(dayPhase(19.5, 'spring', weightsOf('clear'))).toBe('dusk');
    expect(dayPhase(18.6, 'winter', weightsOf('clear'))).toBe('dusk');
    expect(dayPhase(18.6, 'summer', weightsOf('clear'))).toBe('day');
    expect(dayPhase(21, 'spring', weightsOf('clear'))).toBe('night');
    expect(dayPhase(2, 'spring', weightsOf('clear'))).toBe('night');
  });
});

describe('the score: music by place and moment', () => {
  it('farm: season day, dawn, dusk, night; standalone rain on rainy days; rests between passes outdoors', () => {
    expect(first(ctx({ season: 'autumn' }))).toBe('autumn.day');
    expect(first(ctx({ hour: 6.4 }))).toBe('dawn');
    expect(first(ctx({ hour: 19.6 }))).toBe('dusk');
    expect(first(ctx({ hour: 23 }))).toBe('night');
    expect(first(ctx({ weights: weightsOf('rain') }))).toBe('rain');
    expect(first(ctx({ weights: weightsOf('snow'), season: 'winter' }))).toBe('winter.day');
    expect(chooseMusic(ctx()).rest).toEqual({ min: 30, max: 90 });
  });
  it('places keep their own track (with its rain layer) by day', () => {
    expect(first(ctx({ mapId: 'kettlewick' }))).toBe('village');
    expect(first(ctx({ mapId: 'kettlewick', weights: weightsOf('rain') }))).toBe('village');
    expect(first(ctx({ mapId: 'cedarhush' }))).toBe('forest');
    expect(first(ctx({ mapId: 'mirror_tarn' }))).toBe('lake');
    expect(first(ctx({ mapId: 'high_pasture' }))).toBe('pasture');
    expect(first(ctx({ mapId: 'steamrest' }))).toBe('springs');
    expect(first(ctx({ mapId: 'cloudgate' }))).toBe('pass');
    expect(first(ctx({ mapId: 'kettlewick', hour: 22 }))).toBe('night');
  });
  it('interiors: MapDef.music, else by id pattern, else the outdoor score without gaps', () => {
    const inside = (mapId: string, o: Partial<SoundCtx> = {}) => ctx({ mapId, kind: 'indoor', sky: false, ...o });
    expect(first(inside('int.teahouse', { mapMusic: 'teahouse' }))).toBe('teahouse');
    expect(first(inside('int.inn'))).toBe('inn');
    expect(first(inside('int.archive'))).toBe('archive');
    expect(first(inside('int.smithy'))).toBe('shop');
    expect(first(inside('int.lodge', { hour: 23 }))).toBe('lodge');
    expect(first(inside('int.ferry_hut'))).toBe('lake');
    expect(first(inside('int.farmhouse', { hour: 23 }))).toBe('night');
    expect(chooseMusic(inside('int.farmhouse')).rest).toBeNull();
  });
  it('the Depths play the biome track', () => {
    const cave = (floor: number, biome: string) => ctx({ mapId: `depths:${floor}`, kind: 'cave', sky: false, biome });
    expect(first(cave(3, 'root_cellars'))).toBe('depths_cellars');
    expect(first(cave(44, 'ember_roots'))).toBe('depths_embers');
    expect(first(cave(55, 'sleeping_deep'))).toBe('depths_deep');
    expect(floorOfMap('depths:12')).toBe(12);
    expect(floorOfMap('farm')).toBe(0);
  });
});

describe('the soundscape: ambience', () => {
  const all = () => true;
  it('season birds by day, owls in forests at night, roof rain indoors, cave beds by biome', () => {
    expect(specialiseAmbience(chooseAmbience(ctx({ season: 'autumn' })), ctx({ season: 'autumn' }), all)['birds.autumn']).toBeGreaterThan(0.5);
    expect(chooseAmbience(ctx({ mapId: 'cedarhush', hour: 23 }))['night.owl']).toBeGreaterThan(0.3);
    expect(chooseAmbience(ctx({ mapId: 'int.farmhouse', kind: 'indoor', sky: false, weights: weightsOf('rain') }))['rain.roof']).toBeGreaterThan(0.5);
    const cave = chooseAmbience(ctx({ mapId: 'depths:15', kind: 'cave', sky: false, biome: 'drip_galleries' }));
    expect(cave['cave.wet']).toBeGreaterThan(0.5);
  });
  it('wind by weather and altitude; place murmurs grow with villagers; summer cicadas and fireflies', () => {
    const calm = specialiseAmbience(chooseAmbience(ctx()), ctx(), all);
    expect(calm['wind.gentle']).toBeGreaterThan(0);
    const gale = specialiseAmbience(chooseAmbience(ctx({ mapId: 'high_pasture', weights: weightsOf('storm') })), ctx(), all);
    expect(gale['wind.strong']).toBeGreaterThan(0.7);
    const tea = (n: number) => chooseAmbience(ctx({ mapId: 'int.teahouse', kind: 'indoor', sky: false, villagers: n })).teahouse;
    expect(tea(4)).toBeGreaterThan(tea(0));
    expect(chooseAmbience(ctx({ season: 'summer', hour: 14 })).cicadas).toBeGreaterThan(0.3);
    expect(chooseAmbience(ctx({ season: 'summer', hour: 21 })).fireflies).toBeGreaterThan(0.3);
    expect(chooseAmbience(ctx({ mapId: 'kettlewick', festival: true })).festival).toBeGreaterThan(0.5);
  });
});

describe('the director: morning hand-off (fix-polish)', () => {
  it('reads the live clock and never starts `dusk` at 06:00 from a stale input hour', () => {
    const calls: string[] = [];
    const clock = { hour: 19.2, season: 'spring' };
    const audio = { music: (id: string | null) => { calls.push(String(id)); }, ambience: () => {}, layers: () => {} };
    const has = () => true;
    const game = {
      audio, clock, content: { music: { has }, ambience: { has }, biomes: { all: () => [] }, festivals: { all: () => [] } },
      world: { current: { id: 'farm', entities: [] } },
    } as unknown as Game;
    const d = new SoundDirector();
    d.update(0.5, game, ctx({ hour: 19.2 }), true);
    expect(calls).toEqual(['dusk']);
    clock.hour = 6.0;
    // the provider's input still says 19:20 (draw pass skipped under the summary)
    d.update(0.5, game, ctx({ hour: 19.2 }));
    d.update(0.5, game, ctx({ hour: 19.2 }));
    expect(calls).toEqual(['dusk', 'dawn']);
  });
  it('a one-tick glimpse of another track is ignored', () => {
    const calls: string[] = [];
    const clock = { hour: 12, season: 'spring' };
    const audio = { music: (id: string | null) => { calls.push(String(id)); }, ambience: () => {}, layers: () => {} };
    const has = () => true;
    const cur = { id: 'farm', entities: [] };
    const game = { audio, clock, content: { music: { has }, ambience: { has }, biomes: { all: () => [] }, festivals: { all: () => [] } }, world: { current: cur } } as unknown as Game;
    const d = new SoundDirector();
    d.update(0.5, game, ctx(), true);
    clock.hour = 19.5; d.update(0.5, game, ctx());
    clock.hour = 12; d.update(0.5, game, ctx()); d.update(0.5, game, ctx());
    expect(calls).toEqual(['spring.day']);
  });
});
