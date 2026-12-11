/**
 * QA year (owner: qa-year): targeted edge cases around days passing, on the real farm with the real content.
 * Each describe block gets a fresh headless game (createIntegrationGame). Findings that are bugs in code this agent may
 * not fix are written as `it.fails` (the test passes while the bug is there and flips red when it is fixed).
 *
 *   npx vitest run tests/qa/year/edges.test.ts
 */
import { describe, expect, it } from 'vitest';
import { TILE } from '@/core/types';
import { createIntegrationGame, type Harness } from '../../integration/_harness';
import { census, diffCensus } from './_census';
import { FarmBot } from './_bot';

type H = Harness;
const F = (h: H) => h.g.systems.get('farming');
const at = (h: H, hhmm: number) => h.g.clock.set({ minutes: Math.floor(hhmm / 100) * 60 + (hhmm % 100) });

/** Select a stack without creating items (the harness hold() overwrites slot 11 with a fresh stack). */
function hold(h: H, id: string): void {
  const inv = h.me.inventory;
  let slot = -1;
  for (let i = 0; i < inv.size; i++) if (inv.get(i)?.id === id) { slot = i; if (i < 12) break; }
  if (slot < 0) throw new Error(`no ${id} in the bag`);
  if (slot >= 12) { let to = 11; for (let i = 11; i >= 0; i--) if (!inv.get(i)) { to = i; break; } inv.move(slot, to); slot = to; }
  h.me.setHotbar(slot);
}
async function useAt(h: H, tx: number, ty: number, charge = 0): Promise<unknown> { h.stand(tx, ty + 1, 'up'); return h.use(tx, ty, charge).catch((e) => e); }
async function interactAt(h: H, tx: number, ty: number): Promise<unknown> { h.stand(tx, ty + 1, 'up'); return h.interact(tx, ty).catch((e) => e); }
async function sleep(h: H): Promise<void> {
  const day = h.g.clock.dayIndex;
  h.travel('int.farmhouse', 'bed');
  const bed = h.map('int.farmhouse').objectsOf('bed')[0]!;
  await h.call('player.sleep', { bed: bed.uid });
  for (let i = 0; i < 80 && h.g.clock.dayIndex === day; i++) { h.minutes(1); await h.t.flush(); }
  h.secs(0.2);
}
/** A clear tillable block on the lower field. */
function block(h: H, cx: number, cy: number, w: number, hh: number): { x: number; y: number } {
  const farm = h.map('farm');
  const ok = (x: number, y: number) => !!farm.terrainDef?.(x, y)?.tillable && !farm.objectAt(x, y) && farm.isFree(x, y)
    && !farm.zonesAt(x, y).some((z) => z.id.startsWith('terrace') || z.id === 'pond');
  for (let r = 0; r < 25; r++) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    let good = true;
    for (let j = 0; j < hh && good; j++) for (let i = 0; i < w && good; i++) if (!ok(x + i, y + j)) good = false;
    if (good) return { x, y };
  }
  throw new Error('no block');
}
async function till(h: H, x: number, y: number): Promise<void> { hold(h, 'hoe_worn'); await useAt(h, x, y); }
async function plant(h: H, seed: string, x: number, y: number): Promise<void> { if (!h.count(seed)) h.me.give(seed, 5); hold(h, seed); await useAt(h, x, y); }
const setDate = (h: H, season: 'spring' | 'summer' | 'autumn' | 'winter', day: number) => h.g.clock.set({ season, day });

