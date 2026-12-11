import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import { TILE, type Dir } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import terrains from '@/content/terrains/base';
import trees from '@/content/trees/wild';
import fruitTrees from '@/content/trees/fruit';
import nodes from '@/content/nodes/wild';
import forage from '@/content/forage/wild';
import nodeObjects from '@/content/objects/wild_nodes';
import forageObjects from '@/content/objects/wild_forage';
import treeObjects from '@/content/objects/trees';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from '@/engine/players/player';
import resources from './index';
import { flushTimers } from './local';
import { BUDGETS, spawnForage } from './forage';
import { treesOvernight } from './growth';
import { regrowLitter, litterCap } from './regrowth';
import { resStore } from './state';
import { POWER_SHARE } from './util';

const tool = (id: string, kind: ItemDef['tool'] extends infer T ? T extends { kind: infer K } ? K : never : never, tier: number, power: number): ItemDef =>
  ({ id, name: id, description: '', category: 'tool', price: 0, tool: { kind, tier, power, energy: 0 } } as ItemDef);
const ITEMS: ItemDef[] = [
  tool('axe_worn', 'axe', 0, 2), tool('axe_iron', 'axe', 2, 5), tool('pickaxe_worn', 'pickaxe', 0, 2), tool('pickaxe_iron', 'pickaxe', 2, 5),
  tool('sickle_worn', 'sickle', 0, 1), tool('hoe_worn', 'hoe', 0, 1), tool('bug_net', 'net', 0, 1),
  { id: 'tapper', name: 'Tapper', description: '', category: 'craftable', price: 10 },
  { id: 'maple_key', name: 'Maple Key', description: '', category: 'seed', price: 5 },
];

const TEST_MAP: MapDef = {
  id: 'test.res', name: 'Res', kind: 'outdoor', region: 'forest', width: 30, height: 20,
  build(m) { m.fill('grass'); m.rect('water_pond', 24, 14, 5, 4); m.spot('default', 5, 10, 'down'); },
};
const FARM_MAP: MapDef = { id: 'test.farm', name: 'Farm', kind: 'outdoor', region: 'farm', width: 30, height: 20, build(m) { m.fill('grass'); m.spot('default', 2, 2); } };

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.trees.define([...trees, ...fruitTrees]);
    content.nodes.define(nodes);
    content.forage.define(forage);
    content.objects.define([...nodeObjects, ...forageObjects, ...treeObjects] as ObjectDef[]);
    content.maps.define([TEST_MAP, FARM_MAP]);
  } finally { console.warn = warn; }
});

async function setup(seed = 7): Promise<{ t: TestGame; g: Game; me: Player; map: IMap }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, resources], items: ITEMS, seed, params: { map: 'test.res' } });
  const g = t.game;
  const me = g.player as Player;
  if (me.mapId !== 'test.res') g.world.teleport(me.entity, 'test.res', 5 * TILE + 8, 10 * TILE + 14);
  t.frames(2);
  return { t, g, me, map: g.world.map('test.res') };
}

function place(g: Game, e: Entity, tx: number, ty: number, facing: Dir): void {
  g.world.teleport(e, 'test.res', tx * TILE + TILE / 2, ty * TILE + TILE - 2, facing);
  e.facing = facing;
}
const hold = (p: Player, id: string, qty = 1) => p.inventory.set(0, { id, qty });
const use = (g: Game, tx: number, ty: number) => g.net.call<{ handled: boolean }>('player.use', { tx, ty });
const interact = (g: Game, tx: number, ty: number) => g.net.call<{ handled: boolean }>('player.interact', { tx, ty });
const drops = (map: IMap, id?: string) => map.entities.filter((e) => e.kind === 'drop' && (!id || e.data.item === id)).reduce((n, e) => n + (e.data.qty as number), 0);
const clearForage = (map: IMap) => { for (const o of map.objectsOf('forage')) map.removeObject(o); };

