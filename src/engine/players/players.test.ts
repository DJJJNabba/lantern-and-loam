import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type Dir } from '@/core/types';
import type { Entity, UseCtx } from '@/core/world';
import terrains from '@/content/terrains/base';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import { sampleMap, sampleRoom } from '@/engine/world/sample-map';
import playersProvider, { playersOf } from './provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from './player';
import { STARTER_KIT } from './stores';

const ITEMS: ItemDef[] = [
  { id: 'hoe_worn', name: 'Worn Hoe', description: '', category: 'tool', price: 0, tool: { kind: 'hoe', tier: 0, energy: 2 } },
  { id: 'watering_can_worn', name: 'Can', description: '', category: 'tool', price: 0, tool: { kind: 'watering_can', tier: 0, energy: 2 } },
  { id: 'axe_worn', name: 'Axe', description: '', category: 'tool', price: 0, tool: { kind: 'axe', tier: 0, energy: 2 } },
  { id: 'pickaxe_worn', name: 'Pick', description: '', category: 'tool', price: 0, tool: { kind: 'pickaxe', tier: 0, energy: 2 } },
  { id: 'sickle_worn', name: 'Sickle', description: '', category: 'tool', price: 0, tool: { kind: 'sickle', tier: 0, energy: 1 } },
  { id: 'radish_seeds', name: 'Radish Seeds', description: '', category: 'seed', price: 10, plants: 'radish' },
  { id: 'turnip', name: 'Turnip', description: '', category: 'crop', price: 30, quality: true,
    edible: { energy: 20, health: 8, buffs: [{ stat: 'speed', amount: 1, minutes: 30 }] } },
  { id: 'stone', name: 'Stone', description: '', category: 'resource', price: 2 },
  { id: 'test_crate', name: 'Crate', description: '', category: 'craftable', price: 5, places: 'test.crate' },
];
const OBJECTS: ObjectDef[] = [
  { id: 'test.crate', name: 'Crate', item: 'test_crate', remove: 'hand' },
  { id: 'test.chest', name: 'Chest', props: { slots: 12 } },
  { id: 'test.bed', name: 'Bed', behavior: 'bed', size: [1, 2] },
];

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.maps.define([sampleMap, sampleRoom]);
    content.objects.define(OBJECTS);
  } finally { console.warn = warn; }
});

async function setup(): Promise<{ t: TestGame; g: Game; me: Player; e: Entity }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics], items: ITEMS, seed: 7 });
  const g = t.game;
  const me = g.player as Player;
  return { t, g, me, e: me.entity };
}

/** Teleport an avatar to a tile (feet) facing a direction. */
function place(g: Game, e: Entity, tx: number, ty: number, facing: Dir = 'down'): void {
  g.world.teleport(e, e.mapId, tx * TILE + TILE / 2, ty * TILE + TILE - 2, facing);
  e.facing = facing;
}

const useAt = (g: Game, tx: number, ty: number, extra: Record<string, unknown> = {}) => g.net.call<{ handled: boolean }>('player.use', { tx, ty, ...extra });

describe('players: new game', () => {
  it('spawns an avatar with the starter kit and 500 chimes', async () => {
    const { t, g, me, e } = await setup();
    expect(t.errors).toEqual([]);
    expect(g.players.local).toBe(me);
    expect(e.id).toBeGreaterThan(0);
    expect(e.kind).toBe('player');
    expect(e.mapId).toBe('dev.sample');
    expect(Math.floor(e.x / TILE)).toBe(19); // first spot of dev.sample ('default' 19,20)
    expect(g.wallet.money).toBe(500);
    STARTER_KIT.forEach((k, i) => expect(me.inventory.get(i)).toEqual({ id: k.id, qty: k.qty }));
    expect(me.held?.id).toBe('hoe_worn');
    expect(me.energy).toBe(270);
    expect(me.avatarStore.value.held).toBe('hoe_worn');
    expect(g.systems.get('players').service).toBe(playersOf(g)!.service);
  });
});

