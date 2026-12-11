import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';
import terrains from '@/content/terrains/base';
import depthTerrains from '@/content/terrains/depths';
import features from '@/content/objects/depths_features';
import nodeObjects from '@/content/objects/depths_nodes';
import nodes from '@/content/nodes/depths';
import biomes from '@/content/biomes/depths';
import depthsMap from '@/content/maps/depths';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import { makeWorldTestGame } from '@/engine/world/testing';
import playerBasics from '@/systems/player-basics';
import resources from '@/systems/resources';
import depths from './index';
import { computeLoss, protectedItem } from './defeat';
import { monsterStairChance, stairRockChance } from './stairs';
import { local } from './state';
import { UNLOAD_GRACE } from './travel';

const item = (id: string, category: ItemDef['category'], extra: Partial<ItemDef> = {}): ItemDef => ({ id, name: id, description: '', category, price: 1, ...extra } as ItemDef);
const ITEMS: ItemDef[] = [
  item('pickaxe_worn', 'tool', { tool: { kind: 'pickaxe', tier: 0, power: 2, energy: 0 } }),
  item('coal', 'resource'), item('copper_ore', 'mineral'), item('stone', 'resource'), item('clay', 'resource'),
  item('stone_egg', 'mineral'), item('cellar_quartz', 'mineral'), item('rusted_blade', 'weapon', { weapon: { damage: [3, 5] } as never }),
  item('relic_wick_trimmer', 'artifact', { tags: ['relic'] }),
];

const SURFACE: MapDef = {
  id: 'hollow_stair', name: 'Hollow Stair', kind: 'outdoor', width: 20, height: 14,
  build(m) {
    m.fill('grass'); m.spot('default', 10, 8); m.spot('from.depths', 10, 6, 'down');
    m.warp({ area: { x: 10, y: 4, w: 2, h: 1 }, to: { map: 'depths:1', spot: 'arrive' }, kind: 'door' });
  },
};
const LODGE: MapDef = { id: 'int.lodge', name: 'Lodge', kind: 'indoor', width: 12, height: 10, build(m) { m.fill('floor_wood'); m.spot('entry', 5, 8); m.spot('lodge_bed', 3, 4); } };

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define([...terrains, ...depthTerrains]);
    content.objects.define([...features, ...nodeObjects] as ObjectDef[]);
    content.nodes.define(nodes);
    content.biomes.define(biomes);
    content.maps.define([depthsMap, SURFACE, LODGE]);
  } finally { console.warn = warn; }
});

async function setup(seed = 3): Promise<{ t: TestGame; g: Game }> {
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, resources, depths], items: ITEMS, seed, params: { map: 'hollow_stair' } });
  t.frames(2);
  return { t, g: t.game };
}
const mapOf = (g: Game, id: string): IMap | undefined => g.world.loaded().find((m) => m.id === id);
const at = (g: Game, mapId: string, tx: number, ty: number, pid?: string) => {
  const p = pid ? g.players.get(pid)! : g.player;
  g.world.teleport(p.entity, mapId, tx * TILE + 8, ty * TILE + 14, 'up');
};
async function settle(t: TestGame, s = 1): Promise<void> { await t.flush(); t.run(s); await t.flush(); }

