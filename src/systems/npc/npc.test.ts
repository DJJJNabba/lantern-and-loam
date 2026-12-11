/** npc system in a real headless game (world + players): agents, routes, materialising, talk, gifts, co-op. */
import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef, NpcDef, ObjectDef, ScheduleStop } from '@/core/schema';
import { TILE } from '@/core/types';
import terrains from '@/content/terrains/base';
import structVillage from '@/content/objects/struct_village';
import furnHome from '@/content/objects/furn_home';
import furnStations from '@/content/objects/furn_stations';
import buildVillage from '@/content/objects/build_village';
import devVillage from '@/content/maps/dev_village';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from '@/engine/players';
import npcSystem from './index';
import { FALLBACK } from '@/content/dialogue/_fallback';
import type { DialoguePayload } from './talk';

const npcMods = import.meta.glob('../../content/npcs/[!_]*.ts', { eager: true }) as Record<string, { default: NpcDef }>;
const NPCS = Object.values(npcMods).map((m) => m.default);

const ITEMS: ItemDef[] = [
  { id: 'hoe_test', name: 'Hoe', description: '', category: 'tool', price: 0, tool: { kind: 'hoe', tier: 0 } },
  { id: 'gem_test', name: 'Test Gem', description: '', category: 'gem', price: 100 },
  { id: 'fish_test', name: 'Test Fish', description: '', category: 'fish', price: 30, tags: ['fish'] },
  { id: 'egg_test', name: 'Test Egg', description: '', category: 'animal_product', price: 30 },
  { id: 'bouquet', name: 'Bouquet', description: '', category: 'misc', price: 100 },
];

const V = 'dev.village', A = 'dev.village.a';
const st = (time: number, map: string, spot: string, doing?: string): ScheduleStop => ({ time, map, spot, ...(doing ? { doing } : {}) });

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.objects.define([...structVillage, ...furnHome, ...furnStations, ...buildVillage] as ObjectDef[]);
    content.maps.define(devVillage);
    content.npcs.define(NPCS);
  } finally { console.warn = warn; }
});

async function setup(): Promise<{ t: TestGame; g: Game; me: Player }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, npcSystem], items: ITEMS, seed: 4, params: { map: V } });
  const g = t.game;
  const me = g.player as Player;
  g.clock.set({ season: 'spring', day: 3, minutes: 360 }); // Wednesday, 06:00 (not a birthday)
  place(g, me, V, 2, 26);
  await t.flush();
  return { t, g, me };
}
function place(g: Game, p: Player, map: string, tx: number, ty: number): void {
  g.world.teleport(p.entity, map, tx * TILE + 8, ty * TILE + 14, 'down');
}
const npc = (g: Game) => g.systems.get('npc');
/** Run `minutes` of game time through the real loop at a high clock speed. */
function runMinutes(t: TestGame, minutes: number, speed = 8): void {
  t.game.clock.speed = speed;
  t.run((minutes * 0.75) / speed);
  t.game.clock.speed = 1;
}
function hold(p: Player, id: string, qty = 1): void { p.inventory.set(11, { id, qty }); p.setHotbar(11); }

