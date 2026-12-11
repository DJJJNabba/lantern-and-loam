import { describe, expect, it, vi } from 'vitest';
import type { GameSystem, Provider } from '@/core/game';
import { createKernel, type Kernel } from './kernel';
import { MAX_STEPS, DISABLE_AFTER_CONSECUTIVE } from './loop';
import { MemoryBackend, type SaveBackend } from './save/backends';
import { parseSaveFile, SAVE_FORMAT, SAVE_VERSION, SaveError } from './save/save';
import { createTestGame } from './testing';

const kernel = (o: { backend?: SaveBackend; systems?: GameSystem[] } = {}): Kernel => {
  let t = 1_000_000;
  const k = createKernel({ backend: o.backend ?? new MemoryBackend(), quietErrors: true, now: () => (t += 1000), print: () => {} });
  if (o.systems) k.addSystems(o.systems);
  return k;
};

describe('session lifecycle', () => {
  it('title -> starting -> playing -> ending -> title, with events and a clean second session', async () => {
    const calls: string[] = [];
    const sys: GameSystem = {
      id: 'farm', init: (g) => { g.state.shared('farm', () => ({ crops: 0 })); },
      newGame: () => calls.push('newGame'), start: () => calls.push('start'),
    };
    const k = kernel({ systems: [sys] });
    const states: string[] = [];
    k.events.on('session:state', (e) => { states.push(e.state); });
    const start = vi.fn(); const end = vi.fn();
    k.events.on('session:start', start);
    k.events.on('session:end', async (e) => { await Promise.resolve(); end(e); });
    expect(k.session.state).toBe('title');
    await k.session.startNew({ name: 'Ada', farm: 'Hill', seed: 3 });
    expect(k.session.state).toBe('playing');
    expect(k.session.kind).toBe('new');
    expect(start).toHaveBeenCalledWith(expect.objectContaining({ mode: 'solo', isNew: true, kind: 'new' }));
    const slot = k.save.currentSlot!;
    expect(slot).toBeTruthy();
    k.hub.get('farm')!.update((d: { crops?: number }) => { d.crops = 9; });
    k.clock.pause('menu');
    k.timeScale = 0.5;
    await k.session.quitToTitle({ save: true });
    expect(end).toHaveBeenCalledWith({ reason: 'quit' });
    expect(k.session.state).toBe('title');
    expect(k.save.active).toBe(false);
    expect(k.save.currentSlot).toBeNull();
    expect(k.clock.paused).toBe(false);
    expect(k.timeScale).toBe(1);
    expect((k.hub.get('farm')!.value as { crops: number }).crops).toBe(0);
    expect(states).toEqual(['starting', 'playing', 'ending', 'title']);
    // simulation stops on the title screen
    const m = k.clock.minutes; k.loop.run(10); expect(k.clock.minutes).toBe(m);
    // continue the saved farm
    await k.session.continue(slot);
    expect(k.session.kind).toBe('load');
    expect((k.hub.get('farm')!.value as { crops: number }).crops).toBe(9);
    expect(calls).toEqual(['newGame', 'start', 'start']);
    // starting twice is refused
    await expect(k.session.startNew({ name: 'B', farm: 'C' })).rejects.toThrow(/quitToTitle first/);
  });

  it('repeated start/quit cycles do not leak listeners', async () => {
    const k = kernel();
    await k.session.startNew({ name: 'A', farm: 'B', throwaway: true });
    await k.session.quitToTitle();
    const ev = k.events.total(); const hub = k.hub.listenerCount();
    for (let i = 0; i < 25; i++) {
      await k.session.startNew({ name: 'A', farm: 'B', throwaway: true });
      k.session.track(k.events.on('time:tick', () => {})); // per-session listener via the session scope
      k.loop.run(1);
      await k.session.quitToTitle();
    }
    expect(k.events.total()).toBe(ev);
    expect(k.hub.listenerCount()).toBe(hub);
    expect(k.hub.players()).toEqual(['host']);
  });

  it('a failed continue/join returns to the title; host needs a running session', async () => {
    const k = kernel();
    await expect(k.session.continue('nope')).rejects.toBeInstanceOf(SaveError);
    expect(k.session.state).toBe('title');
    await expect(k.session.join('ABCD')).rejects.toThrow(/not available/);
    expect(k.session.state).toBe('title');
    await expect(k.session.host()).rejects.toThrow(/Start or load/);
  });

  it('a guest whose host disappears goes back to the title', async () => {
    const k = kernel();
    k.net.setTransport({
      id: 'fake', host: async () => ({ room: 'R', url: 'u' }), leave: () => {}, request: async () => null, broadcast: () => {},
      join: async () => { k.net.setMode('guest', 'g1'); await k.save.startFromSnapshot(k.hub.snapshot()); },
    });
    await k.session.join('ROOM');
    expect(k.session.state).toBe('playing');
    expect(k.session.kind).toBe('join');
    k.net.setMode('solo', 'host');
    await vi.waitFor(() => expect(k.session.state).toBe('title'));
  });
});

