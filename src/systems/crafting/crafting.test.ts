/** Crafting system tests: machines (selection, timing, oxidation, flavour, quality, producers), recipes, stations. */
import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef, MapDef, ObjectDef, RecipeDef } from '@/core/schema';
import { TILE, type Dir } from '@/core/types';
import type { Entity, WorldObject } from '@/core/world';
import terrains from '@/content/terrains/base';
import teaMachines from '@/content/machines/tea';
import artisanMachines from '@/content/machines/artisan';
import machineObjects from '@/content/objects/farm_machines';
import annualCrops from '@/content/crops/annual';
import perennialCrops from '@/content/crops/perennial';
import cropItems from '@/content/items/farm_crops';
import teaItems from '@/content/items/farm_tea';
import artisanItems from '@/content/items/farm_artisan';
import animalItems from '@/content/items/farm_animal';
import treeItems from '@/content/items/farm_trees';
import supplyItems from '@/content/items/farm_supplies';
import machineItems from '@/content/items/farm_machines';
import wildResources from '@/content/items/wild_resources';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from '@/engine/players';
import crafting from './index';
import { basePrice, formatLeft, itemName, selectProcess } from './logic';
import { planCraft } from './plan';

const TOOLS: ItemDef[] = [
  { id: 'pickaxe_worn', name: 'Pick', description: '', category: 'tool', price: 0, tool: { kind: 'pickaxe', tier: 0, energy: 2 } },
  { id: 'recipe_lantern_test', name: 'Recipe: Test Lantern', description: '', category: 'book', price: 50, effect: { id: 'recipe' } },
  { id: 'test_lantern', name: 'Test Lantern', description: '', category: 'craftable', price: 30 },
  { id: 'test_stew', name: 'Test Stew', description: 'Hot.', category: 'cooked', price: 80, quality: true, edible: { energy: 40 } },
  { id: 'test_tea_drink', name: 'Test Brew', description: '', category: 'cooked', price: 60, edible: { energy: 20, drink: true } },
];
const ITEMS: ItemDef[] = [...cropItems, ...teaItems, ...artisanItems, ...animalItems, ...treeItems, ...supplyItems, ...machineItems, ...wildResources, ...TOOLS];

const OBJECTS: ObjectDef[] = [
  ...machineObjects,
  { id: 'yard.compost_bin', name: 'Compost Bin', item: 'yard_compost_bin', behavior: 'compost', remove: 'hand', props: { inputTag: 'crop', inputQty: 5, output: 'loam_fertilizer', outputQty: 2, minutes: 4320 } },
  { id: 'furn.workbench', name: 'Workbench', item: 'workbench', size: [2, 1], behavior: 'station', props: { station: 'workbench' } },
  { id: 'furn.stove', name: 'Stove', item: 'kitchen_stove', size: [2, 1], behavior: 'station', props: { station: 'kitchen' } },
  { id: 'furn.chest', name: 'Chest', item: 'chest', behavior: 'chest', props: { slots: 36 } },
  { id: 'crop.test', name: 'Crop', behavior: 'crop', solid: false },
];

const MAP: MapDef = {
  id: 'test.craft', name: 'Craft Test', kind: 'outdoor', width: 30, height: 16,
  build(m) { m.fill('grass'); m.spot('default', 2, 2, 'down'); },
};