// ===================================================================================================== season edges
describe('season edges', () => {
  it('a seed planted on the 28th is accepted and withers that same night (no warning)', async () => {
    const h = await createIntegrationGame({ seed: 3 });
    h.travel('farm', 'start');
    setDate(h, 'spring', 28);
    const b = block(h, 40, 60, 2, 1);
    await till(h, b.x, b.y);
    const planted = h.t.record('crop:planted');
    await plant(h, 'radish_seeds', b.x, b.y);
    // finding (polish): nothing tells the player the seed cannot make it - it is accepted and dies overnight
    expect(planted.length).toBe(1);
    await sleep(h);
    expect(h.g.clock.season).toBe('summer');
    expect(F(h).cropAt('farm', b.x, b.y)?.dead).toBe(true);
  }, 60_000);

  it('a crop ripe on the 28th and not picked withers at the season change; multi-season crops carry on', async () => {
    const h = await createIntegrationGame({ seed: 4 });
    h.travel('farm', 'start');
    setDate(h, 'spring', 27);
    const b = block(h, 44, 64, 3, 1);
    for (let i = 0; i < 3; i++) await till(h, b.x + i, b.y);
    await plant(h, 'radish_seeds', b.x, b.y);
    await plant(h, 'buckwheat_seeds', b.x + 1, b.y); // spring/summer
    h.g.systems.get('farming').growAll('farm', 60);
    expect(F(h).cropAt('farm', b.x, b.y)?.ripe).toBe(true);
    await sleep(h); // -> spring 28
    expect(F(h).cropAt('farm', b.x, b.y)?.ripe).toBe(true);
    await sleep(h); // -> summer 1
    expect(F(h).cropAt('farm', b.x, b.y)?.dead).toBe(true);
    expect(F(h).cropAt('farm', b.x + 1, b.y)?.dead).toBeFalsy();
    expect(F(h).cropAt('farm', b.x + 1, b.y)?.ripe).toBe(true);
  }, 60_000);

  it('bushes go dormant out of season and wake in season; winter does not kill them', async () => {
    const h = await createIntegrationGame({ seed: 5 });
    h.travel('farm', 'start');
    setDate(h, 'autumn', 28);
    const b = block(h, 50, 70, 1, 1);
    await till(h, b.x, b.y);
    await plant(h, 'tea_kettlewick_seeds', b.x, b.y);
    h.g.systems.get('farming').growAll('farm', 60);
    await sleep(h); // winter 1
    const c = F(h).cropAt('farm', b.x, b.y)!;
    expect(c.dead).toBeFalsy();
    expect(c.dormant).toBe(true);
    expect(c.ripe).toBe(false);
  }, 60_000);
});