describe('state hub + save hooks', () => {
  it('isPublic, beforeStart runs after hydrate and before start, removed players are not resurrected', async () => {
    const order: string[] = [];
    const k = kernel({ systems: [{ id: 's', init: () => {}, newGame: () => order.push('newGame'), start: () => order.push('start') }] });
    k.hub.perPlayer('look', () => ({ c: 1 }), { public: true });
    k.hub.perPlayer('bag', () => ({ n: 0 }));
    expect([k.hub.isPublic('clock'), k.hub.isPublic('look'), k.hub.isPublic('bag'), k.hub.isPublic('???')]).toEqual([true, true, false, false]);
    k.save.beforeStart(async ({ kind }) => { await Promise.resolve(); order.push(`before:${kind}:${k.clock.minutes}`); });
    await k.save.newGame({ name: 'a', farm: 'b' }, true);
    expect(order).toEqual(['newGame', 'before:throwaway:360', 'start']);
    k.hub.addPlayer('p2');
    expect(k.fallbackPlayers.get('p2')).toBeDefined();
    k.hub.removePlayer('p2');
    expect(k.fallbackPlayers.get('p2')).toBeUndefined();
    expect(k.hub.hasPlayer('p2')).toBe(false);
    expect(k.fallbackPlayers.get('host')).toBeDefined();
  });
});

