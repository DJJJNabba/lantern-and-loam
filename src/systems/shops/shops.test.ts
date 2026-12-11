import { describe, expect, it } from 'vitest';
import { createTestGame, type TestGame } from '@/kernel/testing';
import type { ItemDef } from '@/core/schema/item';
import type { ShopDef } from '@/core/schema/craft';
import toolDefs from '@/content/items/tools';
import mineralDefs from '@/content/items/depths_minerals';
import shops from './index';
import { defineSystem } from '@/core/game';
import type { IMap } from '@/core/world';
import { findCounter } from './counter';
import { buyPrice, matchesSelector, sellPrice } from './pricing';
import { describeHours, spansFor, timeStatus } from './hours';
import { hash01, keyCondition, rollKeyed } from './stock';
import { GEODE_TABLES, nextUpgrade, rollGeode } from './upgrades';

const ITEMS: ItemDef[] = [
  { id: 'radish_seeds', name: 'Radish Seeds', description: 'x', category: 'seed', price: 10, buyPrice: 20, tags: ['seed'] },
  { id: 'kale_seeds', name: 'Kale Seeds', description: 'x', category: 'seed', price: 30 },
  { id: 'radish', name: 'Radish', description: 'x', category: 'crop', price: 40, quality: true, tags: ['crop', 'vegetable'] },
  { id: 'trout', name: 'Trout', description: 'x', category: 'fish', price: 100, tags: ['fish'] },
  { id: 'pebble', name: 'Pebble', description: 'x', category: 'resource', price: 2 },
  { id: 'lucky_charm', name: 'Lucky Charm', description: 'x', category: 'charm', price: 900, stack: 1 },
  { id: 'noodles', name: 'Noodles', description: 'x', category: 'cooked', price: 60, edible: { energy: 50, health: 20 } },
  { id: 'preserve', name: '{0} Preserve', description: 'x', category: 'artisan', price: 1, flavored: { name: '{0} Preserve', mult: 2, add: 40 } },
];

const GENERAL: ShopDef = {
  id: 't_general', name: 'Test Pantry', hours: [540, 1020], closed: [6],
  stock: [
    { item: 'radish_seeds', when: { season: 'spring' } },
    { item: 'kale_seeds', when: { season: 'winter' } },
    { item: 'lucky_charm', stock: 2 },
    { item: 'pebble', price: 5 },
    { item: 'noodles' },
  ],
  buys: { match: ['crop', 'tag:fish', 'category:artisan'], mult: 1 },
  greet: ['Hello!'],
};
const FORGE: ShopDef = { id: 'forge', name: 'Test Forge', hours: [480, 1020], stock: [{ item: 'copper_bar', price: 200 }] };

async function setup(): Promise<TestGame> {
  const t = await createTestGame({ systems: [shops], items: [...ITEMS, ...(toolDefs as ItemDef[]), ...(mineralDefs as ItemDef[])] });
  t.game.content.shops.define([GENERAL, FORGE]);
  t.game.clock.set({ minutes: 600 });
  t.game.wallet.spend(t.game.wallet.money);
  t.record('item:bought'); t.record('item:sold'); t.record('item:eaten');
  return t;
}
const call = <R = unknown>(t: TestGame, id: string, a: unknown) => t.game.net.call<R>(id, a);

