import { describe, expect, it, vi } from 'vitest';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import type { ObjectBehavior } from '@/core/world';
import { makeWorldTestGame } from './testing';

const OBJECTS: ObjectDef[] = [
  { id: 'rock', behavior: 'rocky' },
  { id: 'shed', size: [3, 2], behavior: 'building' },
  { id: 'rug', layer: 'floor', size: [2, 2] },
  { id: 'gate', behavior: 'gate' },
  { id: 'trap', tags: ['water'] },
];
const FLAT: MapDef = {
  id: 't.flat', name: 'flat', kind: 'outdoor', width: 20, height: 12,
  build(m) { m.fill('grass'); m.rect('water_pond', 15, 0, 5, 5); m.rect('cliff', 0, 10, 20, 2); },
};
const setup = (mode: 'solo' | 'guest' = 'solo') => {
  const t = makeWorldTestGame({ maps: [FLAT], objects: OBJECTS, mode });
  return { ...t, m: t.world.map('t.flat') };
};

describe('objects', () => {
  it('occupies the full footprint and frees it on removal', () => {
    const { m } = setup();
    const shed = m.placeObject('shed', 2, 2)!;
    expect(shed.uid).toBeGreaterThan(0);
    for (let y = 2; y < 4; y++) for (let x = 2; x < 5; x++) expect(m.objectAt(x, y)).toBe(shed);
    expect(m.objectAt(5, 2)).toBeUndefined();
    expect(m.canPlace('rock', 4, 3)).toBe(false);
    expect(m.placeObject('rock', 4, 3)).toBeNull();
    expect(m.isSolid(3, 3)).toBe(true);
    expect(m.objectsIn({ x: 0, y: 0, w: 3, h: 3 })).toEqual([shed]);
    m.removeObject(shed);
    expect(m.objectAt(3, 3)).toBeUndefined();
    expect(m.canPlace('rock', 4, 3)).toBe(true);
  });

  it('enforces terrain placement rules (water, walls, bounds, water-tagged objects)', () => {
    const { m } = setup();
    expect(m.canPlace('rock', 16, 1)).toBe(false);
    expect(m.canPlace('rock', 5, 10)).toBe(false);
    expect(m.canPlace('shed', 18, 6)).toBe(false);
    expect(m.canPlace('rock', -1, 0)).toBe(false);
    expect(m.canPlace('trap', 16, 1)).toBe(true);
    expect(m.canPlace('trap', 5, 5)).toBe(false);
  });

  it('floor-layer objects are not solid; behaviour solid() overrides', () => {
    const { world, m } = setup();
    world.behaviors.register({ id: 'gate', solid: (o) => o.state.open !== true });
    const rug = m.placeObject('rug', 6, 6)!;
    expect(m.isSolid(6, 6)).toBe(false);
    expect(m.objectAt(7, 7)).toBe(rug);
    const gate = m.placeObject('gate', 9, 6)!;
    expect(m.isSolid(9, 6)).toBe(true);
    m.patchObject(gate, { open: true });
    expect(m.isSolid(9, 6)).toBe(false);
  });

  it('assigns unique uids, looks up by type or behaviour and falls back for unknown defs', () => {
    const { world, m } = setup();
    const a = m.placeObject('rock', 1, 1)!, b = m.placeObject('rock', 2, 1)!, s = m.placeObject('shed', 5, 5)!;
    expect(new Set([a.uid, b.uid, s.uid]).size).toBe(3);
    expect(m.objectsOf('rock').length).toBe(2);
    expect(m.objectsOf('building')).toEqual([s]);
    expect(m.object(a.uid)).toBe(a);
    const ghost = world.objectDef('nope.missing');
    expect(ghost).toMatchObject({ id: 'nope.missing', size: [1, 1], solid: true, layer: 'object', sprite: 'obj.nope.missing' });
    expect(m.placeObject('nope.missing', 8, 8)).not.toBeNull();
  });

  it('patches state immutably (delete with undefined) and freezes it in dev', () => {
    const { m } = setup();
    const o = m.placeObject('rock', 1, 1, { hp: 3, tag: 'x' })!;
    const before = o.state;
    m.patchObject(o, { hp: 2, tag: undefined });
    expect(o.state).toEqual({ hp: 2 });
    expect(before).toEqual({ hp: 3, tag: 'x' });
    expect(() => { (o.state as Record<string, unknown>).hp = 9; }).toThrow();
  });

  it('runs behaviour hooks: onPlace, onRemove, onDayEnd, onTick (ticks only), onStateChange', () => {
    const { world, m, events } = setup();
    const calls: string[] = [];
    const rocky: ObjectBehavior = {
      id: 'rocky',
      onPlace: (o, g, by) => { calls.push(`place:${by ? 'p' : '-'}`); g.world.map(o.mapId).patchObject(o, { placed: true }); },
      onRemove: () => { calls.push('remove'); },
      onDayEnd: (o, g) => { calls.push('day'); g.world.map(o.mapId).patchObject(o, { days: ((o.state.days as number) ?? 0) + 1 }); },
      onTick: (_o, _g, min) => { calls.push(`tick:${min}`); },
      onStateChange: (o, prev) => { calls.push(`state:${Object.keys(prev).length}->${Object.keys(o.state).length}`); },
    };
    world.behaviors.register(rocky);
    world.behaviors.register({ id: 'building', onTick: () => { calls.push('shed-tick'); } });
    const o = m.placeObject('rock', 1, 1)!;
    m.placeObject('shed', 5, 5);
    expect(o.state.placed).toBe(true);
    events.emit('time:tick', { minutes: 610 });
    expect(calls).not.toContain('tick:610');
    world.behaviors.register({ ...rocky, ticks: true });
    events.emit('time:tick', { minutes: 620 });
    events.emit('day:end', { date: { year: 1, season: 'spring', day: 1 } });
    expect(o.state.days).toBe(1);
    m.removeObject(o);
    expect(calls).toEqual(['place:-', 'state:0->1', 'tick:620', 'day', 'state:1->2', 'remove']);
    expect(calls).not.toContain('shed-tick');
  });

  it('mutators throw on guests', () => {
    const { m, world } = setup('guest');
    expect(() => m.placeObject('rock', 1, 1)).toThrow(/authority/);
    expect(() => m.setTerrain(1, 1, 'dirt')).toThrow(/authority/);
    expect(() => m.setTile('soil', 1, 1, 1)).toThrow(/authority/);
    expect(() => world.spawn({ kind: 'npc', mapId: 't.flat', x: 0, y: 0 })).toThrow(/authority/);
  });

  it('terrain and tile layers change through mutators and notify onChange', () => {
    const { world, m } = setup();
    const seen = vi.fn();
    world.onChange(seen);
    m.setTerrain(3, 3, 'paddy');
    m.setTile('soil', 3, 3, { wet: true });
    m.setTile('soil', 4, 3, { wet: false });
    expect(m.terrainAt(3, 3)).toBe('paddy');
    expect(m.isWater(3, 3)).toBe(true);
    expect(m.getTile('soil', 3, 3)).toEqual({ wet: true });
    expect([...m.tiles('soil')].length).toBe(2);
    m.setTile('soil', 3, 3, undefined);
    expect(m.getTile('soil', 3, 3)).toBeUndefined();
    expect(seen).toHaveBeenCalledTimes(4);
  });
});
