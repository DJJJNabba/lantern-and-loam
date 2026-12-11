import { describe, expect, it } from 'vitest';
import building from './index';
import { checkSite } from './site';
import { carryOver, restoreTerrace } from './finish';
import { TERRACES } from './data';
import { setup, act } from './test-kit';

const B = (g: import('@/core/game').Game) => g.systems.get('building');

describe('building: site placement validity', () => {
  it('accepts open grass in a plot and refuses water, objects, edges, warps and locked terraces', async () => {
    const { g } = await setup([building]);
    const ranch = g.world.map('dev.ranch');
    const coop = g.content.buildings.get('coop');
    const ok = checkSite(g, ranch, coop, 34, 13);
    expect(ok.ok).toBe(true);
    expect(ok.tiles.filter((t) => t.door)).toHaveLength(1);
    expect(checkSite(g, ranch, coop, 6, 15).ok).toBe(false);                  // pond
    expect(checkSite(g, ranch, coop, 5, 4).reason).toMatch(/Clear the/);      // the existing coop / fence
    expect(checkSite(g, ranch, coop, 0, 0).ok).toBe(false);                   // edge
    const farm = g.world.map('farm');
    // the middle step is locked until its wall is rebuilt
    const t2 = farm.zones.find((z) => z.id === 'terrace.2')!;
    const inLocked = checkSite(g, farm, coop, t2.area.x + 2, t2.area.y + 2);
    expect(inLocked.ok).toBe(false);
    // the farmhouse door warp tile cannot be built on
    const warp = farm.warps.find((w) => w.to.map === 'int.farmhouse')!;
    expect(checkSite(g, farm, coop, warp.area.x - 2, warp.area.y - 1).ok).toBe(false);
    // a suggested plot on the real farm has room for a barn
    const plot = farm.zones.find((z) => z.id === 'plot.well_meadow')!;
    const barn = g.content.buildings.get('barn');
    let found = false;
    for (let y = plot.area.y; y < plot.area.y + plot.area.h - 3 && !found; y++) for (let x = plot.area.x; x < plot.area.x + plot.area.w - 6 && !found; x++) found = checkSite(g, farm, barn, x, y).ok;
    expect(found).toBe(true);
  });
});

describe('building: ordering and the construction timeline', () => {
  it('spends chimes + materials (bag and chests), shows a site for N days, then the building with a working door', async () => {
    const { t, g, me } = await setup([building]);
    const built = t.record('building:built');
    g.world.map('dev.ranch');
    g.wallet.add(10000);
    me.give('wood', 200); me.give('stone', 100);
    // the rest of the wood sits in a farm chest
    const ranch = g.world.map('dev.ranch');
    const chest = ranch.placeObject('chest', 40, 25, { items: [{ id: 'wood', qty: 150 }, null] as never });
    expect(chest).toBeTruthy();
    const before = g.wallet.money;
    await expect(g.net.call('building.order', { key: 'coop', map: 'dev.ranch', tx: 5, ty: 4 })).rejects.toThrow();
    const r = await g.net.call<{ ready: number; days: number }>('building.order', { key: 'coop', map: 'dev.ranch', tx: 34, ty: 13 });
    expect(r.days).toBe(3);
    expect(g.wallet.money).toBe(before - 4000);
    expect(me.inventory.count('wood')).toBe(0);
    expect((ranch.object(chest!.uid)!.state.items as { qty: number }[])[0]!.qty).toBe(50);
    expect(me.inventory.count('stone')).toBe(0);
    expect(ranch.objectAt(35, 14)?.type).toBe('site.coop');
    // one job at a time
    me.give('wood', 400); me.give('stone', 200);
    await expect(g.net.call('building.order', { key: 'barn', map: 'dev.ranch', tx: 34, ty: 17 })).rejects.toThrow(/One job at a time/);
    await t.endDay(); await t.endDay();
    expect(ranch.objectAt(35, 14)?.type).toBe('site.coop');
    expect(built).toHaveLength(0);
    await t.endDay();
    expect(ranch.objectAt(35, 14)?.type).toBe('build.coop');
    expect(built).toEqual([{ building: 'coop' }]);
    const home = B(g).homes().find((h) => h.map === 'dev.ranch' && h.tx === 34)!;
    expect(home.interior).toBe(`int.coop:${home.bid}`);
    // door round trip: in through the dynamic door, out through the exit mat back to the tile in front
    expect(await act(t, me, 'interact', 'dev.ranch', home.door!.tx, home.door!.ty, 'up')).toBe(true);
    await t.flush(); t.frames(3);
    expect(me.entity.mapId).toBe(home.interior);
    const inside = g.world.map(home.interior!);
    expect(inside.params).toMatchObject({ map: 'dev.ranch', tx: home.front!.tx, ty: home.front!.ty });
    const exit = inside.warps.find((w) => w.kind === 'walk')!;
    expect(exit.to).toMatchObject({ map: 'dev.ranch', tx: home.front!.tx, ty: home.front!.ty });
    expect(t.errors).toEqual([]);
  });

  it('adopts map-placed buildings and moves / demolishes empty ones', async () => {
    const { g } = await setup([building]);
    g.world.map('dev.ranch');
    const homes = B(g).homes();
    expect(homes.map((h) => h.bid).sort()).toEqual(['dev.barn', 'dev.coop', 'dev.koi']);
    const coop = B(g).home('dev.coop')!;
    await g.net.call('building.move', { bid: 'dev.coop', tx: 34, ty: 14 });
    expect(B(g).home('dev.coop')).toMatchObject({ tx: 34, ty: 14 });
    expect(g.world.map('dev.ranch').objectAt(coop.tx, coop.ty)).toBeUndefined();
    await g.net.call('building.demolish', { bid: 'dev.coop' });
    expect(B(g).home('dev.coop')).toBeUndefined();
    expect(g.player.inventory.count('wood')).toBe(150);
  });
});

