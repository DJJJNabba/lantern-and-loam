import { describe, expect, it } from 'vitest';
import type { Json } from '@/core/types';
import type { MapDef } from '@/core/schema/world';
import type { UseCtx, WorldObject } from '@/core/world';
import { decodeOp, encodeOp } from './journal';
import { ProtectedError, isProtectedError } from './protect';
import { fakePlayer, makeWorldTestGame } from './testing';

const OBJECTS = [
  { id: 'lamp', behavior: 'lamp', item: 'lamp', remove: 'hand' as const },
  { id: 'rock', behavior: 'node' },
  { id: 'oak', behavior: 'tree' },
  { id: 'bench' },
  { id: 'wall_lantern', tags: ['wall', 'light'], behavior: 'lamp' },
  { id: 'wide_scroll', size: [2, 1] as [number, number], tags: ['wall'] },
  { id: 'trap', tags: ['on_water'] },
  { id: 'well', size: [2, 1] as [number, number], tags: ['water_source'] },
  { id: 'boat', tags: ['water'] },
];

/** Room: wall rows 0-2 (2 = lower face), floor 3-8; a pond in the floor (x 6-8, y 5-7). */
const ROOM: MapDef = {
  id: 'test.room', name: 'Room', kind: 'indoor', width: 12, height: 10,
  build(m) {
    m.fill('floor_wood');
    m.rect('wall_plaster', 0, 0, 12, 3);
    m.rect('water_pond', 6, 5, 3, 3);
    m.object('lamp', 2, 4);
    m.object('lamp', 3, 4, { loose: true });
    m.object('rock', 4, 4);
    m.object('oak', 5, 4, { protected: true });
    m.object('wall_lantern', 2, 2);
    m.object('wall_lantern', 4, 1);           // not the lower face row: refused
    m.spot('default', 2, 6);
  },
};

const setup = (mode: 'solo' | 'host' = 'solo') => {
  const t = makeWorldTestGame({ objects: OBJECTS, maps: [ROOM], mode });
  const m = t.world.map('test.room');
  const me = t.world.spawn({ kind: 'player', mapId: 'test.room', x: 2 * 16 + 8, y: 6 * 16 + 14 });
  const player = fakePlayer(me);
  const ctx = (tx: number, ty: number, extra: Partial<UseCtx> = {}): UseCtx => ({
    game: t.game, player, map: m, tx, ty, px: tx * 16 + 8, py: ty * 16 + 8, facing: 'up',
    stack: null, item: null, tool: null, charge: 0, ...extra,
  });
  return { ...t, m, me, player, ctx };
};

