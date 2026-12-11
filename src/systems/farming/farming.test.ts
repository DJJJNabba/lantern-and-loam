import { beforeAll, describe, expect, it } from 'vitest';
import { content } from '@/core/content';
import type { Game } from '@/core/game';
import type { MapDef } from '@/core/schema/world';
import { TILE, type Dir } from '@/core/types';
import annual from '@/content/crops/annual';
import perennial from '@/content/crops/perennial';
import cropItems from '@/content/items/farm_crops';
import supplies from '@/content/items/farm_supplies';
import tools from '@/content/items/tools';
import equipment from '@/content/objects/farm_equipment';
import farmObjects from '@/content/objects/farming';
import lanterns from '@/content/objects/lantern_placeable';
import terrains from '@/content/terrains/base';
import devFarm from '@/content/maps/dev_farm';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import type { Player } from '@/engine/players/player';
import farming from './index';
import type { CropState } from './growth';

/**
 * Test terrace `test.farm` (24×16): pond x0-2 y0-3, paddy x0-2 y4-5 (pond-fed), lone paddy x20-21 y12-13 (dry),
 * a lantern post at (12,12), open grass elsewhere.
 */
const TEST_MAP: MapDef = {
  id: 'test.farm', name: 'Test Farm', kind: 'outdoor', width: 24, height: 16,
  build(m) {
    m.fill('grass');
    m.rect('water_pond', 0, 0, 3, 4);
    m.rect('paddy', 0, 4, 3, 2);
    m.rect('paddy', 20, 12, 2, 2);
    m.object('lantern.post', 12, 12);
    m.spot('default', 10, 8, 'down');
  },
};

beforeAll(() => {
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(terrains);
    content.crops.define([...annual, ...perennial]);
    content.objects.define([...equipment, ...farmObjects, ...lanterns]);
    content.maps.define([TEST_MAP, devFarm]);
  } finally { console.warn = warn; }
});

interface Ctx { t: TestGame; g: Game; me: Player }

async function setup(seed = 7): Promise<Ctx> {
  const t = await createTestGame({
    providers: [worldProvider, playersProvider], systems: [playerBasics, farming],
    items: [...tools, ...cropItems, ...supplies], seed,
  });
  const g = t.game;
  const me = g.player as Player;
  g.world.teleport(me.entity, 'test.farm', 10 * TILE + 8, 8 * TILE + 14, 'down');
  t.frames(2);
  return { t, g, me };
}

function stand(g: Game, p: Player, tx: number, ty: number, facing: Dir = 'up'): void {
  const off = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[facing];
  g.world.teleport(p.entity, 'test.farm', (tx + off[0]!) * TILE + 8, (ty + off[1]!) * TILE + 14, facing);
  p.entity.facing = facing;
}
function holdItem(p: Player, id: string, qty = 1): void {
  p.inventory.set(0, { id, qty });
  p.setHotbar(0);
}
async function use(t: TestGame, p: Player, tx: number, ty: number, facing: Dir = 'up', charge = 0): Promise<boolean> {
  stand(t.game, p, tx, ty, facing);
  const args = { tx, ty, facing, charge };
  const r = p.isLocal ? await t.game.net.call<{ handled: boolean }>('player.use', args) : await t.actAs<{ handled: boolean }>(p.id, 'player.use', args);
  return r.handled;
}
async function interact(t: TestGame, p: Player, tx: number, ty: number, facing: Dir = 'up'): Promise<boolean> {
  stand(t.game, p, tx, ty, facing);
  const args = { tx, ty, facing };
  const r = p.isLocal ? await t.game.net.call<{ handled: boolean }>('player.interact', args) : await t.actAs<{ handled: boolean }>(p.id, 'player.interact', args);
  return r.handled;
}
const map = (g: Game) => g.world.map('test.farm');
const crop = (g: Game, tx: number, ty: number) => map(g).objectAt(tx, ty)?.state as unknown as CropState | undefined;
const api = (g: Game) => g.systems.get('farming');

