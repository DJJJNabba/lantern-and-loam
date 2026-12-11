/**
 * createKernel(): builds the Game object with every kernel service, DOM-free. boot.ts adds the browser bits
 * (DOM input, IndexedDB, module globs, rAF); createTestGame() uses it headless.
 */
import { allContent, type Content } from '@/core/content';
import type { Game, GameSystem, Mutable, Provider } from '@/core/game';
import type { AtmosphereState, CameraState } from '@/core/render';
import type { PlayerId } from '@/core/types';
import './augment';
import { Clock } from './clock';
import { Conditions } from './conditions';
import { Debug } from './debug';
import { registerBuiltinCommands } from './debug-commands';
import { ErrorLog, type KernelError } from './errors';
import { EventBus } from './events';
import { FallbackPlayers } from './fallback-player';
import { Flags, Wallet } from './flags';
import { Input, type InputMode } from './input/input';
import { initSystems } from './loader';
import { Loop } from './loop';
import { Net } from './net';
import type { Perf } from './perf';
import { Platform } from './platform';
import { Rng } from './rng';
import { MemoryBackend, type SaveBackend } from './save/backends';
import { daySeed, SaveService } from './save/save';
import { Session } from './session';
import { Settings, type KeyValueStorage } from './settings';
import { StateHub } from './state/hub';
import { Systems } from './systems';

export interface KernelOptions {
  /** Debug/URL params. */
  params?: Record<string, string>;
  /** Save backend (or a lazy factory). Default: in-memory. */
  backend?: SaveBackend | (() => Promise<SaveBackend>);
  /** Storage for settings; null = memory only. Default: memory only. */
  settingsStorage?: KeyValueStorage | null;
  /** Deep-freeze store values. Default true. */
  freeze?: boolean;
  /** Mirror of the error list (boot passes window.__errors). */
  errorsMirror?: KernelError[] | null;
  /** Don't console.error reported errors (tests). */
  quietErrors?: boolean;
  inputMode?: InputMode;
  content?: Content;
  startMoney?: number;
  /** Wall-clock source for playtime (tests). */
  now?: () => number;
  /** Debug log printing (default console.log for enabled channels). */
  print?: (channel: string, args: unknown[]) => void;
}

export interface Kernel {
  readonly game: Mutable<Game>;
  readonly events: EventBus;
  readonly hub: StateHub;
  readonly net: Net;
  readonly clock: Clock;
  readonly rng: Rng;
  readonly input: Input;
  readonly save: SaveService;
  readonly flags: Flags;
  readonly wallet: Wallet;
  readonly conditions: Conditions;
  readonly settings: Settings;
  readonly debug: Debug;
  readonly systems: Systems;
  readonly errors: ErrorLog;
  readonly loop: Loop;
  /** Session lifecycle for the title screen: state, startNew, continue, join, host, quitToTitle. */
  readonly session: Session;
  /**
   * Multiplier for the dt handed to providers'/systems' `update` (world animation, entities). Default 1. The fixed
   * authority step keeps real time, except solo play with timeScale 0 (an explicit pause). Same as `loop.timeScale`.
   */
  timeScale: number;
  /** Freeze the scaled dt for `ms` of real time (impact freeze-frame, max 500 ms). Simulation keeps running. */
  hitstop(ms: number): void;
  /** Providers that were created, in order. */
  readonly providers: Provider[];
  /** Player resolver used for ctx.player when no players provider is installed. */
  readonly fallbackPlayers: FallbackPlayers;
  /** The atmosphere director provides the per-frame AtmosphereState (default: neutral daylight). */
  setAtmosphereSource(fn: (() => AtmosphereState) | null): void;
  /** Override the camera handed to renderer.begin (default: game.camera x/y, else 0,0). */
  setCameraSource(fn: (() => CameraState) | null): void;
  /** The installed atmosphere / camera sources (null = defaults) — save before a temporary override, restore after. */
  getAtmosphereSource(): (() => AtmosphereState) | null;
  getCameraSource(): (() => CameraState) | null;
  /** Browser features: download/upload/copy/share/fullscreen/wake lock (guarded; see platform.ts). */
  readonly platform: Platform;
  /** Frame-time sampler: `perf.report()` (percentiles), `perf.detail = true` for per-hook ms. Also `window.__perf()`. */
  readonly perf: Perf;
  /** Init already-imported systems (dependency order). */
  addSystems(list: GameSystem[]): void;
  /** Start a solo session that is never saved (debug params / no title screen). */
  startThrowaway(seed?: number): Promise<void>;
  /** Report a failure (shows in window.__errors and the dev overlay). */
  report(where: string, err: unknown, kind?: KernelError['kind']): void;
}