const RECIPES: RecipeDef[] = [
  { id: 'test_lantern', kind: 'craft', output: { id: 'test_lantern' }, inputs: [{ id: 'wood', qty: 10 }, { id: 'coal', qty: 1 }], station: 'workbench', unlock: { default: true }, group: 'lighting' },
  { id: 'test_stew', kind: 'cook', output: { id: 'test_stew' }, inputs: [{ tag: 'vegetable', qty: 2 }], station: 'kitchen', unlock: { default: true }, group: 'soups' },
  { id: 'skill_thing', kind: 'craft', output: { id: 'test_lantern' }, inputs: [{ id: 'wood', qty: 1 }], unlock: { skill: { id: 'farming', level: 3 } } },
  { id: 'hearts_thing', kind: 'craft', output: { id: 'test_lantern' }, inputs: [{ id: 'wood', qty: 1 }], unlock: { hearts: { npc: 'anselm', min: 2 } } },
  { id: 'flag_thing', kind: 'craft', output: { id: 'test_lantern' }, inputs: [{ id: 'wood', qty: 1 }], unlock: { flag: 'lantern.leaf' } },
  { id: 'quest_thing', kind: 'craft', output: { id: 'test_lantern' }, inputs: [{ id: 'wood', qty: 1 }], unlock: { quest: 'posy_tea' } },
  { id: 'lantern_test', kind: 'craft', output: { id: 'test_lantern' }, inputs: [{ id: 'wood', qty: 1 }], unlock: { shop: 'pantry' } },
  { id: 'test_brew', kind: 'brew', output: { id: 'test_tea_drink' }, inputs: [{ id: 'green_tea', qty: 1 }], station: 'tea_table', unlock: { default: true } },
];

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.maps.define([MAP]);
    content.objects.define(OBJECTS);
    content.machines.define([...teaMachines, ...artisanMachines]);
    content.crops.define([...annualCrops, ...perennialCrops]);
    content.recipes.define(RECIPES);
  } finally { console.warn = warn; }
});

interface Ctx { t: TestGame; g: Game; me: Player; e: Entity }
async function setup(): Promise<Ctx> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, crafting], items: ITEMS, seed: 3, params: { map: 'test.craft' } });
  const g = t.game;
  const me = g.player as Player;
  g.world.teleport(me.entity, 'test.craft', 5 * TILE + 8, 5 * TILE + 14, 'down');
  await t.flush();
  return { t, g, me, e: me.entity };
}
function place(g: Game, e: Entity, tx: number, ty: number, facing: Dir = 'down'): void {
  g.world.teleport(e, 'test.craft', tx * TILE + TILE / 2, ty * TILE + TILE - 2, facing);
  e.facing = facing;
}
const mapOf = (g: Game) => g.world.map('test.craft');
function put(g: Game, type: string, tx: number, ty: number): WorldObject {
  const o = mapOf(g).placeObject(type, tx, ty);
  if (!o) throw new Error(`could not place ${type}`);
  return o;
}
/** Give and hold an item (puts it in hotbar slot 11). */
function hold(me: Player, id: string, qty: number, quality?: 0 | 1 | 2 | 3): void {
  me.inventory.set(11, { id, qty, ...(quality ? { quality } : {}) });
  me.setHotbar(11);
}
const interact = (g: Game, tx: number, ty: number) => g.net.call<{ handled: boolean }>('player.interact', { tx, ty });
const useAt = (g: Game, tx: number, ty: number) => g.net.call<{ handled: boolean }>('player.use', { tx, ty });
const obj = (g: Game, o: WorldObject) => mapOf(g).object(o.uid)!;
const notes = (g: Game): { text: string }[] => (g.players as unknown as { notifications: { text: string }[] }).notifications;
const setTime = (g: Game, minutes: number) => g.clock.set({ minutes });

