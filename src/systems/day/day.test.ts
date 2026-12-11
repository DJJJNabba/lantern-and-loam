import { describe, expect, it } from 'vitest';
import { createTestGame } from '@/kernel/testing';
import type { ItemDef } from '@/core/schema/item';
import cropItems from '@/content/items/farm_crops';
import artisanItems from '@/content/items/farm_artisan';
import daySystem from './index';
import { totalShipment } from './ledger';
import { categoryOfDef, parseSellPerk, stackValue, unitValue } from './value';
import type { NightState, ShipmentState, LedgerState } from './types';

const extra: ItemDef[] = [
  { id: 'test_fish', name: 'Test Fish', description: '', category: 'fish', price: 75, quality: true },
  { id: 'test_ore', name: 'Test Ore', description: '', category: 'ore', price: 5 },
  { id: 'test_junk', name: 'Driftwood', description: '', category: 'misc', price: 0 },
  { id: 'test_hoe', name: 'Hoe', description: '', category: 'tool', price: 50, tool: { kind: 'hoe', tier: 0 } },
];
const ITEMS: ItemDef[] = [...(cropItems as ItemDef[]), ...(artisanItems as ItemDef[]), ...extra];
const find = (id: string) => ITEMS.find((d) => d.id === id);

async function game(players = 1) {
  const t = await createTestGame({ systems: [daySystem], items: ITEMS });
  for (let i = 2; i <= players; i++) t.addPlayer(`p${i}`);
  const store = <T extends object>(id: string) => (t.game.state as unknown as { get(id: string): { value: T } }).get(id)!;
  return {
    t, day: t.game.systems.get('day'),
    shipment: () => store<ShipmentState>('day.shipment').value,
    ledger: () => store<LedgerState>('day.ledger').value,
    night: () => store<NightState>('day.night').value,
  };
}

describe('valuation (docs/design/economy.md)', () => {
  it('base price × quality multiplier [1, 1.25, 1.5, 2]', () => {
    const r = find('radish')!.price; // prices from content (balance tunes them)
    const radish = (quality: 0 | 1 | 2 | 3) => unitValue({ id: 'radish', qty: 1, quality }, find);
    expect([radish(0), radish(1), radish(2), radish(3)]).toEqual([1, 1.25, 1.5, 2].map((m) => Math.floor(r * m)));
    expect(unitValue({ id: 'cabbage', qty: 1, quality: 1 }, find)).toBe(Math.floor(find('cabbage')!.price * 1.25)); // floor
    expect(stackValue({ id: 'radish', qty: 15 }, find)).toBe(15 * r);
  });
  it('flavoured goods: source.price × mult + add (formulas read from content; balance tunes them)', () => {
    const fl = (id: string, of: string) => Math.round(find(of)!.price * find(id)!.flavored!.mult + find(id)!.flavored!.add);
    expect(unitValue({ id: 'pickles', qty: 1, meta: { of: 'radish' } }, find)).toBe(fl('pickles', 'radish'));
    expect(unitValue({ id: 'pickles', qty: 1, quality: 3, meta: { of: 'radish' } }, find)).toBe(fl('pickles', 'radish') * 2);
    const melon = find('cloudmelon');
    if (melon) expect(unitValue({ id: 'fruit_wine', qty: 1, meta: { of: 'cloudmelon' } }, find)).toBe(fl('fruit_wine', 'cloudmelon'));
    // no source: falls back to ItemDef.price
    expect(unitValue({ id: 'pickles', qty: 1 }, find)).toBe(find('pickles')!.price);
  });
  it('price 0, tools and modifiers', () => {
    expect(unitValue({ id: 'test_junk', qty: 1 }, find)).toBe(0);
    expect(unitValue({ id: 'test_hoe', qty: 1 }, find)).toBe(0);
    expect(unitValue({ id: 'test_fish', qty: 1, quality: 2 }, find, [() => 1.1])).toBe(123); // 75 × 1.5 × 1.1 = 123.75
    const perk = parseSellPerk('sell:artisan:25')!;
    expect(perk.mult).toBe(1.25);
    expect(perk.match(find('pickles')!)).toBe(true);
    expect(parseSellPerk('sell:tag:fruit:10')!.match(find('cloudmelon') ?? { ...extra[0], tags: ['fruit'] })).toBe(true);
    expect(parseSellPerk('farming.5a')).toBeNull();
  });
  it('categories', () => {
    expect(categoryOfDef(find('radish'))).toBe('farming');
    expect(categoryOfDef(find('pickles'))).toBe('artisan');
    expect(categoryOfDef(find('test_fish'))).toBe('fishing');
    expect(categoryOfDef(find('test_ore'))).toBe('minerals');
    expect(categoryOfDef(find('test_junk'))).toBe('other');
    const t = totalShipment([{ stack: { id: 'radish', qty: 2 }, by: null }, { stack: { id: 'radish', qty: 3 }, by: 'x' }, { stack: { id: 'test_fish', qty: 1 }, by: null }],
      (e) => stackValue(e.stack, find), (id) => categoryOfDef(find(id)));
    expect(t.total).toBe(275);
    expect(t.lines.map((l) => [l.cat, l.total, l.items.length, l.items[0].qty])).toEqual([['farming', 200, 1, 5], ['fishing', 75, 1, 1]]);
  });
});