describe('farming: soil and planting', () => {
  it('hoe tills, seeds plant, the can waters (and runs dry), harvest gives the produce', async () => {
    const { t, g, me } = await setup();
    const planted = t.record('crop:planted'), harvested = t.record('crop:harvested'), xp = t.record('skill:xp');
    holdItem(me, 'hoe_worn');
    expect(await use(t, me, 6, 6)).toBe(true);
    expect(api(g).isTilled('test.farm', 6, 6)).toBe(true);
    holdItem(me, 'radish_seeds', 3);
    expect(await use(t, me, 6, 6)).toBe(true);
    expect(crop(g, 6, 6)).toMatchObject({ crop: 'radish', days: 0 });
    expect(me.inventory.get(0)?.qty).toBe(2);
    expect(planted).toHaveLength(1);
    // planting on untilled grass is refused
    await use(t, me, 8, 6);
    expect(map(g).objectAt(8, 6)).toBeUndefined();

    for (let day = 0; day < 4; day++) {
      holdItem(me, 'watering_can_worn');
      expect(await use(t, me, 6, 6)).toBe(true);
      expect(api(g).isWatered('test.farm', 6, 6)).toBe(true);
      await t.endDay();
      expect(api(g).isWatered('test.farm', 6, 6)).toBe(false); // dried overnight after growth
    }
    expect(api(g).cropAt('test.farm', 6, 6)).toMatchObject({ ripe: true, daysLeft: 0 });
    expect(await interact(t, me, 6, 6)).toBe(true);
    expect(me.inventory.count('radish')).toBeGreaterThanOrEqual(1);
    expect(map(g).objectAt(6, 6)).toBeUndefined();
    expect(api(g).isTilled('test.farm', 6, 6)).toBe(true);
    expect(harvested[0]).toMatchObject({ player: me.id, crop: 'radish', item: 'radish', mapId: 'test.farm', tx: 6, ty: 6 });
    expect(xp.some((e) => e.skill === 'farming' && e.player === me.id && e.amount > 0)).toBe(true);
    expect(t.errors).toEqual([]);
  });

  it('the kettle-can empties and refills at the pond; charge waters an area', async () => {
    const { t, g, me } = await setup();
    holdItem(me, 'hoe_worn');
    for (let x = 4; x < 9; x++) await use(t, me, x, 9);
    holdItem(me, 'watering_can_worn'); // capacity 40
    const store = g.state.perPlayer<{ water: number | null }>('farming.player', () => ({ water: null }));
    store.of(me.id).patch(['water'], 2);
    await use(t, me, 4, 9);
    await use(t, me, 5, 9);
    expect(store.of(me.id).value.water).toBe(0);
    await use(t, me, 6, 9);
    expect(api(g).isWatered('test.farm', 6, 9)).toBe(false);
    expect(me.entity).toBeTruthy();
    await use(t, me, 2, 2, 'left'); // pond tile
    expect(store.of(me.id).value.water).toBe(null); // full
    // charge 2 = a 1×5 line going right from the target
    holdItem(me, 'watering_can_iron');
    await use(t, me, 4, 9, 'right', 2);
    for (let x = 4; x < 9; x++) expect(api(g).isWatered('test.farm', x, 9)).toBe(true);
  });

  it('hoe clears withered crops and digs up fresh seeds; untended soil reverts', async () => {
    const { t, g, me } = await setup();
    holdItem(me, 'hoe_worn');
    await use(t, me, 5, 5); await use(t, me, 6, 5); await use(t, me, 15, 5);
    holdItem(me, 'radish_seeds', 2);
    await use(t, me, 5, 5);
    map(g).patchObject(map(g).objectAt(5, 5)!, { dead: true });
    await use(t, me, 6, 5);
    holdItem(me, 'hoe_worn');
    const seeds = me.inventory.count('radish_seeds');
    await use(t, me, 5, 5);
    expect(map(g).objectAt(5, 5)).toBeUndefined();
    await use(t, me, 6, 5);
    expect(map(g).objectAt(6, 5)).toBeUndefined();
    expect(me.inventory.count('radish_seeds')).toBe(seeds + 1);
    for (let i = 0; i < 8; i++) await t.endDay();
    expect(api(g).isTilled('test.farm', 15, 5)).toBe(false);
  });
});