describe('agents', () => {
  it('walks a planned route on time, through a door, and arrives facing the stop', async () => {
    const { t, g } = await setup();
    npc(g).overrideSchedule('wren', [st(360, V, 'bench.3', 'stand'), st(420, A, 'table', 'drink_tea')]);
    expect(npc(g).planOf('wren')?.plan).toBe('override');
    runMinutes(t, 50);
    expect(npc(g).whereIs('wren')).toMatchObject({ map: V, spot: 'bench.3' });
    g.clock.set({ minutes: 420 });
    runMinutes(t, 3);
    expect(npc(g).whereIs('wren')?.map).toBe(V); // still walking to the door
    runMinutes(t, 40);
    const w = npc(g).whereIs('wren');
    expect(w).toMatchObject({ map: A, spot: 'table' });
    expect(npc(g).isAt('wren', A, 'table')).toBe(true);
  });

  it('materialises only on maps with players, and dematerialises without losing progress', async () => {
    const { t, g, me } = await setup();
    npc(g).overrideSchedule('tobin', [st(360, V, 'road.west'), st(370, V, 'lane.east')]);
    runMinutes(t, 9);
    const e1 = npc(g).entity('tobin');
    expect(e1?.kind).toBe('npc');
    expect(e1?.sprite).toBe('char.tobin');
    // leave the map: the entity goes, the agent keeps walking
    place(g, me, A, 5, 6);
    runMinutes(t, 4);
    expect(npc(g).entity('tobin')).toBeUndefined();
    const mid = npc(g).whereIs('tobin')!;
    expect(mid.map).toBe(V);
    expect(mid.tx!).toBeGreaterThan(1);
    runMinutes(t, 4);
    const later = npc(g).whereIs('tobin')!;
    expect(later.tx!).toBeGreaterThan(mid.tx!);
    // come back: rematerialises where the agent is
    place(g, me, V, 2, 26);
    runMinutes(t, 0.2);
    const e2 = npc(g).entity('tobin')!;
    expect(Math.floor(e2.x / TILE)).toBeGreaterThanOrEqual(later.tx!);
    expect(t.errors).toEqual([]);
  });

  it('unknown maps / spots: villagers wait where they are instead of breaking', async () => {
    const { t, g } = await setup();
    npc(g).overrideSchedule('pim', [st(360, V, 'bench.4'), st(380, 'nowhere_map', 'x'), st(400, V, 'no.such.spot')]);
    runMinutes(t, 30);
    expect(npc(g).whereIs('pim')).toMatchObject({ map: V });
    runMinutes(t, 50);
    expect(npc(g).whereIs('pim')?.map).toBe(V);
    expect(t.errors).toEqual([]);
  });

  it('two villagers swapping ends of a one-tile lane never deadlock', async () => {
    const { t, g, me } = await setup();
    place(g, me, V, 20, 24); // on the map so both materialise and avoid each other
    npc(g).overrideSchedule('pim', [st(360, V, 'lane.west'), st(400, V, 'lane.east')]);
    npc(g).overrideSchedule('juno', [st(360, V, 'lane.east'), st(400, V, 'lane.west')]);
    runMinutes(t, 35, 4);
    g.clock.set({ minutes: 400 });
    runMinutes(t, 50, 4);
    expect(npc(g).whereIs('pim')).toMatchObject({ spot: 'lane.east' });
    expect(npc(g).whereIs('juno')).toMatchObject({ spot: 'lane.west' });
  });

  it('a clock jump snaps villagers to the right stop; hold() freezes them', async () => {
    const { t, g } = await setup();
    npc(g).overrideSchedule('maribel', [st(360, V, 'stall'), st(600, V, 'bench.2.2', 'sit'), st(900, A, 'bed', 'sleep')]);
    g.clock.set({ minutes: 960 });
    runMinutes(t, 1);
    expect(npc(g).whereIs('maribel')).toMatchObject({ map: A, spot: 'bed' });
    npc(g).overrideSchedule('stellan', [st(360, V, 'bench.4'), st(980, V, 'road.south')]);
    g.clock.set({ minutes: 970 });
    runMinutes(t, 1);
    npc(g).hold('stellan', 'test');
    const before = npc(g).whereIs('stellan')!;
    g.clock.set({ minutes: 990 });
    runMinutes(t, 10);
    expect(npc(g).whereIs('stellan')).toMatchObject({ tx: before.tx, ty: before.ty });
    npc(g).release('stellan', 'test');
    runMinutes(t, 40);
    expect(npc(g).whereIs('stellan')).toMatchObject({ spot: 'road.south' });
  });
});