describe('depths: loss maths and stair odds (pure)', () => {
  it('loses up to five stacks found this descent, never more than was found, never protected items', () => {
    const slots = [
      { id: 'pickaxe_worn', qty: 1 }, { id: 'coal', qty: 12 }, { id: 'copper_ore', qty: 30 }, null, { id: 'stone', qty: 5 },
      { id: 'relic_wick_trimmer', qty: 1 }, { id: 'clay', qty: 2 }, { id: 'stone_egg', qty: 3 }, { id: 'cellar_quartz', qty: 1 },
    ];
    const found = { coal: 4, copper_ore: 30, stone: 5, relic_wick_trimmer: 1, clay: 2, stone_egg: 3, cellar_quartz: 1 };
    const prot = (id: string) => id === 'pickaxe_worn' || id === 'relic_wick_trimmer';
    let s = 1;
    const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let k = 0; k < 50; k++) {
      const loss = computeLoss(slots, found, prot, rand);
      expect(loss.length).toBeLessThanOrEqual(5);
      expect(loss.length).toBe(5);
      for (const l of loss) {
        expect(prot(l.id)).toBe(false);
        expect(l.qty).toBeLessThanOrEqual((found as Record<string, number>)[l.id]!);
        if (l.id === 'coal') expect(l.qty).toBe(4);
      }
      expect(new Set(loss.map((l) => l.slot)).size).toBe(loss.length);
    }
    expect(computeLoss(slots, {}, prot, rand)).toEqual([]);
    expect(computeLoss(slots, found, prot, rand, 5, 0.5).find((l) => l.id === 'copper_ore')?.qty ?? 15).toBe(15);
    expect(protectedItem({ id: 'x', name: 'x', description: '', category: 'weapon', price: 1 })).toBe(true);
    expect(protectedItem({ id: 'x', name: 'x', description: '', category: 'resource', price: 1 })).toBe(false);
  });

  it('stair odds rise with every rock and are certain near the end; monster drops rise as the floor empties', () => {
    expect(stairRockChance(0.03, 0, 100, false)).toBeCloseTo(0.03);
    expect(stairRockChance(0.03, 10, 100, false)).toBeCloseTo(0.15);
    expect(stairRockChance(0.03, 81, 100, false)).toBe(1);
    expect(stairRockChance(0.03, 0, 100, true)).toBe(1);
    expect(monsterStairChance(1, 6, 5)).toBeLessThan(monsterStairChance(5, 6, 1));
    expect(monsterStairChance(6, 6, 0)).toBe(0.5);
  });
});