describe('save robustness', () => {
  it('autosaves on day start unless the autosave setting is off', async () => {
    const k = kernel();
    await k.save.newGame({ name: 'a', farm: 'b' });
    const written: boolean[] = [];
    k.events.on('save:written', (e) => { written.push(e.auto); });
    await k.clock.endDay();
    expect(written).toEqual([true]);
    k.settings.set('autosave', false);
    await k.clock.endDay();
    expect(written).toEqual([true]);
  });

  it('migrates a v1 save file', async () => {
    const backend = new MemoryBackend();
    const v1 = {
      format: SAVE_FORMAT, version: 1,
      meta: { slot: 'old', name: 'Old', farm: 'F', date: { year: 1, season: 'spring', day: 3 }, money: 10, savedAt: 5, version: 1 },
      state: { format: 1, shared: { session: { v: 1, value: { name: 'Old', farm: 'F', seed: 4, look: {}, playtime: 321, created: 0 } }, wallet: { v: 1, value: { money: 10, earned: 0 } } }, players: {} },
    };
    const f = parseSaveFile(JSON.stringify(v1));
    expect(f.version).toBe(SAVE_VERSION);
    expect(f.meta.playtime).toBe(321);
    expect(f.slices).toEqual({});
    await backend.set('save:old', JSON.stringify(v1));
    const k = kernel({ backend });
    await k.session.continue('old');
    expect(k.wallet.money).toBe(10);
    expect((await k.save.list())[0]).toMatchObject({ slot: 'old', name: 'Old', playtime: 321 });
    expect(() => parseSaveFile(JSON.stringify({ ...v1, version: 99 }))).toThrow(/newer/);
  });

  it('lists damaged slots instead of throwing, falls back to the backup, never crashes', async () => {
    const backend = new MemoryBackend();
    const k = kernel({ backend });
    await k.save.newGame({ name: 'Good', farm: 'F' });
    const good = k.save.currentSlot!;
    await backend.set('meta:broken', '{not json');
    await backend.set('save:broken', '{"format":"lantern-loam-save"');
    await backend.set('meta:ghost', JSON.stringify({ slot: 'ghost', name: 'Ghost', farm: '', date: { year: 1, season: 'spring', day: 1 }, money: 0, playtime: 0, savedAt: 1, version: 2 }));
    const list = await k.save.list();
    expect(list.find((m) => m.slot === good)).toMatchObject({ name: 'Good' });
    expect(list.find((m) => m.slot === good)!.damaged).toBeFalsy();
    expect(list.find((m) => m.slot === 'broken')).toMatchObject({ damaged: true });
    expect(list.find((m) => m.slot === 'ghost')).toMatchObject({ damaged: true, error: 'save data is missing' });
    await k.session.quitToTitle();
    await expect(k.session.continue('broken')).rejects.toMatchObject({ code: 'damaged' });
    expect(k.session.state).toBe('title');
    // a damaged main copy with a good backup loads the backup
    await backend.set(`bak:${good}`, (await backend.get(`save:${good}`))!);
    await backend.set(`save:${good}`, 'garbage');
    await k.session.continue(good);
    expect(k.session.state).toBe('playing');
    expect(k.save.session.value.name).toBe('Good');
    expect(k.errors.list.some((e) => /loaded the backup/.test(e.message))).toBe(true);
  });

  it('quota exceeded: drops backups and retries, then fails cleanly with save:failed', async () => {
    class Tight extends MemoryBackend {
      limit = Infinity;
      override async set(key: string, value: string) {
        let used = value.length;
        for (const [k2, v] of this.data) if (k2 !== key) used += v.length;
        if (used > this.limit) { const e = new Error('The quota has been exceeded.'); e.name = 'QuotaExceededError'; throw e; }
        this.data.set(key, value);
      }
    }
    const backend = new Tight();
    const k = kernel({ backend });
    await k.save.newGame({ name: 'Q', farm: 'F' });
    const slot = k.save.currentSlot!;
    const size = (await backend.get(`save:${slot}`))!.length;
    await backend.set('bak:other', 'x'.repeat(size * 2));
    backend.limit = size * 2 + 400;
    await k.save.save();
    expect(await backend.keys('bak:')).toEqual([]);
    const failed = vi.fn();
    k.events.on('save:failed', failed);
    backend.limit = 10;
    await expect(k.save.save()).rejects.toMatchObject({ code: 'quota' });
    expect(failed).toHaveBeenCalledWith(expect.objectContaining({ reason: 'quota', slot }));
    expect(k.session.state).toBe('playing');
  });

  it('export/import round-trips a realistic 500 KB save with playtime in list()', async () => {
    const k = kernel();
    const big = k.hub.shared('world_big', () => ({ tiles: {} as Record<string, { crop: string; day: number; water: boolean; q: number }> }));
    k.hub.perPlayer('bag', () => ({ slots: [] as ({ id: string; qty: number } | null)[] }));
    await k.save.newGame({ name: 'Big', farm: 'Wide' });
    big.update((d) => { for (let i = 0; i < 9000; i++) d.tiles[`${i % 120},${Math.floor(i / 120)}`] = { crop: `crop_${i % 37}`, day: i % 28, water: i % 2 === 0, q: i % 4 }; });
    k.hub.playerStore<{ slots: unknown[] }>('bag', 'host').update((d) => { for (let i = 0; i < 36; i++) d.slots.push({ id: `item_${i}`, qty: i + 1 }); });
    k.loop.run(2);
    await k.save.save();
    const slot = k.save.currentSlot!;
    const json = await k.save.exportSlot(slot);
    expect(json.length).toBeGreaterThan(400_000);
    expect(json.length).toBeLessThan(800_000);
    const meta = await k.save.importSlot(json);
    expect(meta.slot).not.toBe(slot);
    const before = JSON.stringify(k.hub.snapshot(undefined, { persistOnly: true }));
    await k.session.quitToTitle();
    await k.session.continue(meta.slot);
    expect(JSON.stringify(k.hub.snapshot(undefined, { persistOnly: true }))).toBe(before);
    const listed = (await k.save.list()).find((m) => m.slot === meta.slot)!;
    expect(listed.playtime).toBeGreaterThan(0);
    expect(k.save.playtime).toBeGreaterThanOrEqual(listed.playtime);
  });
});

