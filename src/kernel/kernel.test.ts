import { describe, expect, it, vi } from 'vitest';
import { Registry } from '@/core/registry';
import type { Content } from '@/core/content';
import type { Game, GameSystem, Mutable, Provider } from '@/core/game';
import type { IRenderer } from '@/core/render';
import { ErrorLog } from './errors';
import { Input } from './input/input';
import { loadContent, loadProviders, registryOf, skipContentPath } from './loader';
import { MemoryBackend } from './save/backends';
import { SAVE_VERSION } from './save/save';
import { Systems, sortByDeps } from './systems';
import { createKernel } from './kernel';
import { createTestGame } from './testing';

const mod = (v: unknown) => () => Promise.resolve({ default: v });
const fail = (msg: string) => () => Promise.reject(new Error(msg));

describe('loaders', () => {
  it('content: skips _ and tests, registers by directory, reports failures', async () => {
    expect(skipContentPath('/src/content/items/_draft.ts')).toBe(true);
    expect(skipContentPath('/src/content/_wip/a.ts')).toBe(true);
    expect(skipContentPath('/src/content/items/tea.test.ts')).toBe(true);
    expect(skipContentPath('/src/content/items/sub/tea.ts')).toBe(false);
    expect(registryOf('/src/content/items/sub/tea.ts')).toBe('items');
    const regs = new Map<string, Registry<{ id: string }>>();
    const content = { registry: (n: string) => { if (!regs.has(n)) regs.set(n, new Registry(n)); return regs.get(n)!; } } as unknown as Content;
    const errors = new ErrorLog(null, true);
    const r = await loadContent({
      '/src/content/items/a.ts': mod([{ id: 'a' }, { id: 'b' }]),
      '/src/content/widgets/w.ts': mod({ id: 'w' }),
      '/src/content/items/_skip.ts': mod([{ id: 'nope' }]),
      '/src/content/items/broken.ts': fail('syntax'),
    }, content, errors);
    expect(r).toEqual({ files: 2, defs: 3 });
    expect(regs.get('items')!.ids()).toEqual(['a', 'b']);
    expect(regs.get('widgets')!.has('w')).toBe(true);
    expect(errors.list).toEqual([{ path: '/src/content/items/broken.ts', message: 'syntax', count: 1, kind: 'load' }]);
  });

  it('providers: sorted by order, failures skipped', async () => {
    const log: string[] = [];
    const p = (id: string, order: number, boom = false): Provider => ({ id, order, create: () => { if (boom) throw new Error('nope'); log.push(id); } });
    const errors = new ErrorLog(null, true);
    const out = await loadProviders({
      '/src/engine/ui/provider.ts': mod(p('ui', 60)),
      '/src/engine/render/provider.ts': mod(p('render', 10)),
      '/src/engine/bad/provider.ts': mod(p('bad', 20, true)),
      '/src/engine/junk/provider.ts': mod(42),
    }, {} as Mutable<Game>, errors);
    expect(log).toEqual(['render', 'ui']);
    expect(out.map((x) => x.id)).toEqual(['render', 'ui']);
    expect(errors.list.map((e) => e.path).sort()).toEqual(['/src/engine/bad/provider.ts', '/src/engine/junk/provider.ts']);
  });

  it('systems: topological order, missing dep warns, cycles do not hang', () => {
    const s = (id: string, deps?: string[]) => ({ id, deps });
    const { order, warnings } = sortByDeps([s('c', ['b']), s('a'), s('b', ['a', 'zzz']), s('x', ['y']), s('y', ['x'])]);
    expect(order.map((x) => x.id)).toEqual(['a', 'b', 'c', 'y', 'x']);
    expect(warnings.some((w) => w.includes('zzz'))).toBe(true);
    expect(warnings.some((w) => w.includes('cycle'))).toBe(true);
    const sys = new Systems();
    sys.add({ id: 'farm', init: () => ({ hello: 1 }) } as GameSystem, {} as Game);
    expect(sys.has('farm')).toBe(true);
    expect(() => sys.get('nothing' as never)).toThrow(/not loaded/);
  });
});

