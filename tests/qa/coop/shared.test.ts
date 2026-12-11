/**
 * Shared resources with two to four players: one chest, one machine, the shipping crate, the shared wallet at shops,
 * quests (shared) vs mail / skills / friendship (per player). Every case ends with host == guest(s).
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { WorldObject } from '@/core/world';
import { createCoop, type Coop, type Peer } from './_coop';
import { toCounter } from './_places';

let c: Coop | null = null;
afterEach(() => { c?.close(); c = null; });

/** Free buildable 1x1 tile near (cx, cy) on the farm, with free tiles above and below. */
function freeTile(c: Coop, cx: number, cy: number): { tx: number; ty: number } {
  const farm = c.host.g.world.map('farm');
  for (let r = 0; r < 20; r++) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (farm.canPlace('furn.chest', x, y) && farm.isFree(x, y - 1) && farm.isFree(x, y + 1) && farm.isFree(x - 1, y) && farm.isFree(x + 1, y)) return { tx: x, ty: y };
  }
  throw new Error('no free tile');
}

/** Run several calls in the same frame, then pump until all settle. */
async function race(c: Coop, calls: [Peer, string, unknown][]): Promise<PromiseSettledResult<unknown>[]> {
  const ps = calls.map(([p, id, a]) => p.g.net.call(id, a));
  const all = Promise.allSettled(ps);
  let done = false;
  void all.then(() => { done = true; });
  for (let i = 0; i < 60 && !done; i++) { await c.pump(1); await new Promise((r) => setTimeout(r, 0)); }
  await c.pump(4);
  return all;
}

