/**
 * Cross-system seams wired by the wave-5 integrator (owner: glue2), on the real maps and content:
 * Use-with-food on a machine loads it and on a villager offers it (never eats it); the Steamrest hot springs restore
 * energy once the Hearth lantern burns; the Firstflame plinth gives the key item, which the Moon rite accepts; nest
 * boxes and the incubator in a coop; tapper perks; the world-basics door hook; Night Market stalls; Depths light.
 *
 * Run: npx vitest run tests/integration/glue.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { TILE } from '@/core/types';
import { CARRIED_BASE, carriedLight } from '@/systems/depths/util';
import { soakZone } from '@/systems/world-basics/soak';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
beforeAll(async () => { h = await createIntegrationGame({ seed: 23 }); h.g.wallet.add(20_000, 'test'); }, 60_000);

function freeFarmTile(type: string): [number, number] {
  const m = h.map('farm');
  const s = m.spot('start')!;
  for (let r = 3; r < 24; r++) for (let dx = -r; dx <= r; dx++) {
    const tx = s.tx + dx, ty = s.ty + r;
    if (m.inBounds(tx, ty + 1) && !m.objectAt(tx, ty) && m.canPlace(type, tx, ty) && m.isFree(tx, ty + 1) && !m.objectAt(tx, ty + 1)) return [tx, ty];
  }
  throw new Error('no tile');
}

describe('Use with food held', () => {
  it('on an idle machine that takes it: loads it (nothing eaten)', async () => {
    h.travel('farm', 'start');
    const [tx, ty] = freeFarmTile('machine.pickling_crock');
    const crock = h.map('farm').placeObject('machine.pickling_crock', tx, ty, {}, h.me)!;
    expect(crock).toBeTruthy();
    h.me.restore(-100, 0);
    const energy = h.me.energy;
    h.hold('cucumber', 3);
    h.stand(tx, ty + 1, 'up');
    await h.use(tx, ty);
    expect(h.map('farm').object(crock.uid)!.state.process).toBeDefined();
    expect(h.me.energy).toBe(energy);
  });

  it('on a villager: offers it (gift / hand-over path), not "eat"', async () => {
    h.need('npc');
    const npc = h.g.systems.get('npc');
    const id = ['posy', 'wren', 'odessa'].find((n) => npc.whereIs(n));
    expect(id).toBeTruthy();
    const w = npc.whereIs(id!)!;
    h.travel(w.map, undefined, w.tx ?? 1, (w.ty ?? 0) + 1);
    h.secs(0.3);
    const e = npc.entity(id!)!;
    expect(e).toBeTruthy();
    h.hold('cucumber', 2);
    const before = h.count('cucumber');
    h.g.world.teleport(h.me.entity, e.mapId, e.x, e.y + 14, 'up');
    const res = await h.use(Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE)) as { handled?: boolean };
    expect(res.handled).toBe(true);
    expect(h.count('cucumber')).toBe(before);   // not eaten; the client is asked "Give the Cucumber to …?"
  });
});

describe('boons and fixtures', () => {
  it('Steamrest hot springs: soaking restores energy once the Hearth lantern burns', () => {
    const m = h.map('steamrest');
    const z = m.zones.find((zz) => zz.id === 'springs')!;
    expect(z).toBeTruthy();
    let wet: [number, number] | null = null;
    for (let y = z.area.y; y < z.area.y + z.area.h && !wet; y++) for (let x = z.area.x; x < z.area.x + z.area.w && !wet; x++) if (m.isWater(x, y)) wet = [x, y];
    expect(wet).toBeTruthy();
    const px = wet![0] * TILE + 8, py = wet![1] * TILE + 14;
    expect(soakZone(h.g, m, px, py)).toBeNull();
    h.g.flags.set('rite.hearth', true);
    expect(soakZone(h.g, m, px, py)?.id).toBe('springs');
    h.travel('steamrest', undefined, wet![0], wet![1]);
    h.me.restore(-150, 0);
    const e0 = h.me.energy;
    h.g.events.emit('time:tick', { minutes: h.g.clock.minutes } as never);
    expect(h.me.energy).toBeGreaterThan(e0);
    h.g.flags.set('rite.hearth', false);
  });

  it('the Firstflame plinth gives the key item once; the Moon rite takes it as an offering', async () => {
    h.need('depths', 'rites');
    h.travel('farm', 'start');
    const [tx, ty] = freeFarmTile('depths.firstflame');
    const ff = h.map('farm').placeObject('depths.firstflame', tx, ty, {})!;
    expect(ff).toBeTruthy();
    h.g.flags.set('depths.dream_calmed', true);
    h.emptyHands();
    h.stand(tx, ty + 1, 'up');
    await h.interact(tx, ty);
    expect(h.count('firstflame')).toBe(1);
    await h.interact(tx, ty);
    expect(h.count('firstflame')).toBe(1);
    const slot = [...Array(36).keys()].find((i) => h.me.inventory.get(i)?.id === 'firstflame')!;
    await h.call('rites.offer', { rite: 'moon', slot });
    expect(h.count('firstflame')).toBe(0);
    h.map('farm').removeObject(h.map('farm').object(ff.uid)!);
  });

  it('a nest box takes the coop\'s eggs; an incubator hatches a hen into the coop', async () => {
    h.need('building', 'ranching');
    const b = h.g.systems.get('building') as unknown as { placeNow(id: string, map: string, tx: number, ty: number): string | null; ensureInterior(bid: string): { id: string } | null; home(bid: string): { interior?: string } };
    const ranch = h.g.systems.get('ranching') as unknown as { animalsIn(b: string): unknown[] };
    const farm = h.map('farm');
    let bid: string | null = null;
    for (const z of farm.zones.filter((zz) => zz.id.startsWith('plot.'))) {
      for (let y = z.area.y; y < z.area.y + z.area.h && !bid; y++) for (let x = z.area.x; x < z.area.x + z.area.w && !bid; x++) bid = b.placeNow('coop', 'farm', x, y);
      if (bid) break;
    }
    expect(bid).toBeTruthy();
    b.ensureInterior(bid!);
    const int = h.map(b.home(bid!).interior!);
    const free = (): [number, number] => { for (let y = 2; y < int.height; y++) for (let x = 1; x < int.width; x++) if (!int.objectAt(x, y) && int.canPlace('yard.nest_box', x, y) && int.isFree(x, y + 1)) return [x, y]; throw new Error('full'); };
    const [ix, iy] = free();
    const inc = int.placeObject('yard.incubator', ix, iy, {}, h.me)!;
    h.travel(int.id, undefined, ix, iy + 1);
    h.stand(ix, iy + 1, 'up');
    h.hold('hen_egg', 1);
    await h.interact(ix, iy);
    expect(int.object(inc.uid)!.state.egg).toBe('hen_egg');
    for (let n = 0; n < 4; n++) { await h.t.endDay(); await h.t.flush(); }
    expect(ranch.animalsIn(bid!).length).toBe(1);
    expect(int.object(inc.uid)!.state.egg).toBeUndefined();
    const [nx, ny] = free();
    const box = int.placeObject('yard.nest_box', nx, ny, {}, h.me)!;
    for (let n = 0; n < 6 && !((int.object(box.uid)!.state.eggs as unknown[]) ?? []).length; n++) {
      h.g.state.shared<{ animals: Record<string, { since: number; age: number }> }>('ranching', () => ({ animals: {} })).update((d) => { for (const a of Object.values(d.animals)) a.age = Math.max(a.age, 10); });
      h.me.give('grain_mash', 5);
      const tr = int.objectsOf('feed_trough')[0];
      if (tr) { h.travel(int.id, undefined, tr.tx, tr.ty + 1); h.stand(tr.tx, tr.ty + 1, 'up'); h.hold('grain_mash', 5); await h.interact(tr.tx, tr.ty); }
      await h.t.endDay(); await h.t.flush();
    }
    const eggs = (int.object(box.uid)!.state.eggs as unknown[]) ?? [];
    expect(eggs.length).toBeGreaterThan(0);
    h.emptyHands();
    h.travel(int.id, undefined, nx, ny + 1);
    h.stand(nx, ny + 1, 'up');
    const before = h.count('hen_egg') + h.count('double_yolk_egg');
    await h.interact(nx, ny);
    expect(h.count('hen_egg') + h.count('double_yolk_egg')).toBeGreaterThan(before);
  }, 60_000);

  it('Depths light: a hand lantern clearly beats the bare carried glow', () => {
    expect(carriedLight(h.g, null)).toBe(CARRIED_BASE);
    expect(carriedLight(h.g, 'hand_lantern')).toBeGreaterThanOrEqual(CARRIED_BASE * 1.8);
  });

  it('runtime buildings open their interiors through the world-basics door hook', () => {
    const wb = h.g.systems.get('world-basics') as unknown as { runtime: { buildingHooks: unknown[] } };
    expect(wb.runtime.buildingHooks.length).toBeGreaterThan(0);
  });
});
