/**
 * World-model regression benchmark on a "full game" sized world: 16 loaded 100×84 maps with ~2.5k objects each
 * (crops with onDayEnd, ticking machines, plain fixtures), 48 walking NPCs + critters spread over the maps.
 * Budgets are ~3-5x the measured times on a desktop (see README Performance) so slow CI machines still pass while
 * an accidental O(n²) or per-step allocation storm fails loudly.
 */
import { describe, expect, it } from 'vitest';
import type { MapDef } from '@/core/schema/world';
import { makeWorldTestGame } from './testing';

const MAPS = 16, W = 100, H = 84;

const bigMap = (i: number): MapDef => ({
  id: `bench.${i}`, name: 'Bench', kind: 'outdoor', width: W, height: H,
  build(m) {
    m.fill('grass');
    m.rect('water', 0, 40, W, 3);
    m.rect('bridge_wood', 50, 40, 3, 3);
    for (let y = 2; y < H - 2; y += 2) for (let x = 2; x < W - 2; x += 2) {
      if (y >= 39 && y <= 43) continue;
      const k = (x * 7 + y * 13 + i) % 10;
      if (k < 5) m.object('crop', x, y, { days: 0 });
      else if (k < 6) m.object('machine', x, y, {});
      else if (k < 8) m.object('fence', x, y);
    }
    m.spot('default', 51, 41);
    m.warp({ area: { x: 0, y: 20, w: 1, h: 3 }, to: { map: `bench.${(i + 1) % MAPS}`, spot: 'default' }, kind: 'walk' });
  },
});

const time = (fn: () => void, reps = 1): number => {
  const t0 = performance.now();
  for (let i = 0; i < reps; i++) fn();
  return (performance.now() - t0) / reps;
};

describe('world performance budgets (full-size world)', () => {
  it('simulateEntities, onTick, day:end and route skeletons stay within budget', () => {
    const maps = Array.from({ length: MAPS }, (_, i) => bigMap(i));
    const t = makeWorldTestGame({
      sample: false, maps,
      objects: [{ id: 'crop', behavior: 'crop', solid: false, layer: 'floor' }, { id: 'machine', behavior: 'machine' }, { id: 'fence' }],
    });
    const { world } = t;
    let ticks = 0, nights = 0;
    world.behaviors.register({ id: 'machine', ticks: true, onTick: () => { ticks++; } });
    world.behaviors.register({
      id: 'crop',
      onDayEnd: (o, g) => { nights++; if (nights % 4 === 0) g.world.map(o.mapId).patchObject(o, { days: ((o.state.days as number) ?? 0) + 1 }); },
    });
    world.entityKinds.register({
      id: 'npc', netMove: 'authority',
      simulate(e, dt, g) {
        const L = e.local as { a?: number };
        L.a = (L.a ?? e.id) + dt * 0.7;
        g.world.move(e, Math.cos(L.a) * 40 * dt, Math.sin(L.a) * 40 * dt);
      },
    });
    world.entityKinds.register({ id: 'critter', simulate(e, dt) { e.x += Math.sin(e.animTime += dt) * 0.1; } });
    const tBuild = time(() => { for (let i = 0; i < MAPS; i++) world.map(`bench.${i}`); });
    let objects = 0;
    for (const m of world.loaded()) objects += m.objs.size;
    expect(objects).toBeGreaterThan(MAPS * 1400);
    for (let i = 0; i < 48; i++) world.spawn({ kind: 'npc', mapId: `bench.${i % MAPS}`, x: 200 + (i % 7) * 40, y: 120 + (i % 5) * 30, w: 10, h: 6, solid: true });
    for (let i = 0; i < 160; i++) world.spawn({ kind: 'critter', mapId: `bench.${i % MAPS}`, x: 300 + (i % 11) * 20, y: 500 });
    world.spawn({ kind: 'player', mapId: 'bench.0', x: 51 * 16 + 8, y: 41 * 16 + 14 });

    for (let i = 0; i < 60; i++) world.simulateEntities(1 / 60);     // warm-up
    const tSim = time(() => world.simulateEntities(1 / 60), 600);
    const tTick = time(() => world.tick(10), 20);
    const tDay = time(() => world.dayEnd(), 3);
    const tRoute = time(() => { world.routeSkeleton('bench.3'); });
    const cost = world.routeCost('bench.3', 'default', 'warp:0');
    expect(cost).not.toBeNull();
    expect(cost!).toBeGreaterThan(40);
    expect(ticks).toBeGreaterThan(0);
    expect(nights).toBeGreaterThan(0);

    // eslint-disable-next-line no-console
    console.log(`[world perf] build ${MAPS} maps ${tBuild.toFixed(1)} ms (${objects} objects) | simulate step ${(tSim * 1000).toFixed(0)} µs | tick ${tTick.toFixed(2)} ms | day:end ${tDay.toFixed(1)} ms | skeleton ${tRoute.toFixed(1)} ms`);
    expect(tSim).toBeLessThan(0.6);     // ms per fixed 60 Hz step, all maps
    expect(tTick).toBeLessThan(6);      // ms per 10-minute tick over ~40k objects
    expect(tDay).toBeLessThan(60);      // ms per night (incl. ~10k state patches)
    expect(tRoute).toBeLessThan(60);    // ms for one 100×84 skeleton
  });
});
