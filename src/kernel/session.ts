/**
 * Session lifecycle (`kernelOf(game).session`), used by the title screen:
 *
 *   title --startNew/continue/join--> starting --'game:ready'--> playing --quitToTitle--> ending --> title
 *
 * Starting through `game.save.newGame/load` or a transport's `startFromSnapshot` directly also ends in `playing`
 * ('game:ready' drives it). Events: 'session:state', 'session:start' (after 'game:ready'), 'session:end' (awaited,
 * before teardown). `quitToTitle()` tears down the transport, UI screens, audio, clock, input, loop time scale,
 * every store and every save slice (world), so another session can start without a reload.
 */
import type { Game } from '@/core/game';
import type { Json, Unsub } from '@/core/types';
import type { Clock } from './clock';
import type { EventBus } from './events';
import type { Input } from './input/input';
import type { Loop } from './loop';
import type { Net } from './net';
import type { SaveService, StartKind } from './save/save';

export type SessionStateName = 'title' | 'starting' | 'playing' | 'ending';

export interface StartNewOpts { name: string; farm: string; look?: Json; seed?: number; /** Never saved (debug / tutorial). */ throwaway?: boolean }

export interface SessionDeps {
  game: () => Game;
  events: EventBus;
  save: SaveService;
  net: Net;
  clock: Clock;
  input: Input;
  loop: Loop;
  report: (where: string, err: unknown) => void;
}

export class Session {
  private _state: SessionStateName = 'title';
  private _kind: StartKind | null = null;
  private pendingKind: StartKind | null = null;
  private readonly disposers: (() => void)[] = [];
  private ending: Promise<void> | null = null;
  private wasGuest = false;

  constructor(private readonly d: SessionDeps) {
    // Any start path (session API, save.newGame/load directly, a transport join) ends in 'game:ready'.
    d.events.on('game:ready', (e) => {
      this._kind = this.pendingKind ?? (e.mode === 'guest' ? 'join' : d.save.currentSlot ? (e.isNew ? 'new' : 'load') : 'throwaway');
      this.pendingKind = null;
      d.loop.resetHealth();
      this.set('playing');
      d.events.emit('session:start', { mode: e.mode, isNew: e.isNew, slot: d.save.currentSlot, kind: this._kind });
    }, { priority: -100000 });
    // A guest whose host closed the room (or who lost the connection for good) goes back to the title.
    d.net.onModeChange((mode) => {
      if (mode === 'guest') { this.wasGuest = true; return; }
      if (mode === 'solo' && this.wasGuest) {
        this.wasGuest = false;
        if (this._state === 'playing') void this.quitToTitle({ reason: 'disconnected' }).catch((err) => d.report('session.quit', err));
      }
    });
  }

  get state(): SessionStateName { return this._state; }
  /** How the running session started (null on the title screen). */
  get kind(): StartKind | null { return this._state === 'playing' ? this._kind : null; }
  get slot(): string | null { return this.d.save.currentSlot; }
  get playing(): boolean { return this._state === 'playing'; }

  /** New farm (authority). Resolves once systems started and 'game:ready' fired. */
  async startNew(opts: StartNewOpts): Promise<void> {
    this.beginStart(opts.throwaway ? 'throwaway' : 'new');
    try { await this.d.save.newGame({ name: opts.name, farm: opts.farm, look: opts.look, seed: opts.seed }, !!opts.throwaway); }
    catch (e) { this.failStart(); throw e; }
  }

  /** Load a save slot. Damaged slots reject with a SaveError (code 'damaged' / 'missing' / 'version'). */
  async continue(slot: string): Promise<void> {
    this.beginStart('load');
    try { await this.d.save.load(slot); }
    catch (e) { this.failStart(); throw e; }
  }