describe('pricing', () => {
  const shop = GENERAL;
  it('matches selectors', () => {
    expect(matchesSelector(ITEMS[2]!, 'crop')).toBe(true);
    expect(matchesSelector(ITEMS[2]!, 'tag:vegetable')).toBe(true);
    expect(matchesSelector(ITEMS[3]!, 'category:fish')).toBe(true);
    expect(matchesSelector(ITEMS[3]!, 'tag:crop')).toBe(false);
  });
  it('buy price: override > buyPrice > price×2, with multiplier', () => {
    expect(buyPrice({ item: 'radish_seeds' }, ITEMS[0])).toBe(20);
    expect(buyPrice({ item: 'kale_seeds' }, ITEMS[1])).toBe(60);
    expect(buyPrice({ item: 'kale_seeds', price: 7 }, ITEMS[1])).toBe(7);
    expect(buyPrice({ item: 'kale_seeds' }, ITEMS[1], 1.5)).toBe(90);
  });
  it('sell price applies quality and the buys multiplier', () => {
    const find = (id: string) => ITEMS.find((i) => i.id === id);
    expect(sellPrice({ id: 'radish', qty: 1 }, ITEMS[2]!, shop, find)).toBe(40);
    expect(sellPrice({ id: 'radish', qty: 1, quality: 3 }, ITEMS[2]!, shop, find)).toBe(80);
    expect(sellPrice({ id: 'radish', qty: 1, quality: 1 }, ITEMS[2]!, { ...shop, buys: { match: ['crop'], mult: 0.5 } }, find)).toBe(25);
    expect(sellPrice({ id: 'pebble', qty: 1 }, ITEMS[4]!, shop, find)).toBeNull();
    expect(sellPrice({ id: 'preserve', qty: 1, meta: { of: 'radish' } }, ITEMS[7]!, shop, find)).toBe(120);
  });
});

describe('hours', () => {
  it('breaks, weekday spans, seasons, closed days', () => {
    expect(spansFor({ hours: [480, 1020] }, { breaks: [[720, 765]] }, 0, 'spring')).toEqual([[480, 720], [765, 1020]]);
    expect(spansFor({ hours: [540, 1020] }, { days: { 5: [[540, 780], [960, 1080]] } }, 5, 'spring')).toEqual([[540, 780], [960, 1080]]);
    expect(spansFor({ hours: [540, 1020] }, { seasons: { autumn: [540, 900] } }, 0, 'autumn')).toEqual([[540, 900]]);
    expect(spansFor({ hours: [540, 1020], closed: [2] }, undefined, 2, 'spring')).toEqual([]);
    expect(timeStatus({ hours: [480, 1020] }, { breaks: [[720, 765]] }, 730, 0, 'spring')).toMatchObject({ open: false, reason: 'break', opens: 765 });
    expect(timeStatus({ hours: [480, 1020] }, undefined, 470, 0, 'spring')).toMatchObject({ open: false, reason: 'before' });
    expect(timeStatus({ hours: [480, 1020] }, undefined, 1020, 0, 'spring').reason).toBe('after');
    expect(describeHours({ hours: [450, 1110], closed: [0, 2, 3, 4, 6] }, undefined, 'spring')).toBe('Tuesdays and Saturdays, 7:30 am – 6:30 pm');
  });
});

describe('rotating stock', () => {
  it('keyed rolls are stable per salt and roughly honour p', () => {
    const c = keyCondition({ season: 'spring', chance: 0.3 }, 'fen:1')!;
    expect(c.chance).toBeUndefined();
    expect(c.custom?.id).toBe('shops.roll');
    expect(rollKeyed(c.custom!.args, 42)).toBe(rollKeyed(c.custom!.args, 42));
    let hits = 0;
    for (let s = 0; s < 2000; s++) if (rollKeyed(c.custom!.args, s)) hits++;
    expect(hits / 2000).toBeGreaterThan(0.25);
    expect(hits / 2000).toBeLessThan(0.35);
    expect(hash01('a')).not.toBe(hash01('b'));
  });
  it('conditional availability through the system is fixed for the day', async () => {
    const t = await setup();
    t.game.content.shops.define({ id: 't_cart', name: 'Cart', stock: [{ item: 'trout', when: { chance: 0.5 } }, { item: 'pebble' }] });
    const api = t.game.systems.get('shops');
    const first = api.offers('t_cart').map((o) => o.item);
    for (let i = 0; i < 20; i++) expect(api.offers('t_cart').map((o) => o.item)).toEqual(first);
    let differs = false;
    for (let d = 0; d < 12 && !differs; d++) { await t.endDay(); t.game.clock.set({ minutes: 600 }); if (api.offers('t_cart').length !== first.length) differs = true; }
    expect(differs).toBe(true);
  });
});