// ===================================================================================================== water
describe('water', () => {
  it('rain waters every tilled tile; the kettle-can spends no water on soil that is already wet', async () => {
    const h = await createIntegrationGame({ seed: 6 });
    h.travel('farm', 'start');
    const b = block(h, 40, 60, 3, 1);
    for (let i = 0; i < 3; i++) await till(h, b.x + i, b.y);
    h.g.clock.setWeather(h.g.clock.weather, 'rain');
    await sleep(h);
    expect(h.g.clock.weather).toBe('rain');
    for (let i = 0; i < 3; i++) expect(F(h).isWatered('farm', b.x + i, b.y)).toBe(true);
    h.travel('farm', 'start');
    const water0 = h.g.state.perPlayer<{ water: number | null }>('farming.player', () => ({ water: null })).of(h.me).value.water;
    const e0 = h.me.energy;
    hold(h, 'watering_can_worn');
    await useAt(h, b.x, b.y);
    const water1 = h.g.state.perPlayer<{ water: number | null }>('farming.player', () => ({ water: null })).of(h.me).value.water;
    // FIXED (farming/tools.ts, qa-year): pouring on soil that is already wet no longer drains the kettle-can
    // (the swing itself still costs its energy, like any tool swing)
    expect((water0 ?? 40) - (water1 ?? 40)).toBe(0);
    expect(e0 - h.me.energy).toBeLessThanOrEqual(2);
  }, 60_000);

  it('a flume line cut in the middle stops watering downstream next morning and flows again when rejoined', async () => {
    const bot = await FarmBot.create({ seed: 7 });
    const h = bot.h;
    const farm = h.map('farm');
    bot.planFlumeField();
    const row = bot.flumeLine[0]!.y, wx = bot.flumeLine[0]!.x - 1;
    expect(row).toBeGreaterThan(0);
    h.travel('farm', 'start');
    for (let i = 1; i <= 8; i++) { const o = farm.objectAt(wx + i, row); if (o) farm.removeObject(o); const o2 = farm.objectAt(wx + i, row + 1); if (o2) farm.removeObject(o2); }
    h.me.give('bamboo_flume', 8);
    for (let i = 1; i <= 8; i++) { hold(h, 'bamboo_flume'); await useAt(h, wx + i, row); }
    for (let i = 3; i <= 8; i++) { const o = farm.objectAt(wx + i, row + 1); if (o) farm.removeObject(o); await till(h, wx + i, row + 1); }
    F(h).recompute('farm'); h.secs(0.2);
    expect(F(h).isFlowing('farm', wx + 8, row)).toBe(true);
    // cut segment 4 (pick it up by hand like a player: tools do not lift flumes)
    const seg = farm.objectAt(wx + 4, row)!;
    h.me.inventory.set(10, null); h.me.setHotbar(10);
    await interactAt(h, wx + 4, row);
    expect(farm.object(seg.uid)).toBeUndefined();
    h.secs(0.3);
    expect(F(h).isFlowing('farm', wx + 3, row)).toBe(true);
    expect(F(h).isFlowing('farm', wx + 8, row)).toBe(false);
    h.g.clock.setWeather(h.g.clock.weather, 'clear');
    await sleep(h);
    expect(F(h).isWatered('farm', wx + 3, row + 1)).toBe(true);
    expect(F(h).isWatered('farm', wx + 7, row + 1)).toBe(false);
    // rejoin: the picked-up segment is back in the bag (no loss) and re-placing it restores the flow
    expect(h.count('bamboo_flume')).toBeGreaterThanOrEqual(1);
    h.travel('farm', 'start');
    hold(h, 'bamboo_flume'); await useAt(h, wx + 4, row);
    h.secs(0.3);
    expect(F(h).isFlowing('farm', wx + 8, row)).toBe(true);
    expect(F(h).isWatered('farm', wx + 7, row + 1)).toBe(true); // flowing segments water at once
  }, 60_000);
  it('a paddy fed by a flume stays flooded; cut the flume and it dries (rice stops), rain floods it again', async () => {
    const bot = await FarmBot.create({ seed: 24 });
    const h = bot.h;
    const farm = h.map('farm');
    bot.planFlumeField();
    const row = bot.flumeLine[0]!.y, x0 = bot.flumeLine[0]!.x;
    h.travel('farm', 'start');
    setDate(h, 'spring', 3);
    for (let i = 0; i < 4; i++) { const o = farm.objectAt(x0 + i, row); if (o) farm.removeObject(o); const o2 = farm.objectAt(x0 + i, row + 1); if (o2) farm.removeObject(o2); }
    h.me.give('bamboo_flume', 4);
    for (let i = 0; i < 4; i++) { hold(h, 'bamboo_flume'); await useAt(h, x0 + i, row); }
    F(h).recompute('farm'); h.secs(0.2);
    expect(F(h).isFlowing('farm', x0 + 3, row)).toBe(true);
    // a paddy under the last segment: till, then a CHARGED copper-hoe swing
    const px = x0 + 3, py = row + 1;
    await till(h, px, py);
    h.me.give('hoe_copper', 1); hold(h, 'hoe_copper');
    await useAt(h, px, py, 1);
    expect(farm.terrainAt(px, py)).toBe('paddy');
    expect(F(h).isFlooded('farm', px, py)).toBe(true);
    await plant(h, 'rice_seeds', px, py);
    expect(F(h).cropAt('farm', px, py)?.crop).toBe('rice');
    h.g.clock.setWeather('clear', 'clear');
    await sleep(h);
    const d1 = Number(farm.objectAt(px, py)!.state.days);
    expect(d1).toBe(1);
    // cut the feeding segment (by hand) -> the paddy is no longer fed
    h.travel('farm', 'start');
    h.me.inventory.set(10, null); h.me.setHotbar(10);
    await interactAt(h, px, row);
    h.secs(0.3);
    expect(F(h).isFlooded('farm', px, py)).toBe(false);
    h.g.clock.setWeather(h.g.clock.weather, 'clear');
    await sleep(h);
    expect(Number(farm.objectAt(px, py)!.state.days)).toBe(d1); // dry paddy: no growth
    h.g.clock.setWeather(h.g.clock.weather, 'rain');
    await sleep(h); // the rain day
    await sleep(h); // grows on the rain night
    expect(Number(farm.objectAt(px, py)!.state.days)).toBe(d1 + 1);
  }, 90_000);
});