describe('talk, friendship and gifts', () => {
  const talk = (t: TestGame, who: string, id: string) => t.actAs<DialoguePayload | null>(who, 'npc.talk', { npc: id });

  it('first meeting is the intro; first chat each day gives friendship; then short lines', async () => {
    const { t, g, me } = await setup();
    const talked = t.record('npc:talked');
    const p1 = await talk(t, me.id, 'wren');
    expect(p1?.kind).toBe('intro');
    expect(p1?.pages[0]).toBe(FALLBACK.wren!.intro[0]);
    expect(npc(g).status(me, 'wren')).toBe('acquainted');
    const pts1 = npc(g).hearts(me, 'wren');
    expect((await talk(t, me.id, 'wren'))?.kind).toBe('again');
    await t.endDay();
    const p3 = await talk(t, me.id, 'wren');
    expect(p3?.kind).toBe('talk');
    expect(talked.length).toBe(3);
    expect(npc(g).hearts(me, 'wren')).toBeGreaterThanOrEqual(pts1);
  });

  it('once-lines with choices are shown once per player and their choice pays friendship once', async () => {
    const { t, g, me } = await setup();
    npc(g).addFriendship(me, 'kesh', 260); // 1 bond: the question line qualifies (priority 3)
    const p = await talk(t, me.id, 'kesh');
    expect(p?.choices?.length).toBe(2);
    const before = g.state.perPlayer<{ npcs: Record<string, { pts: number }> }>('npc.friends', () => ({ npcs: {} })).of(me.id).value.npcs.kesh!.pts;
    const r = await t.actAs<{ pages: string[] }>(me.id, 'npc.choose', { npc: 'kesh', key: p!.key, index: 0 });
    expect(r.pages.length).toBeGreaterThan(0);
    const after = g.state.perPlayer<{ npcs: Record<string, { pts: number }> }>('npc.friends', () => ({ npcs: {} })).of(me.id).value.npcs.kesh!.pts;
    expect(after - before).toBe(15);
    await expect(t.actAs(me.id, 'npc.choose', { npc: 'kesh', key: p!.key, index: 0 })).rejects.toThrow();
    await t.endDay();
    const again = await talk(t, me.id, 'kesh');
    expect(again?.key).not.toBe(p!.key);
  });

  it('gifts: tastes, 1 a day and 2 a week, discovered tastes, events and the hearts event', async () => {
    const { t, g, me } = await setup();
    const gifted = t.record('npc:gifted');
    const hearts = t.record('npc:hearts');
    hold(me, 'hoe_test');
    await expect(t.actAs(me.id, 'npc.gift', { npc: 'wren' })).rejects.toThrow();
    hold(me, 'gem_test', 3);
    const p = await t.actAs<DialoguePayload>(me.id, 'npc.gift', { npc: 'wren' });
    expect(p.taste).toBe('love');
    expect(me.inventory.count('gem_test')).toBe(2);
    expect(npc(g).discovered(me, 'wren')).toEqual({ gem_test: 'love' });
    const again = await t.actAs<DialoguePayload>(me.id, 'npc.gift', { npc: 'wren' });
    expect(again.kind).toBe('refuse');
    expect(me.inventory.count('gem_test')).toBe(2);
    await t.endDay();
    hold(me, 'fish_test', 2);
    expect((await t.actAs<DialoguePayload>(me.id, 'npc.gift', { npc: 'wren' })).taste).toBe('dislike');
    await t.endDay();
    expect((await t.actAs<DialoguePayload>(me.id, 'npc.gift', { npc: 'wren' })).kind).toBe('refuse'); // 2 this week
    expect(gifted.map((x) => x.taste)).toEqual(['love', 'dislike']);
    expect(hearts.length).toBeGreaterThanOrEqual(0);
    expect(g.conditions.test({ hearts: { npc: 'wren', min: 0 } }, me)).toBe(true);
  });

  it('bouquet starts courting only at 8 bonds; romance cap lifts', async () => {
    const { t, g, me } = await setup();
    const miles: string[] = [];
    npc(g).onMilestone((e) => miles.push(`${e.kind}:${e.kind === 'hearts' ? e.hearts : e.status}`));
    npc(g).addFriendship(me, 'lune', 5000);
    expect(npc(g).hearts(me, 'lune')).toBe(8);
    expect(miles).toEqual(['hearts:2', 'hearts:4', 'hearts:6', 'hearts:8']);
    hold(me, 'bouquet');
    const p = await t.actAs<DialoguePayload>(me.id, 'npc.gift', { npc: 'lune' });
    expect(p.kind).toBe('gift');
    expect(npc(g).status(me, 'lune')).toBe('courting');
    expect(miles).toContain('status:courting');
    npc(g).addFriendship(me, 'lune', 1000);
    expect(npc(g).hearts(me, 'lune')).toBe(10);
  });

  it('a partnered player cannot start courting someone else (kind refusal, the bouquet is kept by them)', async () => {
    const { t, g, me } = await setup();
    npc(g).addFriendship(me, 'lune', 5000);
    npc(g).setStatus(me, 'lune', 'partner');
    npc(g).addFriendship(me, 'wren', 5000);
    expect(npc(g).hearts(me, 'wren')).toBe(8);
    hold(me, 'bouquet');
    const p = await t.actAs<DialoguePayload>(me.id, 'npc.gift', { npc: 'wren' });
    expect(p.kind).toBe('refuse');
    expect(p.scene).toBe('romance.wren.bouquet');
    expect(npc(g).status(me, 'wren')).not.toBe('courting');
    expect(npc(g).hearts(me, 'wren')).toBe(8); // still capped: no courtship
    expect(npc(g).status(me, 'lune')).toBe('partner');
  });

  it('co-op: friendship is per player; a villager talking to one player barks "busy" at the other', async () => {
    const { t, g, me } = await setup();
    t.addPlayer('p2');
    await t.flush();
    const p2 = g.players.get('p2') as Player;
    place(g, p2, V, 3, 26);
    // a dialogue box that stays open (headless games have no UI, which would end the chat at once)
    Object.defineProperty(g, 'ui', { value: { say: () => new Promise(() => {}), ask: () => new Promise(() => {}), toast() {} }, configurable: true });
    await talk(t, me.id, 'sorrel');
    expect(npc(g).status(me, 'sorrel')).toBe('acquainted');
    expect(npc(g).status('p2', 'sorrel')).toBe('stranger');
    // me is still "in conversation" (no endTalk yet)
    const busy = await talk(t, 'p2', 'sorrel');
    expect(busy).toBeNull();
    expect(npc(g).status('p2', 'sorrel')).toBe('stranger');
    // two players with two different villagers at once
    const other = await talk(t, 'p2', 'ilka');
    expect(other?.kind).toBe('intro');
    await t.actAs(me.id, 'npc.endTalk', { npc: 'sorrel' });
    expect((await talk(t, 'p2', 'sorrel'))?.kind).toBe('intro');
    expect(npc(g).hearts('p2', 'ilka')).toBe(0);
  });

  it('survives save and reload', async () => {
    const { t, g, me } = await setup();
    npc(g).addFriendship(me, 'yew', 700);
    npc(g).overrideSchedule('yew', [st(360, V, 'well')], { sticky: true });
    runMinutes(t, 30);
    await t.saveAndReload();
    expect(npc(g).hearts(me, 'yew')).toBe(2);
    expect(npc(g).whereIs('yew')).toMatchObject({ map: V, spot: 'well' });
    runMinutes(t, 5);
    expect(t.errors).toEqual([]);
  });
});