describe('building: upgrades', () => {
  it('coop -> big coop keeps the bid and swaps the exterior in place', async () => {
    const { t, g, me } = await setup([building]);
    g.world.map('dev.ranch');
    g.wallet.add(20000);
    me.give('wood', 400); me.give('stone', 150); me.give('clay', 40);
    const off = B(g).offers().find((o) => o.key === 'coop_large')!;
    expect(off.kind).toBe('upgrade');
    await g.net.call('building.order', { key: 'coop_large' });
    for (let i = 0; i < 3; i++) await t.endDay();
    const h = B(g).home('dev.coop')!;
    expect(h.id).toBe('coop_large');
    expect(h.capacity).toBe(12);
    expect(h.interior).toBe('int.coop_large:dev.coop');
    expect(g.world.map('dev.ranch').object(h.uid)?.type).toBe('build.coop_large');
  });

  it('farmhouse tiers swap the exterior, redirect the door, set flags and carry the player things over', async () => {
    const { t, g, me } = await setup([building]);
    const farm = g.world.map('farm');
    const old = g.world.map('int.farmhouse');
    // player things: a crate placed by the player + items in the built chest
    const chest = old.objectsOf('chest')[0] ?? old.objectsIn({ x: 0, y: 0, w: old.width, h: old.height }).find((o) => o.type === 'furn.chest');
    if (chest) old.patchObject(chest, { items: [{ id: 'radish', qty: 7 }, null] as never });
    const free = (() => { for (let y = 4; y < old.height - 2; y++) for (let x = 2; x < old.width - 2; x++) if (old.canPlace('furn.stool', x, y)) return { x, y }; return null; })()!;
    expect(old.placeObject('furn.stool', free.x, free.y)).toBeTruthy();
    g.wallet.add(20000); me.give('wood', 450);
    await g.net.call('building.order', { key: 'farmhouse_kitchen' });
    for (let i = 0; i < 3; i++) await t.endDay();
    expect(B(g).tier()).toBe(2);
    expect(g.flags.has('farmhouse.tier.2')).toBe(true);
    const fh = farm.objectsIn({ x: 0, y: 0, w: farm.width, h: farm.height }).find((o) => o.type === 'build.farmhouse_kitchen');
    expect(fh).toBeTruthy();
    const nu = g.world.map('int.farmhouse_2');
    const all = nu.objectsIn({ x: 0, y: 0, w: nu.width, h: nu.height });
    const stool = all.some((o) => o.type === 'furn.stool' && o.tx === free.x && o.ty === free.y);
    const boxed = all.some((o) => Array.isArray(o.state.items) && JSON.stringify(o.state.items).includes('furn_stool'));
    expect(stool || boxed).toBe(true);
    if (chest) expect(JSON.stringify(all.map((o) => o.state.items ?? null))).toContain('radish');
    // the door now leads into the kitchen house
    const door = g.world.objectDef('build.farmhouse_kitchen').props!.door as number[];
    expect(await act(t, me, 'interact', 'farm', fh!.tx + door[0]!, fh!.ty + door[1]!, 'up')).toBe(true);
    await t.flush(); t.frames(3);
    expect(me.entity.mapId).toBe('int.farmhouse_2');
  });

  it('carryOver moves player-placed objects and stashes what does not fit', async () => {
    const { g } = await setup([building]);
    const a = g.world.map('int.farmhouse'), b = g.world.map('int.farmhouse_2');
    let placed = 0;
    for (let y = 4; y < a.height - 2 && placed < 2; y++) for (let x = 2; x < a.width - 2 && placed < 2; x++) if (a.canPlace('furn.stool', x, y) && a.placeObject('furn.stool', x, y)) placed++;
    const res = carryOver(g, 'int.farmhouse', 'int.farmhouse_2');
    expect(res.moved + res.stashed).toBeGreaterThanOrEqual(2);
    expect(a.objectsOf('furn.stool').length + a.objectsIn({ x: 0, y: 0, w: a.width, h: a.height }).filter((o) => o.type === 'furn.stool').length).toBe(0);
    void b;
  });
});

