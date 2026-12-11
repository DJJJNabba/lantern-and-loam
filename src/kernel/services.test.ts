import { describe, expect, it, vi } from 'vitest';
import { ActionError } from '@/core/net';
import type { ItemDef } from '@/core/schema/item';
import { Clock, formatTime } from './clock';
import { Debug, parseParams, splitArgs } from './debug';
import { EventBus } from './events';
import { Inventory, type Slots } from './inventory';
import { Rng } from './rng';
import { Settings } from './settings';
import { StateHub } from './state/hub';
import { createTestGame } from './testing';

describe('Rng', () => {
  it('is deterministic, with independent sub-streams', () => {
    const a = new Rng(42); const b = new Rng(42);
    const xs = Array.from({ length: 5 }, () => a.next());
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(xs);
    const s1 = new Rng(42).stream('forage:farm:3');
    const used = new Rng(42); used.next(); used.next();
    expect(used.stream('forage:farm:3').next()).toBe(s1.next());
    for (let i = 0; i < 200; i++) { const n = a.int(2, 4); expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(4); }
    expect(a.weighted(['x', 'y'], (v) => (v === 'y' ? 1 : 0))).toBe('y');
    expect(a.weighted([], () => 1)).toBeUndefined();
    expect(a.shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
});

describe('Settings', () => {
  it('persists to the given storage and is safe without one', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const s = new Settings(storage);
    const fn = vi.fn();
    s.onChange(fn);
    s.set('volume', 0.5);
    expect(fn).toHaveBeenCalledWith('volume');
    expect(new Settings(storage).get('volume', 1)).toBe(0.5);
    expect(new Settings(null).get('x', 'def')).toBe('def');
  });
});

describe('Debug', () => {
  it('treats a shared invite link as an invite, not a debug session', () => {
    const inv = new Debug({ net: 'join', room: 'ABCD', relay: 'wss://r', fbclid: 'x' }, { print: () => {} });
    expect(inv.isInvite).toBe(true);
    expect(inv.hasSessionParams).toBe(false);
    const dbg = new Debug({ net: 'join', room: 'ABCD', debug: '1' }, { print: () => {} });
    expect(dbg.isInvite).toBe(false);
    expect(dbg.hasSessionParams).toBe(true);
    expect(new Debug({ net: 'host' }, { print: () => {} }).hasSessionParams).toBe(true);
  });

  it('parses params and runs commands', () => {
    expect(parseParams('?map=farm&time=1830&touch')).toEqual({ map: 'farm', time: '1830', touch: '1' });
    expect(splitArgs('say "hello there" x')).toEqual(['say', 'hello there', 'x']);
    const d = new Debug({ time: '600' }, { print: () => {} });
    expect(d.hasSessionParams).toBe(true);
    d.command('add', 'add numbers', (a) => a.map(Number).reduce((x, y) => x + y, 0));
    expect(d.run('add 1 2 3')).toBe(6);
    expect(d.run('nope')).toMatch(/unknown command/);
    d.command('bad', 'throws', () => { throw new Error('x'); });
    expect(d.run('bad')).toBe('error: x');
  });
});

describe('Clock', () => {
  const make = (auth = true, solo = true) => {
    const hub = new StateHub({ isAuthority: () => auth });
    const ev = new EventBus(() => auth);
    return { hub, ev, clock: new Clock(hub, ev, { isAuthority: () => auth, isSolo: () => solo }) };
  };
  it('formats time', () => {
    expect(formatTime(360)).toBe('6:00 am');
    expect(formatTime(580)).toBe('9:40 am');
    expect(formatTime(720)).toBe('12:00 pm');
    expect(formatTime(1500)).toBe('1:00 am');
  });
  it('ticks 10 minutes per 7.5 s and emits tick/hour', () => {
    const { ev, clock } = make();
    const ticks: number[] = []; const hours: number[] = [];
    ev.on('time:tick', (e) => { ticks.push(e.minutes); });
    ev.on('time:hour', (e) => { hours.push(e.hour); });
    for (let i = 0; i < 60 * 45; i++) clock.step(1 / 60); // 45 s -> 6 ticks
    expect(clock.minutes).toBe(420);
    expect(ticks).toEqual([370, 380, 390, 400, 410, 420]);
    expect(hours).toEqual([7]);
    expect(clock.hour).toBeCloseTo(7, 1);
  });
  it('pause only works in solo; speed 0 freezes', () => {
    const solo = make(true, true);
    solo.clock.pause('menu');
    solo.clock.step(10);
    expect(solo.clock.minutes).toBe(360);
    solo.clock.resume('menu');
    solo.clock.step(7.5);
    expect(solo.clock.minutes).toBe(370);
    const host = make(true, false);
    host.clock.pause('menu');
    host.clock.step(7.5);
    expect(host.clock.minutes).toBe(370);
    host.clock.speed = 0;
    host.clock.step(100);
    expect(host.clock.minutes).toBe(370);
  });
  it('endDay runs the pipeline and rolls seasons/years', async () => {
    const { ev, clock } = make();
    const log: string[] = [];
    ev.on('day:end', () => { log.push('end'); });
    ev.on('day:summary', async () => { await Promise.resolve(); log.push('summary'); });
    ev.on('season:change', (e) => { log.push(`season:${e.season}:${e.year}`); });
    ev.on('day:start', (e) => { log.push(`start:${e.date.day}:${e.dayIndex}`); });
    clock.set({ season: 'winter', day: 28, minutes: 900 });
    log.length = 0;
    clock.setWeather('rain', 'snow');
    await clock.endDay();
    expect(log).toEqual(['end', 'summary', 'season:spring:2', 'start:1:112']);
    expect(clock.date).toEqual({ year: 2, season: 'spring', day: 1 });
    expect(clock.minutes).toBe(360);
    expect(clock.weather).toBe('snow');
    expect(clock.dayOfWeek).toBe(0);
  });
  it('auto ends the day at 02:00', async () => {
    const { ev, clock } = make();
    const collapse = vi.fn();
    ev.on('day:collapse', collapse);
    clock.set({ minutes: 1550 });
    clock.step(7.5);
    expect(collapse).toHaveBeenCalledWith({ minutes: 1560 });
    expect(clock.endingDay).toBe(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(clock.day).toBe(2);
  });
  it('guests derive tick and day:start from replication and cannot end the day', async () => {
    const host = make(true);
    const guest = make(false);
    host.hub.onPatch((p) => guest.hub.applyRemote(p));
    const ticks = vi.fn(); const starts = vi.fn();
    guest.ev.on('time:tick', ticks);
    guest.ev.on('day:start', starts);
    host.clock.step(7.5);
    expect(ticks).toHaveBeenCalledWith({ minutes: 370 });
    await host.clock.endDay();
    expect(starts).toHaveBeenCalledTimes(1);
    await expect(guest.clock.endDay()).rejects.toThrow(/authority/);
  });
});

describe('Inventory', () => {
  const items = new Map<string, ItemDef>([
    ['turnip', { id: 'turnip', name: 'Turnip', description: '', category: 'crop', price: 10, tags: ['vegetable'], quality: true }],
    ['hoe', { id: 'hoe', name: 'Hoe', description: '', category: 'tool', price: 0 }],
    ['stone', { id: 'stone', name: 'Stone', description: '', category: 'resource', price: 1, stack: 50 }],
  ]);
  const lookup = { find: (id: string | null | undefined) => (id ? items.get(id) : undefined) };
  const make = (size = 4) => {
    let data: Slots = [];
    const inv = new Inventory({ read: () => data, write: (s) => { data = s; } }, size, lookup);
    return { inv, data: () => data };
  };
  it('adds with stack limits and quality-aware merging', () => {
    const { inv } = make();
    expect(inv.add({ id: 'stone', qty: 70 })).toBe(0);
    expect(inv.slots.map((s) => s?.qty ?? 0)).toEqual([50, 20, 0, 0]);
    inv.add({ id: 'turnip', qty: 3, quality: 1 });
    inv.add({ id: 'turnip', qty: 2 });
    expect(inv.count('turnip')).toBe(5);
    expect(inv.count('tag:vegetable')).toBe(5);
    expect(inv.count('category:resource')).toBe(70);
    expect(inv.add({ id: 'hoe', qty: 2 })).toBe(2); // full: no room
    expect(inv.room({ id: 'stone', qty: 1 })).toBe(30);
  });
  it('removes lowest quality first and moves/swaps/merges', () => {
    const { inv } = make();
    inv.add({ id: 'turnip', qty: 3, quality: 2 });
    inv.add({ id: 'turnip', qty: 2 });
    expect(inv.remove('turnip', 3)).toBe(3);
    expect(inv.slots[0]).toEqual({ id: 'turnip', qty: 2, quality: 2 });
    expect(inv.slots[1]).toBeNull();
    inv.set(3, { id: 'stone', qty: 5 });
    inv.move(3, 1);
    expect(inv.get(1)).toEqual({ id: 'stone', qty: 5 });
    inv.move(0, 1); // swap different items
    expect(inv.get(0)?.id).toBe('stone');
    inv.set(2, { id: 'stone', qty: 48 });
    inv.move(0, 2); // merge up to the limit
    expect(inv.get(2)?.qty).toBe(50);
    expect(inv.get(0)?.qty).toBe(3);
    const other = make();
    inv.move(0, 0, other.inv, 2);
    expect(other.inv.get(0)).toEqual({ id: 'stone', qty: 2 });
    expect(inv.get(0)?.qty).toBe(1);
  });
  it('sorts by category and merges', () => {
    const { inv } = make(5);
    inv.set(0, { id: 'stone', qty: 3 }); inv.set(2, { id: 'stone', qty: 4 }); inv.set(4, { id: 'hoe', qty: 1 });
    const fn = vi.fn();
    inv.onChange(fn);
    inv.sort();
    expect(inv.slots).toEqual([{ id: 'hoe', qty: 1 }, { id: 'stone', qty: 7 }, null, null, null]);
    expect(fn).toHaveBeenCalled();
  });
});

describe('createTestGame', () => {
  it('runs actions with ctx.player, refuses with ActionError, persists via save/load', async () => {
    const t = await createTestGame({
      items: [{ id: 'test_berry', name: 'Berry', description: '', category: 'forage', price: 5 }],
      systems: [{
        id: 'pick', init(game) {
          const store = game.state.shared('pick', () => ({ picked: 0 }));
          game.net.action('pick.berry', (ctx, a: { n: number }) => {
            if (a.n > 5) throw new ActionError('Too many');
            store.update((d) => { d.picked += a.n; });
            ctx.player.give('test_berry', a.n);
            return { total: store.value.picked };
          });
          return { store };
        },
      }],
    });
    expect(await t.game.net.call('pick.berry', { n: 2 })).toEqual({ total: 2 });
    await expect(t.game.net.call('pick.berry', { n: 9 })).rejects.toBeInstanceOf(ActionError);
    expect(t.player.inventory.count('test_berry')).toBe(2);
    const p2 = t.addPlayer('guest1');
    await t.actAs('guest1', 'pick.berry', { n: 1 });
    expect(p2.inventory.count('test_berry')).toBe(1);
    t.game.wallet.add(100, 'test');
    await t.saveAndReload();
    expect(t.game.wallet.money).toBe(600);
    expect(t.player.inventory.count('test_berry')).toBe(2);
    expect(t.errors).toEqual([]);
  });

  it('drives time through the loop and records events', async () => {
    const t = await createTestGame();
    const ticks = t.record('time:tick');
    t.run(15);
    expect(t.game.clock.minutes).toBe(380);
    expect(ticks.map((e) => e.minutes)).toEqual([370, 380]);
    const starts = t.record('day:start');
    await t.endDay();
    expect(starts).toHaveLength(1);
    t.tap('use');
    expect(t.game.input.released('use')).toBe(false);
  });
});
