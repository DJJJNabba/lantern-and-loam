import { describe, expect, it } from 'vitest';
import type { MapDef } from '@/core/schema/world';
import { makeWorldTestGame } from './testing';

/** A wall splits the map; a gap at x=10 links the halves. Warps on the west and east edges. */
const VALE: MapDef = {
  id: 'vale', name: 'Vale', kind: 'outdoor', width: 24, height: 12,
  build(m) {
    m.fill('grass');
    m.rect('cliff', 0, 5, 24, 2);
    m.rect('grass', 10, 5, 1, 2);
    m.rect('water', 18, 0, 6, 4);
    m.spot('north', 2, 2); m.spot('south', 2, 9); m.spot('pool', 20, 1); m.spot('default', 12, 9);
    m.warp({ area: { x: 0, y: 8, w: 1, h: 3 }, to: { map: 'glen', spot: 'from.vale' }, kind: 'walk' });
    m.warp({ area: { x: 23, y: 8, w: 1, h: 3 }, to: { map: 'glen', spot: 'east' }, kind: 'walk' });
  },
};
const GLEN: MapDef = { id: 'glen', name: 'Glen', kind: 'outdoor', width: 10, height: 10, build(m) { m.fill('grass'); m.spot('from.vale', 8, 5); m.warp({ area: { x: 9, y: 4, w: 1, h: 3 }, to: { map: 'vale', spot: 'south' }, kind: 'walk' }); } };

const setup = () => makeWorldTestGame({ sample: false, maps: [VALE, GLEN], objects: [{ id: 'jar', behavior: 'jar' }, { id: 'press', behavior: 'press' }] });

describe('route skeleton', () => {
  it('estimates walking cost between spots and warps without loading the map', () => {
    const { world } = setup();
    const c = world.routeCost('vale', 'north', 'south')!;
    // north (2,2) -> gap (10,5..6) -> south (2,9): ~8 diag/straight each way + the 2-row gap
    expect(c).toBeGreaterThan(14);
    expect(c).toBeLessThan(22);
    expect(world.loaded()).toEqual([]);                          // probe build only
    expect(world.routeCost('vale', 'south', 'warp:0')).toBe(2);              // warp area centre (0, 9)
    expect(world.routeCost('vale', 'default', 'warp:glen')).toBe(world.routeCost('vale', 'default', 'warp:0'));
    expect(world.routeCost('vale', 'north', 'pool')).toBeNull();   // mid-lake spot: no walkable neighbour
  });
  it('is symmetric, cached, and returns null for unknown names / maps', () => {
    const { world } = setup();
    expect(world.routeCost('vale', 'north', 'default')).toBeCloseTo(world.routeCost('vale', 'default', 'north')!, 5);
    const sk = world.routeSkeleton('vale');
    expect(world.routeSkeleton('vale')).toBe(sk);
    expect(world.routeCost('vale', 'north', 'nowhere')).toBeNull();
    expect(world.routeCost('nomap', 'a', 'b')).toBeNull();
  });
});

describe('idle unloading (opt-in)', () => {
  it('unloads idle maps without players, keep-alives, simulating entities or ticking objects; restores lazily', () => {
    const { world, game, events } = setup();
    world.behaviors.register({ id: 'press', ticks: true, onTick: () => {} });
    world.entityKinds.register({ id: 'npc', simulate: () => {} });
    const me = world.spawn({ kind: 'player', mapId: 'vale', x: 40, y: 40 });
    world.setLocalEntity(me);
    const glen = world.map('glen');
    glen.placeObject('jar', 2, 2, { n: 1 });
    expect(world.unloadBlocker('vale')).toBe('current');
    expect(world.unloadBlocker('glen')).toBeNull();
    world.setKeepAlive('glen', 'quest');
    expect(world.unloadBlocker('glen')).toBe('keep:quest');
    expect(world.unloadIdle(0)).toEqual([]);
    world.setKeepAlive('glen', 'quest', false);
    // not idle long enough yet
    world.setAutoUnload(30);
    for (let i = 0; i < 60 * 10; i++) world.simulateEntities(1 / 60);
    expect(world.peek('glen')).toBeDefined();
    const npc = world.spawn({ kind: 'npc', mapId: 'glen', x: 50, y: 50, persistent: true });
    for (let i = 0; i < 60 * 30; i++) world.simulateEntities(1 / 60);
    expect(world.peek('glen')).toBeDefined();               // a simulating npc keeps it
    world.despawn(npc);
    const press = glen.placeObject('press', 4, 4)!;
    expect(world.unloadBlocker('glen')).toBe('ticks:press');
    glen.removeObject(press);
    for (let i = 0; i < 60 * 6; i++) world.simulateEntities(1 / 60);
    expect(world.peek('glen')).toBeUndefined();
    expect(events.log.some((e) => e.type === 'map:unloaded')).toBe(true);
    // lazy restore keeps the runtime change
    expect(world.map('glen').objectAt(2, 2)?.state).toEqual({ n: 1 });
    expect(events.log.filter((e) => e.type === 'map:loaded' && (e.payload as { mapId: string }).mapId === 'glen').at(-1)!.payload).toEqual({ mapId: 'glen', fromSave: true });
    void game;
  });
});
