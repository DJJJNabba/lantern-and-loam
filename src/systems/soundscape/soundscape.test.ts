import { describe, expect, it } from 'vitest';
import { createTestGame } from '@/kernel/testing';
import { defineSystem } from '@/core/game';
import type { Game } from '@/core/game';
import system, { HEART_SCENE, festivalTrack } from './index';
import { VILLAGER_VOICE, animalCall, coinSfx, hitSfx, machineFamily, monsterFamily, voiceFor, weaponSwing } from './families';
import { SPRINKLES, pickSprinkle, type SprinkleCtx } from './sprinkles';
import { AudioTap } from './tap';

describe('families', () => {
  it('every one of the 28 villagers has a voice blip from the catalogue', () => {
    expect(Object.keys(VILLAGER_VOICE)).toHaveLength(28);
    const known = new Set(['voice.child', 'voice.elder', 'voice.gruff', 'voice.bright', 'voice.calm', 'voice.mysterious', 'voice.soft', 'voice.low', 'voice.high', 'voice.warm']);
    for (const v of Object.values(VILLAGER_VOICE)) expect(known.has(v)).toBe(true);
    // the table covers every archetype at least once
    expect(new Set(Object.values(VILLAGER_VOICE)).size).toBeGreaterThanOrEqual(9);
    expect(voiceFor({ id: 'juno' })).toBe('voice.child');
    expect(voiceFor({ id: 'newcomer', age: 'elder' })).toBe('voice.elder');
    expect(voiceFor(undefined)).toBe('voice.soft');
  });
  it('monster families by biome, hit materials, machines, weapons, animals, coins', () => {
    expect(monsterFamily({ id: 'x', spawn: [{ biome: ['ember_roots'], weight: 1 }] })).toBe('ember');
    expect(monsterFamily({ id: 'drip_bat' })).toBe('wet');
    expect(hitSfx({ id: 'stone_crab' })).toBe('hit.shell');
    expect(hitSfx({ id: 'gloom_wisp' })).toBe('hit.ghost');
    expect(hitSfx({ id: 'cairn_sentinel' })).toBe('hit.stone');
    expect(hitSfx({ id: 'mossling' })).toBe('hit.flesh');
    expect(machineFamily('machine.furnace')).toBe('metal');
    expect(machineFamily('machine.oil_press')).toBe('press');
    expect(machineFamily('machine.pickling_crock')).toBe('clay');
    expect(machineFamily('machine.loom')).toBe('loom');
    expect(machineFamily('machine.fermenting_cask')).toBe('wooden');
    expect(weaponSwing(['weapon', 'weapon.mallet'])).toBe('weapon.mallet');
    expect(weaponSwing(undefined)).toBe('weapon.fist');
    expect(animalCall('shaggy_cow')).toBe('animal.cow');
    expect(coinSfx(5)).toBe('coin.small');
    expect(coinSfx(120)).toBe('coin.medium');
    expect(coinSfx(900)).toBe('coin.large');
  });
  it('festival tracks and heart-scene ids', () => {
    expect(festivalTrack('lanternfall')).toBe('festival.night');
    expect(festivalTrack('long_night_kindling')).toBe('festival.winter');
    expect(festivalTrack('first_flush')).toBe('festival');
    expect(HEART_SCENE.test('wren.h2')).toBe(true);
    expect(HEART_SCENE.test('romance.wren.date')).toBe(true);
    expect(HEART_SCENE.test('story.arrival')).toBe(false);
  });
});

describe('sprinkles', () => {
  const c = (o: Partial<SprinkleCtx> = {}): SprinkleCtx => ({ mapId: 'farm', outdoor: true, cave: false, hour: 9, season: 'spring', wet: 0, wind: 0.2, water: 0, ...o });
  const ids = (x: SprinkleCtx) => SPRINKLES.filter((r) => r.when(x)).map((r) => r.id);
  it('birds by day, owls and frogs at night, nothing in the rain but frogs, drips in caves', () => {
    expect(ids(c())).toContain('bird.song');
    expect(ids(c({ hour: 23, mapId: 'cedarhush' }))).toContain('bird.owl');
    expect(ids(c({ hour: 23, water: 0.6 }))).toContain('animal.frog');
    expect(ids(c({ wet: 1 }))).not.toContain('bird.song');
    expect(ids(c({ outdoor: false, cave: true, mapId: 'depths:12', biome: 'drip_galleries' }))).toEqual(['hazard.drip']);
    expect(ids(c({ mapId: 'steamrest', water: 0.5 }))).toContain('hotspring.bubble');
  });
  it('fires as a Poisson process: about dt/every per rule', () => {
    let n = 0; let k = 0;
    const rand = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
    for (let i = 0; i < 6000; i++) n += pickSprinkle(c({ mapId: 'spirit_glade', outdoor: true }), 0.1, rand).filter((r) => r.id === 'spirit.mote').length;
    expect(n).toBeGreaterThan(60); // 600 s / 7 s ~ 86
    expect(n).toBeLessThan(120);
  });
});