describe('shipping + the night', () => {
  it('ships from the bag, can take the last item back, refuses unsellables', async () => {
    const { t, shipment } = await game();
    t.player.give('radish', 10);
    t.player.give('test_junk', 1);
    const slot = t.player.inventory.slots.findIndex((s) => s?.id === 'radish');
    const r = await t.game.net.call<{ value: number }>('day.ship', { slot });
    expect(r.value).toBe(400);
    expect(t.player.inventory.count('radish')).toBe(0);
    expect(shipment().entries).toHaveLength(1);
    await t.game.net.call('day.unship', {});
    expect(t.player.inventory.count('radish')).toBe(10);
    expect(shipment().entries).toHaveLength(0);
    const junk = t.player.inventory.slots.findIndex((s) => s?.id === 'test_junk');
    await expect(t.game.net.call('day.ship', { slot: junk })).rejects.toThrow();
    await expect(t.game.net.call('day.unship', {})).rejects.toThrow();
  });

  it('two players share one crate; the night sells it into the shared wallet with item:shipped per stack', async () => {
    const { t, shipment, ledger, night } = await game(2);
    const shipped = t.record('item:shipped');
    t.player.give('radish', 5);
    t.game.players.get('p2')!.give('test_fish', 2, { quality: 1 });
    await t.game.net.call('day.ship', { slot: t.player.inventory.slots.findIndex((s) => s?.id === 'radish') });
    await t.actAs('p2', 'day.ship', { slot: t.game.players.get('p2')!.inventory.slots.findIndex((s) => s?.id === 'test_fish') });
    expect(shipment().entries.map((e) => e.by)).toEqual([t.game.net.localId, 'p2']);
    const before = t.game.wallet.money;
    const end = t.endDay();
    await t.flush();
    expect(night().phase).toBe('summary');
    expect(night().report?.total).toBe(200 + 186);
    expect(night().report?.lines.map((l) => l.cat)).toEqual(['farming', 'fishing']);
    expect(t.game.wallet.money).toBe(before + 386);
    expect(shipped.map((s) => [s.item, s.qty, s.value])).toEqual([['radish', 5, 200], ['test_fish', 2, 186]]);
    // the local (headless) player auto-dismisses; the morning waits for p2
    await t.flush();
    expect(t.recorded('day:start')).toHaveLength(0);
    await t.actAs('p2', 'day.dismiss', { dayIndex: night().report!.dayIndex });
    await end;
    expect(t.recorded('day:start')).toHaveLength(1);
    expect(night().phase).toBe('day');
    expect(shipment().entries).toHaveLength(0);
    expect(ledger().days.at(-1)?.cats.fishing).toBe(186);
    expect(ledger().lifetime.radish).toEqual({ qty: 5, value: 200 });
    expect(t.errors).toEqual([]);
  });

  it('the summary gate resolves when a player disconnects (and on timeout)', async () => {
    const { t, night } = await game(2);
    const mornings = t.record('day:start');
    const end = t.endDay();
    await t.flush();
    expect(night().phase).toBe('summary');
    t.kernel.hub.removePlayer('p2');
    await end;
    expect(night().phase).toBe('day');
    // timeout path
    t.addPlayer('p3');
    const end2 = t.endDay();
    await t.flush();
    expect(night().phase).toBe('summary');
    t.run(91);
    await end2;
    expect(mornings).toHaveLength(2);
  });

  it('keeps the last 28 nights and lifetime totals', async () => {
    const { t, ledger, day } = await game();
    for (let i = 0; i < 30; i++) {
      day.ship({ id: 'radish', qty: 1 });
      await t.endDay();
    }
    expect(ledger().days).toHaveLength(28);
    expect(ledger().days[0].dayIndex).toBe(2);
    const r = find('radish')!.price;
    expect(ledger().lifetime.radish).toEqual({ qty: 30, value: 30 * r });
    expect(ledger().total).toBe(30 * r);
  });

  it('never sells the same night twice (re-emitted day:end, save + reload)', async () => {
    const { t, shipment, day } = await game();
    day.ship({ id: 'radish', qty: 3 });
    const m0 = t.game.wallet.money;
    await t.endDay();
    expect(t.game.wallet.money).toBe(m0 + 120);
    await t.saveAndReload();
    expect(t.game.wallet.money).toBe(m0 + 120);
    expect(shipment().entries).toHaveLength(0);
    // a crate filled after the sale but with a duplicate day:end for an already-sold night stays put
    day.ship({ id: 'radish', qty: 1 });
    const di = t.game.clock.dayIndex;
    (t.game.state as unknown as { get(id: string): { patch(p: unknown[], v: unknown): void } }).get('day.ledger')!.patch(['lastSold'], di);
    await t.game.events.emitAsync('day:end', { date: t.game.clock.date });
    expect(t.game.wallet.money).toBe(m0 + 120);
    expect(shipment().entries).toHaveLength(1);
  });
});

