import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import { defineSystem, type Game, type GameSystem } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type Dir } from '@/core/types';
import type { Entity, WorldObject } from '@/core/world';
import terrains from '@/content/terrains/base';
import lanterns from '@/content/objects/lantern_placeable';
import furnLight from '@/content/objects/furn_light';
import furnStations from '@/content/objects/furn_stations';
import furnHome from '@/content/objects/furn_home';
import furnArch from '@/content/objects/furn_arch';
import yardProps from '@/content/objects/yard_props';
import yardFences from '@/content/objects/yard_fences';
import structVillage from '@/content/objects/struct_village';
import buildVillage from '@/content/objects/build_village';
import inscriptions from '@/content/lore/inscriptions';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import { sampleMap, sampleRoom } from '@/engine/world/sample-map';
import playersProvider, { playersOf } from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import maps from '@/content/maps/dev_basics';
import worldBasics from './index';
import { autoLit, DUSK, lightIsOn, lightSeed, STAGGER, type LightEnv } from './schedule';
import { sittersOf, SIT_REGEN } from './seat';
import { placementRefusal } from './placement';
import { titleAlpha } from './screens';

const ITEMS: ItemDef[] = [
  { id: 'axe_worn', name: 'Axe', description: '', category: 'tool', price: 0, tool: { kind: 'axe', tier: 0, energy: 2 } },
  { id: 'lantern_paper_amber', name: 'Amber Lantern', description: '', category: 'craftable', price: 5, places: 'lantern.paper_amber' },
  { id: 'yard_sign', name: 'Sign', description: '', category: 'craftable', price: 5, places: 'yard.sign' },
  { id: 'turnip', name: 'Turnip', description: '', category: 'crop', price: 30 },
];

let crafted: string[] = [];
const craftingStub = defineSystem({ id: 'crafting', init: () => ({ knows: () => true, learn: () => {}, openStation: (s: string) => { crafted.push(s); } }) });
let shopOpen = true;
const shopsStub = defineSystem({ id: 'shops', init: () => ({ open: () => {}, isOpenNow: () => shopOpen }) });

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.maps.define([sampleMap, sampleRoom, ...maps]);
    content.objects.define([...lanterns, ...furnLight, ...furnStations, ...furnHome, ...furnArch, ...yardProps, ...yardFences, ...structVillage, ...buildVillage] as ObjectDef[]);
    content.lore.define(inscriptions);
  } finally { console.warn = warn; }
});

interface Ctx { t: TestGame; g: Game; e: Entity }
async function setup(extra: GameSystem[] = []): Promise<Ctx> {
  crafted = []; shopOpen = true;
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, worldBasics, ...extra] as GameSystem[], items: ITEMS, seed: 3 });
  const g = t.game;
  const e = g.player.entity;
  place(g, e, 'dev.basics', 20, 13, 'down');
  return { t, g, e };
}

function place(g: Game, e: Entity, map: string, tx: number, ty: number, facing: Dir = 'down'): void {
  g.world.teleport(e, map, tx * TILE + TILE / 2, ty * TILE + TILE - 2, facing);
  e.facing = facing;
}
const at = (g: Game, map: string, tx: number, ty: number): WorldObject => g.world.map(map).objectAt(tx, ty)!;
const interact = (g: Game, tx: number, ty: number) => g.net.call<{ handled: boolean }>('player.interact', { tx, ty });
const notes = (g: Game, pid?: string) => playersOf(g)!.service.notifications.filter((n) => !pid || n.player === pid).map((n) => n.text);
const setTime = (g: Game, minutes: number) => g.clock.set({ minutes });