describe('resources: nodes', () => {
  it('needs the right tool and tier; hp falls by tool power; breaks with drops, xp and an event', async () => {
    const { t, g, me, map } = await setup();
    clearForage(map);
    map.placeObject('node.boulder', 8, 9);
    place(g, me.entity, 7, 10, 'right');
    const xp = t.record('skill:xp'), broken = t.record('node:broken');
    hold(me, 'pickaxe_worn');
    await use(g, 8, 10);
    expect(map.objectAt(8, 10)?.state.thunk).toBe(1);           // worn pick cannot touch a boulder (needs iron)
    expect(map.objectAt(8, 10)?.state.hp).toBeUndefined();
    hold(me, 'axe_iron');
    await use(g, 8, 10);                                          // wrong tool kind: thunk too
    expect(map.objectAt(8, 10)?.state.thunk).toBe(2);
    hold(me, 'pickaxe_iron');
    await use(g, 8, 10);
    expect(map.objectAt(8, 10)?.state.hp).toBe(12 - 5 * POWER_SHARE);   // 3.75 per iron swing
    await use(g, 8, 10);
    await use(g, 8, 10);
    await use(g, 8, 10);
    expect(map.objectAt(8, 10)).toBeUndefined();
    expect(drops(map, 'stone')).toBeGreaterThanOrEqual(14);
    expect(broken).toEqual([{ player: me.id, node: 'node.boulder', mapId: 'test.res', tx: 8, ty: 9 }]);
    expect(xp.some((x) => x.skill === 'delving' && x.amount === 15)).toBe(true);
    expect(t.errors).toEqual([]);
  });

  it('weeds break to any tool; the sickle sweeps an arc', async () => {
    const { g, me, map } = await setup();
    clearForage(map);
    for (const x of [9, 10, 11]) map.placeObject('node.weeds', x, 12);
    place(g, me.entity, 10, 11, 'down');
    hold(me, 'sickle_worn');
    await use(g, 10, 12);
    expect([9, 10, 11].map((x) => map.objectAt(x, 12))).toEqual([undefined, undefined, undefined]);
    map.placeObject('node.weeds', 10, 12);
    hold(me, 'hoe_worn');
    await use(g, 10, 12);
    expect(map.objectAt(10, 12)).toBeUndefined();
  });

  it('two players hitting the same node: hp is shared, one break, one set of drops', async () => {
    const { t, g, me, map } = await setup();
    clearForage(map);
    map.placeObject('node.rock_large', 10, 10);
    t.addPlayer('p2');
    const p2 = g.players.get('p2') as Player;
    place(g, me.entity, 9, 10, 'right');
    place(g, p2.entity, 11, 10, 'left');
    hold(me, 'pickaxe_worn'); hold(p2, 'pickaxe_worn');
    const broken = t.record('node:broken');
    await use(g, 10, 10);                                         // 3 - 1.5 = 1.5
    expect(map.objectAt(10, 10)?.state.hp).toBe(1.5);
    await t.actAs('p2', 'player.use', { tx: 10, ty: 10 });        // p2 breaks it
    expect(map.objectAt(10, 10)).toBeUndefined();
    const r = await use(g, 10, 10);                               // nothing left to hit
    expect(r.handled).toBe(false);
    expect(broken.map((b) => b.player)).toEqual(['p2']);
    expect(drops(map, 'stone')).toBeGreaterThanOrEqual(3);
    expect(drops(map, 'stone')).toBeLessThanOrEqual(5);
  });
});