describe('depths: floors through the world', () => {
  it('builds identically from the same seed + descent params, differently for another descent', () => {
    const snap = (seed: number, descent: number) => {
      const { world } = makeWorldTestGame({ seed, sample: false, maps: [depthsMap], objects: [...features, ...nodeObjects] as ObjectDef[], terrains: depthTerrains });
      const m = world.map('depths:7', { descent, floor: 7 });
      const s = world.snapshotMap!('depths:7');
      return JSON.stringify({ t: s.terrain, o: s.objects.map((o) => [o.type, o.tx, o.ty, o.state]), spots: m.spots, zones: m.zones });
    };
    expect(snap(11, 42)).toBe(snap(11, 42));
    expect(snap(11, 42)).not.toBe(snap(11, 43));
  });

  it('the mine mouth enters floor 1 of a new descent; stairs and ladders move between floors and back out', async () => {
    const { t, g } = await setup();
    const reached = t.record('floor:reached');
    at(g, 'hollow_stair', 10, 5);
    await g.net.call('player.interact', { tx: 10, ty: 4 });
    await settle(t);
    expect(g.player.mapId).toBe('depths:1');
    expect(reached.at(-1)?.floor).toBe(1);
    const st = g.systems.get('depths').stores;
    expect(st.shared.value.descent.active).toBe(true);
    // reveal the stairs and take them
    const m1 = mapOf(g, 'depths:1')!;
    expect(g.systems.get('depths').revealStairs('depths:1')).toBe(true);
    const stairs = m1.objectsOf('depths.stairs_down')[0]!;
    at(g, 'depths:1', stairs.tx, stairs.ty + 1);
    await g.net.call('player.interact', { tx: stairs.tx, ty: stairs.ty });
    await settle(t);
    expect(g.player.mapId).toBe('depths:2');
    expect(reached.at(-1)?.floor).toBe(2);
    expect(st.shared.value.deepest).toBe(2);
    // climb back: arrive beside floor 1's stairs
    const ladder = mapOf(g, 'depths:2')!.objectsOf('depths.ladder_up')[0]!;
    at(g, 'depths:2', ladder.tx, ladder.ty + 1);
    await g.net.call('player.interact', { tx: ladder.tx, ty: ladder.ty });
    await settle(t);
    expect(g.player.mapId).toBe('depths:1');
    const ptx = Math.floor(g.player.entity.x / TILE), pty = Math.floor(g.player.entity.y / TILE);
    expect(Math.abs(ptx - stairs.tx) + Math.abs(pty - stairs.ty)).toBeLessThanOrEqual(4);
    // and out at the mine mouth
    const l1 = m1.objectsOf('depths.ladder_up')[0]!;
    at(g, 'depths:1', l1.tx, l1.ty + 1);
    await g.net.call('player.interact', { tx: l1.tx, ty: l1.ty });
    await settle(t, 5);
    expect(g.player.mapId).toBe('hollow_stair');
    expect(st.shared.value.descent.active).toBe(false);
    expect(g.world.loaded().some((m) => m.id.startsWith('depths:'))).toBe(false);
  });

  it('two players on different floors; empty floors unload after the grace, the descent ends when all are out', async () => {
    const { t, g } = await setup(5);
    t.addPlayer('p2');
    await settle(t);
    const p2 = g.players.get('p2')!;
    const api = g.systems.get('depths');
    api.enter(g.player, 1);
    api.enter(p2, 1);
    await settle(t);
    expect(g.player.mapId).toBe('depths:1');
    expect(p2.mapId).toBe('depths:1');
    const seed0 = api.stores.shared.value.descent.seed;
    // p2 goes deeper (debug-style), the host stays on 1
    api.enter(p2, 5);
    await settle(t);
    expect(p2.mapId).toBe('depths:5');
    expect(g.player.mapId).toBe('depths:1');
    expect(mapOf(g, 'depths:1')).toBeTruthy();
    expect(mapOf(g, 'depths:5')).toBeTruthy();
    // floor 5 has its waypoint: p2 lights it -> shared
    const wp = mapOf(g, 'depths:5')!.objectsOf('depths.waypoint')[0]!;
    at(g, 'depths:5', wp.tx, wp.ty + 1, 'p2');
    await t.actAs('p2', 'player.interact', { tx: wp.tx, ty: wp.ty });
    expect(api.litWaypoints()).toContain(5);
    // the host can now start on 5 from the picker, but not on 10
    await expect(g.net.call('depths.enter', { floor: 10 })).rejects.toThrow();
    // the host climbs out: floor 1 empties; it unloads after the grace while floor 5 (p2) stays
    g.world.teleport(g.player.entity, 'hollow_stair', 10 * TILE, 8 * TILE);
    await settle(t, 2);
    expect(api.stores.shared.value.descent.active).toBe(true);
    t.run(UNLOAD_GRACE + 2);
    expect(mapOf(g, 'depths:1')).toBeUndefined();
    expect(mapOf(g, 'depths:5')).toBeTruthy();
    // the host rejoins at waypoint 5 while p2 is still there: same instance
    await g.net.call('depths.enter', { floor: 5 });
    await settle(t);
    expect(g.player.mapId).toBe('depths:5');
    // everybody leaves: the descent ends, floors drop, a new seed is rolled
    g.world.teleport(g.player.entity, 'hollow_stair', 10 * TILE, 8 * TILE);
    g.world.teleport(p2.entity, 'hollow_stair', 11 * TILE, 8 * TILE);
    await settle(t, 6);
    expect(api.stores.shared.value.descent.active).toBe(false);
    expect(api.stores.shared.value.descent.seed).not.toBe(seed0);
    expect(g.world.loaded().some((m) => m.id.startsWith('depths:'))).toBe(false);
    expect(api.litWaypoints()).toContain(5);
  });

  it('breaking the hidden stair rock reveals the stairs; a rebuilt floor keeps broken rocks and revealed stairs', async () => {
    const { t, g } = await setup(9);
    const api = g.systems.get('depths');
    api.enter(g.player, 3);
    await settle(t);
    const m = mapOf(g, 'depths:3')!;
    const spot = m.spot('stairs')!;
    const rock = m.objectAt(spot.tx, spot.ty);
    if (rock?.type.startsWith('depths.rock_')) {
      m.removeObject(rock);
      g.events.emit('node:broken', { player: g.player.id, node: rock.type, mapId: m.id, tx: spot.tx, ty: spot.ty });
    } else api.revealStairs(m.id, spot.tx, spot.ty);
    expect(m.objectsOf('depths.stairs_down').length).toBe(1);
    const rec = api.stores.shared.value.floors['3']!;
    expect(rec.stairs).toBeTruthy();
    // leave the floor alone long enough to unload, keep the descent alive on another floor
    api.enter(g.player, 1);
    await settle(t);
    t.run(UNLOAD_GRACE + 2);
    expect(mapOf(g, 'depths:3')).toBeUndefined();
    api.enter(g.player, 3);
    await settle(t);
    const m2 = mapOf(g, 'depths:3')!;
    expect(m2.objectsOf('depths.stairs_down').length).toBe(1);
    expect(m2.objectAt(rec.stairs![0], rec.stairs![1])?.type).toBe('depths.stairs_down');
  });

  it('defeat in the Depths: wake at the Lodge at half health, lose only some of what was found this descent', async () => {
    const { t, g } = await setup(4);
    const api = g.systems.get('depths');
    const p = g.player;
    p.inventory.set(0, { id: 'pickaxe_worn', qty: 1 });
    const picks = p.inventory.count('pickaxe_worn');
    p.inventory.add({ id: 'coal', qty: 3 }); // brought from home
    api.enter(p, 2);
    await settle(t);
    expect(p.mapId).toBe('depths:2');
    p.give('copper_ore', 20, { source: 'pickup' });
    p.give('stone', 6, { source: 'pickup' });
    p.give('coal', 2, { source: 'pickup' });
    expect(api.stores.run.of(p.id).value.found.copper_ore).toBe(20);
    const defeats = t.record('depths:defeat');
    p.damage(9999, 'test');
    await settle(t, 3);
    expect(defeats.length).toBe(1);
    expect(p.mapId).toBe('int.lodge');
    expect(p.health).toBe(Math.ceil(p.maxHealth / 2));
    expect(p.inventory.count('pickaxe_worn')).toBe(picks);
    expect(p.inventory.count('coal')).toBeGreaterThanOrEqual(3);
    const lost = defeats[0]!.lost;
    expect(lost.length).toBeGreaterThan(0);
    expect(lost.length).toBeLessThanOrEqual(5);
    expect(p.asleep ?? false).toBe(false);
    expect(local(g).defeats.size).toBe(0);
  });

  it('registers the custom conditions and exposes floorOf', async () => {
    const { t, g } = await setup(6);
    const api = g.systems.get('depths');
    api.enter(g.player, 4);
    await settle(t);
    expect(api.floorOf(g.player)).toBe(4);
    expect(g.conditions.test({ custom: { id: 'depths.floor_at_least', args: 4 } } as never, g.player)).toBe(true);
    expect(g.conditions.test({ custom: { id: 'depths.floor_at_least', args: 5 } } as never, g.player)).toBe(false);
    expect(g.conditions.test({ custom: { id: 'depths.deepest_at_least', args: 4 } } as never, g.player)).toBe(true);
    expect(api.spawnPoints('depths:4').length).toBeGreaterThan(0);
  });
});

