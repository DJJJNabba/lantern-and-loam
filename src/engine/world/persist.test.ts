import { describe, expect, it } from 'vitest';
import type { Json } from '@/core/types';
import type { MapSnapshot } from '@/core/world';
import { makeWorldTestGame } from './testing';

const OBJECTS = [{ id: 'crate', size: [2, 1] as [number, number] }, { id: 'node.weeds', solid: false }];
const norm = (s: MapSnapshot): MapSnapshot => ({ ...s, entities: [...s.entities].sort((a, b) => (a.id as number) - (b.id as number)) });

describe('save / restore', () => {
  it('round-trips terrain, tiles, objects and persistent entities as a delta, restoring lazily', () => {
    const a = makeWorldTestGame({ seed: 42, objects: OBJECTS });
    const m = a.world.map('dev.sample');
    a.world.map('dev.sample_room');
    m.setTerrain(5, 22, 'paddy');
    m.setTile('soil', 5, 21, { tilled: true });
    const weeds = m.objectsOf('node.weeds');
    expect(weeds.length).toBeGreaterThan(2);
    m.removeObject(weeds[0]!);
    m.patchObject(weeds[1]!, { cut: 1 });
    const crate = m.placeObject('crate', 21, 22, { items: ['a'] })!;
    const npc = a.world.spawn({ kind: 'npc', mapId: 'dev.sample', x: 100, y: 100, data: { id: 'ilka' } });
    a.world.spawn({ kind: 'monster', mapId: 'dev.sample', x: 120, y: 100 });
    const roomNpc = a.world.spawn({ kind: 'npc', mapId: 'dev.sample_room', x: 80, y: 80 });

    const saved = JSON.parse(JSON.stringify(a.saveAll())) as Record<string, Json>;
    const w = saved.world as { maps: Record<string, { objects?: unknown[]; terrain?: { cells: number[] }; removed?: string[] }> };
    // delta, not a dump: only the changed objects and one terrain cell are stored
    expect(w.maps['dev.sample']!.objects!.length).toBe(2);
    expect(w.maps['dev.sample']!.terrain!.cells.length).toBe(3);
    expect(w.maps['dev.sample']!.removed!.length).toBe(2);

    const b = makeWorldTestGame({ seed: 7, objects: OBJECTS });
    b.loadAll(saved);
    expect(b.world.loaded()).toEqual([]);
    expect(b.world.entity(npc.id)).toBeUndefined();
    const m2 = b.world.map('dev.sample');
    expect(b.events.log.find((e) => e.type === 'map:loaded')!.payload).toEqual({ mapId: 'dev.sample', fromSave: true });

    const expected = norm(a.world.snapshotMap('dev.sample'));
    expected.entities = expected.entities.filter((e) => e.kind !== 'monster');
    expect(norm(b.world.snapshotMap('dev.sample'))).toEqual(expected);
    expect(m2.object(crate.uid)!.state).toEqual({ items: ['a'] });
    expect(b.world.entity(npc.id)!.data).toEqual({ id: 'ilka' });
    // new ids never collide with restored ones
    const fresh = b.world.spawn({ kind: 'npc', mapId: 'dev.sample', x: 1, y: 1 });
    expect(fresh.id).toBeGreaterThan(roomNpc.id);
    expect(m2.placeObject('crate', 25, 26)!.uid).toBeGreaterThan(crate.uid);
    // a re-save before the room is loaded carries its pending data through
    const again = b.saveAll();
    const c = makeWorldTestGame({ objects: OBJECTS });
    c.loadAll(JSON.parse(JSON.stringify(again)));
    expect(c.world.map('dev.sample_room').entities.map((e) => e.id)).toEqual([roomNpc.id]);
  });

  it('day:end restores pending maps so their behaviours run overnight', () => {
    const a = makeWorldTestGame({ objects: [{ id: 'jar', behavior: 'jar' }] });
    a.world.map('dev.sample_room').placeObject('jar', 3, 4);
    const saved = JSON.parse(JSON.stringify(a.saveAll()));
    const b = makeWorldTestGame({ objects: [{ id: 'jar', behavior: 'jar' }] });
    b.world.behaviors.register({ id: 'jar', onDayEnd: (o, g) => g.world.map(o.mapId).patchObject(o, { aged: true }) });
    b.loadAll(saved);
    b.events.emit('day:end', { date: { year: 1, season: 'spring', day: 2 } });
    expect(b.world.map('dev.sample_room').objectsOf('jar')[0]!.state).toEqual({ aged: true });
  });

  it('a new game (no data) resets the world and derives the seed from game.rng', () => {
    const a = makeWorldTestGame({ seed: 1 });
    a.world.map('dev.sample');
    a.loadAll(undefined);
    expect(a.world.loaded()).toEqual([]);
    expect(a.world.seed).toBe(makeWorldTestGame({ seed: 1 }).world.seed);
    expect(a.world.seed).not.toBe(makeWorldTestGame({ seed: 2 }).world.seed);
  });

  it('template instances are not saved; unload of a normal map keeps its changes', () => {
    const a = makeWorldTestGame({
      objects: OBJECTS,
      maps: [{ id: 'cave', name: 'c', kind: 'cave', width: 8, height: 8, template: true, build: (m) => m.fill('cave_floor') }],
    });
    a.world.map('cave:1').setTerrain(1, 1, 'cave_water');
    const room = a.world.map('dev.sample_room');
    room.setTerrain(3, 3, 'floor_stone');
    a.world.unload('dev.sample_room');
    expect(a.world.map('dev.sample_room').terrainAt(3, 3)).toBe('floor_stone');
    const saved = a.saveAll().world as { maps: Record<string, unknown> };
    expect(Object.keys(saved.maps)).toEqual(['dev.sample_room']);
  });
});