describe('farming: water from the sky and the flumes', () => {
  it('rain waters every outdoor field in the morning', async () => {
    const { t, g } = await setup();
    api(g).till('test.farm', 7, 7); api(g).till('test.farm', 8, 7);
    g.clock.setWeather('clear', 'rain');
    await t.endDay();
    expect(g.clock.weather).toBe('rain');
    expect(api(g).isWatered('test.farm', 7, 7)).toBe(true);
    expect(api(g).isWatered('test.farm', 8, 7)).toBe(true);
  });

  it('a flume line from the pond flows, waters adjacent soil at once, a closed gate cuts the branch', async () => {
    const { t, g, me } = await setup();
    const m = map(g);
    for (let x = 5; x <= 12; x++) { api(g).till('test.farm', x, 1); api(g).till('test.farm', x, 3); }
    for (let x = 3; x <= 8; x++) m.placeObject('farm.flume', x, 2);
    m.placeObject('farm.flume_gate', 9, 2);
    for (let x = 10; x <= 12; x++) m.placeObject('farm.flume', x, 2);
    t.frames(2);
    expect(api(g).isFlowing('test.farm', 3, 2)).toBe(true);
    expect(api(g).isFlowing('test.farm', 12, 2)).toBe(true);
    expect(api(g).isWatered('test.farm', 12, 1)).toBe(true);
    // close the gate: downstream dries up (state), stays dry tomorrow
    expect(await interact(t, me, 9, 2, 'down')).toBe(true);
    t.frames(2);
    expect(m.objectAt(9, 2)!.state.open).toBe(false);
    expect(api(g).isFlowing('test.farm', 8, 2)).toBe(true);
    expect(api(g).isFlowing('test.farm', 10, 2)).toBe(false);
    expect(api(g).isFlowing('test.farm', 12, 2)).toBe(false);
    await t.endDay();
    expect(api(g).isWatered('test.farm', 6, 1)).toBe(true);
    expect(api(g).isWatered('test.farm', 11, 3)).toBe(false);
    // a missing segment breaks the line the same way
    await interact(t, me, 9, 2, 'down');
    t.frames(2);
    expect(api(g).isFlowing('test.farm', 12, 2)).toBe(true);
    m.removeObject(m.objectAt(7, 2)!);
    t.frames(2);
    expect(api(g).isFlowing('test.farm', 6, 2)).toBe(true);
    expect(api(g).isFlowing('test.farm', 8, 2)).toBe(false);
    expect(api(g).isFlowing('test.farm', 12, 2)).toBe(false);
    expect(t.errors).toEqual([]);
  });

  it('drip heads water their 3×3, flumes flood paddies, a lone paddy stays dry until one arrives', async () => {
    const { t, g } = await setup();
    const m = map(g);
    expect(api(g).isFlooded('test.farm', 1, 5)).toBe(true); // pond-fed paddy
    expect(api(g).isFlooded('test.farm', 20, 12)).toBe(false);
    const ring = [[2, 7], [4, 7], [2, 8], [4, 8], [2, 9], [3, 9], [4, 9]] as const;
    for (const [x, y] of ring) api(g).till('test.farm', x, y);
    api(g).till('test.farm', 6, 8); // out of reach of the drip
    for (let y = 0; y <= 7; y++) m.placeObject('farm.flume', 3, y);
    m.placeObject('farm.drip_head', 3, 8);
    t.frames(2);
    expect(api(g).isFlowing('test.farm', 3, 8)).toBe(true);
    for (const [x, y] of ring) expect(api(g).isWatered('test.farm', x, y), `${x},${y}`).toBe(true);
    expect(api(g).isWatered('test.farm', 6, 8)).toBe(false);
    // a branch to the lone paddy floods it
    for (let x = 4; x <= 19; x++) m.placeObject('farm.flume', x, 6);
    for (let y = 7; y <= 12; y++) m.placeObject('farm.flume', 19, y);
    t.frames(2);
    expect(api(g).isFlowing('test.farm', 19, 12)).toBe(true);
    expect(api(g).isFlooded('test.farm', 21, 13)).toBe(true);
    expect(t.errors).toEqual([]);
  });

  it('a CHARGED hoe swing on tilled soil beside the pond cuts a paddy (a plain one does not); rice grows without watering', async () => {
    const { t, g, me } = await setup();
    holdItem(me, 'hoe_worn');
    await use(t, me, 3, 1, 'left');
    expect(api(g).isTilled('test.farm', 3, 1)).toBe(true);
    await use(t, me, 3, 1, 'left');
    expect(map(g).terrainAt(3, 1)).not.toBe('paddy');           // ARCHITECTURE §12: never by a plain swing
    holdItem(me, 'hoe_copper');                                  // the worn hoe cannot charge
    await use(t, me, 3, 1, 'left', 1);
    expect(map(g).terrainAt(3, 1)).toBe('paddy');
    expect(api(g).isFlooded('test.farm', 3, 1)).toBe(true);
    holdItem(me, 'rice_seeds', 2);
    await use(t, me, 3, 1, 'left');
    expect(crop(g, 3, 1)?.crop).toBe('rice');
    holdItem(me, 'radish_seeds', 2);
    await use(t, me, 1, 4);
    expect(map(g).objectAt(1, 4)).toBeUndefined(); // field crops drown in paddies
    for (let i = 0; i < 12; i++) await t.endDay();
    expect(api(g).cropAt('test.farm', 3, 1)?.ripe).toBe(true);
    holdItem(me, 'sickle_worn');
    expect(await use(t, me, 3, 1, 'left')).toBe(true);
    expect(me.inventory.count('rice')).toBeGreaterThanOrEqual(2);
  });
});

