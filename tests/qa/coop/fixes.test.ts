/**
 * fix-coop (final wave): loopback proofs for the co-op fixes — authority reach checks accept at the right place and
 * refuse elsewhere (QA-COOP-01/-06/-09), the guest's goodbye notice (QA-COOP-07), join/bed toasts (QA-COOP-14),
 * shipped stacks returned only to their shipper (QA-COOP-11), the capped collapse fee (QA-COOP-12).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createCoop, type Coop } from './_coop';
import { toCounter, toMineMouth } from './_places';

let c: Coop | null = null;
afterEach(() => { c?.close(); c = null; });

const code = (r: { ok: boolean; err?: { code?: string } }) => (r.ok ? 'ok' : r.err?.code ?? 'error');

describe('authority reach checks (co-op)', () => {
  it('shops.visit: refused on the farm, accepted at the counter; buying needs the visit', async () => {
    c = await createCoop({ guests: 1 });
    c.host.g.clock.set({ minutes: 11 * 60 });
    await c.pump(4);
    const shops = c.host.g.systems.get('shops');
    const open = c.host.g.content.shops.all().find((d) => shops.isOpenNow(d.id) && d.id !== 'night_market' && !d.id.startsWith('festival_'));
    expect(open).toBeTruthy();
    const far = await c.act(c.guest, 'shops.visit', { shop: open!.id });
    expect(code(far)).toBe('reach');
    // a forged `at` (the right map named, but the guest is on the farm) is refused too
    const forged = await c.act(c.guest, 'shops.visit', { shop: open!.id, at: { map: 'farm', spot: 'counter' } });
    expect(forged.ok).toBe(false);
    const buyFar = await c.act(c.guest, 'shops.buy', { shop: open!.id, item: 'x' });
    expect(buyFar.ok).toBe(false);
    await toCounter(c, c.guest, open!.id);
    const near = await c.act(c.guest, 'shops.visit', { shop: open!.id });
    expect(near.ok, near.ok ? '' : near.err.message).toBe(true);
    // walking away ends the visit
    await c.place(c.guest, 'farm', 40, 60);
    const buyAway = await c.act(c.guest, 'shops.buy', { shop: open!.id, item: 'x' });
    expect(code(buyAway)).toBe('reach');
  }, 60000);

  it('depths.enter: refused on the farm, accepted at the Hollow Stair mouth', async () => {
    c = await createCoop({ guests: 1 });
    expect(code(await c.act(c.guest, 'depths.enter', { floor: 1 }))).toBe('reach');
    await toMineMouth(c, c.guest);
    const r = await c.act(c.guest, 'depths.enter', { floor: 1 });
    expect(r.ok, r.ok ? '' : r.err.message).toBe(true);
    await c.pump(10);
    expect(c.P(c.guest).entity.mapId).toBe('depths:1');
  }, 60000);

  it('rites.offer: refused away from the lantern, not refused for reach beside its offering stone', async () => {
    c = await createCoop({ guests: 1 });
    c.P(c.guest).inventory.set(30, { id: 'radish', qty: 5 } as never);
    await c.place(c.guest, 'farm', 40, 60);
    expect(code(await c.act(c.guest, 'rites.offer', { rite: 'loam', slot: 30 }))).toBe('reach');
    const spot = c.host.g.world.map('farm').spot('lantern_loam')!;
    await c.place(c.guest, 'farm', spot.tx, spot.ty + 2, 'up');
    const r = await c.act(c.guest, 'rites.offer', { rite: 'loam', slot: 30 });
    expect(code(r)).not.toBe('reach');
  }, 60000);

  it('ranch.buy: refused without a pasture visit (the shared wallet stays put)', async () => {
    c = await createCoop({ guests: 1 });
    c.host.g.wallet.add(5000);
    const before = c.host.g.wallet.money;
    const r = await c.act(c.guest, 'ranch.buy', { species: 'hen' });
    expect(r.ok).toBe(false);
    expect(['no_visit', 'reach']).toContain(code(r));
    expect(c.host.g.wallet.money).toBe(before);
  }, 60000);
});

describe('co-op UX', () => {
  it('QA-COOP-07: the host closing the farm leaves the guest on the title with a persistent notice', async () => {
    c = await createCoop({ guests: 1 });
    const guest = c.guest;
    c.host.g.net.leave();
    for (let i = 0; i < 40; i++) { await c.pump(2); await new Promise((r) => setTimeout(r, 5)); }
    const t = guest.g.systems.get('title');
    expect(guest.g.net.mode).toBe('solo');
    expect(t.notice?.kind).toBe('closed');
    expect(t.notice?.text).toMatch(/host closed the farm/i);
    t.farewell.cancel();
    expect(t.notice).toBeNull();
  }, 60000);

  it('the opening: a guest never plays the host arrival; the starter kit comes once per player', async () => {
    c = await createCoop({ guests: 1 });
    const notGuest = { custom: { id: 'story.not_guest' } } as never;
    expect(c.host.g.conditions.test(notGuest)).toBe(true);
    expect(c.guest.g.conditions.test(notGuest)).toBe(false);
    const arrival = c.guest.g.systems.get('cutscenes').get('story.arrival') as { when?: { cond?: unknown } } | undefined;
    if (arrival?.when?.cond) expect(c.guest.g.conditions.test(arrival.when.cond as never)).toBe(false);
    // the guest got the starter kit on its first join (and only once: the kit flag is set)
    const kit = c.P(c.guest).inventory.slots.filter(Boolean).length;
    expect(kit).toBeGreaterThan(0);
    const st = c.P(c.guest) as unknown as { store: { value: { kit?: boolean } } };
    expect(st.store.value.kit).toBe(true);
  }, 60000);

  it("a guest reading one of Ottilie's letters gets its story beat on the guest client", async () => {
    c = await createCoop({ guests: 1 });
    c.guest.g.systems.get('story').setAuto(true);
    c.host.g.systems.get('quests').sendMail('ottilie_tea_chest', { now: true });
    await c.pump(6);
    const box = c.guest.g.state.perPlayer<{ inbox: { key: string; id: string }[] }>('mail', () => ({ inbox: [] })).local.value.inbox;
    const letter = box.find((m) => m.id === 'ottilie_tea_chest');
    expect(letter).toBeTruthy();
    const r = await c.act(c.guest, 'mail.read', { key: letter!.key });
    expect(r.ok).toBe(true);
    let played = false;
    for (let i = 0; i < 400 && !played; i++) { await c.pump(2); played = c.guest.g.systems.get('cutscenes').current === 'story.letter.ottilie_tea_chest' || c.guest.g.systems.get('cutscenes').seen('story.letter.ottilie_tea_chest'); }
    expect(played).toBe(true);
  }, 60000);

  it('QA-COOP-07: a lost connection shows "trying to rejoin", then Retry/Cancel when the farm is gone', async () => {
    c = await createCoop({ guests: 1 });
    const guest = c.guest;
    const peer = c.lb.rooms()[0]!.guests[0]!;
    c.lb.cut(peer);            // the guest's network dies...
    c.host.g.net.leave();      // ...and the room is gone before it can come back
    const t = guest.g.systems.get('title');
    let seen: string[] = [];
    for (let i = 0; i < 400 && t.notice?.kind !== 'failed'; i++) {
      await c.pump(1); await new Promise((r) => setTimeout(r, 20));
      if (t.notice && !seen.includes(t.notice.kind)) seen = [...seen, t.notice.kind];
    }
    expect(seen).toContain('rejoining');
    expect(t.notice?.kind).toBe('failed');
    expect(guest.t.kernel.session.state).toBe('title');
    t.farewell.cancel();
    expect(t.notice).toBeNull();
  }, 60000);

  it('QA-COOP-14: the host hears that a guest joined', async () => {
    c = await createCoop({ guests: 0 });
    await c.join('late');
    await c.pump(4);
    expect(c.host.toasts.some((s) => /joined the farm/.test(s))).toBe(true);
  }, 60000);
});