describe('travel + current', () => {
  it('moves the local entity, emits leave/enter and runs the transition hook', async () => {
    const { world, events } = makeWorldTestGame();
    const me = world.spawn({ kind: 'player', mapId: 'dev.sample', x: 100, y: 100 });
    world.setLocalEntity(me);
    expect(world.current.id).toBe('dev.sample');
    const phases: string[] = [];
    world.setTransition(async (kind, swap, info) => { phases.push(`out:${kind}:${info.from}->${info.to}`); swap(); phases.push('in'); });
    await world.travel('dev.sample_room', { spot: 'entry' }, { transition: 'door' });
    expect(phases).toEqual(['out:door:dev.sample->dev.sample_room', 'in']);
    expect(world.current.id).toBe('dev.sample_room');
    expect(me.mapId).toBe('dev.sample_room');
    expect(Math.floor(me.x / 16)).toBe(5);
    expect(Math.floor(me.y / 16)).toBe(7);
    expect(me.facing).toBe('up');
    expect(world.map('dev.sample').entities).not.toContain(me);
    const evs = events.log.filter((e) => e.type.startsWith('map:') && e.type !== 'map:loaded').map((e) => e.type);
    expect(evs).toEqual(['map:leave', 'map:enter']);
  });

  it('without a local entity, current defaults to the sample map and travel still switches', async () => {
    const { world } = makeWorldTestGame();
    expect(world.current.id).toBe('dev.sample');
    await world.travel('dev.sample_room', {}, { transition: 'none' });
    expect(world.current.id).toBe('dev.sample_room');
  });
});

describe('simulation drivers', () => {
  it('steps entities at full rate on maps with players and coarsely elsewhere', () => {
    const { world } = makeWorldTestGame();
    let full = 0, coarse = 0;
    world.entityKinds.register({ id: 'npc', simulate: (e) => { if (e.mapId === 'dev.sample') full++; else coarse++; } });
    world.spawn({ kind: 'player', mapId: 'dev.sample', x: 50, y: 50 });
    world.spawn({ kind: 'npc', mapId: 'dev.sample', x: 60, y: 60 });
    world.spawn({ kind: 'npc', mapId: 'dev.sample_room', x: 60, y: 60 });
    for (let i = 0; i < 60; i++) world.simulateEntities(1 / 60);
    expect(full).toBe(60);
    expect(coarse).toBe(2);
  });
});