describe('light schedule (pure, view-only)', () => {
  const env = (minutes: number, extra: Partial<LightEnv> = {}): LightEnv => ({ minutes, season: 'spring', weather: 'clear', indoor: false, ...extra });
  it('is off at noon, staggered at dusk, all on at night, on indoors', () => {
    const seeds = Array.from({ length: 40 }, (_, i) => lightSeed('dev.basics', i, 11));
    const count = (m: number) => seeds.filter((s) => autoLit(env(m), s)).length;
    expect(count(12 * 60)).toBe(0);
    expect(count(DUSK.spring - 10)).toBe(0);
    const mid = count(DUSK.spring + STAGGER / 2);
    expect(mid).toBeGreaterThan(5);
    expect(mid).toBeLessThan(35);
    expect(count(DUSK.spring + STAGGER)).toBe(40);
    expect(count(22 * 60)).toBe(40);
    expect(count(25 * 60)).toBe(40);                    // 01:00
    expect(seeds.every((s) => autoLit(env(12 * 60, { indoor: true }), s))).toBe(true);
    expect(seeds.every((s) => autoLit(env(12 * 60, { weather: 'storm' }), s))).toBe(true);
  });
  it('manual state wins; always-lights burn by day', () => {
    const def = { id: 'x', light: { radius: 10, color: [1, 1, 1] as [number, number, number] } } as ObjectDef;
    expect(lightIsOn({ on: true }, def, env(12 * 60), 0.5)).toBe(true);
    expect(lightIsOn({ on: false }, def, env(23 * 60), 0.5)).toBe(false);
    expect(lightIsOn({}, { ...def, light: { ...def.light!, on: 'always' } }, env(12 * 60), 0.5)).toBe(true);
  });
  it('derives the same lit frames on two independent clients (no replicated lit state)', async () => {
    const a = await setup();
    const b = await setup();
    for (const m of [12 * 60, DUSK.spring + 20, 22 * 60]) {
      setTime(a.g, m); setTime(b.g, m);
      const fa = a.g.world.map('dev.basics').objectsOf('light').map((o) => JSON.stringify(a.g.world.behaviors.get('light')!.view!(o, a.g.world.objectDef(o.type), a.g)?.frame));
      const fb = b.g.world.map('dev.basics').objectsOf('light').map((o) => JSON.stringify(b.g.world.behaviors.get('light')!.view!(o, b.g.world.objectDef(o.type), b.g)?.frame));
      expect(fa).toEqual(fb);
    }
    setTime(a.g, 22 * 60);
    const lamp = at(a.g, 'dev.basics', 3, 11);
    expect(a.g.systems.get('world-basics').isLit('dev.basics', lamp.uid)).toBe(true);
    setTime(a.g, 12 * 60);
    expect(a.g.systems.get('world-basics').isLit('dev.basics', lamp.uid)).toBe(false);
  });
});

describe('light behaviour', () => {
  it('toggles furniture lamps; lanterns without toggle are picked up by hand', async () => {
    const { t, g, e } = await setup();
    place(g, e, 'dev.basics_house', 3, 4, 'up');
    const lamp = at(g, 'dev.basics_house', 3, 3);
    expect(g.systems.get('world-basics').isLit('dev.basics_house', lamp.uid)).toBe(true);     // indoors
    expect((await interact(g, 3, 3)).handled).toBe(true);
    expect(at(g, 'dev.basics_house', 3, 3).state.on).toBe(false);
    await interact(g, 3, 3);
    expect(at(g, 'dev.basics_house', 3, 3).state.on).toBe(true);
    // outdoor lantern built by the map: protected (ARCHITECTURE §12), the pickup is refused
    place(g, e, 'dev.basics', 6, 12, 'up');
    expect(at(g, 'dev.basics', 6, 11).type).toBe('lantern.stone_tall');
    await expect(interact(g, 6, 11)).rejects.toThrow();
    expect(g.world.map('dev.basics').objectAt(6, 11)?.type).toBe('lantern.stone_tall');
    // a player-placed one: interact falls through to the players provider's hand pickup
    const mine = g.world.map('dev.basics').placeObject('lantern.stone_tall', 2, 2, {}, g.player)!;
    expect(mine).toBeTruthy();
    place(g, e, 'dev.basics', 2, 3, 'up');
    await interact(g, 2, 2);
    expect(g.world.map('dev.basics').objectAt(2, 2)).toBeUndefined();
    expect(g.player.inventory.count('lantern_stone_tall')).toBe(1);
    expect(t.errors.filter((x) => !/fixed in place|belongs here/.test(x.message))).toEqual([]);
  });
  it('campfire opens the campfire station', async () => {
    const { g, e } = await setup([craftingStub]);
    place(g, e, 'dev.basics', 15, 21, 'up');
    expect((await interact(g, 15, 20)).handled).toBe(true);
    expect(crafted).toEqual(['campfire']);
  });
});