describe('tap', () => {
  it('rates per id and spam detection', () => {
    let t = 0;
    const tap = new AudioTap(() => t);
    for (let i = 0; i < 20; i++) { t = i * 0.05; tap.record('sfx', 'ui.coin'); }
    t = 5; tap.record('sfx', 'ui.click');
    const r = tap.rates();
    expect(r[0]).toMatchObject({ id: 'ui.coin', n: 20 });
    expect(r[0].minGap).toBeCloseTo(0.05, 3);
    expect(tap.spam(8)).toEqual(['ui.coin']);
  });
});

describe('soundscape: replicated level-up stinger (fix-polish)', () => {
  it('stings once per level gained by the LOCAL player, from the skills store (works on guests)', async () => {
    const skills = defineSystem({ id: 'skills', init(g) { g.state.perPlayer('skills', () => ({ fan: { seq: 0 } }), { public: true }); return {} as never; } });
    const t = await createTestGame({ systems: [skills, system] });
    const calls: string[] = [];
    (t.game as { audio: unknown }).audio = { sting: (id: string) => calls.push(id), sfx: () => {}, music: () => {}, ambience: () => {} };
    const game = t.game as Game;
    const store = game.state.perPlayer<{ fan: { seq: number } }>('skills', () => ({ fan: { seq: 0 } }));
    store.local.patch(['fan', 'seq'], 1);
    store.local.patch(['fan', 'seq'], 2);
    expect(calls.filter((c) => c === 'sting.levelup')).toHaveLength(2);
  });
});

describe('soundscape system (headless game, fake audio)', () => {
  async function boot() {
    const t = await createTestGame({ systems: [system] });
    const calls: string[] = [];
    const fake = {
      sfx: (id: string, o?: { x?: number }) => calls.push(`sfx:${id}${o?.x !== undefined ? '@' : ''}`),
      music: () => {}, ambience: () => {}, listener: () => {}, volume: () => 1, unlock: () => {}, unlocked: true, currentMusic: null,
      sting: (id: string) => calls.push(`sting:${id}`), layers: () => {},
      pushMusic: (id: string) => { calls.push(`push:${id}`); return 'k'; }, popMusic: () => {}, musicStack: [] as string[], resting: false, missing: () => [], voices: 0, context: null, layerLevels: {},
    };
    (t.game as { audio: unknown }).audio = fake;
    return { t, calls, game: t.game as Game };
  }
  it('plays quest, level, gift, harvest-quality and coin sounds from gameplay events', async () => {
    const { t, calls, game } = await boot();
    const me = game.net.localId;
    game.events.emit('quest:started', { quest: 'q' });
    game.events.emit('quest:completed', { quest: 'q' });
    game.events.emit('npc:gifted', { player: me, npc: 'wren', item: 'x', taste: 'hate' });
    game.events.emit('crop:harvested', { player: me, crop: 'c', item: 'i', qty: 1, quality: 2, mapId: 'farm', tx: 3, ty: 4 });
    game.events.emit('save:written', { slot: 's', auto: false });
    expect(calls).toContain('sfx:quest.start');
    expect(calls).toContain('sting:sting.quest');
    expect(calls).toContain('sfx:heart.down');
    expect(calls).toContain('sfx:harvest.quality@');
    expect(calls).toContain('sfx:ui.save');
    expect(t.errors.filter((e) => /soundscape/.test(`${e.path} ${e.message}`))).toEqual([]);
  });
  it('survives frames without a world, ui or other systems', async () => {
    const { t } = await boot();
    expect(() => t.run(2)).not.toThrow();
  });
});