// ===================================================================================================== bag, crate, chest, shop
describe('items never vanish', () => {
  it('harvesting with a full bag drops the produce on the ground (it does not vanish)', async () => {
    const h = await createIntegrationGame({ seed: 8 });
    h.travel('farm', 'start');
    const b = block(h, 40, 60, 1, 1);
    await till(h, b.x, b.y);
    await plant(h, 'radish_seeds', b.x, b.y);
    F(h).growAll('farm', 10);
    for (let i = 0; i < h.me.inventory.size; i++) if (!h.me.inventory.get(i)) h.me.inventory.set(i, { id: 'stone', qty: 999 });
    const c0 = census(h.g);
    h.me.setHotbar(0);
    // empty hand impossible (bag full): interact with whatever is held
    await interactAt(h, b.x, b.y);
    const d = diffCensus(c0, census(h.g));
    expect(d.radish ?? 0).toBeGreaterThan(0);
    const drops = h.map('farm').entities.filter((e) => e.kind === 'drop' && e.data.item === 'radish');
    expect(drops.length).toBeGreaterThan(0);
  }, 60_000);

  // BUG (engine/players, owner glue3): drops are spawned `persistent: false`, so produce that fell on the ground with a
  // full bag is gone after save -> Continue (and after quit-to-title). Fix: persistent drops (or pickup-on-load).
  it('items on the ground survive a save and reload', async () => {
    const h = await createIntegrationGame({ seed: 9 });
    h.travel('farm', 'start');
    const players = (h.g as unknown as { players: { service?: { spawnDrop(m: string, x: number, y: number, s: { id: string; qty: number }): unknown } } }).players;
    const svc = players.service ?? (h.g.players as unknown as { spawnDrop?: (m: string, x: number, y: number, s: { id: string; qty: number }) => unknown });
    const s = h.map('farm').spot('start')!;
    // a drop far from the player (no magnet)
    for (let i = 0; i < h.me.inventory.size; i++) if (!h.me.inventory.get(i)) h.me.inventory.set(i, { id: 'stone', qty: 999 });
    h.me.give('radish', 3); // bag full -> lands on the ground
    expect(h.map('farm').entities.some((e) => e.kind === 'drop' && e.data.item === 'radish')).toBe(true);
    void svc; void s;
    await h.t.saveAndReload();
    h.travel('farm', 'start');
    h.secs(0.2);
    expect(h.map('farm').entities.some((e) => e.kind === 'drop' && e.data.item === 'radish')).toBe(true);
  }, 60_000);

  it('a crate with 200 stacks sells for exactly the sum of its values, once', async () => {
    const h = await createIntegrationGame({ seed: 10 });
    h.travel('farm', 'start');
    const day = h.g.systems.get('day');
    const ids = h.g.content.items.all().filter((d) => day.canShip({ id: d.id, qty: 1 }) && (d.price ?? 0) > 0 && d.category !== 'tool').slice(0, 200).map((d) => d.id);
    expect(ids.length).toBe(200);
    let expected = 0;
    for (const [i, id] of ids.entries()) { const st = { id, qty: 1 + (i % 5), ...(i % 3 ? { quality: (i % 4) as 0 | 1 | 2 | 3 } : {}) }; expected += day.valueOf(st); day.ship(st, h.me); }
    expect(day.shipment().length).toBe(200);
    const m0 = h.g.wallet.money;
    const shipped = h.t.record('item:shipped');
    const t0 = performance.now();
    await sleep(h);
    const ms = performance.now() - t0;
    expect(h.g.wallet.money - m0).toBe(expected);
    expect(shipped.length).toBe(200);
    expect(day.shipment().length).toBe(0);
    // reload: no second sale
    await h.t.saveAndReload();
    expect(h.g.wallet.money - m0).toBe(expected);
    console.log(`[qa-year] 200-stack crate night: ${Math.round(ms)} ms, value ${expected}`);
  }, 60_000);

  it('moving a stack into a full chest refuses or leaves the remainder in the bag (no loss)', async () => {
    const h = await createIntegrationGame({ seed: 11 });
    h.travel('farm', 'start');
    const s = h.map('farm').spot('start')!;
    h.me.give('chest', 1);
    hold(h, 'chest');
    await useAt(h, s.tx + 3, s.ty + 2);
    const chest = h.map('farm').objectAt(s.tx + 3, s.ty + 2)!;
    expect(chest.type).toBe('furn.chest');
    const slots = Number(h.g.world.objectDef(chest.type).props?.slots ?? 36);
    h.map('farm').patchObject(chest, { items: Array.from({ length: slots }, () => ({ id: 'stone', qty: 999 })) });
    h.me.give('radish', 7);
    const c0 = census(h.g);
    const slot = [...Array(36).keys()].find((i) => h.me.inventory.get(i)?.id === 'radish')!;
    h.stand(chest.tx, chest.ty + 1, 'up');
    await h.call('menu.transfer', { from: 'self', slot, to: chest.uid }).catch(() => {});
    await h.call('menu.transfer', { from: chest.uid, slot: 0, to: 'self' }).catch(() => {});
    expect(diffCensus(c0, census(h.g))).toEqual({});
  }, 60_000);

  it('shipping then taking back, and lifting a working machine, never create or lose items', async () => {
    const h = await createIntegrationGame({ seed: 25 });
    h.travel('farm', 'start');
    const day = h.g.systems.get('day');
    h.me.give('cabbage', 5); h.me.give('withering_rack', 1); h.me.give('tea_leaf', 6);
    const crate = h.map('farm').objectsOf('yard.shipping_crate')[0]!;
    const c0 = census(h.g);
    h.stand(crate.tx, crate.ty + 2, 'up');
    hold(h, 'cabbage');
    await h.call('day.ship', {});
    expect(day.shipment().length).toBe(1);
    expect(diffCensus(c0, census(h.g))).toEqual({});
    await h.call('day.unship', {});
    expect(day.shipment().length).toBe(0);
    expect(diffCensus(c0, census(h.g))).toEqual({});
    // a working withering rack lifted with the axe gives the leaves back
    const s = h.map('farm').spot('start')!;
    hold(h, 'withering_rack'); await useAt(h, s.tx - 4, s.ty + 3);
    const rack = h.map('farm').objectAt(s.tx - 4, s.ty + 3)!;
    expect(rack.type).toBe('machine.withering_rack');
    hold(h, 'tea_leaf'); await useAt(h, rack.tx, rack.ty);
    expect((h.map('farm').object(rack.uid)!.state as { process?: string }).process).toBeDefined();
    const c1 = census(h.g);
    hold(h, 'axe_worn');
    for (let i = 0; i < 4 && h.map('farm').object(rack.uid); i++) await useAt(h, rack.tx, rack.ty);
    expect(h.map('farm').object(rack.uid)).toBeUndefined();
    h.secs(1);
    // the rack itself comes back as an item (placed objects are not in the census); its 3 leaves come back too
    expect(diffCensus(c1, census(h.g))).toEqual({ withering_rack: 1 });
  }, 60_000);

  it('the shops refuse to buy tools; buying with exact money works and never goes negative', async () => {
    const h = await createIntegrationGame({ seed: 12 });
    at(h, 1030); h.minutes(30);
    h.travel('int.pantry', 'entry'); h.secs(0.2);
    await h.call('shops.visit', { shop: 'pantry' });
    const hoe = [...Array(36).keys()].find((i) => h.me.inventory.get(i)?.id === 'hoe_worn')!;
    const sold = await h.call('shops.sell', { shop: 'pantry', slot: hoe, qty: 1 }).then(() => 'sold', (e) => String(e?.message ?? e));
    expect(sold).not.toBe('sold');
    expect(h.count('hoe_worn')).toBe(1);
    const offer = h.g.systems.get('shops').offers('pantry').find((o) => o.item === 'radish_seeds')!;
    h.g.wallet.spend(h.g.wallet.money - offer.price, 'test');
    expect(h.g.wallet.money).toBe(offer.price);
    await h.call('shops.buy', { shop: 'pantry', item: 'radish_seeds', qty: 1 });
    expect(h.g.wallet.money).toBe(0);
    const r = await h.call('shops.buy', { shop: 'pantry', item: 'radish_seeds', qty: 1 }).then(() => 'bought', (e) => String(e?.message ?? e));
    expect(r).not.toBe('bought');
    expect(h.g.wallet.money).toBe(0);
  }, 60_000);
});

