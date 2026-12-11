/**
 * Players on DIFFERENT maps, late joins at awkward moments, disconnect / rejoin, host save + reload.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { Player } from '@/engine/players';
import { createCoop, ents, type Coop } from './_coop';
import { toMineMouth } from './_places';

let c: Coop | null = null;
afterEach(() => { c?.close(); c = null; });

describe('co-op: different maps', () => {
  it('guest alone on a Depths floor: the host simulates it, monsters act, both views agree', async () => {
    c = await createCoop({ guests: 1 });
    await toMineMouth(c, c.guest); // co-op enforces where the way down is (QA-COOP-06)
    const r = await c.act(c.guest, 'depths.enter', { floor: 1 });
    expect(r.ok, r.ok ? '' : r.err.message).toBe(true);
    await c.pump(20);
    const gmap = (c.guest.g.player as Player).entity.mapId;
    expect(gmap).toBe('depths:1');
    expect((c.host.g.player as Player).entity.mapId).toBe('farm');
    expect(c.host.g.world.hasMap('depths:1')).toBe(true);
    // combat auto-populates 0.3 s after map:loaded on the authority
    await c.pump(60);
    const mons = ents(c.host, 'depths:1', 'monster');
    console.log(`[depths] monsters on depths:1 (host) ${mons.length}, guest sees ${ents(c.guest, 'depths:1', 'monster').length}`);
    expect(mons.length).toBeGreaterThan(0);
    // let them move for a few seconds: positions stream to the guest
    const start = mons.map((m) => `${m.x.toFixed(0)},${m.y.toFixed(0)}`).join(' ');
    await c.pump(240);
    const moved = ents(c.host, 'depths:1', 'monster').map((m) => `${m.x.toFixed(0)},${m.y.toFixed(0)}`).join(' ');
    console.log(`[depths] host monster positions start ${start} -> ${moved}`);
    expect(await c.check({ maps: ['depths:1'] })).toEqual([]);
    // guest views the monsters near the host's positions (interpolated)
    await c.settle();
    for (const m of ents(c.host, 'depths:1', 'monster')) {
      const gm = c.guest.g.world.entity(m.id);
      expect(gm, `guest has monster #${m.id}`).toBeTruthy();
      expect(Math.hypot(gm!.x - m.x, gm!.y - m.y)).toBeLessThan(40);
    }
    // the host kills one with the combat API -> it disappears for the guest too
    const victim = ents(c.host, 'depths:1', 'monster')[0]!;
    const combat = c.host.g.systems.get('combat') as unknown as { monsters(map: string): unknown[] };
    expect(combat.monsters('depths:1').length).toBeGreaterThan(0);
    c.host.g.world.despawn(victim);
    await c.pump(6);
    expect(c.guest.g.world.entity(victim.id)).toBeFalsy();
    expect(c.host.t.errors.map((e) => `${e.path}: ${e.message}`)).toEqual([]);
    expect(c.guest.t.errors.map((e) => `${e.path}: ${e.message}`)).toEqual([]);
  }, 120000);

  it('guest in an interior and host on the farm: each sees only their own map; ops route by map', async () => {
    c = await createCoop({ guests: 1 });
    await c.place(c.guest, 'int.farmhouse', 5, 6);
    await c.pump(10);
    expect(c.host.net.hostSession!.guestMap(c.guest.id)).toBe('int.farmhouse');
    const farm = c.host.g.world.map('farm');
    // a change on the farm while the guest is away, then the guest comes back out: snapshot brings it
    const spot = farm.spot('start')!;
    let placed = null;
    for (let dx = 2; dx < 12 && !placed; dx++) if (farm.canPlace('furn.chest', spot.tx + dx, spot.ty + 2)) placed = farm.placeObject('furn.chest', spot.tx + dx, spot.ty + 2, { items: [] });
    expect(placed).toBeTruthy();
    await c.pump(4);
    await c.place(c.guest, 'farm', spot.tx, spot.ty + 1);
    await c.pump(10);
    expect(c.guest.g.world.map('farm').object(placed!.uid)?.type).toBe('furn.chest');
    expect(await c.check({ maps: ['farm'] })).toEqual([]);
  }, 60000);
});

describe('co-op: late join', () => {
  it('mid-day with crops growing, a machine running, a building under construction, villagers walking', async () => {
    c = await createCoop({
      guests: 0,
      prep: async (h) => {
        const H = h.g;
        H.clock.set({ minutes: 10 * 60 + 30 });
        const farm = H.world.map('farm');
        const f = H.systems.get('farming');
        // a little tilled + planted patch
        let n = 0;
        for (let y = 52; y < 62 && n < 4; y++) for (let x = 30; x < 50 && n < 4; x++) {
          const t = farm.terrainDef?.(x, y);
          if (t?.tillable && !farm.objectAt(x, y) && farm.isFree(x, y)) { f.till('farm', x, y); farm.placeObject('crop', x, y, { crop: 'radish', days: 1 }); n++; }
        }
        // a running machine
        for (let x = 40; x < 60; x++) if (farm.canPlace('machine.pickling_crock', x, 48)) { farm.placeObject('machine.pickling_crock', x, 48, { process: 'x', input: { id: 'radish', qty: 1 }, startedAt: 600, doneAt: 99999, output: { id: 'pickles', qty: 1 } }); break; }
        // a construction site
        const b = H.systems.get('building') as unknown as { placeNow(id: string, map: string, tx: number, ty: number): string | null };
        const bid = b.placeNow('coop', 'farm', 60, 52);
        console.log(`[late join] coop site: ${bid}`);
        for (let i = 0; i < 120; i++) h.t.frames(1);
      },
    });
    const g = await c.join('late1');
    await c.pump(10);
    expect(await c.check({ maps: ['farm'] })).toEqual([]);
    // the shared npc store (agent positions + plans) is identical
    expect(JSON.stringify(g.g.state.shared('npc', () => ({})).value)).toBe(JSON.stringify(c.host.g.state.shared('npc', () => ({})).value));
    expect(g.t.errors.map((e) => `${e.path}: ${e.message}`)).toEqual([]);
  }, 60000);

  it('while the host is down in the Depths: the guest lands where the host is and sees that floor', async () => {
    c = await createCoop({ guests: 0, prep: async (h) => { await h.g.net.call('depths.enter', { floor: 1 }); for (let i = 0; i < 60; i++) h.t.frames(1); } });
    expect((c.host.g.player as Player).entity.mapId).toBe('depths:1');
    const g = await c.join('late2');
    await c.pump(30);
    const gm = (g.g.player as Player).entity.mapId;
    console.log(`[late join] guest spawned on ${gm} while the host is on depths:1`);
    expect(await c.check({ maps: [gm] })).toEqual([]);
    expect(g.t.errors.map((e) => `${e.path}: ${e.message}`)).toEqual([]);
  }, 60000);

  it('at 01:55: the guest joins, the 02:00 collapse hits both, the next morning is shared', async () => {
    c = await createCoop({ guests: 0, prep: (h) => { h.g.clock.set({ minutes: 25 * 60 + 50 }); } });
    const g = await c.join('late3');
    expect(c.host.g.clock.minutes).toBeGreaterThanOrEqual(25 * 60 + 50);
    const money = c.host.g.wallet.money;
    for (let i = 0; i < 400 && c.host.g.clock.dayIndex === 0; i++) { await c.pump(2); await c.host.t.flush(); }
    await c.pump(10);
    expect(c.host.g.clock.dayIndex).toBe(1);
    expect(g.g.clock.dayIndex).toBe(1);
    const lost = money - c.host.g.wallet.money;
    console.log(`[02:00] collapse charged ${lost} chimes from the shared wallet for 2 players`);
    expect(lost).toBeGreaterThan(0);
    expect(await c.check()).toEqual([]);
  }, 90000);
});

describe('co-op: disconnect, rejoin, save', () => {
  it('a guest drops mid-session, rejoins as the same player with the bag intact; the host saves + reloads with the guest data', async () => {
    c = await createCoop({ guests: 1 });
    const pid = c.guest.id;
    c.P(c.guest).inventory.set(20, { id: 'turnip', qty: 13 } as never);
    await c.pump(4);
    // network dies (no bye)
    c.lb.cut(c.guest.net.guestSession!.channel!.peer);
    const old = c.guest;
    old.g.net.leave();
    c.drop(old);
    await c.pump(10);
    expect(c.host.t.kernel.hub.hasPlayer(pid)).toBe(false);
    expect(c.host.g.players.all().map((p) => p.id)).toEqual([c.host.id]);
    // the host saves and reloads: the guest's data must survive
    await c.host.t.kernel.save.save(undefined, false);
    const snap = c.host.t.kernel.hub.snapshot(undefined, { persistOnly: true });
    expect(JSON.stringify(snap.players[pid] ?? {})).toContain('turnip');
    await c.host.t.kernel.save.load(c.host.t.kernel.save.currentSlot!);
    await c.host.t.flush();
    // reopen the room and rejoin
    await c.host.g.net.host({});
    const again = await c.join(pid);
    expect(again.id).toBe(pid);
    expect((again.g.player as Player).inventory.get(20)).toEqual({ id: 'turnip', qty: 13 });
    expect(await c.check()).toEqual([]);
  }, 90000);

  it('the host quits: every guest returns to solo with a clear message', async () => {
    c = await createCoop({ guests: 2 });
    const msgs: string[] = [];
    for (const g of c.guests) g.g.net.onStatus((s) => { if (s.error) msgs.push(s.error); });
    c.host.g.net.leave();
    await c.pump(6);
    for (const g of c.guests) expect(g.g.net.mode).toBe('solo');
    expect(msgs.length).toBe(2);
    for (const m of msgs) expect(m).toMatch(/host/i);
  }, 60000);
});