describe('building: terrace restoration on the real farm', () => {
  it('clears every rubble object and relays the slumped wall rows', async () => {
    const { t, g, me } = await setup([building]);
    const farm = g.world.map('farm');
    const rubble = (n: number) => farm.objectsIn({ x: 0, y: 0, w: farm.width, h: farm.height }).filter((o) => o.state.rubble === `farm.terrace.${n}`);
    expect(rubble(2).length).toBeGreaterThan(3);
    const t2 = TERRACES[0]!;
    const gravelBefore = countSlumpGround(farm, t2);
    expect(gravelBefore).toBeGreaterThan(0);
    // order it through Ilka
    g.wallet.add(5000); me.give('stone', 150); me.give('wood', 60);
    const off = B(g).offers().find((o) => o.key === 'terrace.2')!;
    expect(off.locked).toBeNull();
    expect(B(g).offers().find((o) => o.key === 'terrace.3')!.locked).toMatch(/lower wall/);
    await g.net.call('building.order', { key: 'terrace.2' });
    await t.endDay();
    expect(g.flags.has('farm.terrace.2')).toBe(false);
    await t.endDay();
    expect(g.flags.has('farm.terrace.2')).toBe(true);
    expect(rubble(2)).toHaveLength(0);
    expect(rubble(3).length).toBeGreaterThan(0);
    expect(countSlumpGround(farm, t2)).toBe(0);
    // the stairs are walkable now
    const spot = farm.spot('stairs.terrace.2')!;
    expect(g.world.findPath('farm', { tx: spot.tx, ty: spot.ty }, { tx: spot.tx, ty: t2.wallBase - 3 }, { maxSteps: 4000 })).not.toBeNull();
    expect(B(g).core.s.beats.some((b) => b.key === 'terrace.2')).toBe(true);
    // the direct helper is idempotent
    expect(restoreTerrace(g, farm, 2)).toEqual({ removed: 0, relaid: 0 });
  });

  it('the Loam boon restores the glasshouse (and the way up to it)', async () => {
    const { g } = await setup([building]);
    const farm = g.world.map('farm');
    const find = (type: string) => farm.objectsIn({ x: 0, y: 0, w: farm.width, h: farm.height }).find((o) => o.type === type);
    expect(find('build.glasshouse_ruined')).toBeTruthy();
    g.flags.set('rite.loam', true);
    expect(find('build.glasshouse_ruined')).toBeUndefined();
    expect(find('build.glasshouse')).toBeTruthy();
    expect(g.flags.has('farm.terrace.3')).toBe(true);
  });
});

describe('building: co-op', () => {
  it('a second player can order; the shared purse pays; both see the same job', async () => {
    const { t, g } = await setup([building]);
    g.world.map('dev.ranch');
    t.addPlayer('p2');
    const p2 = g.players.get('p2')!;
    g.world.teleport(p2.entity, 'dev.ranch', 300, 300);
    g.wallet.add(6000);
    p2.give('wood', 250);
    await t.actAs('p2', 'building.order', { key: 'storage_shed', map: 'dev.ranch', tx: 34, ty: 13 });
    expect(B(g).job()?.by).toBe('p2');
    expect(g.wallet.money).toBe(6000 + 500 - 3000);
    await expect(t.actAs('p2', 'building.order', { key: 'well', map: 'dev.ranch', tx: 34, ty: 18 })).rejects.toThrow();
  });
});

function countSlumpGround(farm: import('@/core/world').IMap, t: (typeof TERRACES)[number]): number {
  let n = 0;
  for (const x0 of t.slumps) for (let x = x0; x < x0 + t.slumpW; x++) {
    let cap = -1;
    for (let y = t.wallBase - 6; y <= t.wallBase + 4; y++) if (farm.terrainAt(x, y) === 'terrace_wall' && farm.terrainAt(x, y - 1) !== 'terrace_wall') { cap = y; break; }
    for (let k = 1; k <= 2; k++) if (cap >= 0 && farm.terrainAt(x, cap + k) !== 'terrace_wall' && farm.terrainAt(x, cap + k) !== 'stairs_stone') n++;
  }
  return n;
}
