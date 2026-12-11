/**
 * Headless test harness for unit tests across the project (Vitest, Node, no DOM):
 *
 *   import { createTestGame } from '@/kernel/testing';
 *   const t = await createTestGame({ systems: [farming], items: [turnipSeeds] });
 *   t.player.give('turnip_seeds', 5);
 *   await t.game.net.call('farming.plant', { tx: 3, ty: 4 });
 *   t.run(60);                     // 60 s of real time through the real loop (fixed frames)
 *   await t.endDay();              // full night pipeline
 *   expect(t.recorded('day:start')).toHaveLength(1);
 *
 * Everything is real kernel code: events, stores (frozen), actions (async), clock, save (in-memory backend), input.
 * `game.player` / `game.players` are FallbackPlayers (36-slot inventory, energy, buffs ...) unless `players: false`.
 */
import type { GameEvents } from '@/core/events';
import type { Game, GameSystem, Mutable, Provider } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { InputAction } from '@/core/services';
import type { PlayerId } from '@/core/types';
import type { KernelError } from './errors';
import { fallbackPlayerStore, type FallbackPlayer } from './fallback-player';
import { createKernel, type Kernel } from './kernel';
import { FIXED_DT } from './loop';
import { MemoryBackend } from './save/backends';

export interface TestGameOptions {
  /** Systems to init (dependency-sorted), then newGame()/start() when a session starts. */
  systems?: GameSystem[];
  /** Providers to create (sorted by order) before systems. */
  providers?: Provider[];
  /** Item definitions to register (duplicates replace silently). */
  items?: ItemDef[];
  /** Debug/URL params (e.g. { time: '1830' }) - stored in game.debug.params; apply them yourself if needed. */
  params?: Record<string, string>;
  seed?: number;
  /** Start a new game session (newGame + start + 'game:ready'). Default true. */
  start?: boolean;
  /** Install FallbackPlayers as game.players / game.player. Default true. */
  players?: boolean;
  /** Deep-freeze store values. Default true. */
  freeze?: boolean;
  /** Persist the session to a slot (default false: throwaway). */
  saveSlot?: boolean;
  /** Print reported errors to the console. Default false (inspect `t.errors`). */
  loudErrors?: boolean;
}

export interface TestGame {
  readonly game: Game;
  readonly kernel: Kernel;
  /** The local FallbackPlayer (undefined when `players: false`). */
  readonly player: FallbackPlayer;
  /** Errors reported by the kernel (module failures, throwing handlers/hooks, action errors). */
  readonly errors: KernelError[];
  readonly backend: MemoryBackend;
  /** Run `seconds` of real time through the real frame loop in 1/60 s frames. */
  run(seconds: number): void;
  /** Run `n` frames of 1/60 s. */
  frames(n?: number): void;
  /** Advance game minutes immediately (authority clock.advance). */
  advanceMinutes(minutes: number): void;
  /** Run the full end-of-day pipeline and wait for it. */
  endDay(): Promise<void>;
  /** Let pending promises/microtasks settle (actions are async). */
  flush(): Promise<void>;
  /** Invoke an action as another player (as the host would for a guest). */
  actAs<R = unknown>(player: PlayerId, actionId: string, args?: unknown): Promise<R>;
  /** Add another player (per-player stores + FallbackPlayer). */
  addPlayer(id: PlayerId): FallbackPlayer;
  /** Start recording an event type now; returns the live array of payloads. */
  record<K extends keyof GameEvents>(type: K): GameEvents[K][];
  /** Payloads recorded so far (starts recording on first call). */
  recorded<K extends keyof GameEvents>(type: K): GameEvents[K][];
  /** Tap an input action: pressed + down during the next frame, released after. Runs one frame. */
  tap(action: InputAction): void;
  /** Hold / release an input action (virtual), takes effect on the next frame. */
  hold(action: InputAction, down?: boolean): void;
  /** Save, then load the same slot (round-trip through JSON). */
  saveAndReload(): Promise<void>;
}

export async function createTestGame(o: TestGameOptions = {}): Promise<TestGame> {
  const backend = new MemoryBackend();
  let t = 1_700_000_000_000;
  const kernel = createKernel({
    params: { ...(o.seed !== undefined ? { seed: String(o.seed) } : {}), ...(o.params ?? {}) },
    backend, freeze: o.freeze ?? true, quietErrors: !o.loudErrors, now: () => t, print: () => {},
  });
  const game = kernel.game as Mutable<Game>;
  if (o.items?.length) {
    const reg = game.content.items;
    const warn = console.warn; console.warn = () => {};
    try { reg.define(o.items); } finally { console.warn = warn; }
  }
  if (o.players !== false) {
    fallbackPlayerStore(kernel.hub, true); // persistent in tests so saveAndReload keeps inventories
    game.players = kernel.fallbackPlayers;
    Object.defineProperty(game, 'player', { get: () => kernel.fallbackPlayers.local, configurable: true, enumerable: true });
  }
  for (const p of [...(o.providers ?? [])].sort((a, b) => a.order - b.order)) {
    try { await p.create(game); kernel.providers.push(p); } catch (e) { kernel.report(`provider:${p.id}`, e, 'load'); }
  }
  kernel.addSystems(o.systems ?? []);
  if (o.start !== false) {
    await kernel.save.newGame({ name: 'Tester', farm: 'Test Farm', seed: o.seed ?? 12345 }, !o.saveSlot);
  }

  const recordings = new Map<string, unknown[]>();
  const record = <K extends keyof GameEvents>(type: K): GameEvents[K][] => {
    let arr = recordings.get(type) as GameEvents[K][] | undefined;
    if (!arr) { arr = []; recordings.set(type, arr); kernel.events.on(type, (e) => { arr!.push(e); }, { priority: -1000 }); }
    return arr;
  };
  const frames = (n = 1) => { for (let i = 0; i < n; i++) { t += FIXED_DT * 1000; kernel.loop.frame(FIXED_DT); } };
  const flush = async () => { for (let i = 0; i < 5; i++) await new Promise<void>((r) => setTimeout(r, 0)); };

  return {
    game, kernel, backend, errors: kernel.errors.list,
    get player() { return kernel.fallbackPlayers.local; },
    run: (seconds) => frames(Math.max(1, Math.round(seconds / FIXED_DT))),
    frames,
    advanceMinutes: (m) => kernel.clock.advance(m),
    endDay: () => kernel.clock.endDay(),
    flush,
    actAs: <R>(player: PlayerId, id: string, args?: unknown) => kernel.net.invokeAsPlayer(id, args, player) as Promise<R>,
    addPlayer: (id) => { kernel.hub.addPlayer(id); return kernel.fallbackPlayers.get(id)!; },
    record,
    recorded: record,
    tap: (a) => { kernel.input.setVirtual(a, true); kernel.input.setVirtual(a, false); frames(1); },
    hold: (a, down = true) => kernel.input.setVirtual(a, down),
    saveAndReload: async () => {
      await kernel.save.save(kernel.save.currentSlot ?? 'test');
      await kernel.save.load(kernel.save.currentSlot!);
    },
  };
}
