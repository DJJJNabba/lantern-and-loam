import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { ObjectDef } from '@/core/schema/world';
import { TILE } from '@/core/types';
import terrains from '@/content/terrains/base';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import { sampleMap, sampleRoom } from '@/engine/world/sample-map';
import playersProvider, { playersOf } from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import menu from './index';
import { describeItem, formatMinutes, formatNumber, itemName } from './describe';
import { TabRegistry } from './tabs';
import { parseSlotId, gridSize } from './item-grid';
import { arcAngle, dialFace } from './hud-top';

const ITEMS: ItemDef[] = [
  { id: 'turnip', name: 'Turnip', description: 'Crisp.', category: 'crop', price: 30, quality: true,
    edible: { energy: 20, health: 8, buffs: [{ stat: 'speed', amount: 1, minutes: 90 }] } },
  { id: 'stone', name: 'Stone', description: 'A stone.', category: 'resource', price: 2 },
  { id: 'hoe_worn', name: 'Worn Hoe', description: '', category: 'tool', price: 0, tool: { kind: 'hoe', tier: 0, energy: 2 } },
  { id: 'cap', name: 'Reed Cap', description: 'A cap.', category: 'gear', price: 40, stack: 1, gear: { slot: 'hat', defense: 2 } },
  { id: 'cap2', name: 'Felt Hood', description: 'A hood.', category: 'gear', price: 60, stack: 1, gear: { slot: 'hat', defense: 3 } },
  { id: 'bead', name: 'Lucky Bead', description: 'A bead.', category: 'charm', price: 50, stack: 1, gear: { slot: 'charm', stats: { luck: 2 } } },
  { id: 'jam', name: 'Jam', description: '{0} jam.', category: 'artisan', price: 0, flavored: { name: '{0} Jam', mult: 2, add: 10 } },
];
const OBJECTS: ObjectDef[] = [{ id: 'test.chest', name: 'Chest', behavior: 'chest', props: { slots: 12 } }];

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try { content.terrains.define(terrains); content.maps.define([sampleMap, sampleRoom]); content.objects.define(OBJECTS); } finally { console.warn = warn; }
});

async function setup(): Promise<{ t: TestGame; g: Game }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, menu], items: ITEMS, seed: 3 });
  return { t, g: t.game };
}
const find = (id: string) => ITEMS.find((i) => i.id === id);

describe('describeItem', () => {
  it('formats name, quality, category, food, buffs, price and extra lines', () => {
    const s = describeItem({ id: 'turnip', qty: 3, quality: 2 }, {
      find, player: {} as never, infos: [(st) => `{c:rose.2}Loved by Wren{/c}`, () => null, () => { throw new Error('x'); }],
    });
    const lines = s.split('\n');
    expect(lines[0]).toBe('{b}Turnip{/b} {i:ui.quality.2}');
    expect(lines[1]).toBe('{c:ink.1}Crop • Superb{/c}');
    expect(lines[2]).toBe('Crisp.');
    expect(lines[3]).toContain('+30'); // 20 × 1.5
    expect(lines[3]).toContain('+12');
    expect(lines[4]).toContain('Speed +1 • 1h 30m');
    expect(lines[5]).toBe('{c:straw.0}{i:ui.icon.coin} 45{/c}{c:ink.1}  (×3 = 135){/c}');
    expect(lines[6]).toBe('{c:rose.2}Loved by Wren{/c}');
    expect(lines).toHaveLength(7);
  });
  it('handles gear, flavoured names, unknown items and escapes braces', () => {
    expect(describeItem({ id: 'cap', qty: 1 }, { find, player: null, infos: [] })).toContain('Hat • Defence +2');
    expect(itemName({ id: 'jam', qty: 1, meta: { of: 'turnip' } }, find)).toBe('Turnip Jam');
    expect(describeItem({ id: 'jam', qty: 1, meta: { of: 'turnip' } }, { find, player: null, infos: [] })).toContain('{i:ui.icon.coin} 70');
    expect(describeItem({ id: 'mystery_thing', qty: 1 }, { find, player: null, infos: [] })).toBe('{b}Mystery Thing{/b}\n{c:ink.1}Unknown item{/c}');
    expect(describeItem({ id: 'jam', qty: 1 }, { find, player: null, infos: [] })).toContain('{{0} jam.');
    expect(formatNumber(12480)).toBe('12,480');
    expect(formatMinutes(45)).toBe('45m');
    expect(formatMinutes(120)).toBe('2h');
  });
});