describe('resources: trees', () => {
  it('chops a mature tree: hp, fall, stump, delayed drops incl. seeds, then the stump', async () => {
    const { t, g, me, map } = await setup();
    clearForage(map);
    map.placeObject('tree.maple', 10, 8, {});
    place(g, me.entity, 9, 8, 'right');
    hold(me, 'axe_worn');
    const felled = t.record('tree:felled');
    for (let i = 0; i < 7; i++) await use(g, 10, 8);            // 12 hp / 1.5 per worn swing (8 swings)
    expect(map.objectAt(10, 8)?.state.hp).toBe(1.5);
    expect(map.objectAt(10, 8)?.state.hd).toBe(1);               // player on the left: falls right
    await use(g, 10, 8);
    const stump = map.objectAt(10, 8)!;
    expect(stump.state.stump).toBe(true);
    expect(stump.state.fd).toBe(1);
    expect(felled).toEqual([{ player: me.id, tree: 'maple', mapId: 'test.res' }]);
    expect(drops(map, 'wood')).toBe(0);                          // drops land with the canopy
    t.run(1);
    flushTimers(g);
    expect(drops(map, 'wood') + me.inventory.count('wood')).toBeGreaterThanOrEqual(8);
    for (let i = 0; i < 3; i++) await use(g, 10, 8);            // stump hp 4
    expect(map.objectAt(10, 8)).toBeUndefined();
  });

  it('grows overnight through its stages, not in winter for deciduous trees, and not when crowded', async () => {
    const { g, map } = await setup();
    clearForage(map);
    const sprout = map.placeObject('tree.birch', 4, 4, { stage: 0, days: 0 })!;
    const rng = g.rng.stream('t');
    for (let d = 1; d <= 3; d++) treesOvernight(g, map, d, rng);
    expect(map.object(sprout.uid)!.state.stage).toBe(1);        // birch stage 0 lasts 3 days
    const winterDay = 3 * 28 + 1;
    const w = map.placeObject('tree.birch', 14, 4, { stage: 0, days: 0 })!;
    for (let d = 0; d < 6; d++) treesOvernight(g, map, winterDay + d, rng);
    expect(map.object(w.uid)!.state.stage ?? 0).toBe(0);
    const p = map.placeObject('tree.pine', 20, 4, { stage: 0, days: 0 })!;   // evergreen grows in winter
    for (let d = 0; d < 3; d++) treesOvernight(g, map, winterDay + d, rng);
    expect(map.object(p.uid)!.state.stage).toBe(1);
    // crowded: a young tree next to a mature one never matures
    map.placeObject('tree.maple', 4, 12, {});
    const y = map.placeObject('tree.maple', 5, 12, { stage: 2, days: 0 })!;
    for (let d = 1; d < 40; d++) treesOvernight(g, map, d, rng);
    expect(map.object(y.uid)!.state.stage).toBe(2);
  });

  it('fruit trees bear one fruit a day in season (max 3) and pick with quality by age', async () => {
    const { t, g, me, map } = await setup();
    clearForage(map);
    const plum = map.placeObject('tree.plum', 10, 6, { stage: 4, age: 130 })!;   // plum fruits in spring
    const rng = g.rng.stream('f');
    for (let d = 1; d <= 5; d++) treesOvernight(g, map, d, rng);
    expect(map.object(plum.uid)!.state.fruit).toBe(3);
    treesOvernight(g, map, 28 + 1, rng);                          // summer: fruit drops off
    expect(map.object(plum.uid)!.state.fruit).toBe(0);
    for (let d = 2; d <= 3; d++) treesOvernight(g, map, d, rng);
    place(g, me.entity, 10, 7, 'up');
    const fruitId = g.content.trees.get('plum').fruit!.item;
    await interact(g, 10, 6);
    expect(me.inventory.count(fruitId)).toBe(2);
    expect(me.inventory.slots.find((s) => s?.id === fruitId)?.quality).toBe(2);
    expect(map.object(plum.uid)!.state.fruit).toBe(0);
    expect(t.errors).toEqual([]);
  });

  it('a tapper on a mature tappable tree is ready after tap.days and is collected', async () => {
    const { g, me, map } = await setup();
    clearForage(map);
    const maple = map.placeObject('tree.maple', 12, 6, {})!;
    place(g, me.entity, 12, 7, 'up');
    hold(me, 'tapper');
    await use(g, 12, 6);
    expect(map.object(maple.uid)!.state.tapped).toBe('tapper.wood');
    expect(me.inventory.count('tapper')).toBe(0);
    const rng = g.rng.stream('tap');
    for (let d = 1; d < 8; d++) treesOvernight(g, map, d, rng);
    expect(map.object(maple.uid)!.state.tapReady).toBeUndefined();
    treesOvernight(g, map, 8, rng);                                // maple syrup every 8 days
    expect(map.object(maple.uid)!.state.tapReady).toBe(true);
    await interact(g, 12, 6);
    expect(me.inventory.count('maple_syrup')).toBe(1);
    expect(map.object(maple.uid)!.state.tapReady).toBeUndefined();
    // a sapling refuses a tapper
    map.placeObject('tree.maple', 16, 6, { stage: 1 });
    hold(me, 'tapper');
    place(g, me.entity, 16, 7, 'up');
    await use(g, 16, 6);
    expect(me.inventory.count('tapper')).toBe(1);
  });

  it('plants a seed on open ground with free neighbours', async () => {
    const { g, me, map } = await setup();
    clearForage(map);
    place(g, me.entity, 6, 6, 'down');
    hold(me, 'maple_key', 2);
    await use(g, 6, 7);
    expect(map.objectAt(6, 7)?.state).toMatchObject({ tree: 'maple', stage: 0 });
    place(g, me.entity, 7, 6, 'down');
    await use(g, 7, 7);                                            // next to the first one: refused
    expect(map.objectAt(7, 7)).toBeUndefined();
    expect(me.inventory.count('maple_key')).toBe(1);
  });
});

