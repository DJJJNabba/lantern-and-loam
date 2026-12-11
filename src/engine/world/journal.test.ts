import { describe, expect, it } from 'vitest';
import type { ObjectDef } from '@/core/schema/world';
import type { MapSnapshot, WorldOp } from '@/core/world';
import { makeWorldTestGame } from './testing';
import { decodeOp, encodeOp } from './journal';

const OBJECTS: ObjectDef[] = [{ id: 'rock' }, { id: 'crate', size: [2, 1] }];

const norm = (s: MapSnapshot): MapSnapshot => ({ ...s, entities: [...s.entities].sort((a, b) => (a.id as number) - (b.id as number)) });

describe('journal + replication', () => {
  it('host ops replayed on a guest (through JSON) produce an identical world', () => {
    const host = makeWorldTestGame({ seed: 99, objects: OBJECTS, mode: 'host' });
    const guest = makeWorldTestGame({ seed: 5, objects: OBJECTS, mode: 'guest' });
    const wire: string[] = [];
    host.world.onOp((op) => wire.push(JSON.stringify(encodeOp(op))));

    // join: guest receives the seed + a snapshot of the host's map
    guest.world.setSeed(host.world.seed);
    guest.world.hydrateMap(JSON.parse(JSON.stringify(host.world.snapshotMap('dev.sample'))) as MapSnapshot);
    const guestChanges: WorldOp[] = [];
    guest.world.onChange((op) => guestChanges.push(op));
    const guestOps: WorldOp[] = [];
    guest.world.onOp((op) => guestOps.push(op));

    const m = host.world.map('dev.sample');
    m.setTerrain(20, 20, 'dirt');
    m.setTile('soil', 20, 20, { tilled: true, wet: false });
    m.setTile('soil', 21, 20, 5);
    m.setTile('soil', 21, 20, undefined);
    const crate = m.placeObject('crate', 22, 21, { items: [1, 2], open: false })!;
    m.patchObject(crate, { open: true, items: undefined });
    const rock = m.placeObject('rock', 25, 21)!;
    m.removeObject(rock);
    const npc = host.world.spawn({ kind: 'npc', mapId: 'dev.sample', x: 300, y: 320, data: { def: 'ilka', mood: 1 } });
    host.world.patchEntity(npc, { mood: 2, def: undefined });
    host.world.teleport(npc, 'dev.sample', 100, 120);
    const drop = host.world.spawn({ kind: 'drop', mapId: 'dev.sample', x: 50, y: 60, data: { item: 'tea_leaf' } });
    host.world.despawn(drop);

    for (const line of wire) guest.world.applyRemote(decodeOp(JSON.parse(line)));

    expect(norm(guest.world.snapshotMap('dev.sample'))).toEqual(norm(host.world.snapshotMap('dev.sample')));
    expect(guest.world.map('dev.sample').object(crate.uid)!.state).toEqual({ open: true });
    expect(guest.world.entity(npc.id)!.data).toEqual({ mood: 2 });
    expect(guest.world.entity(npc.id)!.x).toBe(100);
    expect(guestChanges.length).toBe(wire.length);
    expect(guestOps).toEqual([]);
  });

  it('encodeOp/decodeOp keep deletions that JSON would drop', () => {
    const ops: WorldOp[] = [
      { op: 'obj~', map: 'a', uid: 3, patch: { a: 1, b: undefined } },
      { op: 'ent~', id: 4, patch: { x: undefined } },
      { op: 'tile', map: 'a', layer: 'soil', tx: 1, ty: 2, value: undefined },
      { op: 'tile', map: 'a', layer: 'soil', tx: 1, ty: 2, value: null },
    ];
    for (const op of ops) {
      const back = decodeOp(JSON.parse(JSON.stringify(encodeOp(op))));
      expect(back).toEqual(op);
      if (op.op === 'obj~' || op.op === 'ent~') expect(Object.keys((back as typeof op).patch).sort()).toEqual(Object.keys(op.patch).sort());
    }
  });

  it('snapshot -> hydrate reproduces a map, replacing an existing instance', () => {
    const a = makeWorldTestGame({ seed: 3, objects: OBJECTS });
    const m = a.world.map('dev.sample');
    m.setTerrain(1, 1, 'snow');
    m.placeObject('crate', 20, 22, { n: 1 });
    a.world.spawn({ kind: 'npc', mapId: 'dev.sample', x: 10, y: 10 });
    const snap = a.world.snapshotMap('dev.sample');
    const b = makeWorldTestGame({ seed: 4, objects: OBJECTS });
    b.world.map('dev.sample'); // a stale instance built from another seed
    const h = b.world.hydrateMap(JSON.parse(JSON.stringify(snap)));
    expect(b.world.map('dev.sample')).toBe(h);
    expect(norm(b.world.snapshotMap('dev.sample'))).toEqual(norm(snap));
    expect(h.decor).toEqual(m.decor);
    expect(b.events.log.filter((e) => e.type === 'map:loaded').length).toBe(2);
  });

  it('entity data is frozen and only changes via patchEntity', () => {
    const { world } = makeWorldTestGame();
    const e = world.spawn({ kind: 'npc', mapId: 'dev.sample', x: 10, y: 10, data: { a: { b: 1 } } });
    expect(() => { ((e.data.a as Record<string, unknown>).b = 2); }).toThrow();
    world.patchEntity(e, { a: { b: 2 } });
    expect(e.data).toEqual({ a: { b: 2 } });
  });
});