describe('tabs and widgets (pure)', () => {
  it('orders tabs by order then registration, replaces by id, guards badges', () => {
    const r = new TabRegistry();
    const tab = (id: string, order: number, badge?: () => number) => ({ id, title: id, icon: 'ui.icon.bag', order, draw() {}, badge });
    r.register(tab('settings', 1000));
    r.register(tab('skills', 10));
    r.register(tab('bag', 0));
    r.register(tab('social', 10, () => { throw new Error('boom'); }));
    r.register(tab('journal', 30, () => 2));
    expect(r.list().map((t) => t.id)).toEqual(['bag', 'skills', 'social', 'journal', 'settings']);
    r.register(tab('skills', 2000));
    expect(r.list().map((t) => t.id)).toEqual(['bag', 'social', 'journal', 'settings', 'skills']);
    expect(r.badge(r.get('social')!)).toBe(0);
    expect(r.badge(r.get('journal')!)).toBe(2);
    expect(() => r.register({} as never)).toThrow();
  });
  it('parses slot ids and sizes grids; clock arc', () => {
    expect(parseSlotId('chest:12')).toEqual({ grid: 'chest', index: 12 });
    expect(parseSlotId('a:b:3')).toEqual({ grid: 'a:b', index: 3 });
    expect(parseSlotId('nope')).toBeNull();
    expect(gridSize(12, 3, 19)).toEqual({ w: 227, h: 56 });
    expect(arcAngle(360)).toEqual({ body: 'sun', deg: 180 });
    expect(arcAngle(720).deg).toBe(90);
    expect(arcAngle(1080).body).toBe('moon');
    expect(dialFace(600)).toBe(0); expect(dialFace(1100)).toBe(1); expect(dialFace(1400)).toBe(2);
  });
});

describe('MenuApi', () => {
  it('registers tabs from other systems in order and describes items with extra info', async () => {
    const { t, g } = await setup();
    const api = g.systems.get('menu');
    api.registerTab({ id: 'skills', title: 'Skills', icon: 'ui.icon.skills', order: 10, draw() {} });
    api.addItemInfo((s) => (s.id === 'stone' ? 'Needed for the Lantern of Loam' : null));
    expect(api.describeItem({ id: 'stone', qty: 1 })).toContain('Needed for the Lantern of Loam');
    expect(api.itemName({ id: 'jam', qty: 1, meta: { of: 'turnip' } })).toBe('Turnip Jam');
    expect(t.errors).toEqual([]);
  });
});