describe('resources: forage', () => {
  async function spawnIn(seed: number, season: 'spring' | 'autumn', weather: 'clear' | 'mist', mapId = 'test.res') {
    const { g } = await setup(seed);
    g.clock.set({ season, day: 3 });
    g.clock.setWeather(weather);
    const map = g.world.map(mapId);
    clearForage(map);
    const n = spawnForage(g, map, g.clock.dayIndex, season, g.rng.stream(`forage:${mapId}:${g.clock.dayIndex}`));
    return { g, map, n, list: map.objectsOf('forage').map((o) => `${o.state.item}@${o.tx},${o.ty}`).sort() };
  }

  it('is deterministic per seed/day and respects the budget', async () => {
    const a = await spawnIn(3, 'spring', 'clear');
    const b = await spawnIn(3, 'spring', 'clear');
    expect(a.list).toEqual(b.list);
    expect(a.n).toBeGreaterThanOrEqual(BUDGETS.cedarhush.min);
    expect(a.n).toBeLessThanOrEqual(BUDGETS.cedarhush.max);
    const spring = new Set(['fiddlehead', 'hollow_leek', 'wardwort']);
    for (const o of a.map.objectsOf('forage')) expect(spring.has(o.state.item as string)).toBe(true);
  });

  it('season and mist change what spawns; the cap holds', async () => {
    const au = await spawnIn(4, 'autumn', 'clear');
    const autumn = new Set(['wild_chestnut', 'pine_nut', 'russet_bolete', 'climbing_grape', 'ember_leaf', 'wardwort']);
    for (const o of au.map.objectsOf('forage')) expect(autumn.has(o.state.item as string)).toBe(true);
    const mist = await spawnIn(4, 'spring', 'mist');
    expect(mist.n).toBeGreaterThanOrEqual(BUDGETS.cedarhush.min + BUDGETS.cedarhush.mist);
    // cap
    for (let i = 0; i < 10; i++) spawnForage(mist.g, mist.map, mist.g.clock.dayIndex, 'spring', mist.g.rng.stream(`x${i}`));
    expect(mist.map.objectsOf('forage').length).toBe(BUDGETS.cedarhush.cap);
  });

  it('picking gives the item, xp and an event', async () => {
    const { t, g, me, map } = await setup();
    clearForage(map);
    map.placeObject('forage.pickup', 8, 10, { item: 'fiddlehead', quality: 0, rule: 'fiddlehead', day: g.clock.dayIndex });
    place(g, me.entity, 8, 9, 'down');
    const picked = t.record('forage:picked');
    me.inventory.set(0, null);
    await interact(g, 8, 10);
    expect(me.inventory.count('fiddlehead')).toBe(1);
    expect(picked).toEqual([{ player: me.id, item: 'fiddlehead', mapId: 'test.res' }]);
    expect(map.objectAt(8, 10)).toBeUndefined();
  });

  it('spawns on day start and expires stale forage', async () => {
    const { t, g } = await setup();
    const map = g.world.map('test.res');
    const day0 = resStore(g)!.value.days['test.res'];
    expect(day0).toBe(g.clock.dayIndex);
    map.placeObject('forage.pickup', 3, 3, { item: 'fiddlehead', quality: 0, rule: 'fiddlehead', day: g.clock.dayIndex });
    for (let i = 0; i < 3; i++) await t.endDay();
    expect(resStore(g)!.value.days['test.res']).toBe(g.clock.dayIndex);
    expect(map.objectAt(3, 3)).toBeUndefined();                    // older than 3 days
    expect(map.objectsOf('forage').length).toBeLessThanOrEqual(BUDGETS.cedarhush.cap);
  });
});

describe('resources: regrowth', () => {
  it('litter is capped, never in winter for weeds, and off tilled soil', async () => {
    const { g } = await setup();
    const farm = g.world.map('test.farm');
    farm.setTile('soil', 5, 5, { tilled: true });
    for (let d = 0; d < 40; d++) regrowLitter(g, farm, 'spring', g.rng.stream(`l${d}`));
    const litter = farm.objectsOf('node');
    expect(litter.length).toBe(litterCap(farm));
    expect(farm.objectAt(5, 5)).toBeUndefined();
    for (const o of litter) farm.removeObject(o);
    for (let d = 0; d < 10; d++) regrowLitter(g, farm, 'winter', g.rng.stream(`w${d}`));
    expect(farm.objectsOf('node').some((o) => o.type === 'node.weeds')).toBe(false);
  });
});

describe('resources: critters', () => {
  it('the bug net catches a critter into the acting player', async () => {
    const { t, g, me } = await setup();
    t.addPlayer('p2');
    const p2 = g.players.get('p2') as Player;
    place(g, p2.entity, 10, 10, 'right');
    hold(p2, 'bug_net');
    expect(g.systems.get('resources').critter('test.res', 'pillstone_woodlouse', 11 * TILE + 8, 10 * TILE + 10)).toBe(true);
    const caught = t.record('critter:caught');
    await t.actAs('p2', 'player.use', { tx: 11, ty: 10 });
    expect(p2.inventory.count('pillstone_woodlouse')).toBe(1);
    expect(me.inventory.count('pillstone_woodlouse')).toBe(0);
    expect(caught.map((c) => c.player)).toEqual(['p2']);
  });
});