  /** Join a co-op room as a guest (needs the net transport). */
  async join(room: string, opts: { name?: string; url?: string } = {}): Promise<void> {
    this.beginStart('join');
    try {
      await this.d.net.join(room, opts);
      if (this._state !== 'playing') throw new Error('Could not join the game.');
    } catch (e) {
      try { this.d.net.leave(); } catch { /* ignore */ }
      this.failStart();
      throw e;
    }
  }

  /** Open the running solo session to co-op guests. Resolves with the room code + join URL. */
  host(opts: { room?: string; name?: string } = {}): Promise<{ room: string; url: string }> {
    if (this._state !== 'playing') return Promise.reject(new Error('Start or load a farm before hosting.'));
    if (!this.d.net.isAuthority) return Promise.reject(new Error('Only the host of a game can open it to others.'));
    return this.d.net.host(opts);
  }

  /** Run `fn` when the current session ends (per-session listeners). Returns a function that cancels it. */
  onEnd(fn: () => void): Unsub {
    this.disposers.push(fn);
    return () => { const i = this.disposers.indexOf(fn); if (i >= 0) this.disposers.splice(i, 1); };
  }
  /** Sugar: keep an unsubscribe function until the session ends (`session.track(game.events.on(...))`). */
  track(unsub: Unsub | (() => unknown)): void { this.onEnd(() => { unsub(); }); }

  /**
   * End the session and return to the title. `save: true` saves first (authority with a slot). Safe to call twice.
   * Order: 'session:end' (awaited) -> optional save -> per-session disposers -> net.leave -> close UI screens ->
   * silence music/ambience -> clock/input/loop reset -> stores + slices reset -> state 'title'.
   */
  quitToTitle(opts: { save?: boolean; reason?: string } = {}): Promise<void> {
    if (this.ending) return this.ending;
    if (this._state === 'title') return Promise.resolve();
    this.ending = this.runQuit(opts).finally(() => { this.ending = null; });
    return this.ending;
  }

  private async runQuit(opts: { save?: boolean; reason?: string }): Promise<void> {
    const { d } = this;
    const step = async (where: string, fn: () => unknown) => { try { await fn(); } catch (e) { d.report(`session.quit:${where}`, e); } };
    this.set('ending');
    await step('event', () => d.events.emitAsync('session:end', { reason: opts.reason ?? 'quit' }));
    if (opts.save && d.net.isAuthority && d.save.currentSlot) await step('save', () => d.save.save());
    for (const fn of this.disposers.splice(0)) await step('dispose', fn);
    this.wasGuest = false;
    await step('net', () => d.net.leave());
    const g = d.game() as Partial<Game>;
    await step('ui', () => {
      const ui = g.ui;
      if (!ui) return;
      for (let i = 0; i < 32 && ui.top; i++) ui.close();
      ui.prompt(null);
    });
    await step('audio', () => {
      const a = g.audio as (Game['audio'] & { stopAll?: (fade?: number) => void }) | undefined;
      if (a?.stopAll) a.stopAll(0.6); else { a?.music(null, { fade: 0.6 }); a?.ambience({}, { fade: 0.6 }); }
    });
    await step('clock', () => d.clock.resetLocal());
    await step('loop', () => { d.loop.timeScale = 1; d.loop.hitstop(0); d.loop.resync(); });
    await step('input', () => { d.input.releaseAll(); d.input.setVirtualMove(null); });
    await step('state', () => d.save.end());
    this._kind = null;
    this.set('title');
  }

  private beginStart(kind: StartKind): void {
    if (this._state !== 'title') throw new Error(`[session] cannot start a session while ${this._state} (quitToTitle first)`);
    this.pendingKind = kind;
    this.set('starting');
  }

  private failStart(): void {
    this.pendingKind = null;
    if (this._state === 'starting') {
      try { this.d.save.end(); } catch (e) { this.d.report('session.failStart', e); }
      this.set('title');
    }
  }

  private set(s: SessionStateName): void {
    if (s === this._state) return;
    const previous = this._state;
    this._state = s;
    this.d.events.emit('session:state', { state: s, previous });
  }
}