// ------------------------------------------------------------------------------------------------ pure logic
describe('selection order (economy.md / row.ts contract)', () => {
  const items = () => content.items;
  it('specific ids win over tag catch-alls, extras decide', async () => {
    await setup();
    const crock = content.machines.get('machine.pickling_crock');
    const withChili = selectProcess(crock, { id: 'cabbage', qty: 1 }, items(), { has: () => true });
    expect(withChili.ok && withChili.process.output.id).toBe('ember_kraut');
    const noChili = selectProcess(crock, { id: 'cabbage', qty: 1 }, items(), { has: (i) => i.id !== 'chili' });
    expect(noChili.ok && noChili.process.output.id).toBe('pickles');
    const rack = content.machines.get('machine.withering_rack');
    expect(selectProcess(rack, { id: 'tea_bud', qty: 2 }, items()).ok).toBe(true);
    const one = selectProcess(rack, { id: 'tea_bud', qty: 1 }, items());
    expect(one.ok ? 'ok' : one.reason).toBe('qty');
    const basket = content.machines.get('machine.oxidation_basket');
    const b = selectProcess(basket, { id: 'rolled_leaf', qty: 1 }, items(), { pick: 'elapsed' });
    expect(b.ok && b.process.minutes).toBe(15 * 60); // the longest is started
  });

  it('flavoured names and prices match economy.md', async () => {
    await setup();
    const its = content.items;
    expect(itemName(its, { id: 'pickles', meta: { of: 'cabbage' } })).toBe('Pickled Mistheart Cabbage');
    // formulas from content (flavored mult/add; balance tunes them): price = source × mult + add
    const fl = (id: string, of: string) => Math.round(its.get(of).price * its.get(id).flavored!.mult + its.get(id).flavored!.add);
    expect(basePrice(its, { id: 'pickles', meta: { of: 'cabbage' } })).toBe(fl('pickles', 'cabbage'));
    expect(itemName(its, { id: 'honey', meta: { of: 'poppy' } })).toBe('Lantern Poppy Honey');
    expect(basePrice(its, { id: 'honey', meta: { of: 'poppy' } })).toBe(fl('honey', 'poppy'));
    expect(basePrice(its, { id: 'preserves', meta: { of: 'plum' } })).toBe(fl('preserves', 'plum'));
    expect(basePrice(its, { id: 'fruit_wine', meta: { of: 'plum' } })).toBe(fl('fruit_wine', 'plum'));
    expect(formatLeft(120)).toBe('2h left');
    expect(formatLeft(30)).toBe('30m left');
    expect(formatLeft(1440 * 10)).toBe('10 days left');
  });
});