describe('station behaviour', () => {
  it('opens the matching crafting station, or explains without crafting', async () => {
    const { g, e } = await setup([craftingStub]);
    place(g, e, 'dev.basics', 3, 21, 'up');
    await interact(g, 3, 20);
    place(g, e, 'dev.basics', 7, 21, 'up');
    await interact(g, 7, 20);
    place(g, e, 'dev.basics', 11, 21, 'up');
    await interact(g, 11, 20);
    expect(crafted).toEqual(['workbench', 'kitchen', 'tea_table']);
    const b = await setup();
    place(b.g, b.e, 'dev.basics', 3, 21, 'up');
    expect((await interact(b.g, 3, 20)).handled).toBe(true);
    expect(b.t.errors).toEqual([]);
  });
});

describe('building doors', () => {
  it('enters the cottage through its door and comes back out facing away from it', async () => {
    const { g, e } = await setup();
    setTime(g, 10 * 60);
    place(g, e, 'dev.basics', 5, 9, 'up');
    expect((await interact(g, 5, 8)).handled).toBe(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(e.mapId).toBe('dev.basics_house');
    expect(Math.floor(e.x / TILE)).toBe(6);
    // back out through the walk warp
    await g.world.travel('dev.basics', { spot: 'door.basics_house' });
    expect(e.mapId).toBe('dev.basics');
    expect(e.facing).toBe('down');
  });
  it('refuses a closed shop and respects shop hours', async () => {
    const { g, e } = await setup([shopsStub]);
    shopOpen = false;
    place(g, e, 'dev.basics', 13, 9, 'up');
    await interact(g, 13, 8);
    expect(e.mapId).toBe('dev.basics');
    expect(notes(g).at(-1)).toMatch(/closed/);
    shopOpen = true;
    await interact(g, 13, 8);
    await new Promise((r) => setTimeout(r, 0));
    expect(e.mapId).toBe('dev.sample_room');
  });
});

describe('signs', () => {
  it('reads lore once per player and lets players write on yard signs', async () => {
    const { t, g, e } = await setup();
    const found = t.record('lore:found');
    place(g, e, 'dev.basics', 12, 16, 'up');
    await interact(g, 12, 15);
    await interact(g, 12, 15);
    expect(found).toEqual([{ player: g.player.id, lore: 'inscription_footstone' }]);
    t.addPlayer('p2');
    const p2 = g.players.get('p2')!;
    place(g, p2.entity, 'dev.basics', 12, 16, 'up');
    await t.actAs('p2', 'player.interact', { tx: 12, ty: 15 });
    expect(found).toHaveLength(2);
    expect(found[1].player).toBe('p2');

    place(g, e, 'dev.basics', 10, 16, 'up');
    await g.net.call('wb.sign.write', { map: 'dev.basics', uid: at(g, 'dev.basics', 10, 15).uid, text: '  Hello {b}there{/b}\n friend  ' });
    expect(at(g, 'dev.basics', 10, 15).state.text).toBe('Hello b there /b friend');
    // not writable: the signpost
    await expect(g.net.call('wb.sign.write', { map: 'dev.basics', uid: at(g, 'dev.basics', 8, 15).uid, text: 'x' })).rejects.toThrow();
    // using a held item hangs its icon
    g.player.inventory.set(0, { id: 'turnip', qty: 1 });
    (g.systems.get('players').service.get(g.player.id) as unknown as { setHotbar(n: number): void }).setHotbar(0);
    await g.net.call('player.use', { tx: 10, ty: 15 });
    expect(at(g, 'dev.basics', 10, 15).state.icon).toBe('turnip');
    expect(g.player.inventory.count('turnip')).toBe(1);
    // too far to write
    place(g, e, 'dev.basics', 30, 24, 'up');
    await expect(g.net.call('wb.sign.write', { map: 'dev.basics', uid: at(g, 'dev.basics', 10, 15).uid, text: 'far' })).rejects.toThrow();
  });
});

describe('seats', () => {
  it('seats two players on a two-seat bench, refuses a third, regenerates energy, stands up', async () => {
    const { t, g, e } = await setup();
    const bench = () => at(g, 'dev.basics', 18, 15);
    place(g, e, 'dev.basics', 18, 16, 'up');
    await interact(g, 18, 15);
    expect(Object.values(sittersOf(bench()))).toEqual([g.player.id]);
    t.addPlayer('p2');
    const p2 = g.players.get('p2')!;
    place(g, p2.entity, 'dev.basics', 19, 16, 'up');
    await t.actAs('p2', 'player.interact', { tx: 19, ty: 15 });
    expect(sittersOf(bench())).toEqual({ 0: g.player.id, 1: 'p2' });
    t.addPlayer('p3');
    const p3 = g.players.get('p3')!;
    place(g, p3.entity, 'dev.basics', 19, 16, 'up');
    await t.actAs('p3', 'player.interact', { tx: 19, ty: 15 });
    expect(Object.keys(sittersOf(bench()))).toHaveLength(2);
    expect(notes(g, 'p3').at(-1)).toMatch(/no room/);
    // the local client snaps onto the seat and locks
    t.frames(2);
    expect(Math.abs(e.x - (18.5 * TILE))).toBeLessThan(1);
    expect(g.player.locked).toBe(true);
    // p2 sits at slot 1: move p2 there (its own client would) and tick for regen
    p2.entity.x = 19.5 * TILE; p2.entity.y = 16 * TILE - 3;
    (p2 as unknown as { store: { patch(p: string[], v: number): void } }).store.patch(['energy'], 100);
    t.advanceMinutes(10);
    expect(p2.energy).toBe(100 + SIT_REGEN);
    // standing up (move input on the local client)
    t.hold('down');
    t.frames(2);
    t.hold('down', false);
    await t.flush();
    expect(sittersOf(bench())).toEqual({ 1: 'p2' });
    expect(g.player.locked).toBe(false);
    expect(Math.floor((e.y - 1) / TILE)).toBe(16);
    await t.actAs('p2', 'wb.stand', {});
    expect(sittersOf(bench())).toEqual({});
    expect(t.errors).toEqual([]);
  });
});

describe('gates', () => {
  it('any player opens/closes; closed gates block; auto-close after its delay; never on someone', async () => {
    const { t, g, e } = await setup();
    const m = g.world.map('dev.basics');
    place(g, e, 'dev.basics', 32, 14, 'down');
    expect(m.isSolid(32, 15)).toBe(true);
    await interact(g, 32, 15);
    expect(at(g, 'dev.basics', 32, 15).state.open).toBe(true);
    expect(m.isSolid(32, 15)).toBe(false);
    t.addPlayer('p2');
    const p2 = g.players.get('p2')!;
    place(g, p2.entity, 'dev.basics', 32, 16, 'up');
    await t.actAs('p2', 'player.interact', { tx: 32, ty: 15 });
    expect(at(g, 'dev.basics', 32, 15).state.open).toBe(false);
    expect(m.isSolid(32, 15)).toBe(true);
    await t.actAs('p2', 'player.interact', { tx: 32, ty: 15 });
    // someone in the gateway: cannot close
    place(g, p2.entity, 'dev.basics', 32, 15, 'up');
    await interact(g, 32, 15);
    expect(at(g, 'dev.basics', 32, 15).state.open).toBe(true);
    expect(notes(g).at(-1)).toMatch(/gateway/);
    // auto-close (60 min) once clear
    place(g, p2.entity, 'dev.basics', 32, 17, 'up');
    t.advanceMinutes(50);
    expect(at(g, 'dev.basics', 32, 15).state.open).toBe(true);
    t.advanceMinutes(20);
    expect(at(g, 'dev.basics', 32, 15).state.open).toBe(false);
    expect(t.errors).toEqual([]);
  });
});

describe('placement rules', () => {
  it('refuses warps and spots, places elsewhere, picks lamps up with a tool', async () => {
    const { g, e } = await setup();
    const m = g.world.map('dev.basics');
    expect(placementRefusal(m, g.world.objectDef('lantern.paper_amber'), 5, 9)).toMatch(/doorway/);
    expect(placementRefusal(m, g.world.objectDef('lantern.paper_amber'), 2, 2)).toBeNull();
    g.player.inventory.set(0, { id: 'lantern_paper_amber', qty: 2 });
    (g.systems.get('players').service.get(g.player.id) as unknown as { setHotbar(n: number): void }).setHotbar(0);
    place(g, e, 'dev.basics', 17, 14, 'up');                      // (17,13) is the 'lanterns' spot
    await g.net.call('player.use', { tx: 17, ty: 13 });
    expect(m.objectAt(17, 13)).toBeUndefined();
    expect(notes(g).at(-1)).toMatch(/Folk walk/);
    place(g, e, 'dev.basics', 25, 14, 'up');
    await g.net.call('player.use', { tx: 25, ty: 13 });
    expect(m.objectAt(25, 13)?.type).toBe('lantern.paper_amber');
    // furniture lamp: interact toggles, so a tool hit picks it up - a player-placed one (map-built lamps are fixed)
    g.player.inventory.set(1, { id: 'axe_worn', qty: 1 });
    (g.systems.get('players').service.get(g.player.id) as unknown as { setHotbar(n: number): void }).setHotbar(1);
    const house = g.world.map('dev.basics_house');
    const built = house.objectAt(3, 3)!;
    place(g, e, 'dev.basics_house', 3, 4, 'up');
    await expect(g.net.call('player.use', { tx: 3, ty: 3 })).rejects.toThrow();
    expect(house.objectAt(3, 3)?.uid).toBe(built.uid);
    house.removeObject(built);
    expect(house.placeObject('furn.lamp_paper', 3, 3, {}, g.player)).toBeTruthy();
    await g.net.call('player.use', { tx: 3, ty: 3 });
    expect(house.objectAt(3, 3)).toBeUndefined();
    expect(g.player.inventory.count('furn_lamp_paper')).toBe(1);
  });
});

describe('title card', () => {
  it('eases in, holds and fades out; shown for named outdoor maps only', async () => {
    expect(titleAlpha(0)).toBe(0);
    expect(titleAlpha(1)).toBe(1);
    expect(titleAlpha(10)).toBe(0);
    const { g } = await setup();
    const rt = g.systems.get('world-basics').runtime;
    rt.title = null as typeof rt.title;
    await g.world.travel('dev.basics_house', { spot: 'entry' });
    expect(rt.title).toBeNull();
    await g.world.travel('dev.basics', { spot: 'door.basics_house' });
    expect(rt.title).toBeNull();                                  // stepping back out of a house
    await g.world.travel('dev.sample', {});
    expect((rt.title as { text: string } | null)?.text).toBe('Sample Terrace');
  });
});