describe('Input', () => {
  it('latches presses per frame, including taps between polls', () => {
    const inp = new Input();
    inp.keyDown('KeyE', 'e');
    inp.keyUp('KeyE');
    inp.poll(1 / 60);
    expect(inp.pressed('interact')).toBe(true);
    expect(inp.text()).toBe('e');
    inp.poll(1 / 60);
    expect(inp.released('interact')).toBe(true);
    expect(inp.down('interact')).toBe(false);
    inp.keyDown('KeyW');
    inp.poll(0.5); inp.poll(0.5);
    expect(inp.held('up')).toBeCloseTo(0.5);
    expect(inp.move()).toEqual({ x: 0, y: -1 });
    inp.consume('up');
    expect(inp.down('up')).toBe(false);
    inp.keyDown('Digit3');
    inp.poll(1 / 60);
    expect(inp.hotbarPick()).toBe(2);
  });

  it('pointer, touch long-press, mode changes, virtual controls, rebinding', () => {
    const store = new Map<string, unknown>();
    const settings = { get: <T>(k: string, f: T) => (store.has(k) ? store.get(k) as T : f), set: (k: string, v: unknown) => void store.set(k, v), onChange: () => () => {} };
    const inp = new Input(settings as never);
    inp.mapper = { toUi: (x, y) => ({ x: x / 4, y: y / 4 }), toWorld: (x, y) => ({ x: x / 3, y: y / 3 }) };
    const modes: string[] = [];
    inp.onModeChange((m) => modes.push(m));
    inp.pointerDown(400, 120, 0, 'touch');
    inp.poll(1 / 60);
    expect(inp.pointer.pressed).toBe(true);
    expect(inp.pointer.ui).toEqual({ x: 100, y: 30 });
    expect(inp.pressed('use')).toBe(false); // a tap is pointer input, not the 'use' action
    inp.poll(0.5);
    expect(inp.pointer.altPressed).toBe(true);
    inp.consume('pointer');
    expect(inp.pointer.down).toBe(false);
    inp.pointerUp(400, 120, 0, 'touch');
    inp.poll(1 / 60);
    expect(inp.pointer.present).toBe(false);
    expect(modes).toEqual(['touch']);
    inp.setVirtual('menu', true);
    inp.setVirtualMove({ x: 2, y: 0 });
    inp.poll(1 / 60);
    expect(inp.pressed('menu')).toBe(true);
    expect(inp.move()).toEqual({ x: 1, y: 0 });
    inp.rebind('use', ['KeyF']);
    expect((store.get('input.bindings') as Record<string, string[]>).use).toEqual(['KeyF']);
    expect(new Input(settings as never).bindings().use).toEqual(['KeyF']);
    inp.readPads = () => [{ buttons: [1], axes: [0, 0] }];
    inp.poll(1 / 60);
    expect(inp.mode).toBe('gamepad');
    expect(inp.pressed('interact')).toBe(true);
  });
});