describe('buying', () => {
  it('needs a visit, charges the shared wallet, adds items, emits item:bought', async () => {
    const t = await setup();
    t.game.wallet.add(1000);
    await expect(call(t, 'shops.buy', { shop: 't_general', item: 'radish_seeds', qty: 5 })).rejects.toThrow(/counter/);
    await call(t, 'shops.visit', { shop: 't_general' });
    const r = await call<{ qty: number; cost: number }>(t, 'shops.buy', { shop: 't_general', item: 'radish_seeds', qty: 5 });
    expect(r).toEqual({ qty: 5, cost: 100 });
    expect(t.game.wallet.money).toBe(900);
    expect(t.player.inventory.count('radish_seeds')).toBe(5);
    expect(t.recorded('item:bought')).toEqual([{ player: t.player.id, item: 'radish_seeds', qty: 5, cost: 100, shop: 't_general' }]);
    await expect(call(t, 'shops.buy', { shop: 't_general', item: 'kale_seeds', qty: 1 })).rejects.toThrow(/shelf/); // winter only
  });

  it('daily stock limits and the morning reset', async () => {
    const t = await setup();
    t.game.wallet.add(10000);
    await call(t, 'shops.visit', { shop: 't_general' });
    expect((await call<{ qty: number }>(t, 'shops.buy', { shop: 't_general', item: 'lucky_charm', qty: 5 })).qty).toBe(2);
    await expect(call(t, 'shops.buy', { shop: 't_general', item: 'lucky_charm' })).rejects.toThrow(/Sold out/);
    await t.endDay();
    t.game.clock.set({ minutes: 600 });
    await call(t, 'shops.visit', { shop: 't_general' });
    expect(t.game.systems.get('shops').offers('t_general').find((o) => o.item === 'lucky_charm')!.left).toBe(2);
  });

  it('two players buying at once never overspend the shared wallet', async () => {
    const t = await setup();
    t.addPlayer('p2');
    t.game.wallet.add(150);
    await call(t, 'shops.visit', { shop: 't_general' });
    await t.actAs('p2', 'shops.visit', { shop: 't_general' });
    const res = await Promise.allSettled([
      call(t, 'shops.buy', { shop: 't_general', item: 'radish_seeds', qty: 5 }),
      t.actAs('p2', 'shops.buy', { shop: 't_general', item: 'radish_seeds', qty: 5 }),
    ]);
    expect(res.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(t.game.wallet.money).toBe(50);
    const p2 = t.game.players.get('p2')!;
    expect(t.player.inventory.count('radish_seeds') + p2.inventory.count('radish_seeds')).toBe(5);
  });

  it('bag full refuses, partial room clamps', async () => {
    const t = await setup();
    t.game.wallet.add(10000);
    for (let i = 0; i < 36; i++) t.player.inventory.set(i, { id: 'lucky_charm', qty: 1 });
    await call(t, 'shops.visit', { shop: 't_general' });
    await expect(call(t, 'shops.buy', { shop: 't_general', item: 'pebble', qty: 3 })).rejects.toThrow(/bag is full/);
    expect(t.game.wallet.money).toBe(10000);
    t.player.inventory.set(0, { id: 'pebble', qty: 997 });
    expect((await call<{ qty: number }>(t, 'shops.buy', { shop: 't_general', item: 'pebble', qty: 10 })).qty).toBe(2);
    expect(t.game.wallet.money).toBe(9990);
  });
});

describe('selling', () => {
  it('sells by slot, refuses what the shop does not buy, and buys back', async () => {
    const t = await setup();
    t.player.inventory.set(3, { id: 'radish', qty: 4, quality: 2 });
    t.player.inventory.set(4, { id: 'pebble', qty: 4 });
    await call(t, 'shops.visit', { shop: 't_general' });
    await expect(call(t, 'shops.sell', { shop: 't_general', slot: 4 })).rejects.toThrow(/doesn't buy/);
    const r = await call<{ value: number }>(t, 'shops.sell', { shop: 't_general', slot: 3, qty: 3 });
    expect(r.value).toBe(180);
    expect(t.game.wallet.money).toBe(180);
    expect(t.player.inventory.get(3)).toEqual({ id: 'radish', qty: 1, quality: 2 });
    expect(t.recorded('item:sold')[0]).toMatchObject({ item: 'radish', qty: 3, value: 180, shop: 't_general' });
    await call(t, 'shops.buyback', { shop: 't_general', index: 0, qty: 2 });
    expect(t.game.wallet.money).toBe(60);
    expect(t.player.inventory.count('radish')).toBe(3);
  });
});

describe('hours through the system', () => {
  it('closed before opening and on closed weekdays; kind grace after closing', async () => {
    const t = await setup();
    const api = t.game.systems.get('shops');
    t.game.clock.set({ minutes: 500 });
    expect(api.isOpenNow('t_general')).toBe(false);
    await expect(call(t, 'shops.visit', { shop: 't_general' })).rejects.toThrow(/opens at/);
    t.game.clock.set({ minutes: 1010 });
    t.game.wallet.add(100);
    await call(t, 'shops.visit', { shop: 't_general' });
    t.game.clock.set({ minutes: 1030 });
    expect(api.isOpenNow('t_general')).toBe(false);
    await call(t, 'shops.buy', { shop: 't_general', item: 'pebble' }); // within the grace
    t.game.clock.set({ minutes: 1070 });
    await expect(call(t, 'shops.buy', { shop: 't_general', item: 'pebble' })).rejects.toThrow(/closed/);
    for (let i = 0; i < 7 && t.game.clock.dayOfWeek !== 6; i++) await t.endDay();
    t.game.clock.set({ minutes: 600 });
    expect(api.status('t_general').reason).toBe('closed_day');
  });
});

describe('forge', () => {
  it('upgrade timeline: hand over, wait two mornings, collect', async () => {
    const t = await setup();
    t.game.wallet.add(600);
    t.player.inventory.set(0, { id: 'hoe_worn', qty: 1 });
    t.player.give('copper_bar', 4);
    await call(t, 'shops.visit', { shop: 'forge' });
    await expect(call(t, 'shops.upgrade', { shop: 'forge', slot: 0 })).rejects.toThrow(/Copper Bar/);
    t.player.give('copper_bar', 1);
    await call(t, 'shops.upgrade', { shop: 'forge', slot: 0 });
    expect(t.player.inventory.get(0)).toBeNull();
    expect(t.player.inventory.count('copper_bar')).toBe(0);
    expect(t.game.wallet.money).toBe(100);
    await expect(call(t, 'shops.collect', { shop: 'forge' })).rejects.toThrow(/Not ready/);
    await t.endDay();
    expect(t.player.notifications.some((n) => /ready/.test(n.text))).toBe(false);
    await t.endDay();
    expect(t.player.notifications.some((n) => /Copper Hoe is ready/.test(n.text))).toBe(true);
    t.game.clock.set({ minutes: 600 });
    await call(t, 'shops.visit', { shop: 'forge' });
    await call(t, 'shops.collect', { shop: 'forge' });
    expect(t.player.inventory.count('hoe_copper')).toBe(1);
    expect(t.game.systems.get('shops').forgeJob()).toBeNull();
  });

  it('upgrade services only where offered', async () => {
    const t = await setup();
    t.player.inventory.set(0, { id: 'hoe_worn', qty: 1 });
    await call(t, 'shops.visit', { shop: 't_general' });
    await expect(call(t, 'shops.upgrade', { shop: 't_general', slot: 0 })).rejects.toThrow(/doesn't do that/);
  });

  it('next tier lookup and stone eggs', async () => {
    const t = await setup();
    const find = (id: string) => t.game.content.items.find(id);
    expect(nextUpgrade(find('axe_iron'), find, () => t.game.content.items.all())?.to.id).toBe('axe_silver');
    expect(nextUpgrade(find('axe_moonsteel'), find, () => t.game.content.items.all())).toBeNull();
    const r = rollGeode(GEODE_TABLES.stone_egg!, () => 0.999);
    expect(r.item).toBe('relic_mica_pane');
    expect(rollGeode(GEODE_TABLES.stone_egg!, () => 0.999, () => true).item).not.toBe('relic_mica_pane');
    t.game.wallet.add(100);
    t.player.give('stone_egg', 2);
    await call(t, 'shops.visit', { shop: 'forge' });
    const g = await call<{ item: string; qty: number }>(t, 'shops.geode', { shop: 'forge', slot: t.player.inventory.slots.findIndex((s) => s?.id === 'stone_egg') });
    expect(GEODE_TABLES.stone_egg!.some((e) => e.item === g.item)).toBe(true);
    expect(t.player.inventory.count('stone_egg')).toBe(1);
    expect(t.game.wallet.money).toBe(75);
  });
});

describe('eat here + save', () => {
  it('inn meals restore energy without touching the bag; state survives a save', async () => {
    const t = await setup();
    t.game.content.shops.define({ id: 'inn', name: 'Inn', stock: [{ item: 'noodles', price: 80 }] });
    t.game.wallet.add(100);
    t.player.useEnergy(100);
    await call(t, 'shops.visit', { shop: 'inn' });
    await call(t, 'shops.eat', { shop: 'inn', item: 'noodles' });
    expect(t.player.energy).toBe(220);
    expect(t.player.inventory.count('noodles')).toBe(0);
    expect(t.recorded('item:eaten')).toHaveLength(1);
    await t.saveAndReload();
    expect(t.errors).toEqual([]);
  });
});

describe('keeper presence', () => {
  it('needs the keeper (or a substitute) at the counter when an npc system exists; offerFor', async () => {
    const where: Record<string, string> = { odessa: 'elsewhere' };
    const npc = defineSystem({ id: 'npc', init: () => ({
      isAt: (n: string, map: string, spot: string) => where[n] === `${map}/${spot}`,
      entity: () => undefined, whereIs: () => null, hearts: () => 0, addFriendship() {}, status: () => 'stranger' as const, hold() {}, release() {},
    }) });
    const t = await createTestGame({ systems: [npc, shops], items: ITEMS });
    t.game.content.npcs.define([{ id: 'odessa', name: 'Odessa' } as never, { id: 'maribel', name: 'Maribel' } as never]);
    t.game.content.maps.define({ id: 'int.pantry', name: 'Pantry', kind: 'indoor', width: 4, height: 4, build() {} });
    t.game.content.shops.define({ id: 'pantry', name: 'Quince Pantry', keeper: 'odessa', hours: [540, 1020], stock: [{ item: 'pebble' }] });
    t.game.clock.set({ minutes: 600 });
    const api = t.game.systems.get('shops');
    expect(api.status('pantry').reason).toBe('away');
    expect(api.offerFor('odessa')).toBeNull();
    where.maribel = 'int.pantry/counter';
    expect(api.isOpenNow('pantry')).toBe(true);
    where.odessa = 'int.pantry/counter';
    expect(api.offerFor('odessa')).toEqual({ shop: 'pantry', label: 'Shop' });
    expect(api.offerFor('wren')).toBeNull();
  });
});

describe('counters', () => {
  it('finds the shop on a counter run or in a zone', () => {
    const objs: Record<string, { type: string; state: Record<string, string> }> = {
      '2,4': { type: 'furn.shop_counter', state: {} }, '3,4': { type: 'furn.shop_counter', state: { shop: 'pantry' } }, '4,4': { type: 'furn.shop_counter', state: {} },
      '9,4': { type: 'furn.shop_counter', state: {} },
    };
    const map = {
      id: 'int.pantry',
      objectAt: (x: number, y: number) => { const o = objs[`${x},${y}`]; return o ? { uid: x * 100 + y, mapId: 'int.pantry', tx: x, ty: y, ...o } : undefined; },
      zonesAt: (x: number, y: number) => (x >= 8 && x <= 10 && y === 5 ? [{ id: 'shop.forge', area: { x: 8, y: 5, w: 3, h: 1 }, props: { spot: 'counter.2' } }] : []),
    } as unknown as IMap;
    expect(findCounter(map, 4, 4)).toEqual({ shop: 'pantry', at: { map: 'int.pantry', spot: 'counter' } });
    expect(findCounter(map, 9, 4, 9, 5)).toEqual({ shop: 'forge', at: { map: 'int.pantry', spot: 'counter.2' } });
    expect(findCounter(map, 6, 6, 6, 7)).toBeNull();
  });
});
