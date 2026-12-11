import { describe, expect, it } from 'vitest';
import type { AnimalDef } from '@/core/schema/farm';
import building from '@/systems/building';
import { setup, act, hold } from '@/systems/building/test-kit';
import livestock from '@/content/animals/livestock';
import ranching from './index';
import farming from '@/systems/farming';
import {
  AFFECTION_MAX, COLD_NIGHT, FED, GRAZE, HUNGRY, PET, deluxeChance, knots, newAnimal, nightStep, rollQuality, unpettedPenalty,
} from './model';

const DEFS = livestock as AnimalDef[];
const def = (id: string) => DEFS.find((d) => d.id === id)!;
const R = (g: import('@/core/game').Game) => g.systems.get('ranching');

async function ranch() {
  const c = await setup([building, ranching]);
  c.g.world.map('dev.ranch');
  c.g.wallet.add(50000);
  return c;
}

describe('ranching model: affection curve', () => {
  it('pet + fed + grazed climbs, neglect falls, a cold night hurts', () => {
    const a = newAnimal('a1', 'hen', 'Pip', 'b1', 0);
    a.affection = 500; a.age = 10;
    a.petted = true;
    nightStep(a, def('hen'), { ate: true, grazed: true, watered: false, outAtNight: false, rng: () => 0.99 });
    expect(a.affection).toBe(500 + PET + FED + GRAZE);
    nightStep(a, def('hen'), { ate: false, grazed: false, watered: false, outAtNight: true, rng: () => 0.99 });
    expect(a.affection).toBe(500 + PET + FED + GRAZE + unpettedPenalty(529) + HUNGRY + COLD_NIGHT);
    expect(a.mood).toBe('cold');
    expect(unpettedPenalty(0)).toBe(-10);
    expect(unpettedPenalty(1000)).toBe(-5);
  });

  it('daily care reaches full affection in about five weeks and never leaves 0..1000', () => {
    const a = newAnimal('a1', 'goat', 'Tansy', 'b1', 0);
    let days = 0;
    while (a.affection < AFFECTION_MAX && days < 100) { a.petted = true; nightStep(a, def('goat'), { ate: true, grazed: false, watered: true, outAtNight: false, rng: () => 0.5 }); days++; }
    expect(days).toBeGreaterThan(25);
    expect(days).toBeLessThan(45);
    for (let i = 0; i < 200; i++) nightStep(a, def('goat'), { ate: false, grazed: false, watered: false, outAtNight: true, rng: () => 0.5 });
    expect(a.affection).toBe(0);
    expect(knots(1000)).toEqual([2, 2, 2, 2, 2]);
    expect(knots(500)).toEqual([2, 2, 1, 0, 0]);
  });

  it('deluxe = affection fraction x 0.5 (above 400) and quality rises with affection', () => {
    expect(deluxeChance(300)).toBe(0);
    expect(deluxeChance(1000)).toBe(0.5);
    let lowQ = 0, highQ = 0;
    for (let i = 0; i < 1000; i++) { const r = () => (i % 1000) / 1000; lowQ += rollQuality(100, true, r); highQ += rollQuality(1000, true, r); }
    expect(highQ).toBeGreaterThan(lowQ * 3);
  });
});

describe('ranching model: growth + production cadence matches economy.md', () => {
  for (const d of DEFS.filter((x) => x.id !== 'bee_colony')) {
    it(`${d.id}: first product after ${d.matureDays} nights, then one every ${d.productDays}`, () => {
      const a = newAnimal('a', d.id, 'X', 'b', 0);
      let products = 0, first = -1;
      const days = d.matureDays + d.productDays * 9;
      for (let n = 1; n <= days; n++) {
        const r = nightStep(a, d, { ate: true, grazed: false, watered: false, outAtNight: false, rng: () => 0.99 });
        if (r.product) { products++; if (first < 0) first = n; a.ready = null; expect(r.product.item).toBe(d.product); }
      }
      expect(first).toBe(d.matureDays);
      expect(products).toBe(10);
    });
  }
  it('a hungry animal makes nothing; a pail animal waits for its pail', () => {
    const a = newAnimal('a', 'shaggy_cow', 'Moss', 'b', 0);
    a.age = 10;
    expect(nightStep(a, def('shaggy_cow'), { ate: false, grazed: false, watered: false, outAtNight: false, rng: () => 0.99 }).product).toBeNull();
    expect(nightStep(a, def('shaggy_cow'), { ate: true, grazed: false, watered: false, outAtNight: false, rng: () => 0.99 }).product).not.toBeNull();
    expect(a.ready).not.toBeNull();
    expect(nightStep(a, def('shaggy_cow'), { ate: true, grazed: false, watered: false, outAtNight: false, rng: () => 0.99 }).product).toBeNull();
  });
});