describe('kernel', () => {
  it('conditions cover clock, flags, items, resolvers and custom predicates', async () => {
    const t = await createTestGame({ items: [{ id: 'cond_gem', name: 'Gem', description: '', category: 'gem', price: 1, tags: ['shiny'] }] });
    const { conditions: c, clock, flags } = t.game;
    clock.set({ season: 'summer', day: 10, minutes: 600 });
    clock.setWeather('mist');
    expect(c.test(undefined)).toBe(true);
    expect(c.test({ season: ['summer', 'autumn'], day: [5, 12], dayOfWeek: 2, year: 1, time: [600, 700], weather: 'mist' })).toBe(true);
    expect(c.test({ time: [400, 600] })).toBe(false);
    flags.set('met_wren');
    expect(c.test({ flag: 'met_wren', notFlag: 'other' })).toBe(true);
    expect(c.test({ hasItem: { id: 'cond_gem' } })).toBe(false);
    t.player.give('cond_gem', 2);
    expect(c.test({ hasItem: { id: 'cond_gem', qty: 2 } })).toBe(true);
    expect(c.test({ hearts: { npc: 'wren', min: 2 } })).toBe(false);
    c.resolver('hearts', (_p, npc) => (npc === 'wren' ? 4 : 0));
    expect(c.test({ hearts: { npc: 'wren', min: 2, max: 5 } })).toBe(true);
    expect(c.test({ quest: { id: 'q', state: 'not_started' } })).toBe(true);
    c.register('even_day', () => clock.day % 2 === 0);
    expect(c.test({ custom: { id: 'even_day' }, any: [{ weather: 'rain' }, { map: 'farm' }], not: { flag: 'nope' } })).toBe(true);
    expect(c.test({ custom: { id: 'missing' } })).toBe(false);
    expect(c.test({ chance: 1 })).toBe(true);
    expect(c.test({ chance: 0 })).toBe(false);
  });

  it('signals deliver locally with targeting; transport seam receives broadcasts', async () => {
    const t = await createTestGame();
    const got: unknown[] = [];
    const send = t.game.net.signal<{ n: number }>('emote', (p) => got.push(p));
    send({ n: 1 });
    send({ n: 2 }, { player: 'someone_else' });
    send({ n: 3 }, { map: 'farm' });
    expect(got).toEqual([{ n: 1 }, { n: 3 }]);
    const broadcast = vi.fn();
    t.kernel.net.setTransport({ id: 'fake', host: async () => ({ room: 'ABCD', url: 'x' }), join: async () => {}, leave: () => {}, request: async () => null, broadcast });
    t.kernel.net.setMode('host');
    send({ n: 4 });
    expect(broadcast).toHaveBeenCalledWith('emote', { n: 4 }, undefined);
    expect(await t.game.net.host()).toEqual({ room: 'ABCD', url: 'x' });
    t.kernel.net.setMode('guest', 'g1');
    expect(t.game.net.isAuthority).toBe(false);
    expect(() => t.game.wallet.add(5)).toThrow(/authority/);
    t.game.net.leave();
    expect(t.game.net.mode).toBe('solo');
  });

  it('save: list/export/import/delete with versions; newGame calls newGame+start and emits game:ready', async () => {
    const order: string[] = [];
    const sys: GameSystem = { id: 'probe', init: () => { order.push('init'); }, newGame: () => { order.push('newGame'); }, start: () => { order.push('start'); } };
    const k = createKernel({ backend: new MemoryBackend(), quietErrors: true, now: () => 1000 });
    k.addSystems([sys]);
    const ready = vi.fn();
    k.events.on('game:ready', ready);
    await k.save.newGame({ name: 'Ada', farm: 'Hillside', seed: 7 });
    expect(order).toEqual(['init', 'newGame', 'start']);
    expect(ready).toHaveBeenCalledWith({ mode: 'solo', isNew: true });
    const slot = k.save.currentSlot!;
    k.wallet.add(250);
    await k.save.save();
    const metas = await k.save.list();
    expect(metas).toHaveLength(1);
    expect(metas[0]).toMatchObject({ slot, name: 'Ada', farm: 'Hillside', money: 750, version: SAVE_VERSION });
    const json = await k.save.exportSlot(slot);
    const meta = await k.save.importSlot(json);
    expect(meta.slot).not.toBe(slot);
    expect(await k.save.list()).toHaveLength(2);
    await k.save.delete(meta.slot);
    await expect(k.save.importSlot('{"nope":1}')).rejects.toThrow(/not a Lantern/);
    k.wallet.add(1);
    await k.save.load(slot);
    expect(k.wallet.money).toBe(750);
    expect(order).toEqual(['init', 'newGame', 'start', 'start']);
  });

  it('loop: providers/systems hooks in order, render bracket, defensive without renderer, errors isolated', async () => {
    const log: string[] = [];
    const renderer = {
      begin: () => log.push('begin'), end: () => log.push('end'), present: () => log.push('present'),
    } as unknown as IRenderer;
    const prov: Provider = {
      id: 'p', order: 10, create: (g) => { g.renderer = renderer; },
      update: () => log.push('p.update'), simulate: () => log.push('p.sim'), draw: () => log.push('p.draw'), drawUi: () => log.push('p.ui'),
    };
    const sys: GameSystem = { id: 's', init: () => {}, update: () => log.push('s.update'), simulate: () => { log.push('s.sim'); throw new Error('sim broke'); }, draw: () => log.push('s.draw') };
    const t = await createTestGame({ providers: [prov], systems: [sys] });
    log.length = 0;
    t.frames(1);
    expect(log).toEqual(['p.update', 's.update', 'p.sim', 's.sim', 'begin', 'p.draw', 's.draw', 'end', 'p.ui', 'present']);
    expect(t.errors.map((e) => e.path)).toEqual(['system:s.simulate']);
    t.frames(3);
    expect(t.errors[0].count).toBe(4);
    const bare = await createTestGame();
    const fallback = vi.fn();
    bare.kernel.loop.fallbackFrame = fallback;
    bare.frames(2);
    expect(fallback).toHaveBeenCalledTimes(2);
    expect(bare.errors).toEqual([]);
  });

  it('debug commands drive kernel services', async () => {
    const t = await createTestGame();
    const d = t.game.debug;
    d.run('time 1830; season autumn; day 12; weather mist rain; money 5000; flag lanterns_lit');
    expect(t.game.clock.format()).toBe('6:30 pm');
    expect(t.game.clock.date).toEqual({ year: 1, season: 'autumn', day: 12 });
    expect([t.game.clock.weather, t.game.clock.tomorrow]).toEqual(['mist', 'rain']);
    expect(t.game.wallet.money).toBe(5000);
    expect(t.game.flags.has('lanterns_lit')).toBe(true);
    expect(d.run('give mystery_item 3')).toMatch(/gave mystery_item/);
    expect(t.player.inventory.count('mystery_item')).toBe(3);
    expect(d.run('speed 0')).toBe('speed 0');
    t.run(30);
    expect(t.game.clock.minutes).toBe(1110);
    expect(d.run('warp farm')).toMatch(/no world/);
  });
});