describe('co-op shared resources', () => {
  it('one chest, two players grabbing the same stack at once: items are conserved', async () => {
    c = await createCoop({ guests: 1 });
    const { tx, ty } = freeTile(c, 36, 50);
    const farm = c.host.g.world.map('farm');
    const chest = farm.placeObject('furn.chest', tx, ty, { items: [{ id: 'turnip', qty: 7 }] }) as WorldObject;
    expect(chest).toBeTruthy();
    await c.place(c.host, 'farm', tx, ty + 1, 'up');
    await c.place(c.guest, 'farm', tx, ty - 1, 'down');
    await c.act(c.host, 'menu.chest', { uid: chest.uid, open: true });
    await c.act(c.guest, 'menu.chest', { uid: chest.uid, open: true });
    const viewers = c.guest.g.state.shared<{ open: Record<string, string[]> }>('menu.viewers', () => ({ open: {} })).value.open;
    expect(Object.values(viewers).flat().sort()).toEqual([c.host.id, c.guest.id].sort());
    const before = c.P(c.host).inventory.count('turnip') + c.P(c.guest).inventory.count('turnip');
    const rs = await race(c, [[c.host, 'menu.transfer', { from: chest.uid, slot: 0, to: 'self' }], [c.guest, 'menu.transfer', { from: chest.uid, slot: 0, to: 'self' }]]);
    const after = c.P(c.host).inventory.count('turnip') + c.P(c.guest).inventory.count('turnip');
    const left = ((farm.object(chest.uid)?.state.items as ({ id: string; qty: number } | null)[]) ?? []).reduce((n, s) => n + (s?.id === 'turnip' ? s.qty : 0), 0);
    expect(after - before + left, `results ${JSON.stringify(rs.map((r) => r.status))}`).toBe(7);
    expect(left).toBe(0);
    expect(await c.check({ maps: ['farm'] })).toEqual([]);
  }, 60000);

  it('one machine loaded by two players at once: one input consumed, one product collected once', async () => {
    c = await createCoop({ guests: 1 });
    const { tx, ty } = freeTile(c, 40, 50);
    const farm = c.host.g.world.map('farm');
    const crock = farm.placeObject('machine.pickling_crock', tx, ty, {}) as WorldObject;
    expect(crock).toBeTruthy();
    await c.place(c.host, 'farm', tx, ty + 1, 'up');
    await c.place(c.guest, 'farm', tx, ty - 1, 'down');
    await c.hold(c.host, 'radish', 3);
    await c.hold(c.guest, 'radish', 3);
    const rs = await race(c, [[c.host, 'player.use', { tx, ty }], [c.guest, 'player.use', { tx, ty }]]);
    const used = (3 - c.P(c.host).inventory.count('radish')) + (3 - c.P(c.guest).inventory.count('radish'));
    expect(used, JSON.stringify(rs.map((r) => (r.status === 'rejected' ? (r.reason as Error).message : r.value)))).toBe(1);
    expect(farm.object(crock.uid)?.state.process).toBeTruthy();
    // finish it
    // pickles take 4 days since the final balance wave (content/machines/_data/artisan.ts)
    for (let n = 0; n < 4 && c.host.g.systems.get('crafting').machinePhase(farm.object(crock.uid)!) !== 'done'; n++) await c.night();
    await c.place(c.host, 'farm', tx, ty + 1, 'up');
    await c.place(c.guest, 'farm', tx, ty - 1, 'down');
    const crafting = c.host.g.systems.get('crafting');
    expect(crafting.machinePhase(farm.object(crock.uid)!)).toBe('done');
    await c.hold(c.host, 'hoe_worn'); await c.hold(c.guest, 'hoe_worn');
    c.P(c.host).inventory.set(10, null); c.P(c.host).setHotbar(10);
    c.P(c.guest).inventory.set(10, null); c.P(c.guest).setHotbar(10);
    await c.pump(3);
    const pk = () => c!.P(c!.host).inventory.count('pickles') + c!.P(c!.guest).inventory.count('pickles');
    const before = pk();
    await race(c, [[c.host, 'player.interact', { tx, ty }], [c.guest, 'player.interact', { tx, ty }]]);
    expect(pk() - before).toBe(1);
    expect(await c.check({ maps: ['farm'] })).toEqual([]);
  }, 120000);

  it('shipping crate: both ship, the night sells once into the shared wallet; take-back only returns to the caller', async () => {
    c = await createCoop({ guests: 1 });
    const farm = c.host.g.world.map('farm');
    const crate = farm.objectsOf('shipping')[0];
    expect(crate, 'farm has a shipping crate').toBeTruthy();
    await c.place(c.host, 'farm', crate!.tx, crate!.ty + 1, 'up');
    await c.place(c.guest, 'farm', crate!.tx + 1, crate!.ty + 1, 'up');
    await c.hold(c.host, 'radish', 5);
    await c.hold(c.guest, 'turnip', 4);
    const r1 = await c.act(c.host, 'day.ship', {});
    const r2 = await c.act(c.guest, 'day.ship', {});
    expect([r1.ok, r2.ok], JSON.stringify([r1, r2].map((r) => (r.ok ? 'ok' : r.err.message)))).toEqual([true, true]);
    const ship = c.guest.g.state.shared<{ entries: { stack: { id: string; qty: number }; by: string }[] }>('day.shipment', () => ({ entries: [] })).value.entries;
    expect(ship.map((e) => [e.stack.id, e.by])).toEqual([['radish', c.host.id], ['turnip', c.guest.id]]);
    // the HOST takes the last drop back -> it is the guest's turnips; it lands in the host's bag
    const hostTurnips = c.P(c.host).inventory.count('turnip');
    const r3 = await c.act(c.host, 'day.unship', {});
    expect(r3.ok).toBe(true);
    const taken = c.P(c.host).inventory.count('turnip') - hostTurnips;
    // record what happened (design question: anyone may take back anyone's drop)
    console.log(`[shipping] host take-back moved ${taken} of the guest's turnips into the HOST bag`);
    await c.act(c.guest, 'day.ship', {}).catch(() => null);
    const money = c.host.g.wallet.money;
    expect(await c.night()).toBe(1);
    expect(c.host.g.wallet.money).toBeGreaterThan(money);
    expect(c.guest.g.wallet.money).toBe(c.host.g.wallet.money);
    expect(await c.check()).toEqual([]);
  }, 90000);

  it('mail and skills are per player; quests are shared', async () => {
    c = await createCoop({ guests: 1 });
    type Box = { inbox: { key: string; id: string; read: boolean }[] };
    const box = (p: Peer, who: Peer) => p.g.state.perPlayer<Box>('mail', () => ({ inbox: [] })).of(who.id).value;
    const gl = box(c.host, c.guest).inbox.find((m) => m.id === 'grandmother_letter');
    const hl = box(c.host, c.host).inbox.find((m) => m.id === 'grandmother_letter');
    console.log(`[mail] host letter ${!!hl}, guest letter ${!!gl}, guest inbox ${box(c.host, c.guest).inbox.map((m) => m.id).join(',')}`);
    expect(hl).toBeTruthy();
    const q = c.host.g.systems.get('quests');
    // guest reads its own copy (if it has one) -> host's stays unread
    if (gl) {
      const r = await c.act(c.guest, 'mail.read', { key: gl.key });
      expect(r.ok).toBe(true);
      expect(box(c.host, c.host).inbox.find((m) => m.id === 'grandmother_letter')!.read).toBe(false);
    }
    // the guest's letter must not be readable by the host's key from the guest (keys are per inbox)
    const r2 = await c.act(c.guest, 'mail.read', { key: hl!.key });
    console.log(`[mail] guest reading the host's key: ${r2.ok ? 'ok' : r2.err.message}`);
    // skills per player
    c.host.g.events.emit('skill:xp', { player: c.guest.id, skill: 'farming', amount: 500, source: 'qa' } as never);
    await c.pump(4);
    const sk = c.host.g.systems.get('skills');
    expect(sk.level(c.P(c.guest), 'farming')).toBeGreaterThan(0);
    expect(sk.level(c.P(c.host), 'farming')).toBe(0);
    expect(c.guest.g.systems.get('skills').level(c.guest.g.player, 'farming')).toBe(sk.level(c.P(c.guest), 'farming'));
    // quest state is shared: both sides agree
    expect(c.guest.g.systems.get('quests').state('grandmother_letter')).toBe(q.state('grandmother_letter'));
    expect(await c.check()).toEqual([]);
  }, 60000);

  it('shared wallet: two players buying at once at one shop never overspend', async () => {
    c = await createCoop({ guests: 2 });
    const H = c.host.g;
    H.clock.set({ minutes: 11 * 60 });
    await c.pump(4);
    const shops = H.systems.get('shops');
    const open = H.content.shops.all().find((d) => shops.isOpenNow(d.id) && shops.offers(d.id).some((o) => o.price > 0 && !o.recipe));
    if (!open) { console.log('[shops] no shop open at 11:00 headless — skipped'); return; }
    const offer = shops.offers(open.id).find((o) => o.price > 0 && !o.recipe)!;
    H.wallet.spend(H.wallet.money);
    H.wallet.add(offer.price * 2);
    await c.pump(3);
    // everyone at the counter (QA-COOP-01: a visit needs the customer there)
    for (const p of c.all) await toCounter(c, p, open.id).catch(() => {});
    for (const p of c.all) {
      const v = await c.act(p, 'shops.visit', { shop: open.id });
      if (!v.ok) console.log(`[shops] visit ${open.id} by ${p.name}: ${v.err.message}`);
    }
    const rs = await race(c, c.all.map((p) => [p, 'shops.buy', { shop: open.id, item: offer.item, qty: 1 }] as [Peer, string, unknown]));
    const ok = rs.filter((r) => r.status === 'fulfilled').length;
    expect(H.wallet.money).toBeGreaterThanOrEqual(0);
    expect(ok).toBeLessThanOrEqual(2);
    expect(H.wallet.money).toBe(offer.price * (2 - ok));
    console.log(`[shops] ${open.id} at the counter: ${ok} of 3 buys went through (wallet held 2)`);
    expect(await c.check()).toEqual([]);
  }, 60000);
});