describe('time helpers', () => {
  it('isNight / minutesUntil / passTime', async () => {
    const { t, day } = await game();
    t.game.clock.set({ minutes: 12 * 60 });
    expect(day.isNight()).toBe(false);
    expect(day.minutesUntil(1830)).toBe(390);
    expect(day.minutesUntil(130)).toBe(13 * 60 + 30);
    await day.passTime(120, 'You nap under the cedar.');
    expect(t.game.clock.minutes).toBe(14 * 60);
    t.game.clock.set({ minutes: 21 * 60 });
    expect(day.isNight()).toBe(true);
  });
});

describe('co-op design calls (fix-coop)', () => {
  it('QA-COOP-11: take back returns your own last stack only; others stay with their shipper', async () => {
    const { t, shipment } = await game(2);
    const me = t.player;
    const other = t.game.players.get('p2')!;
    me.inventory.set(10, { id: 'radish', qty: 3 });
    other.inventory.set(10, { id: 'radish', qty: 5 });
    await t.game.net.call('day.ship', { slot: 10 });
    await t.actAs('p2', 'day.ship', { slot: 10 });
    expect(shipment().entries.map((e) => e.by)).toEqual([me.id, 'p2']);
    // my take back skips p2's newer stack and returns mine
    const r = await t.game.net.call<{ qty: number }>('day.unship', {});
    expect(r.qty).toBe(3);
    expect(me.inventory.count('radish')).toBe(3);
    expect(shipment().entries.map((e) => e.by)).toEqual(['p2']);
    // nothing of mine left: refused, p2's stack untouched
    await expect(t.game.net.call('day.unship', {})).rejects.toThrow(/Only .* can take that back/);
    expect(other.inventory.count('radish')).toBe(0);
    await t.actAs('p2', 'day.unship', {});
    expect(other.inventory.count('radish')).toBe(5);
  });

  it('QA-COOP-12: collapse fees are charged per player but capped per night; never below zero', async () => {
    const { t, night } = await game(4);
    const w = t.game.wallet;
    w.add(10000 - w.money);
    // four collapses the players provider would charge (10 % each, at most 250)
    for (let i = 0; i < 4; i++) w.spend(Math.min(250, Math.floor(w.money * 0.1)), 'collapse');
    expect(night().fee?.total).toBe(250);
    expect(w.money).toBe(10000 - 250);
    // a small purse: 15 % of it at most, and spend() never goes below zero
    const s = await game(3);
    const w2 = s.t.game.wallet;
    w2.add(100 - w2.money);
    for (let i = 0; i < 3; i++) w2.spend(Math.min(250, Math.floor(w2.money * 0.1)), 'collapse');
    expect(w2.money).toBe(100 - 15);
    expect(w2.money).toBeGreaterThanOrEqual(0);
  });
});