describe('players: inventory mutators', () => {
  it('give/take and overflow drops at the feet', async () => {
    const { t, g, me } = await setup();
    const gains = t.record('item:gain');
    expect(me.give('stone', 5)).toBe(0);
    expect(me.inventory.count('stone')).toBe(5);
    expect(me.take('stone', 3)).toBe(true);
    expect(me.take('stone', 9)).toBe(false);
    expect(me.inventory.count('stone')).toBe(2);
    // fill every empty slot with single-stack tools, then overflow
    for (let i = 0; i < 36; i++) if (!me.inventory.get(i)) me.inventory.set(i, { id: 'axe_worn', qty: 1 });
    expect(me.give('turnip', 4)).toBe(4);
    const drops = g.world.map(me.mapId).entities.filter((x) => x.kind === 'drop');
    expect(drops).toHaveLength(1);
    expect(drops[0].data).toMatchObject({ item: 'turnip', qty: 4 });
    expect(gains.map((x) => x.stack.id)).toEqual(['stone', 'turnip']);
  });

  it('drops hop and are magnetised into a player with room', async () => {
    const { t, g, me, e } = await setup();
    const svc = playersOf(g)!.service;
    svc.spawnDrop(e.mapId, e.x + 14, e.y, { id: 'turnip', qty: 3, quality: 2 });
    t.run(2);
    expect(me.inventory.count('turnip')).toBe(3);
    expect(g.world.map(e.mapId).entities.some((x) => x.kind === 'drop')).toBe(false);
  });

  it('dropped stacks are not picked straight back up', async () => {
    const { t, g, me } = await setup();
    me.give('stone', 10);
    const slot = me.inventory.slots.findIndex((s) => s?.id === 'stone');
    await g.net.call('player.drop', { slot, qty: 4 });
    expect(me.inventory.count('stone')).toBe(6);
    t.run(1);
    expect(me.inventory.count('stone')).toBe(6);
    t.run(3);
    expect(me.inventory.count('stone')).toBe(10);
  });
});

describe('players: use / interact', () => {
  it('dispatches use with the acting player, the held tool and charges energy', async () => {
    const { t, g, me, e } = await setup();
    const seen: { player: string; tool: string | null; tx: number; ty: number }[] = [];
    g.world.onTool('hoe', (c: UseCtx) => { seen.push({ player: c.player.id, tool: c.tool, tx: c.tx, ty: c.ty }); return true; });
    place(g, e, 8, 22, 'down');
    const r = await useAt(g, 8, 23);
    expect(r.handled).toBe(true);
    expect(seen).toEqual([{ player: me.id, tool: 'hoe', tx: 8, ty: 23 }]);
    expect(me.energy).toBe(268);

    // a second player acts as themselves
    t.addPlayer('p2');
    const p2 = g.players.get('p2')!;
    const e2 = p2.entity;
    expect(e2.id).toBeGreaterThan(0);
    expect(e2.id).not.toBe(e.id);
    (p2 as Player).inventory.set(0, { id: 'hoe_worn', qty: 1 });
    place(g, e2, 12, 22, 'down');
    await t.actAs('p2', 'player.use', { tx: 12, ty: 23 });
    expect(seen[1]).toEqual({ player: 'p2', tool: 'hoe', tx: 12, ty: 23 });
    expect(p2.energy).toBe(268);
    expect(me.energy).toBe(268);
    expect(t.errors).toEqual([]);
  });

  it('refuses targets out of reach and tools when exhausted', async () => {
    const { g, me, e } = await setup();
    place(g, e, 8, 22, 'down');
    await expect(useAt(g, 8, 26)).rejects.toMatchObject({ code: 'reach' });
    await expect(useAt(g, 10, 24)).rejects.toMatchObject({ code: 'reach' });
    me.store.patch(['energy'], 0);
    await expect(useAt(g, 8, 23)).rejects.toMatchObject({ code: 'tired' });
  });

  it('places objects and picks them back up by hand', async () => {
    const { g, me, e } = await setup();
    me.inventory.set(0, { id: 'test_crate', qty: 2 });
    place(g, e, 8, 22, 'down');
    const r = await useAt(g, 8, 23);
    expect(r.handled).toBe(true);
    const m = g.world.map(e.mapId);
    expect(m.objectAt(8, 23)?.type).toBe('test.crate');
    expect(me.inventory.count('test_crate')).toBe(1);
    // cannot place on top of it, nor on our own tile
    expect((await useAt(g, 8, 23)).handled).toBe(false);
    expect((await useAt(g, 8, 22)).handled).toBe(false);
    await g.net.call('player.interact', { tx: 8, ty: 23 });
    expect(m.objectAt(8, 23)).toBeUndefined();
    expect(me.inventory.count('test_crate')).toBe(2);
  });

  it('eats food: restores energy, adds buffs that expire with game minutes', async () => {
    const { t, g, me, e } = await setup();
    me.inventory.set(0, { id: 'turnip', qty: 2, quality: 2 });
    me.store.patch(['energy'], 100);
    place(g, e, 8, 22, 'down');
    expect((await useAt(g, 8, 23)).handled).toBe(true);
    expect(me.energy).toBe(130); // 20 * 1.5
    expect(me.inventory.count('turnip')).toBe(1);
    expect(me.buffs).toHaveLength(1);
    expect(me.stat('speed')).toBe(1);
    t.advanceMinutes(20);
    expect(me.buffs[0].left).toBe(10);
    t.advanceMinutes(10);
    expect(me.buffs).toHaveLength(0);
    expect(me.stat('speed')).toBe(0);
  });

  it('door warps send the acting player through', async () => {
    const { g, me, e } = await setup();
    place(g, e, 28, 9, 'up');
    await g.net.call('player.interact', { tx: 28, ty: 8 });
    expect(me.mapId).toBe('dev.sample_room');
    expect(Math.floor(me.entity.x / TILE)).toBe(5);
  });

  it('moves items into an object inventory', async () => {
    const { g, me, e } = await setup();
    const m = g.world.map(e.mapId);
    const chest = m.placeObject('test.chest', 9, 23, { items: new Array(12).fill(null) })!;
    place(g, e, 8, 22, 'down');
    await g.net.call('player.moveItem', { from: 5, to: 0, target: chest.uid });
    expect(me.inventory.get(5)).toBeNull();
    expect((m.object(chest.uid)!.state.items as unknown[])[0]).toEqual({ id: 'radish_seeds', qty: 15 });
    await g.net.call('player.moveItem', { from: 0, to: 20, source: chest.uid });
    expect(me.inventory.get(20)).toEqual({ id: 'radish_seeds', qty: 15 });
    place(g, e, 30, 22, 'down');
    await expect(g.net.call('player.moveItem', { from: 20, to: 0, target: chest.uid })).rejects.toMatchObject({ code: 'reach' });
  });
});