describe('farming: regrowth, seasons, light', () => {
  it('regrowing crops go to the picked frame and ripen again', async () => {
    const { t, g, me } = await setup();
    api(g).till('test.farm', 9, 9);
    holdItem(me, 'scallion_seeds', 1);
    await use(t, me, 9, 9);
    api(g).growAll('test.farm', 7);
    expect(api(g).cropAt('test.farm', 9, 9)?.ripe).toBe(true);
    await interact(t, me, 9, 9);
    expect(crop(g, 9, 9)).toMatchObject({ picked: true, regrow: 3, n: 1 });
    for (let i = 0; i < 3; i++) { api(g).water('test.farm', 9, 9); await t.endDay(); }
    expect(api(g).cropAt('test.farm', 9, 9)?.ripe).toBe(true);
  });

  it('season change kills annuals, lantern light buys grace, bushes go dormant', async () => {
    const { t, g } = await setup();
    const m = map(g);
    g.clock.set({ season: 'spring', day: 28 });
    for (const [x, y] of [[5, 7], [12, 13], [7, 7]] as const) api(g).till('test.farm', x, y);
    m.placeObject('crop', 5, 7, { crop: 'radish', days: 1 });
    m.placeObject('crop', 12, 13, { crop: 'radish', days: 1 }); // under the lantern post's light
    m.placeObject('crop', 7, 7, { crop: 'tea_cloud_needle', days: 28 });
    await t.endDay();
    expect(g.clock.season).toBe('summer');
    expect(crop(g, 5, 7)?.dead).toBe(true);
    expect(crop(g, 12, 13)?.dead).toBeFalsy();
    expect(crop(g, 12, 13)?.grace).toBe(7);
    expect(crop(g, 7, 7)?.dead).toBeFalsy();
    expect(api(g).cropAt('test.farm', 7, 7)).toMatchObject({ dormant: true, ripe: false });
    expect(t.errors).toEqual([]);
  });

  it('needs_light crops grow only by a lantern', async () => {
    const { t, g } = await setup();
    const m = map(g);
    g.clock.set({ season: 'summer', day: 2 });
    api(g).till('test.farm', 12, 13); api(g).till('test.farm', 4, 13);
    m.placeObject('crop', 12, 13, { crop: 'jasmine', days: 0 });
    m.placeObject('crop', 4, 13, { crop: 'jasmine', days: 0 });
    api(g).water('test.farm', 12, 13); api(g).water('test.farm', 4, 13);
    await t.endDay();
    expect(crop(g, 12, 13)?.days).toBe(1);
    expect(crop(g, 4, 13)?.days).toBe(0);
  });
});

