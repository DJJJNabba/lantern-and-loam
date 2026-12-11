/** Kernel additions: night semantics of debug time, 02:00 rollover, perf sampler, background ticks, platform, save:failed toast. */
import { describe, expect, it } from 'vitest';
import { DAY_END_MIN } from '@/core/types';
import { normalizeMinutes } from './clock';
import { Platform } from './platform';
import { createTestGame } from './testing';

describe('clock night semantics', () => {
  it('times before 06:00 belong to the end of the day', () => {
    expect(normalizeMinutes(110)).toBe(1550);
    expect(normalizeMinutes(360)).toBe(360);
    expect(normalizeMinutes(1200)).toBe(1200);
  });
  it('debug `time 0150` then running reaches the 02:00 collapse once', async () => {
    const t = await createTestGame({});
    const k = t.kernel;
    const col = t.record('day:collapse');
    k.debug.run('time 0150');
    expect(k.clock.minutes).toBe(1550);
    const day = k.clock.day;
    t.run(8);
    await t.flush();
    expect(col.length).toBe(1);
    await t.flush();
    expect(k.clock.day).toBe(day + 1);
  });
  it('debug `time 0200` collapses and ends the day now', async () => {
    const t = await createTestGame({});
    const day = t.kernel.clock.day;
    const col = t.record('day:collapse');
    t.kernel.debug.run('time 0200');
    await t.flush();
    expect(col.map((e) => (e as { minutes: number }).minutes)).toEqual([DAY_END_MIN]);
    expect(t.kernel.clock.day).toBe(day + 1);
  });
  it('a multiplayer pause reason (menus) does not stop the 02:00 rollover on a host', async () => {
    const t = await createTestGame({});
    const k = t.kernel;
    k.net.setMode('host', 'host');
    const col = t.record('day:collapse');
    const start = t.record('day:start');
    k.clock.pause('ui:menu');
    k.clock.set({ minutes: DAY_END_MIN - 10 });
    t.run(8);
    await t.flush();
    expect(col.length).toBe(1);
    expect(start.length).toBeGreaterThanOrEqual(1);
  });
});

describe('perf + background', () => {
  it('reports frame percentiles and per-hook timings', async () => {
    const t = await createTestGame({});
    const perf = t.kernel.perf;
    perf.detail = true; perf.reset();
    t.frames(30);
    const r = perf.report();
    expect(r.frames).toBe(30);
    expect(r.frameMs.p50).toBeGreaterThanOrEqual(0);
    expect(r.fps).toBeGreaterThan(50);
    expect(Array.isArray(r.hooks)).toBe(true);
  });
  it('background() runs the fixed step without rendering, capped', async () => {
    const t = await createTestGame({});
    const k = t.kernel;
    const before = k.clock.minutes;
    k.loop.background(15); // capped at 2 s
    expect(k.loop.stepsLastFrame).toBeGreaterThan(0);
    k.loop.background(7.5, 10);
    expect(k.clock.minutes).toBeGreaterThan(before);
  });
  it('platform degrades without a DOM', async () => {
    const p = new Platform();
    expect(p.download('a.json', '{}')).toBe(false);
    expect(await p.upload()).toBeNull();
    expect(await p.share({ url: 'x' })).toBe(false);
    expect(await p.keepAwake(true)).toBe(false);
    expect(p.canFullscreen).toBe(false);
  });
  it('save:failed is toasted', async () => {
    const t = await createTestGame({});
    const toasts: string[] = [];
    (t.game as unknown as { ui: { toast(s: string): void } }).ui = { toast: (s: string) => toasts.push(s) } as never;
    t.kernel.events.emit('save:failed', { slot: 'a', auto: true, reason: 'quota', message: 'full' });
    expect(toasts[0]).toMatch(/Autosave failed: the device is out of storage/);
  });
});

describe('state hub player ids', () => {
  it('refuses phantom player ids', async () => {
    const { StateHub } = await import('./state/hub');
    const hub = new StateHub();
    const p = hub.perPlayer('inv', () => ({ n: 0 }));
    expect(() => p.of('undefined')).toThrow(/invalid player id/);
    expect(() => hub.addPlayer('')).toThrow();
    expect(hub.players()).toEqual([]);
    p.of('g1');
    expect(hub.players()).toEqual(['g1']);
  });
});
