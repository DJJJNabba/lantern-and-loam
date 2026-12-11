import { describe, expect, it } from 'vitest';
import type { MapDef } from '@/core/schema/world';
import { makeWorldTestGame } from './testing';

// 20x12 grass room ringed by cliffs, with a single post at (8,5) and a wall segment x=12..13, y=2..8.
const ROOM: MapDef = {
  id: 't.room', name: 'room', kind: 'outdoor', width: 20, height: 12,
  build(m) {
    m.fill('grass');
    m.rect('cliff', 0, 0, 20, 1); m.rect('cliff', 0, 11, 20, 1); m.rect('cliff', 0, 0, 1, 12); m.rect('cliff', 19, 0, 1, 12);
    m.set(8, 5, 'cliff');
    m.rect('terrace_wall', 12, 2, 2, 7);
  },
};
const setup = () => {
  const t = makeWorldTestGame({ maps: [ROOM], objects: [{ id: 'post' }] });
  t.world.map('t.room');
  return t;
};
const walk = (world: ReturnType<typeof setup>['world'], e: Parameters<typeof world.move>[0], dx: number, dy: number, frames: number) => {
  for (let i = 0; i < frames; i++) world.move(e, dx, dy);
};

describe('movement + collision', () => {
  it('stops flush against a wall', () => {
    const { world } = setup();
    const e = world.spawn({ kind: 'npc', mapId: 't.room', x: 150, y: 80, w: 10, h: 6 });
    walk(world, e, 2, 0, 40);
    expect(e.x + 5).toBeCloseTo(12 * 16, 1);
    const d = world.move(e, 2, 0);
    expect(d.x).toBeCloseTo(0, 3);
  });

  it('slides along a wall when moving diagonally', () => {
    const { world } = setup();
    const e = world.spawn({ kind: 'npc', mapId: 't.room', x: 180, y: 90, w: 10, h: 6 });
    const y0 = e.y;
    walk(world, e, 1.5, -1.5, 10);
    expect(e.x + 5).toBeCloseTo(12 * 16, 1);
    expect(e.y).toBeCloseTo(y0 - 15, 3);
  });

  it('rounds corners: a small overlap with a post is nudged around instead of snagging', () => {
    const { world } = setup();
    // post occupies x 128..144, y 80..96. Collider 10x6 with feet at y=100 spans y 94..100: overlaps the post by 2px.
    const e = world.spawn({ kind: 'npc', mapId: 't.room', x: 110, y: 100, w: 10, h: 6 });
    walk(world, e, 1.5, 0, 40);
    expect(e.x).toBeGreaterThan(150);
    expect(e.y).toBeGreaterThanOrEqual(102);
    expect(e.y).toBeLessThan(104);
  });

  it('does not nudge when the post is hit head-on (no jitter)', () => {
    const { world } = setup();
    // centred on the post vertically: feet at y=91, box 85..91 inside 80..96
    const e = world.spawn({ kind: 'npc', mapId: 't.room', x: 110, y: 91, w: 10, h: 6 });
    walk(world, e, 1.5, 0, 30);
    expect(e.x + 5).toBeCloseTo(128, 1);
    expect(e.y).toBe(91);
  });

  it('collides with solid objects and solid entities, but not with ignoreEntities / flying', () => {
    const { world } = setup();
    const m = world.map('t.room');
    m.placeObject('post', 4, 3);
    const e = world.spawn({ kind: 'npc', mapId: 't.room', x: 40, y: 60, w: 10, h: 6 });
    walk(world, e, 2, 0, 20);
    expect(e.x + 5).toBeCloseTo(64, 1);
    const blocker = world.spawn({ kind: 'npc', mapId: 't.room', x: 40, y: 140, w: 10, h: 6 });
    const f = world.spawn({ kind: 'npc', mapId: 't.room', x: 20, y: 140, w: 10, h: 6 });
    walk(world, f, 2, 0, 10);
    expect(f.x + 5).toBeCloseTo(blocker.x - 5, 1);
    world.move(f, 4, 0, { ignoreEntities: true });
    expect(f.x + 5).toBeGreaterThan(blocker.x - 5);
    const bird = world.spawn({ kind: 'critter', mapId: 't.room', x: 150, y: 60, w: 6, h: 4 });
    walk(world, bird, 2, 0, 20);
    expect(bird.x).toBeLessThan(12 * 16);
    for (let i = 0; i < 20; i++) world.move(bird, 2, 0, { flying: true });
    expect(bird.x).toBeGreaterThan(13 * 16);
  });

  it('never leaves the map bounds, even flying', () => {
    const { world } = setup();
    const e = world.spawn({ kind: 'critter', mapId: 't.room', x: 30, y: 30, w: 6, h: 4 });
    for (let i = 0; i < 50; i++) world.move(e, -3, -3, { flying: true });
    expect(e.x).toBeCloseTo(3, 3);
    expect(e.y).toBeCloseTo(4, 3);
  });

  it('an entity trapped inside a new solid object can walk out', () => {
    const { world } = setup();
    const e = world.spawn({ kind: 'npc', mapId: 't.room', x: 72, y: 150, w: 10, h: 6 });
    world.map('t.room').placeObject('post', 4, 9); // canPlace refuses while the npc stands there
    expect(world.map('t.room').objectAt(4, 9)).toBeUndefined();
    world.map('t.room').rawInsert(999, 'post', 4, 9, {});
    const d = world.move(e, 0, -3);
    expect(d.y).toBeCloseTo(-3, 3);
  });

  it('entitiesNear uses the spatial hash and tracks moves', () => {
    const { world } = setup();
    const a = world.spawn({ kind: 'npc', mapId: 't.room', x: 40, y: 40 });
    const b = world.spawn({ kind: 'animal', mapId: 't.room', x: 250, y: 150 });
    expect(world.entitiesNear('t.room', 40, 40, 20)).toEqual([a]);
    expect(world.entitiesNear('t.room', 40, 40, 400, 'animal')).toEqual([b]);
    for (let i = 0; i < 30; i++) world.move(b, 0, -2, { ignoreEntities: true });
    expect(world.entitiesNear('t.room', 250, 90, 5)).toEqual([b]);
    world.despawn(a);
    expect(world.entitiesNear('t.room', 40, 40, 20)).toEqual([]);
  });
});