describe('farming: multiplayer and state', () => {
  it('two players harvest adjacent tiles; each gets their own produce', async () => {
    const { t, g, me } = await setup();
    t.addPlayer('p2');
    const p2 = g.players.get('p2') as Player;
    const m = map(g);
    for (const x of [6, 7]) { api(g).till('test.farm', x, 10); m.placeObject('crop', x, 10, { crop: 'cabbage', days: 12, qs: x }); }
    const got = t.record('crop:harvested');
    await interact(t, me, 6, 10);
    await interact(t, p2, 7, 10);
    expect(got.map((e) => [e.player, e.tx])).toEqual([[me.id, 6], ['p2', 7]]);
    expect(me.inventory.count('cabbage')).toBe(1);
    expect(p2.inventory.count('cabbage')).toBe(1);
    // p2 tills and plants through its own actions
    p2.inventory.set(0, { id: 'hoe_worn', qty: 1 }); p2.setHotbar(0);
    expect(await use(t, p2, 9, 11)).toBe(true);
    expect(api(g).isTilled('test.farm', 9, 11)).toBe(true);
    expect(t.errors).toEqual([]);
  });

  it('soil, crops and flume state survive save + reload (all state is world JSON)', async () => {
    const { t, g } = await setup();
    const m = map(g);
    api(g).till('test.farm', 6, 6);
    m.placeObject('crop', 6, 6, { crop: 'cabbage', days: 5, qs: 1 });
    m.placeObject('farm.flume', 3, 2);
    api(g).water('test.farm', 6, 6);
    t.frames(2);
    await t.saveAndReload();
    const g2 = t.game;
    expect(api(g2).isTilled('test.farm', 6, 6)).toBe(true);
    expect((g2.world.map('test.farm').objectAt(6, 6)?.state as unknown as CropState).days).toBe(5);
    expect(g2.world.map('test.farm').objectAt(3, 2)?.state.flowing).toBe(true);
  });

  it('games do not share state (no module-level state)', async () => {
    const a = await setup(1), b = await setup(2);
    api(a.g).till('test.farm', 5, 5);
    expect(api(a.g).isTilled('test.farm', 5, 5)).toBe(true);
    expect(api(b.g).isTilled('test.farm', 5, 5)).toBe(false);
  });

  it('the dev.farm map builds with soil, crops of every kind and flowing / cut networks', async () => {
    const { t, g } = await setup();
    const m = g.world.map('dev.farm');
    t.frames(2);
    expect([...m.tiles('soil')].length).toBeGreaterThan(100);
    const kinds = new Set(m.objectsOf('crop').map((o) => g.content.crops.find(o.state.crop as string)?.kind));
    for (const k of ['field', 'trellis', 'paddy', 'bush']) expect(kinds.has(k as never)).toBe(true);
    expect(m.objectsOf('crop_log').some((o) => typeof o.state.crop === 'string')).toBe(true);
    expect(api(g).isFlowing('dev.farm', 12, 22)).toBe(true);
    expect(api(g).isFlowing('dev.farm', 30, 20)).toBe(true);
    expect(api(g).isFlowing('dev.farm', 30, 26)).toBe(false); // behind the closed gate
    expect(api(g).isFlowing('dev.farm', 37, 26)).toBe(false); // past the missing segment
    expect(api(g).isFlooded('dev.farm', 14, 28)).toBe(true);  // sluice-fed paddy
    expect(t.errors).toEqual([]);
  });
});

describe('farming: crows and scare-chimes', () => {
  it('crows take a few fresh seeds now and then, never under a scare-chime', async () => {
    const { g } = await setup();
    const { crows } = await import('./crops');
    const farm = (g as unknown as { __farm: import('./farm').Farm }).__farm;
    const m = map(g);
    const plantRow = (y: number) => { for (let x = 6; x <= 16; x++) { api(g).till('test.farm', x, y); if (!m.objectAt(x, y)) m.placeObject('crop', x, y, { crop: 'radish', days: 0 }); } };
    plantRow(9);
    let eaten = 0;
    for (let d = 0; d < 40; d++) { eaten += crows(farm, m, d); plantRow(9); }
    expect(eaten).toBeGreaterThan(0);
    expect(eaten).toBeLessThan(40 * 3 + 1);
    m.placeObject('farm.scare_chime', 11, 8);
    let guarded = 0;
    for (let d = 0; d < 40; d++) { guarded += crows(farm, m, d); plantRow(9); }
    expect(guarded).toBe(0);
    expect(api(g).pestProtection('test.farm', 12, 9)).toBe(1);
  });
});