// ------------------------------------------------------------------------------------------------ machines in the world
describe('machines', () => {
  it('loads from the held item, works across the night and survives save/load', async () => {
    const { t, g, me } = await setup();
    const rack = put(g, 'machine.withering_rack', 5, 6);
    place(g, me.entity, 5, 5);
    setTime(g, 20 * 60);
    hold(me, 'tea_leaf', 7, 2);
    await useAt(g, 5, 6);
    expect(obj(g, rack).state.process).toBe(2);
    expect(me.inventory.get(11)).toEqual({ id: 'tea_leaf', qty: 4, quality: 2 });
    expect(g.systems.get('crafting').machinePhase(obj(g, rack))).toBe('working');
    await t.saveAndReload();
    expect(g.systems.get('crafting').machinePhase(mapOf(g).object(rack.uid)!)).toBe('working');
    await t.endDay();
    await t.flush();
    const r2 = mapOf(g).object(rack.uid)!;
    expect(g.systems.get('crafting').machinePhase(r2)).toBe('done');
    expect(r2.state.ready).toBe(true);
    const me2 = g.player as Player;
    place(g, me2.entity, 5, 5);
    const crafted = t.record('item:crafted');
    const xp = t.record('skill:xp');
    me2.setHotbar(0);
    await interact(g, 5, 6);
    expect(me2.inventory.count('withered_leaf')).toBe(1);
    expect(me2.inventory.slots.find((s) => s?.id === 'withered_leaf')?.quality).toBe(2); // quality carried
    expect(crafted[0]).toMatchObject({ item: 'withered_leaf', kind: 'machine', qty: 1 });
    expect(xp[0]).toMatchObject({ skill: 'teacraft' });
    expect(mapOf(g).object(rack.uid)!.state.process).toBeUndefined();
    expect(t.errors).toEqual([]);
  });

  it('oxidation basket: WHEN you collect decides green / oolong / black', async () => {
    const { g, me } = await setup();
    const baskets = [put(g, 'machine.oxidation_basket', 4, 6), put(g, 'machine.oxidation_basket', 5, 6), put(g, 'machine.oxidation_basket', 6, 6)];
    place(g, me.entity, 5, 5);
    setTime(g, 7 * 60);
    for (const b of baskets) { hold(me, 'rolled_leaf', 1); await useAt(g, b.tx, b.ty); }
    expect(me.inventory.count('rolled_leaf')).toBe(0);
    g.clock.advance(60); // 1 h: too early -> the rolled leaf comes back
    me.setHotbar(0);
    await interact(g, 4, 6);
    expect(me.inventory.count('rolled_leaf')).toBe(1);
    g.clock.advance(4 * 60); // 5 h: half-oxidised (oolong stage)
    await interact(g, 5, 6);
    expect(me.inventory.count('oxidised_leaf_light')).toBe(1);
    expect(obj(g, baskets[2]).state.stage).toBe(0); // the tick advanced the stage (chime)
    g.clock.advance(11 * 60); // 16 h: full (black)
    await interact(g, 6, 6);
    expect(me.inventory.count('oxidised_leaf_full')).toBe(1);
  });

  it('flavour, extras and the furnace fuel rule', async () => {
    const { g, me } = await setup();
    const crock = put(g, 'machine.pickling_crock', 5, 6);
    const furnace = put(g, 'machine.furnace', 6, 6);
    place(g, me.entity, 5, 5);
    hold(me, 'cabbage', 1, 3);
    await useAt(g, 5, 6);
    expect(obj(g, crock).state.output).toEqual({ id: 'pickles', qty: 1, quality: 3, meta: { of: 'cabbage' } });
    hold(me, 'copper_ore', 5);
    await useAt(g, 6, 6);
    expect(obj(g, furnace).state.process).toBeUndefined(); // no coal
    expect(notes(g).at(-1)?.text ?? '').toMatch(/Coal/);
    me.give('coal', 1);
    hold(me, 'copper_ore', 5);
    await useAt(g, 6, 6);
    expect(obj(g, furnace).state.output).toEqual({ id: 'copper_bar', qty: 1 });
    expect(me.inventory.count('coal')).toBe(0);
  });

  it('picking up a working machine returns the input; a tool picks it up', async () => {
    const { g, me } = await setup();
    const crock = put(g, 'machine.pickling_crock', 5, 6);
    place(g, me.entity, 5, 5);
    hold(me, 'radish', 3);
    await useAt(g, 5, 6);
    expect(me.inventory.count('radish')).toBe(2);
    hold(me, 'pickaxe_worn', 1);
    await useAt(g, 5, 6);
    expect(mapOf(g).object(crock.uid)).toBeUndefined();
    expect(me.inventory.count('radish')).toBe(1); // radish in slot 11 was replaced by the pick; the refunded one came back
    expect(me.inventory.count('pickling_crock')).toBe(1);
  });

  it('two players share one machine: busy for the second, anyone may collect', async () => {
    const { t, g, me } = await setup();
    const churn = put(g, 'machine.churn', 5, 6);
    place(g, me.entity, 5, 5);
    t.addPlayer('p2');
    const p2 = g.players.get('p2') as Player;
    place(g, p2.entity, 6, 5);
    hold(me, 'milk', 1);
    await useAt(g, 5, 6);
    p2.inventory.set(11, { id: 'milk', qty: 1 }); p2.setHotbar(11);
    await t.actAs('p2', 'player.use', { tx: 5, ty: 6 });
    expect(p2.inventory.count('milk')).toBe(1); // refused: busy
    g.clock.advance(3 * 60);
    p2.setHotbar(0);
    const crafted = t.record('item:crafted');
    await t.actAs('p2', 'player.interact', { tx: 5, ty: 6 });
    expect(p2.inventory.count('butter')).toBe(1);
    expect(me.inventory.count('butter')).toBe(0);
    expect(crafted[0].player).toBe('p2');
    expect(obj(g, churn).state.input).toBeUndefined();
  });

  it('interacting with empty hands loads directly, or offers a picker when several stacks fit', async () => {
    const { g, me } = await setup();
    const crock = put(g, 'machine.pickling_crock', 5, 6);
    place(g, me.entity, 5, 5);
    me.setHotbar(10);
    me.give('radish', 2);
    await interact(g, 5, 6);
    expect(obj(g, crock).state.input).toMatchObject({ id: 'radish', qty: 1 });
    const crock2 = put(g, 'machine.pickling_crock', 6, 6);
    me.give('carrot', 1);
    await interact(g, 6, 6);
    expect(obj(g, crock2).state.input).toBeUndefined(); // picker requested instead
    await g.net.call('crafting.load', { map: 'test.craft', uid: crock2.uid, slot: me.inventory.slots.findIndex((s) => s?.id === 'carrot') });
    expect(obj(g, crock2).state.input).toMatchObject({ id: 'carrot' });
  });

  it('bee hive produces honey flavoured by the nearest grown flower; compost bin', async () => {
    const { g, me } = await setup();
    const hive = put(g, 'machine.bee_hive', 5, 6);
    mapOf(g).placeObject('crop.test', 8, 6, { crop: 'poppy', stage: 4 });
    expect(obj(g, hive).state.doneAt).toBe(obj(g, hive).state.startedAt as number + 4 * 1440);
    place(g, me.entity, 5, 5);
    g.clock.advance(60);
    g.clock.set({ day: g.clock.day + 4 });
    g.clock.advance(10);
    expect(obj(g, hive).state.ready).toBe(true);
    await interact(g, 5, 6);
    const honey = me.inventory.slots.find((s) => s?.id === 'honey');
    expect(honey?.meta).toEqual({ of: 'poppy' });
    expect(obj(g, hive).state.startedAt).toBeDefined(); // a new cycle started

    const bin = put(g, 'yard.compost_bin', 6, 6);
    hold(me, 'radish', 5);
    await useAt(g, 6, 6);
    expect(obj(g, bin).state.output).toEqual({ id: 'loam_fertilizer', qty: 2 });
  });
});