describe('protected map objects', () => {
  it('flags builder objects builtin and applies the protection rule', () => {
    const { m, player } = setup();
    const lamp = m.objectAt(2, 4)!, loose = m.objectAt(3, 4)!, rock = m.objectAt(4, 4)!, oak = m.objectAt(5, 4)!;
    expect(lamp.builtin).toBe(true);
    expect(m.isProtected(lamp)).toBe(true);
    expect(m.isProtected(loose)).toBe(false);           // state.loose
    expect(m.isProtected(rock)).toBe(false);            // harvestable by nature
    expect(m.isProtected(oak)).toBe(true);              // state.protected wins over the tree behaviour
    const placed = m.placeObject('lamp', 2, 7)!;
    expect(placed.builtin).toBe(false);
    expect(m.canPlayerRemove(placed, player)).toBe(true);
    const fixed = m.placeObject('bench', 3, 7, { fixed: true })!;
    expect(m.canPlayerRemove(fixed, player)).toBe(false);  // state.fixed forces protection
    expect(m.canPlayerRemove(lamp.uid, player)).toBe(false);
  });

  it('removeObject(obj, player) refuses protected objects before onRemove; systems may still remove them', () => {
    const { world, m, player } = setup();
    let removed = 0;
    world.behaviors.register({ id: 'lamp', onRemove: () => { removed++; } });
    const lamp = m.objectAt(2, 4)!;
    let err: unknown;
    try { m.removeObject(lamp, player); } catch (e) { err = e; }
    expect(err).toBeInstanceOf(ProtectedError);
    expect(isProtectedError(err)).toBe(true);
    expect((err as ProtectedError).code).toBe('protected');
    expect(m.objectAt(2, 4)).toBe(lamp);
    expect(removed).toBe(0);
    expect(() => m.assertRemovable(lamp, player)).toThrow(ProtectedError);
    m.removeObject(lamp);                                // no player: a system acting on its own
    expect(m.objectAt(2, 4)).toBeUndefined();
    expect(removed).toBe(1);
    m.removeObject(m.objectAt(4, 4)!, player);           // a builtin rock still breaks
    expect(m.objectAt(4, 4)).toBeUndefined();
  });

  it('a refusal inside dispatch reaches the action caller (no item given)', () => {
    const { world, m, ctx } = setup();
    let given = 0;
    world.behaviors.register({ id: 'lamp', onInteract: (o, c) => { c.map.removeObject(o, c.player); given++; return true; } });
    expect(() => world.dispatchInteract(ctx(2, 4))).toThrow(ProtectedError);
    expect(given).toBe(0);
    m.placeObject('lamp', 2, 7);
    expect(world.dispatchInteract(ctx(2, 7))).toBe(true);
    expect(given).toBe(1);
  });

  it('persists builtin through save deltas (incl. changed builtin objects and old saves without the flag)', () => {
    const a = setup();
    a.m.patchObject(a.m.objectAt(2, 4)!, { lit: true });   // changed builtin -> stored in the delta
    a.m.placeObject('lamp', 2, 7);
    const saved = JSON.parse(JSON.stringify(a.saveAll())) as Record<string, Json>;
    const objs = (saved.world as { maps: Record<string, { objects: { type: string; builtin?: boolean; tx: number }[] }> }).maps['test.room']!.objects;
    expect(objs.find((o) => o.tx === 2 && o.type === 'lamp' && o.builtin)).toBeTruthy();
    const b = makeWorldTestGame({ objects: OBJECTS, maps: [ROOM] });
    b.loadAll(saved);
    const m2 = b.world.map('test.room');
    expect(m2.objectAt(2, 4)!.builtin).toBe(true);
    expect(m2.objectAt(2, 4)!.state).toEqual({ lit: true });
    expect(m2.objectAt(2, 7)!.builtin).toBe(false);
    // an old save (no flags) derives builtin from the fresh build: same key + uid
    for (const o of objs) delete o.builtin;
    const c = makeWorldTestGame({ objects: OBJECTS, maps: [ROOM] });
    c.loadAll(saved);
    expect(c.world.map('test.room').objectAt(2, 4)!.builtin).toBe(true);
    expect(c.world.map('test.room').objectAt(2, 7)!.builtin).toBe(false);
  });

  it('replicates to a guest: snapshot keeps builtin, runtime ops never set it', () => {
    const host = setup('host');
    host.m.patchObject(host.m.objectAt(2, 4)!, { lit: true });
    host.m.placeObject('lamp', 2, 7);
    const guest = makeWorldTestGame({ objects: OBJECTS, maps: [ROOM], mode: 'guest' });
    host.world.onOp((op) => guest.world.applyRemote(decodeOp(JSON.parse(JSON.stringify(encodeOp(op))))));
    guest.world.setSeed(host.world.seed);
    const snap = JSON.parse(JSON.stringify(host.world.snapshotMap('test.room')));
    const gm = guest.world.hydrateMap(snap);
    expect(gm.objectAt(2, 4)!.builtin).toBe(true);
    expect(gm.isProtected(gm.objectAt(2, 4)!)).toBe(true);
    expect(gm.objectAt(2, 7)!.builtin).toBe(false);
    host.m.placeObject('lamp', 3, 7);
    expect(gm.objectAt(3, 7)!.builtin).toBe(false);
    host.m.patchObject(host.m.objectAt(2, 4)!, { lit: false });
    expect(gm.objectAt(2, 4)!.builtin).toBe(true);         // patches keep the instance (and the flag)
    // wall pieces replicate like any object and are targeted from the floor on the guest too
    expect(host.m.placeObject('wall_lantern', 6, 2)).toBeTruthy();
    expect(gm.objectAt(6, 2)?.type).toBe('wall_lantern');
    expect(gm.targetObjectAt(6, 3)?.type).toBe('wall_lantern');
    expect(gm.objectAt(2, 2)!.builtin).toBe(true);         // the builder's wall lantern is a protected fixture
    expect(gm.isProtected(gm.objectAt(2, 2)!)).toBe(true);
    // hidden is local scratch: never part of ops or snapshots
    const npc = host.world.spawn({ kind: 'npc', mapId: 'test.room', x: 60, y: 60 });
    npc.local.hidden = true;
    host.world.patchEntity(npc, { mood: 1 });
    expect(guest.world.entity(npc.id)!.local.hidden).toBeUndefined();
    expect(JSON.stringify(host.world.snapshotMap('test.room'))).not.toContain('hidden');
    // a snapshot from a host that does not send flags: derived from the guest's own deterministic build
    for (const o of snap.objects) delete o.builtin;
    const g2 = makeWorldTestGame({ objects: OBJECTS, maps: [ROOM], mode: 'guest' });
    g2.world.setSeed(host.world.seed);
    const m3 = g2.world.hydrateMap(snap);
    expect(m3.objectAt(2, 4)!.builtin).toBe(true);
    expect(m3.objectAt(2, 7)!.builtin).toBe(false);
  });
});