// ===================================================================================================== the clock edges
describe('the night edges', () => {
  it('a machine finishing at midnight is ready after the rollover past 00:00 and collects once', async () => {
    const h = await createIntegrationGame({ seed: 13 });
    h.travel('farm', 'start');
    const s = h.map('farm').spot('start')!;
    h.me.give('rolling_table', 1);
    hold(h, 'rolling_table');
    await useAt(h, s.tx - 4, s.ty + 3);
    const table = h.map('farm').objectAt(s.tx - 4, s.ty + 3)!;
    expect(table.type).toBe('machine.rolling_table');
    at(h, 2200);
    h.me.give('withered_leaf', 1);
    hold(h, 'withered_leaf');
    await useAt(h, table.tx, table.ty);
    const st = h.map('farm').object(table.uid)!.state as { doneAt: number; ready?: boolean };
    expect(st.doneAt).toBe(h.g.clock.dayIndex * 1440 + 22 * 60 + 120);
    for (let i = 0; i < 40 && h.g.clock.minutes < 24 * 60 + 20; i++) h.minutes(5, 20);
    expect(h.g.clock.minutes).toBeGreaterThanOrEqual(24 * 60);
    expect((h.map('farm').object(table.uid)!.state as { ready?: boolean }).ready).toBe(true);
    const crafted = h.t.record('item:crafted');
    h.travel('farm', 'start');
    const c0 = h.count('rolled_leaf');
    await interactAt(h, table.tx, table.ty);
    await interactAt(h, table.tx, table.ty);
    expect(h.count('rolled_leaf') - c0).toBe(1);
    expect(crafted.length).toBe(1);
  }, 60_000);

  it('going to bed at 01:50 runs one night, no collapse charge', async () => {
    const h = await createIntegrationGame({ seed: 14 });
    h.g.clock.set({ minutes: 25 * 60 + 50 });
    expect(h.g.clock.minutes).toBe(1550);
    const day = h.g.clock.dayIndex;
    const money = h.t.record('money:change');
    const starts = h.t.record('day:start');
    await sleep(h);
    expect(h.g.clock.dayIndex).toBe(day + 1);
    expect(starts.length).toBe(1);
    expect(money.filter((e) => e.reason === 'collapse')).toEqual([]);
  }, 60_000);

  it('collapsing at 02:00 with a stack in hand keeps every item, charges once', async () => {
    const h = await createIntegrationGame({ seed: 15 });
    h.travel('farm', 'start');
    h.g.wallet.add(1000, 'test');
    h.me.give('cabbage', 9);
    hold(h, 'cabbage');
    const c0 = census(h.g);
    h.g.clock.set({ minutes: 25 * 60 + 30 });
    const day = h.g.clock.dayIndex;
    const money = h.t.record('money:change');
    for (let i = 0; i < 40 && h.g.clock.dayIndex === day; i++) { h.minutes(5, 20); await h.t.flush(); }
    expect(h.g.clock.dayIndex).toBe(day + 1);
    expect(diffCensus(c0, census(h.g))).toEqual({});
    expect(money.filter((e) => e.reason === 'collapse').length).toBe(1);
  }, 60_000);

  it('a tool at the forge over a season change comes back upgraded', async () => {
    const h = await createIntegrationGame({ seed: 16 });
    setDate(h, 'spring', 27); // a Saturday (forge closed Fridays): ready summer 1
    at(h, 1000); h.minutes(40);
    h.travel('int.smithy', 'entry');
    h.me.give('copper_bar', 5); h.g.wallet.add(600, 'test');
    await h.call('shops.visit', { shop: 'forge' });
    const slot = [...Array(36).keys()].find((i) => h.me.inventory.get(i)?.id === 'axe_worn')!;
    const job = await h.call<{ ready: number }>('shops.upgrade', { shop: 'forge', slot });
    expect(job.ready).toBe(h.g.clock.dayIndex + 2);
    await sleep(h); await sleep(h); await sleep(h); // spring 29? no: summer 1
    expect(h.g.clock.season).toBe('summer');
    at(h, 1000); h.minutes(40);
    h.travel('int.smithy', 'entry');
    if (!h.g.systems.get('shops').isOpenNow('forge')) { await sleep(h); at(h, 1000); h.minutes(40); h.travel('int.smithy', 'entry'); }
    await h.call('shops.visit', { shop: 'forge' });
    const r = await h.call<{ item: string }>('shops.collect', { shop: 'forge' });
    expect(r.item).toBe('axe_copper');
  }, 90_000);

  it('a building ordered before a festival day still finishes on schedule', async () => {
    const h = await createIntegrationGame({ seed: 17 });
    h.need('building');
    setDate(h, 'spring', 11);
    h.g.wallet.add(5000, 'test');
    h.me.give('wood', 300); h.me.give('stone', 100);
    const plot = h.map('farm').zone!('plot.east_yard')!;
    let ok = false;
    for (let y = plot.area.y; y < plot.area.y + plot.area.h && !ok; y++) for (let x = plot.area.x; x < plot.area.x + plot.area.w && !ok; x++) {
      ok = await h.call('building.order', { key: 'coop', map: 'farm', tx: x, ty: y }).then(() => true, () => false);
    }
    expect(ok).toBe(true);
    const built = h.t.record('building:built');
    for (let d = 0; d < 4; d++) await sleep(h); // 12, 13 (First Flush festival), 14, 15
    expect(built.length).toBe(1);
    expect(h.g.clock.day).toBe(15);
  }, 90_000);
});