describe('players: sleep and collapse', () => {
  it('ends the day only when every connected player is asleep', async () => {
    const { t, g, me } = await setup();
    t.addPlayer('p2');
    const starts = t.record('day:start');
    me.useEnergy(100);
    await g.net.call('player.sleep', {});
    await t.flush();
    expect(me.asleep).toBe(true);
    expect(starts).toHaveLength(0);
    await t.actAs('p2', 'player.sleep', {});
    await t.flush();
    expect(starts).toHaveLength(1);
    expect(me.asleep).toBe(false);
    expect(me.energy).toBe(270);
    expect((g.players.get('p2') as Player).asleep).toBe(false);
  });

  it('beds ask the sleeping player and remember home', async () => {
    const { t, g, me, e } = await setup();
    const m = g.world.map(e.mapId);
    const bed = m.placeObject('test.bed', 10, 20)!;
    place(g, e, 11, 21, 'left');
    const starts = t.record('day:start');
    await g.net.call('player.interact', { tx: 10, ty: 21 }); // bed -> signal -> (no ui) sleep
    await t.flush();
    expect(starts).toHaveLength(1);
    expect(me.store.value.home).toMatchObject({ map: 'dev.sample', tx: 11, ty: 21 });
    expect(bed.uid).toBeGreaterThan(0);
  });

  it('collapsing at 02:00 costs chimes and halves the morning energy', async () => {
    const { t, g, me } = await setup();
    const starts = t.record('day:start');
    t.advanceMinutes(1560 - g.clock.minutes);
    await t.flush();
    expect(starts).toHaveLength(1);
    expect(g.wallet.money).toBe(450);
    expect(me.energy).toBe(135);
    expect(me.stats.collapses).toBe(1);
    expect(me.asleep).toBe(false);
  });

  it('running out of energy passes the player out', async () => {
    const { t, g, me, e } = await setup();
    g.world.onTool('hoe', () => true);
    me.store.patch(['energy'], 2);
    place(g, e, 8, 22, 'down');
    const starts = t.record('day:start');
    await useAt(g, 8, 23);
    await t.flush();
    expect(starts).toHaveLength(1);
    expect(me.energy).toBe(135);
  });
});

describe('players: local controller', () => {
  it('walks with the move input and faces the direction', async () => {
    const { t, e } = await setup();
    const x0 = e.x;
    t.hold('right');
    t.run(0.5);
    t.hold('right', false);
    t.run(0.3);
    expect(e.x - x0).toBeGreaterThan(20);
    expect(e.facing).toBe('right');
  });

  it('swings the held tool and sends the use on impact', async () => {
    const { t, g, me, e } = await setup();
    const seen: string[] = [];
    g.world.onTool('hoe', (c) => { seen.push(`${c.player.id}@${c.tx},${c.ty}`); return true; });
    place(g, e, 8, 22, 'down');
    t.tap('use');
    expect(me.locked).toBe(true);
    t.run(0.3);
    await t.flush();
    expect(seen).toEqual([`${me.id}@8,23`]);
    t.run(0.2);
    expect(me.locked).toBe(false);
  });

  it('selects hotbar slots with hotbar_next', async () => {
    const { t, g, me } = await setup();
    t.tap('hotbar_next');
    await t.flush();
    expect(me.hotbar).toBe(1);
    expect(me.avatarStore.value.held).toBe('watering_can_worn');
    expect(g.player.held?.id).toBe('watering_can_worn');
  });

  it('walk warps respect required flags', async () => {
    const { t, g, me, e } = await setup();
    place(g, e, 1, 24, 'left');
    t.hold('left'); t.run(0.4); t.hold('left', false); t.run(0.1);
    expect(me.mapId).toBe('dev.sample');
    expect(Math.floor(e.x / TILE)).toBe(0);
    g.flags.set('dev.gate_open');
    place(g, e, 1, 24, 'left');
    t.hold('left'); t.run(0.4); t.hold('left', false);
    await t.flush();
    expect(Math.floor(me.entity.x / TILE)).toBe(23); // spot 'pond'
  });
});