export function createKernel(o: KernelOptions = {}): Kernel {
  const errors = new ErrorLog(o.errorsMirror ?? null, o.quietErrors ?? false);
  const report = (where: string, err: unknown, kind: KernelError['kind'] = 'runtime') => { errors.report(where, err, kind); };
  let game: Mutable<Game>;
  let net: Net;
  const isAuthority = () => net?.isAuthority ?? true;
  const localId = (): PlayerId => net?.localId ?? 'host';

  const settings = new Settings(o.settingsStorage ?? null);
  const debug = new Debug(o.params ?? {}, { print: o.print });
  const events = new EventBus(isAuthority, (type, err) => report(`event:${type}`, err));
  const hub = new StateHub({
    isAuthority, localId, freeze: o.freeze ?? true, onError: (w, e) => report(w, e),
    onWarn: (m) => (o.quietErrors ? debug.log('state', m) : console.warn(m)),
  });
  const rng = new Rng(Number(o.params?.seed) || 1);
  const systems = new Systems();
  const fallbackPlayers = new FallbackPlayers(() => game, hub, localId);
  const resolvePlayer = (id: PlayerId) => {
    const players = (game as Partial<Game>).players;
    return players ? players.get(id) : fallbackPlayers.get(id);
  };
  const localMap = () => { try { return (game as Partial<Game>).player?.mapId ?? null; } catch { return null; } };
  net = new Net(() => game, resolvePlayer, localMap, (w, e) => report(w, e));

  let backendP: Promise<SaveBackend> | null = null;
  const backend = () => (backendP ??= typeof o.backend === 'function' ? o.backend() : Promise.resolve(o.backend ?? new MemoryBackend()));

  const flags = new Flags(hub, events);
  const wallet = new Wallet(hub, events, isAuthority, o.startMoney ?? 500);
  const save = new SaveService({ game: () => game, hub, net, rng, events, systems: () => systems.list, backend, report: (w, e) => report(w, e), now: o.now });
  const clock = new Clock(hub, events, {
    isSolo: () => net.mode === 'solo',
    isAuthority,
    fadeOut: () => (game as Partial<Game>).fx?.fade('black', 0.6),
    fadeIn: () => (game as Partial<Game>).fx?.fade('clear', 0.6),
    autosave: () => (save.currentSlot && settings.get<boolean>('autosave', true) !== false ? save.save(undefined, true) : undefined),
    onError: (w, e) => report(w, e),
  });
  const conditions = new Conditions({
    clock, flags, rng,
    localPlayer: () => (game as Partial<Game>).player,
    currentMap: () => { try { return (game as Partial<Game>).world?.current?.id; } catch { return undefined; } },
    warn: (m) => debug.log('conditions', m),
  });
  const input = new Input(settings, o.inputMode ?? 'kbm');
  if (o.params?.touch === '1') input.forceMode('touch');

  game = {
    events, content: o.content ?? allContent, state: hub, net, clock, rng, input, save, flags, conditions, settings, debug, systems,
    wallet, now: 0, dt: 0,
  } as unknown as Mutable<Game>;

  // Wiring
  settings.onChange((key) => events.emit('settings:change', { key }));
  hub.onPlayer((player, joined) => events.emit('state:player', { player, joined }));
  // A failed save must never be silent: toast it locally (the title/menu may show more detail).
  events.on('save:failed', (e) => {
    const ui = (game as Partial<Game>).ui;
    const why = e.reason === 'quota' ? 'the device is out of storage' : e.message || e.reason;
    try { ui?.toast(`${e.auto ? 'Autosave' : 'Save'} failed: ${why}`, { kind: 'bad', icon: 'ui.icon.save', ms: 6000 }); } catch { /* no ui */ }
  });
  events.on('day:start', () => rng.reseed(daySeed(save.session.value.seed, clock.dayIndex)), { authority: true, priority: 1000 });

  const providers: Provider[] = [];
  const loop = new Loop({
    game, input, clock, net,
    providers: () => providers,
    systems: () => systems.list,
    sessionActive: () => save.active,
    report: (w, e) => report(w, e),
  });

  // Y-03: the clock's sub-tick accumulator is saved, and the loop's fixed-step phase restarts on every load, so the
  // same inputs after a Continue land on the same 10-minute ticks.
  save.registerSlice('kernel.time', {
    save: () => ({ acc: clock.subTick }),
    load: (d) => { const v = d && typeof d === 'object' && !Array.isArray(d) ? (d as { acc?: unknown }).acc : 0; clock.subTick = typeof v === 'number' ? v : 0; loop.resync(); },
  });

  const session = new Session({ game: () => game, events, save, net, clock, input, loop, report: (w, e) => report(w, e) });

  const k: Kernel = {
    game, events, hub, net, clock, rng, input, save, flags, wallet, conditions, settings, debug, systems, errors, loop, providers,
    fallbackPlayers, session,
    get timeScale() { return loop.timeScale; },
    set timeScale(v: number) { loop.timeScale = Number.isFinite(v) && v > 0 ? v : 0; },
    hitstop: (ms) => loop.hitstop(ms),
    setAtmosphereSource: (fn) => loop.setAtmosphereSource(fn),
    setCameraSource: (fn) => loop.setCameraSource(fn),
    getAtmosphereSource: () => loop.atmosphereSourceFn,
    getCameraSource: () => loop.cameraSourceFn,
    platform: new Platform(),
    perf: loop.perf,
    addSystems: (list) => { initSystems(list, game, systems, errors, (m) => debug.log('systems', m)); },
    startThrowaway: (seed) => save.newGame({ name: 'Debug', farm: 'Debug Farm', seed: seed ?? (Number(o.params?.seed) || 12345) }, true),
    report,
  };
  registerBuiltinCommands(k);
  kernels.set(game, k);
  return k;
}

const kernels = new WeakMap<object, Kernel>();

/** The kernel behind a Game (providers use it for setAtmosphereSource / setCameraSource / the net + state seams). */
export function kernelOf(game: Game): Kernel | undefined { return kernels.get(game); }