describe('depths + combat seam', () => {
  it('combat brings a player down in the Depths -> the Depths defeat; boss spawn point is the boss spot', async () => {
    const combat = (await import('@/systems/combat')).default;
    const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, resources, combat, depths], items: ITEMS, seed: 8, params: { map: 'hollow_stair' } });
    t.frames(2);
    const g = t.game;
    const api = g.systems.get('depths');
    api.enter(g.player, 10);
    await t.flush(); t.run(1); await t.flush();
    expect(g.player.mapId).toBe('depths:10');
    const boss = api.spawnPoints('depths:10', 'boss');
    expect(boss.length).toBe(1);
    expect(boss[0]!.monster).toBe('brine_crock');
    const spot = g.world.loaded().find((m) => m.id === 'depths:10')!.spot('boss')!;
    expect([boss[0]!.tx, boss[0]!.ty]).toEqual([spot.tx, spot.ty]);
    const defeats = t.record('depths:defeat');
    g.systems.get('combat').hurtPlayer(g.player, 9999, { x: g.player.entity.x + 10, y: g.player.entity.y, kind: 'hazard' });
    await t.flush(); t.run(3); await t.flush();
    expect(defeats.length).toBe(1);
    expect(g.player.mapId).toBe('int.lodge');
  });
});

describe('depths: the belt lantern (QD-13, fix-depths)', () => {
  it('a lantern in the bag while the hand holds a weapon still gives half its extra light; held = full', async () => {
    const { carriedLight, CARRIED_BASE } = await import('./util');
    const items: Record<string, unknown> = {
      hand_lantern: { id: 'hand_lantern', tool: { kind: 'lantern' }, effect: { id: 'glow', value: 80 } },
      copper_shortblade: { id: 'copper_shortblade', weapon: {} },
    };
    const g = { content: { items: { find: (id: string) => items[id] } } } as never;
    const held = carriedLight(g, 'hand_lantern');
    const belt = carriedLight(g, 'copper_shortblade', [], ['copper_shortblade', 'hand_lantern']);
    expect(carriedLight(g, 'copper_shortblade')).toBe(CARRIED_BASE);
    expect(belt).toBeGreaterThan(CARRIED_BASE);
    expect(belt).toBeLessThan(held);
    expect(carriedLight(g, 'copper_shortblade', ['hand_lantern'])).toBe(held);   // a glow item in a gear slot = full
  });
});