describe('saved template instances (farm-building interiors)', () => {
  const room = (id: string) => ({
    id, name: 'Coop', kind: 'indoor' as const, width: 10, height: 8, template: true,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    build: (m: any, ctx: { params: Record<string, Json> }) => {
      m.fill('grass'); m.spot('entry', 2, 2);
      if (ctx.params.big) m.object('crate', 5, 5);
    },
  });
  const OBJ = [{ id: 'crate', size: [2, 1] as [number, number] }, { id: 'jar' }];

  it('int.* instances are saved with params, tiles and player-placed objects, and restore lazily', () => {
    const a = makeWorldTestGame({ objects: OBJ, maps: [room('int.coop'), room('depthsx')] as never });
    const m = a.world.map('int.coop:b1', { big: true });
    m.placeObject('jar', 1, 1, { honey: 2 });
    m.setTile('straw', 3, 3, { fresh: true });
    a.world.map('depthsx:4').placeObject('jar', 1, 1);   // not an interior: discarded
    const saved = JSON.parse(JSON.stringify(a.saveAll())) as { world: { maps: Record<string, { template?: boolean; params?: Json }> } };
    expect(saved.world.maps['int.coop:b1']!.template).toBe(true);
    expect(saved.world.maps['int.coop:b1']!.params).toEqual({ big: true });
    expect(saved.world.maps['depthsx:4']).toBeUndefined();

    const b = makeWorldTestGame({ objects: OBJ, maps: [room('int.coop'), room('depthsx')] as never });
    b.loadAll(saved as never);
    expect(b.world.loaded()).toEqual([]);
    const m2 = b.world.map('int.coop:b1');           // no params passed: the saved ones rebuild the same base
    expect(m2.objectsOf('crate').length).toBe(1);
    expect(m2.objectsOf('jar')[0]!.state).toEqual({ honey: 2 });
    expect(m2.getTile('straw', 3, 3)).toEqual({ fresh: true });
    expect(b.world.map('depthsx:4').objectsOf('jar')).toEqual([]);
    // a second save round trip carries it (also while not loaded)
    const c = makeWorldTestGame({ objects: OBJ, maps: [room('int.coop'), room('depthsx')] as never });
    c.loadAll(JSON.parse(JSON.stringify(b.saveAll())));
    const d = makeWorldTestGame({ objects: OBJ, maps: [room('int.coop'), room('depthsx')] as never });
    d.loadAll(JSON.parse(JSON.stringify(c.saveAll())));
    expect(d.world.map('int.coop:b1').objectsOf('jar').length).toBe(1);
  });

  it('opt-in/out: setPersistent and params.persistent; unload keeps a persistent instance', () => {
    const a = makeWorldTestGame({ objects: OBJ, maps: [room('int.coop'), room('depthsx')] as never });
    a.world.map('depthsx:1', { persistent: true }).placeObject('jar', 1, 1);
    a.world.map('depthsx:2').placeObject('jar', 1, 1);
    a.world.setPersistent('depthsx:2');
    a.world.map('int.coop:x', { persistent: false }).placeObject('jar', 1, 1);
    a.world.map('int.coop:y').placeObject('jar', 2, 2);
    a.world.unload('int.coop:y');
    const maps = (a.saveAll() as { world: { maps: Record<string, unknown> } }).world.maps;
    expect(Object.keys(maps).sort()).toEqual(['depthsx:1', 'depthsx:2', 'int.coop:y']);
    expect(a.world.map('int.coop:y').objectsOf('jar').length).toBe(1);
    a.world.setPersistent('int.coop:y', false);
    expect((a.saveAll() as { world: { maps: Record<string, unknown> } }).world.maps['int.coop:y']).toBeUndefined();
  });

  it('speed modifiers multiply terrain speed and ignore bad values', () => {
    const a = makeWorldTestGame({});
    a.world.map('dev.sample');
    const base = a.world.speedAt('dev.sample', 40, 40);
    const off = a.world.addSpeedModifier((id) => (id === 'dev.sample' ? 0.5 : 1));
    a.world.addSpeedModifier(() => NaN);
    a.world.addSpeedModifier(() => { throw new Error('x'); });
    expect(a.world.speedAt('dev.sample', 40, 40)).toBeCloseTo(base * 0.5);
    off();
    expect(a.world.speedAt('dev.sample', 40, 40)).toBeCloseTo(base);
  });
});