// ===================================================================================================== saves
describe('saves', () => {
  it('a save made mid-night (summary gate open) reloads without a second sale', async () => {
    const h = await createIntegrationGame({ seed: 18 });
    h.travel('farm', 'start');
    const day = h.g.systems.get('day');
    day.ship({ id: 'cabbage', qty: 4 }, h.me);
    const worth = day.valueOf({ id: 'cabbage', qty: 4 });
    const m0 = h.g.wallet.money;
    // hold the summary gate: no auto-dismiss until we save
    let saved = false;
    h.g.events.on('day:summary', async () => { await h.t.kernel.save.save(h.t.kernel.save.currentSlot!); saved = true; }, { priority: 1000 });
    await sleep(h);
    expect(saved).toBe(true);
    expect(h.g.wallet.money - m0).toBe(worth);
    await h.t.kernel.save.load(h.t.kernel.save.currentSlot!);
    await h.t.flush();
    // the save was taken after the sale but before the date advanced: reload, sleep again -> no double sale
    const money1 = h.g.wallet.money;
    h.secs(1);
    expect(h.g.wallet.money).toBe(money1);
    expect(money1 - m0).toBe(worth);
  }, 60_000);

  it('an old-version (v1) save loads through the migration', async () => {
    const h = await createIntegrationGame({ seed: 19 });
    h.g.wallet.add(1234, 'test');
    const file = h.t.kernel.save.buildFile('old') as unknown as { version: number; meta: Record<string, unknown>; slices?: unknown };
    const v1 = JSON.parse(JSON.stringify(file)) as typeof file;
    v1.version = 1; delete v1.meta.playtime; delete v1.meta.version; delete v1.slices;
    const meta = await h.t.kernel.save.importSlot(JSON.stringify(v1));
    await h.t.kernel.save.load(meta.slot);
    await h.t.flush();
    expect(h.g.wallet.money).toBe(500 + 1234);
    // slices were dropped by the v1 file: the world rebuilds from the map defs
    h.travel('farm', 'start');
    expect(h.map('farm').objectsOf('yard.shipping_crate').length).toBe(1);
  }, 60_000);

  it('two slots do not bleed into each other', async () => {
    const h = await createIntegrationGame({ seed: 20 });
    const save = h.t.kernel.save;
    h.g.wallet.add(111, 'a'); h.g.flags.set('qa.slot.a', true);
    const slotA = save.currentSlot!;
    await save.save(slotA);
    await save.newGame({ name: 'Bea', farm: 'Other', seed: 21 });
    await h.t.flush();
    const slotB = save.currentSlot!;
    expect(slotB).not.toBe(slotA);
    expect(h.g.flags.has('qa.slot.a')).toBe(false);
    h.g.wallet.add(222, 'b'); h.g.flags.set('qa.slot.b', true);
    await save.save(slotB);
    await save.load(slotA); await h.t.flush();
    expect(h.g.wallet.money).toBe(611);
    expect(h.g.flags.has('qa.slot.b')).toBe(false);
    await save.load(slotB); await h.t.flush();
    expect(h.g.wallet.money).toBe(722);
    expect(h.g.flags.has('qa.slot.a')).toBe(false);
  }, 60_000);

  it('quit to title and Continue ten times: same state, one sale per night, no doubled handlers', async () => {
    const h = await createIntegrationGame({ seed: 22 });
    const session = h.t.kernel.session;
    const slot = h.t.kernel.save.currentSlot!;
    h.g.wallet.add(100, 'x');
    await h.t.kernel.save.save(slot);
    for (let i = 0; i < 10; i++) {
      await session.quitToTitle({ save: true });
      await session.continue(slot);
      await h.t.flush();
    }
    expect(h.g.wallet.money).toBe(600);
    h.travel('farm', 'start');
    const day = h.g.systems.get('day');
    day.ship({ id: 'radish', qty: 2 }, h.me);
    const worth = day.valueOf({ id: 'radish', qty: 2 });
    const shipped = h.t.record('item:shipped');
    const starts = h.t.record('day:start');
    await sleep(h);
    expect(shipped.length).toBe(1);
    expect(starts.length).toBe(1);
    expect(h.g.wallet.money).toBe(600 + worth);
  }, 120_000);

  // BUG? (farming, owner farming/glue3): growth runs on LOADED maps only. After Continue the world restores maps
  // lazily, so a farmer who loads, stays indoors and sleeps gets no night on the farm (no growth, no rain watering).
  it('after Continue, a night slept without stepping outside still grows the farm', async () => {
    const h = await createIntegrationGame({ seed: 23 });
    h.travel('farm', 'start');
    const b = block(h, 40, 60, 1, 1);
    await till(h, b.x, b.y);
    await plant(h, 'radish_seeds', b.x, b.y);
    hold(h, 'watering_can_worn'); await useAt(h, b.x, b.y);
    const d0 = Number(h.map('farm').objectAt(b.x, b.y)!.state.days ?? 0);
    h.travel('int.farmhouse', 'bed');
    await h.t.saveAndReload();
    const loaded = h.g.world.loaded().map((m) => m.id);
    await sleep(h);
    const d1 = Number(h.map('farm').objectAt(b.x, b.y)!.state.days ?? 0);
    expect({ farmLoadedAfterContinue: loaded.includes('farm'), grew: d1 - d0 }).toMatchObject({ grew: 1 });
  }, 60_000);
});

export { TILE };