describe('ranching: buying, capacity, the night, collecting', () => {
  it('buys into homes with room and refuses a full coop', async () => {
    const { g } = await ranch();
    const start = g.wallet.money;
    for (let i = 0; i < 6; i++) await g.net.call('ranch.buy', { species: 'hen', home: 'dev.coop' });
    expect(R(g).animalsIn('dev.coop')).toHaveLength(6);
    await expect(g.net.call('ranch.buy', { species: 'hen' })).rejects.toThrow(/full/);
    await expect(g.net.call('ranch.buy', { species: 'bee_colony' })).rejects.toThrow();
    await expect(g.net.call('ranch.buy', { species: 'silk_moth' })).rejects.toThrow(/silkhouse/);
    const r = await g.net.call<{ id: string }>('ranch.buy', { species: 'shaggy_cow', name: 'Hazel' });
    expect(R(g).animal(r.id)).toMatchObject({ name: 'Hazel', home: 'dev.barn' });
    // prices come from content (balance tunes them: docs/design/balance.md)
    expect(g.wallet.money).toBe(start - 6 * g.content.animals.get('hen').price - g.content.animals.get('shaggy_cow').price);
    // occupied buildings cannot be demolished
    await expect(g.net.call('building.demolish', { bid: 'dev.coop' })).rejects.toThrow(/live here/);
  });

  it('eats from troughs overnight, lays eggs on nests, and the eggs are collected by hand', async () => {
    const { t, g, me } = await ranch();
    const products = t.record('animal:product'), xp = t.record('skill:xp');
    const { id } = await g.net.call<{ id: string }>('ranch.buy', { species: 'hen', home: 'dev.coop' });
    const inside = g.systems.get('building').ensureInterior('dev.coop')!;
    const trough = inside.objectsOf('feed_trough')[0]!;
    hold(me, 'grain_mash', 10);
    expect(await act(t, me, 'interact', inside.id, trough.tx, trough.ty, 'up')).toBe(true);
    expect(R(g).feedIn('dev.coop', 'grain_mash')).toBe(10);
    for (let n = 0; n < def('hen').matureDays - 1; n++) await t.endDay();
    expect(R(g).feedIn('dev.coop', 'grain_mash')).toBe(10 - def('hen').matureDays + 1);
    expect(R(g).core.s.floor['dev.coop']).toBeUndefined();
    await t.endDay();
    const floor = R(g).core.s.floor['dev.coop'] ?? [];
    expect(floor).toHaveLength(1);
    const egg = inside.objectAt(floor[0]!.tx, floor[0]!.ty);
    expect(egg?.type).toBe('ranch.product');
    const nest = inside.spot('nest.1')!;
    expect(floor[0]).toMatchObject({ tx: nest.tx, ty: nest.ty + 1 });
    hold(me, 'grain_mash', 1);
    me.inventory.set(0, null);
    expect(await act(t, me, 'interact', inside.id, floor[0]!.tx, floor[0]!.ty, 'up')).toBe(true);
    expect(me.inventory.count('hen_egg') + me.inventory.count('double_yolk_egg')).toBe(1);
    expect(products).toEqual([expect.objectContaining({ animal: 'hen', player: me.id })]);
    expect(xp.some((x) => x.skill === 'farming' && x.amount === 5)).toBe(true);
    expect(R(g).core.s.floor['dev.coop']).toBeUndefined();
    void id;
  });

  it('nightly hunger: no feed -> no product and lower affection', async () => {
    const { t, g } = await ranch();
    const { id } = await g.net.call<{ id: string }>('ranch.buy', { species: 'hen' });
    R(g).core.store.update((d) => { d.animals[id]!.age = 10; d.animals[id]!.affection = 300; });
    await t.endDay();
    expect(R(g).animal(id)!.affection).toBe(300 + HUNGRY + unpettedPenalty(300));
    expect(R(g).animal(id)!.mood).toBe('hungry');
    expect(R(g).core.s.floor['dev.coop']).toBeUndefined();
  });

  it('milk needs the pail; petting is once a day per animal shared by co-op players', async () => {
    const { t, g, me } = await ranch();
    const { id } = await g.net.call<{ id: string }>('ranch.buy', { species: 'shaggy_cow' });
    R(g).core.store.update((d) => { d.animals[id]!.age = 9; d.animals[id]!.ready = { item: 'milk', quality: 1 }; });
    t.frames(30); // reconcile spawns the cow once its map is loaded
    g.systems.get('building').ensureInterior('dev.barn');
    t.frames(30);
    const e = g.world.map('int.barn:dev.barn').entities.find((x) => x.kind === 'animal');
    expect(e).toBeTruthy();
    const tx = Math.floor(e!.x / 16), ty = Math.floor((e!.y - 1) / 16);
    // second player pets first
    t.addPlayer('p2');
    const p2 = g.players.get('p2')!;
    await act(t, p2 as never, 'interact', e!.mapId, tx, ty, 'up');
    expect(R(g).animal(id)!.petted).toBe(true);
    // the local player's interact now opens the card (no double pet)
    await act(t, me, 'interact', e!.mapId, tx, ty, 'up');
    expect(R(g).animal(id)!.petted).toBe(true);
    hold(me, 'milk_pail');
    expect(await act(t, me, 'use', e!.mapId, tx, ty, 'up')).toBe(true);
    expect(me.inventory.count('milk')).toBe(1);
    expect(R(g).animal(id)!.ready).toBeNull();
  });

  it('hatch open on a fair day: grazers go out, graze instead of eating, come home at dusk', async () => {
    const { t, g } = await ranch();
    const { id } = await g.net.call<{ id: string }>('ranch.buy', { species: 'goat' });
    R(g).core.store.update((d) => { d.animals[id]!.age = 9; });
    g.clock.setWeather('clear', 'clear');
    g.clock.set({ minutes: 8 * 60, season: 'spring' });
    R(g).core.setHatch('dev.barn', true);
    for (let i = 0; i < 40 && !R(g).animal(id)!.out; i++) t.advanceMinutes(10);
    expect(R(g).animal(id)!.out).toBe(true);
    t.frames(30);
    expect(g.world.map('dev.ranch').entities.some((e) => e.kind === 'animal' && e.data.aid === id)).toBe(true);
    t.advanceMinutes(4 * 60);
    expect(R(g).animal(id)!.outMin).toBeGreaterThanOrEqual(120);
    g.clock.set({ minutes: 19 * 60 + 40 });
    t.advanceMinutes(10);
    expect(R(g).animal(id)!.out).toBe(false);
    await t.endDay();
    expect(R(g).animal(id)!.last.grazed).toBe(true);
    expect(R(g).animal(id)!.last.ate).toBe(true);
  });

  it('selling removes the animal and pays the shared purse; renaming sticks; save/reload keeps everything', async () => {
    const { t, g } = await ranch();
    const { id } = await g.net.call<{ id: string }>('ranch.buy', { species: 'duck', name: 'Puddle' });
    await g.net.call('ranch.rename', { aid: id, name: 'Admiral' });
    expect(R(g).animal(id)!.name).toBe('Admiral');
    await t.saveAndReload();
    expect(R(g).animal(id)!.name).toBe('Admiral');
    const before = g.wallet.money;
    const { value } = await g.net.call<{ value: number }>('ranch.sell', { aid: id });
    expect(value).toBeGreaterThan(0);
    expect(g.wallet.money).toBe(before + value);
    expect(R(g).animal(id)).toBeUndefined();
  });

  it('koi live in the pond: feed with pellets, visit (pet), collect scales from the basket', async () => {
    const { t, g, me } = await ranch();
    const { id } = await g.net.call<{ id: string }>('ranch.buy', { species: 'koi' });
    const pond = g.systems.get('building').home('dev.koi')!;
    hold(me, 'koi_pellets', 20);
    expect(await act(t, me, 'interact', 'dev.ranch', pond.tx + 2, pond.ty + 3, 'up')).toBe(true);
    expect(R(g).feedIn('dev.koi', 'koi_pellets')).toBe(20);
    me.inventory.set(0, null);
    await act(t, me, 'interact', 'dev.ranch', pond.tx + 2, pond.ty + 3, 'up');
    expect(R(g).animal(id)!.petted).toBe(true);
    for (let n = 0; n < def('koi').matureDays; n++) await t.endDay();
    expect(R(g).core.s.floor['dev.koi']).toHaveLength(1);
    await act(t, me, 'interact', 'dev.ranch', pond.tx + 2, pond.ty + 3, 'up');
    expect(me.inventory.count('koi_scale') + me.inventory.count('koi_pearl')).toBe(1);
  });

  it('ducks out of the coop protect nearby paddy tiles from pests', async () => {
    const c = await setup([building, farming, ranching]);
    const g = c.g;
    g.world.map('dev.ranch');
    g.wallet.add(5000);
    const { id } = await g.net.call<{ id: string }>('ranch.buy', { species: 'duck' });
    const f = g.systems.get('farming') as unknown as { pestProtection(m: string, x: number, y: number): number };
    expect(f.pestProtection('dev.ranch', 15, 16)).toBe(0);
    R(g).core.store.update((d) => { d.animals[id]!.out = true; });
    expect(f.pestProtection('dev.ranch', 15, 16)).toBe(1);
    expect(f.pestProtection('dev.ranch', 44, 30)).toBe(0);
  });
});
