/**
 * Farming the same field together (host + guest, real content): till / plant / water / harvest on adjacent tiles
 * and races on the SAME tile; each player's seeds, energy and harvest are their own; both views stay identical.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createCoop, type Coop, type Peer } from './_coop';

let c: Coop | null = null;
afterEach(() => { c?.close(); c = null; });

function clearBlock(c: Coop, cx: number, cy: number, w: number, h: number): { x: number; y: number } {
  const farm = c.host.g.world.map('farm');
  const ok = (x: number, y: number) => {
    const t = farm.terrainDef?.(x, y);
    return !!t?.tillable && !farm.objectAt(x, y) && farm.isFree(x, y) && farm.zonesAt(x, y).every((z) => !z.id.startsWith('terrace'));
  };
  for (let r = 0; r < 20; r++) {
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      let good = true;
      for (let j = -1; j <= h && good; j++) for (let i = 0; i < w && good; i++) if (!ok(x + i, y + j)) good = false;
      if (good) return { x, y };
    }
  }
  throw new Error('no clear block');
}

async function useAt(c: Coop, p: Peer, tx: number, ty: number, from: 'below' | 'above' = 'below') {
  await c.place(p, 'farm', tx, from === 'below' ? ty + 1 : ty - 1, from === 'below' ? 'up' : 'down');
  return c.act(p, 'player.use', { tx, ty, charge: 0 });
}

describe('co-op farming', () => {
  it('guest tills, plants, waters with its own kit; host sees it all; per-player energy', async () => {
    c = await createCoop({ guests: 1 });
    const f = c.host.g.systems.get('farming');
    const plot = clearBlock(c, 38, 54, 4, 2);
    const hostEnergy = c.P(c.host).energy;
    await c.hold(c.guest, 'hoe_worn');
    for (let i = 0; i < 4; i++) {
      const r = await useAt(c, c.guest, plot.x + i, plot.y);
      expect(r.ok, r.ok ? '' : r.err.message).toBe(true);
    }
    for (let i = 0; i < 4; i++) expect(f.isTilled('farm', plot.x + i, plot.y)).toBe(true);
    expect(c.P(c.guest).energy).toBeLessThan(c.P(c.guest).maxEnergy);
    expect(c.P(c.host).energy).toBe(hostEnergy);
    const guestSeeds = c.P(c.guest).inventory.count('radish_seeds');
    const hostSeeds = c.P(c.host).inventory.count('radish_seeds');
    expect(guestSeeds).toBeGreaterThan(0); // guests get the starter kit on first join
    await c.hold(c.guest, 'radish_seeds');
    for (let i = 0; i < 4; i++) await useAt(c, c.guest, plot.x + i, plot.y);
    expect(c.P(c.guest).inventory.count('radish_seeds')).toBe(guestSeeds - 4);
    expect(c.P(c.host).inventory.count('radish_seeds')).toBe(hostSeeds);
    await c.hold(c.guest, 'watering_can_worn');
    for (let i = 0; i < 4; i++) await useAt(c, c.guest, plot.x + i, plot.y);
    for (let i = 0; i < 4; i++) expect(f.isWatered('farm', plot.x + i, plot.y)).toBe(true);
    // the guest's view agrees
    const gf = c.guest.g.systems.get('farming');
    for (let i = 0; i < 4; i++) { expect(gf.isWatered('farm', plot.x + i, plot.y)).toBe(true); expect(gf.cropAt('farm', plot.x + i, plot.y)?.crop).toBe('radish'); }
    expect(await c.check({ maps: ['farm'] })).toEqual([]);
    expect(c.guest.t.errors.map((e) => e.message)).toEqual([]);
    expect(c.host.t.errors.map((e) => e.message)).toEqual([]);
  }, 60000);

  it('same-tile races: both till / plant / harvest one tile at once — exactly one wins, nothing duplicates', async () => {
    c = await createCoop({ guests: 1 });
    const f = c.host.g.systems.get('farming');
    const plot = clearBlock(c, 44, 56, 1, 1);
    const T = { tx: plot.x, ty: plot.y };
    await c.place(c.host, 'farm', T.tx, T.ty + 1, 'up');
    await c.place(c.guest, 'farm', T.tx, T.ty - 1, 'down');
    await c.hold(c.host, 'radish_seeds');
    await c.hold(c.guest, 'radish_seeds');
    // till first (host)
    await c.hold(c.host, 'hoe_worn');
    await c.act(c.host, 'player.use', { tx: T.tx, ty: T.ty });
    expect(f.isTilled('farm', T.tx, T.ty)).toBe(true);
    await c.hold(c.host, 'radish_seeds');
    const hs = c.P(c.host).inventory.count('radish_seeds'), gs = c.P(c.guest).inventory.count('radish_seeds');
    // both plant the same tile in the same frame
    const a = c.host.g.net.call('player.use', { tx: T.tx, ty: T.ty });
    const b = c.guest.g.net.call('player.use', { tx: T.tx, ty: T.ty });
    const settled = Promise.allSettled([a, b]);
    for (let i = 0; i < 30; i++) await c.pump(1);
    await settled;
    await c.pump(4);
    const used = (hs - c.P(c.host).inventory.count('radish_seeds')) + (gs - c.P(c.guest).inventory.count('radish_seeds'));
    expect(used, 'exactly one seed spent between the two players').toBe(1);
    expect(f.cropAt('farm', T.tx, T.ty)?.crop).toBe('radish');
    // grow it ripe, then both harvest at once
    f.growAll('farm', 10);
    await c.pump(3);
    expect(f.cropAt('farm', T.tx, T.ty)?.ripe).toBe(true);
    const before = c.P(c.host).inventory.count('radish') + c.P(c.guest).inventory.count('radish');
    const x = c.host.g.net.call('player.interact', { tx: T.tx, ty: T.ty }).catch(() => null);
    const y = c.guest.g.net.call('player.interact', { tx: T.tx, ty: T.ty }).catch(() => null);
    for (let i = 0; i < 30; i++) await c.pump(1);
    await Promise.all([x, y]);
    await c.pump(4);
    const after = c.P(c.host).inventory.count('radish') + c.P(c.guest).inventory.count('radish');
    expect(after - before, 'one harvest (radish yields 1-2)').toBeGreaterThanOrEqual(1);
    expect(after - before).toBeLessThanOrEqual(3);
    expect(f.cropAt('farm', T.tx, T.ty)).toBeNull();
    expect(await c.check({ maps: ['farm'] })).toEqual([]);
  }, 60000);

  it('overnight growth and the morning look the same on both sides', async () => {
    c = await createCoop({ guests: 1 });
    const f = c.host.g.systems.get('farming');
    const plot = clearBlock(c, 40, 60, 2, 1);
    await c.hold(c.guest, 'hoe_worn');
    await useAt(c, c.guest, plot.x, plot.y); await useAt(c, c.guest, plot.x + 1, plot.y);
    await c.hold(c.guest, 'radish_seeds');
    await useAt(c, c.guest, plot.x, plot.y); await useAt(c, c.guest, plot.x + 1, plot.y);
    await c.hold(c.guest, 'watering_can_worn');
    await useAt(c, c.guest, plot.x, plot.y);
    const d0 = f.cropAt('farm', plot.x, plot.y)!.daysLeft ?? 0;
    // both sleep -> night
    await c.act(c.guest, 'player.sleep', {});
    await c.act(c.host, 'player.sleep', {});
    for (let i = 0; i < 200 && c.host.g.clock.dayIndex === 0; i++) { await c.pump(2); await c.host.t.flush(); }
    await c.pump(10);
    expect(c.host.g.clock.dayIndex).toBe(1);
    expect(c.guest.g.clock.dayIndex).toBe(1);
    expect(f.cropAt('farm', plot.x, plot.y)!.daysLeft).toBe(d0 - 1);    // watered: grew
    expect(f.cropAt('farm', plot.x + 1, plot.y)!.daysLeft).toBeGreaterThanOrEqual(d0); // dry: did not
    expect(await c.check({ maps: ['farm'] })).toEqual([]);
  }, 90000);
});