describe('menu actions', () => {
  it('equip / unequip gear into the player store; stats follow; two players are independent', async () => {
    const { t, g } = await setup();
    const me = g.player;
    me.inventory.set(14, { id: 'cap', qty: 1 });
    me.inventory.set(15, { id: 'bead', qty: 1 });
    await g.net.call('menu.equip', { slot: 14 });
    await g.net.call('menu.equip', { slot: 15 });
    const gear = () => playersOf(g)!.service.playerStore.of(me.id).value.gear;
    expect(gear().hat).toEqual({ id: 'cap', qty: 1 });
    expect(gear().charm).toEqual({ id: 'bead', qty: 1 });
    expect(me.inventory.get(14)).toBeNull();
    expect(me.stat('defense')).toBe(2);
    expect(me.stat('luck')).toBe(2);
    // swap hats: the worn one returns to the bag slot
    me.inventory.set(16, { id: 'cap2', qty: 1 });
    await g.net.call('menu.equip', { slot: 16 });
    expect(gear().hat?.id).toBe('cap2');
    expect(me.inventory.get(16)?.id).toBe('cap');
    await expect(g.net.call('menu.equip', { slot: 16, gear: 'boots' })).rejects.toThrow();
    // player two
    t.addPlayer('p2');
    t.run(0.6);
    const p2 = g.players.get('p2')!;
    p2.inventory.set(12, { id: 'cap', qty: 1 });
    await t.actAs('p2', 'menu.equip', { slot: 12 });
    expect(playersOf(g)!.service.playerStore.of('p2').value.gear.hat?.id).toBe('cap');
    expect(gear().hat?.id).toBe('cap2');
    const r = await t.actAs<{ to: number }>('p2', 'menu.unequip', { gear: 'hat' });
    expect(p2.inventory.get(r.to)?.id).toBe('cap');
    expect(playersOf(g)!.service.playerStore.of('p2').value.gear.hat).toBeNull();
    expect(me.stat('defense')).toBe(3);
    expect(t.errors).toEqual([]);
  });

  it('split, lock-aware sort, locks follow moves, eat', async () => {
    const { g } = await setup();
    const me = g.player;
    for (let i = 12; i < 36; i++) me.inventory.set(i, null);
    me.inventory.set(20, { id: 'stone', qty: 9 });
    const r = await g.net.call<{ to: number }>('menu.split', { slot: 20 });
    expect(r.to).toBe(12);
    expect(me.inventory.get(12)).toEqual({ id: 'stone', qty: 4 });
    expect(me.inventory.get(20)).toEqual({ id: 'stone', qty: 5 });
    me.inventory.set(30, { id: 'turnip', qty: 2 });
    await g.net.call('menu.lock', { slot: 30 });
    await g.net.call('menu.sort', {});
    expect(me.inventory.get(30)).toEqual({ id: 'turnip', qty: 2 }); // locked: untouched
    expect(me.inventory.get(12)).toEqual({ id: 'stone', qty: 9 }); // merged
    await g.net.call('menu.move', { from: 30, to: 33 });
    expect(g.state.perPlayer<{ locked: number[] }>('menu', () => ({ locked: [] })).of(me.id).value.locked).toEqual([33]);
    await expect(g.net.call('menu.transfer', { from: 'self', slot: 33, to: 'self' })).rejects.toThrow();
    // eat
    playersOf(g)!.service.playerStore.of(me.id).patch(['energy'], 100);
    const ate = await g.net.call<{ energy: number }>('menu.eat', { slot: 33 });
    expect(ate.energy).toBe(20);
    expect(me.energy).toBe(120);
    expect(me.inventory.get(33)?.qty).toBe(1);
    expect(me.buffs.some((b) => b.stat === 'speed')).toBe(true);
  });

  it('chest: quick-stack, transfer, move-all with two players at once; lid viewers', async () => {
    const { t, g } = await setup();
    const me = g.player;
    const map = g.world.map(me.mapId);
    const e = me.entity;
    const tx = Math.floor(e.x / TILE) + 1, ty = Math.floor((e.y - 1) / TILE);
    const chest = map.placeObject('test.chest', tx, ty, { items: [{ id: 'stone', qty: 5 }] });
    expect(chest).toBeTruthy();
    const uid = chest!.uid;
    for (let i = 12; i < 36; i++) me.inventory.set(i, null);
    me.inventory.set(12, { id: 'stone', qty: 20 });
    me.inventory.set(13, { id: 'turnip', qty: 3 });
    const q = await g.net.call<{ moved: number }>('menu.quickStack', { chest: uid });
    expect(q.moved).toBe(20);
    expect(me.inventory.get(12)).toBeNull();
    expect(me.inventory.get(13)).toEqual({ id: 'turnip', qty: 3 }); // not in the chest -> stays
    const items = () => (map.object(uid)!.state.items as ({ id: string; qty: number } | null)[]);
    expect(items()[0]).toEqual({ id: 'stone', qty: 25 });
    // second player standing next to it takes 4 stones while the first stores turnips
    t.addPlayer('p2');
    t.run(0.6);
    const p2 = g.players.get('p2')!;
    g.world.teleport(p2.entity, me.mapId, e.x, e.y, 'right');
    await Promise.all([
      t.actAs('p2', 'menu.transfer', { from: uid, slot: 0, to: 'self', qty: 4 }),
      g.net.call('menu.moveAll', { from: 'self', to: uid }),
    ]);
    expect(p2.inventory.count('stone')).toBe(4);
    expect(items()[0]).toEqual({ id: 'stone', qty: 21 });
    expect(items().some((s) => s?.id === 'turnip' && s.qty === 3)).toBe(true);
    // viewers (lid) per player
    await g.net.call('menu.chest', { uid, open: true });
    await t.actAs('p2', 'menu.chest', { uid, open: true });
    const viewers = () => g.state.shared<{ open: Record<string, string[]> }>('menu.viewers', () => ({ open: {} })).value.open;
    expect(viewers()[`${me.mapId}:${uid}`]).toEqual([me.id, 'p2']);
    await g.net.call('menu.chest', { uid, open: false });
    await t.actAs('p2', 'menu.chest', { uid, open: false });
    expect(viewers()[`${me.mapId}:${uid}`]).toBeUndefined();
    // out of reach: refused
    g.world.teleport(p2.entity, me.mapId, e.x + 12 * TILE, e.y, 'right');
    await expect(t.actAs('p2', 'menu.transfer', { from: uid, slot: 0, to: 'self' })).rejects.toThrow();
  });
});