// ------------------------------------------------------------------------------------------------ recipes
describe('recipes', () => {
  it('default recipes are known; unlocks follow skill, hearts, flag, quest and scrolls', async () => {
    const { t, g, me } = await setup();
    const api = g.systems.get('crafting');
    const cond = g.conditions as unknown as { resolver(k: string, fn: unknown): void };
    let farming = 0, hearts = 0, quest = 'active';
    cond.resolver('skill', () => farming);
    cond.resolver('hearts', () => hearts);
    cond.resolver('quest', () => quest);
    expect(api.knows(me, 'test_lantern')).toBe(true);
    expect(api.knows(me, 'skill_thing')).toBe(false);
    farming = 3;
    g.events.emit('skill:xp', { player: me.id, skill: 'farming', amount: 10 });
    expect(api.knows(me, 'skill_thing')).toBe(true);
    expect(notes(g).some((n) => n.text.includes('New recipe learned'))).toBe(true);
    hearts = 2;
    g.events.emit('npc:hearts', { player: me.id, npc: 'anselm', hearts: 2 });
    expect(api.knows(me, 'hearts_thing')).toBe(true);
    g.flags.set('lantern.leaf');
    await t.flush();
    expect(api.knows(me, 'flag_thing')).toBe(true);
    quest = 'done';
    g.events.emit('quest:completed', { quest: 'posy_tea' });
    expect(api.knows(me, 'quest_thing')).toBe(true);
    // Shop purchase of a recipe scroll
    expect(api.knows(me, 'lantern_test')).toBe(false);
    me.give('recipe_lantern_test', 1);
    g.events.emit('item:bought', { player: me.id, item: 'recipe_lantern_test', qty: 1, cost: 100, shop: 'pantry' });
    expect(api.knows(me, 'lantern_test')).toBe(true);
    expect(me.inventory.count('recipe_lantern_test')).toBe(0);
    await t.saveAndReload();
    expect(g.systems.get('crafting').knows('p1', 'skill_thing') || g.systems.get('crafting').knows(g.player, 'skill_thing')).toBe(true);
  });

  it('crafts at a station from the bag first, then chests within 5 tiles', async () => {
    const { t, g, me } = await setup();
    put(g, 'furn.workbench', 5, 6);
    const near = mapOf(g).placeObject('furn.chest', 9, 6, { items: [{ id: 'wood', qty: 30 }, { id: 'coal', qty: 2 }, ...new Array(34).fill(null)] })!;
    const far = mapOf(g).placeObject('furn.chest', 16, 6, { items: [{ id: 'wood', qty: 99 }, ...new Array(35).fill(null)] })!;
    place(g, me.entity, 5, 5);
    me.give('wood', 4);
    const res = await g.net.call<{ qty: number; fromChests: number }>('crafting.craft', { recipe: 'test_lantern', station: 'workbench', times: 2 });
    expect(res.qty).toBe(2);
    expect(me.inventory.count('wood')).toBe(0);
    expect((mapOf(g).object(near.uid)!.state.items as { qty: number }[])[0].qty).toBe(30 - 16);
    expect((mapOf(g).object(far.uid)!.state.items as { qty: number }[])[0].qty).toBe(99);
    expect(me.inventory.count('test_lantern')).toBe(2);
    expect(res.fromChests).toBe(16 + 2);
    // Not at the station: refused
    place(g, me.entity, 20, 12);
    await expect(g.net.call('crafting.craft', { recipe: 'test_lantern', station: 'workbench' })).rejects.toThrow(/station/);
    // Unknown recipe refused
    place(g, me.entity, 5, 5);
    await expect(g.net.call('crafting.craft', { recipe: 'skill_thing', station: 'workbench' })).rejects.toThrow(/know/);
    expect(t.errors.filter((e) => !String(e.message ?? e).match(/station|know/))).toEqual([]);
  });

  it('cooked dish quality = average ingredient quality; first-time bonus xp', async () => {
    const { t, g, me } = await setup();
    put(g, 'furn.stove', 5, 6);
    place(g, me.entity, 5, 5);
    me.give('radish', 1, { quality: 3 });
    me.give('carrot', 1);
    const xp = t.record('skill:xp');
    const plan = planCraft(content.recipes.get('test_stew'), 1, [{ key: 'bag', label: 'bag', slots: me.inventory.slots }], content.items);
    expect(plan.ok).toBe(true);
    const res = await g.net.call<{ quality: number; first: boolean }>('crafting.craft', { recipe: 'test_stew', station: 'kitchen' });
    expect(res.quality).toBe(2); // (3 + 0) / 2 rounds to superb
    expect(res.first).toBe(true);
    expect(xp[0].amount).toBeGreaterThan(10);
    expect(me.inventory.slots.find((s) => s?.id === 'test_stew')?.quality).toBe(2);
  });

  it('tag ingredients honour the player pick', async () => {
    await setup();
    const slots = [{ id: 'radish', qty: 5 }, { id: 'carrot', qty: 5 }];
    const src = [{ key: 'bag', label: 'bag', slots }];
    const auto = planCraft(content.recipes.get('test_stew'), 1, src, content.items);
    expect(auto.parts[0].takes[0].id).toBe('radish'); // cheapest first (radish 40 < carrot 55)
    const picked = planCraft(content.recipes.get('test_stew'), 1, src, content.items, { 0: 'carrot' });
    expect(picked.parts[0].takes[0].id).toBe('carrot');
    expect(auto.parts[0].options.map((o) => o.id)).toEqual(['radish', 'carrot']);
  });
});