describe('wall pieces and water placeables', () => {
  it('places wall-tagged objects on the lower wall face row only', () => {
    const { m } = setup();
    expect(m.objectAt(2, 2)?.type).toBe('wall_lantern');
    expect(m.objectAt(4, 1)).toBeUndefined();
    expect(m.canPlace('wall_lantern', 5, 2)).toBe(true);
    expect(m.canPlace('wall_lantern', 5, 1)).toBe(false);   // face row 0: no floor below
    expect(m.canPlace('wide_scroll', 7, 2)).toBe(true);
    expect(m.canPlace('wide_scroll', 11, 2)).toBe(false);   // off the map edge
    expect(m.canPlace('bench', 5, 2)).toBe(false);          // ordinary objects still refuse walls
    expect(m.canPlace('wall_lantern', 5, 6)).toBe(true);    // the old floor-row style keeps working
    // the floor in front stays walkable
    expect(m.isSolid(2, 3)).toBe(false);
  });

  it('interaction from the floor tile below reaches the wall piece; tools hit only the tile', () => {
    const { world, m, ctx } = setup();
    const hits: string[] = [];
    world.behaviors.register({ id: 'lamp', onInteract: (o) => { hits.push(`interact:${o.type}`); return true; }, onUse: (o) => { hits.push(`use:${o.type}`); return true; } });
    world.onTool('hoe', () => { hits.push('tile'); return true; });
    expect(m.targetObjectAt(2, 3)?.type).toBe('wall_lantern');
    expect(m.targetObjectAt(3, 3)).toBeUndefined();
    expect(world.dispatchInteract(ctx(2, 3))).toBe(true);
    world.dispatchUse(ctx(2, 3, { tool: 'hoe' }));
    world.dispatchInteract(ctx(2, 2));                        // aiming at the wall tile directly
    expect(hits).toEqual(['interact:wall_lantern', 'tile', 'interact:wall_lantern']);
  });

  it('on_water objects go on water beside land; water_source structures on land', () => {
    const { m } = setup();
    expect(m.canPlace('trap', 6, 5)).toBe(true);    // pond edge
    expect(m.canPlace('trap', 7, 6)).toBe(false);   // pond centre: no land beside it
    expect(m.canPlace('trap', 3, 6)).toBe(false);   // land
    expect(m.canPlace('boat', 7, 6)).toBe(true);    // plain 'water' tag: any water tile
    expect(m.canPlace('well', 2, 8)).toBe(true);    // 'water_source' is an ordinary land object
    expect(m.canPlace('well', 7, 6)).toBe(false);
  });
});

describe('hidden entities (local)', () => {
  it('are skipped by local targeting and collisions, but not for remote players', () => {
    const { world, ctx, me } = setup();
    let hit: number | null = null;
    world.entityKinds.register({ id: 'npc', onInteract: (e) => { hit = e.id; return true; } });
    const npc = world.spawn({ kind: 'npc', mapId: 'test.room', x: 3 * 16 + 8, y: 6 * 16 + 14, solid: true, w: 12, h: 10 });
    npc.local.hidden = true;
    expect(world.dispatchInteract(ctx(3, 6))).toBe(false);
    const remote = { ...ctx(3, 6), player: { ...fakePlayer(me, 'p2'), isLocal: false } as UseCtx['player'] };
    expect(world.dispatchInteract(remote)).toBe(true);
    expect(hit).toBe(npc.id);
    // collisions: walking into the hidden npc passes through
    me.solid = true; me.w = 10; me.h = 8;
    const d = world.move(me, 32, 0);
    expect(d.x).toBeCloseTo(32);
    me.x = 2 * 16 + 8;
    npc.local.hidden = false;
    expect(world.move(me, 32, 0).x).toBeLessThan(10);
  });
});

export type { WorldObject };