describe('loop: time scale, hitstop, error resilience, catch-up', () => {
  it('timeScale scales update dt (not ui, not the fixed step); hitstop freezes it; solo timeScale 0 pauses simulation', async () => {
    const seen: { sys: number[]; ui: number[]; sim: number } = { sys: [], ui: [], sim: 0 };
    const ui: Provider = { id: 'ui', order: 60, create: () => {}, update: (dt) => { seen.ui.push(dt); } };
    const sys: GameSystem = { id: 's', init: () => {}, update: (dt) => { seen.sys.push(dt); }, simulate: () => { seen.sim++; } };
    const t = await createTestGame({ providers: [ui], systems: [sys] });
    t.kernel.timeScale = 0.5;
    t.frames(1);
    expect(seen.sys[0]).toBeCloseTo(1 / 120);
    expect(seen.ui[0]).toBeCloseTo(1 / 60);
    expect(seen.sim).toBe(1);
    t.kernel.hitstop(50);
    t.frames(2);
    expect(seen.sys.slice(1)).toEqual([0, 0]);
    expect(seen.sim).toBe(3); // simulation keeps going during a hitstop
    t.frames(2);
    expect(seen.sys[4]).toBeCloseTo(1 / 120);
    t.kernel.timeScale = 0;
    const m = t.game.clock.minutes;
    t.run(20);
    expect(seen.sim).toBe(5);
    expect(t.game.clock.minutes).toBe(m);
    t.kernel.timeScale = 1;
    t.frames(1);
    expect(seen.sim).toBe(6);
  });

  it('a throwing hook is reported once (counted), disabled after repeated failures, and the frame goes on', async () => {
    const ok = vi.fn();
    const bad: GameSystem = { id: 'bad', init: () => {}, update: () => { throw new Error('boom'); } };
    const good: GameSystem = { id: 'good', init: () => {}, update: ok };
    const t = await createTestGame({ systems: [bad, good] });
    t.frames(DISABLE_AFTER_CONSECUTIVE + 10);
    expect(ok).toHaveBeenCalledTimes(DISABLE_AFTER_CONSECUTIVE + 10);
    const boom = t.errors.find((e) => e.message === 'boom')!;
    expect(boom.count).toBe(DISABLE_AFTER_CONSECUTIVE);
    expect(t.kernel.loop.disabled()).toEqual(['system:bad.update']);
    expect(t.errors.some((e) => /disabled after/.test(e.message))).toBe(true);
    t.kernel.loop.reenable('bad');
    t.frames(1);
    expect(boom.count).toBe(DISABLE_AFTER_CONSECUTIVE + 1);
  });

  it('caps fixed-step catch-up after a long frame (no spiral of death)', async () => {
    const steps = vi.fn();
    const t = await createTestGame({ systems: [{ id: 's', init: () => {}, simulate: steps }] });
    t.kernel.loop.frame(30); // a tab that slept for 30 s
    expect(steps.mock.calls.length).toBeLessThanOrEqual(MAX_STEPS);
    t.kernel.loop.frame(1 / 60);
    expect(steps.mock.calls.length).toBeLessThanOrEqual(MAX_STEPS + 2);
  });
});
