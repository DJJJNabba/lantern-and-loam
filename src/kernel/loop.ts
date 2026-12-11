/**
 * The frame loop (ARCHITECTURE §2). Defensive: renderer, camera, atmosphere, ui, world and players come from other
 * providers and may be missing - the loop skips what is absent and never throws.
 *
 *   input.poll
 *   providers.update(dt) (provider order; UI consumes input here) -> systems.update(dt)           every client
 *   fixed 60 Hz (authority, session started): clock.step -> providers.simulate -> systems.simulate
 *   renderer.begin(camera, atmosphere) -> providers.draw -> systems.draw -> renderer.end()
 *   providers.drawUi -> renderer.present?()   (no renderer: fallbackFrame)
 *
 * Time: `dt` handed to update hooks = real dt x `timeScale` (0 during a `hitstop`). Providers listed in `unscaled`
 * (default: ui, fx, audio) get the real dt. The fixed authority step always runs on real time, except in SOLO play with
 * `timeScale === 0` (an explicit pause). `game.now` is real seconds since boot; `game.dt` is the scaled frame delta.
 *
 * Errors: every hook is try/caught and reported (deduplicated). A hook that fails `DISABLE_AFTER_CONSECUTIVE` frames
 * in a row (or `DISABLE_AFTER_TOTAL` times overall) is disabled and reported once; `reenable()` turns it back on.
 * The loop itself allocates nothing per frame.
 */
import type { Game, GameSystem, Mutable, Provider } from '@/core/game';
import type { AtmosphereState, CameraState } from '@/core/render';
import type { Clock } from './clock';
import type { Input } from './input/input';
import type { Net } from './net';
import { Perf, type HookPhase } from './perf';

export const FIXED_DT = 1 / 60;
/** At most this many fixed steps per frame; the rest of the backlog is dropped (no spiral of death). */
export const MAX_STEPS = 5;
/** Real frame deltas are clamped to this (a tab that slept for minutes resumes with one normal frame). */
export const MAX_FRAME_DT = 0.1;
export const DISABLE_AFTER_CONSECUTIVE = 30;
export const DISABLE_AFTER_TOTAL = 300;
/** Seconds without input before an idle screen drops to `idleFps`. */
export const IDLE_AFTER_S = 2;
/** Longest single hitstop (ms). */
export const MAX_HITSTOP_MS = 500;

const DEFAULT_ATMOSPHERE_VALUE: AtmosphereState = {
  ambient: [1, 1, 1], sunDir: { x: 0.35, y: 0.6 }, shadowLength: 0.6, shadowAlpha: 0.35,
  tint: [1, 1, 1], saturation: 1, contrast: 1,
  fogDensity: 0, fogColor: [0.8, 0.82, 0.86], fogDrift: { x: 4, y: 0 },
  cloudShadow: 0, cloudDrift: { x: 6, y: 2 }, wind: 0.2, gust: 0.1,
  bloom: 0.3, vignette: 0.15, flash: 0,
  seasonRow: 'season.spring',
  waterShallow: [0.36, 0.62, 0.7], waterDeep: [0.16, 0.32, 0.46], waterSparkle: 0.4, rain: 0, windowGlow: 0, indoor: false,
};
/** Neutral daylight, used until the atmosphere director calls kernel.setAtmosphereSource(). */
export const DEFAULT_ATMOSPHERE: Readonly<AtmosphereState> = Object.freeze(DEFAULT_ATMOSPHERE_VALUE);

export interface LoopDeps {
  game: Mutable<Game>;
  input: Input;
  clock: Clock;
  net: Net;
  providers: () => readonly Provider[];
  systems: () => readonly GameSystem[];
  /** True once a session started (new game / load / join): gates the authority simulation. */
  sessionActive: () => boolean;
  report: (where: string, err: unknown) => void;
  /** Called instead of the render bracket when no renderer is installed. */
  fallbackFrame?: (time: number) => void;
}

type HookName = 'update' | 'simulate' | 'draw' | 'drawUi';
interface HookRec { where: string; owner: string; consecutive: number; total: number; disabled: boolean }
type HookSet = Record<HookName, HookRec>;

export class Loop {
  private acc = 0;
  frames = 0;
  private raf = 0;
  private running = false;
  private last = 0;
  private cameraSource: (() => CameraState) | null = null;
  private atmosphereSource: (() => AtmosphereState) | null = null;
  private readonly cam: CameraState = { x: 0, y: 0 };
  private readonly hooks = new WeakMap<object, HookSet>();
  private readonly hookList: HookRec[] = [];
  private readonly misc = new Map<string, HookRec>();
  private hitstopLeft = 0;
  /** Called after each frame (boot uses it to set window.__ready). */
  afterFrame: (() => void) | null = null;
  /**
   * End-of-frame hooks (after simulate + draw, also in render-less/background frames): the co-op transport flushes
   * here so state changed in this frame's fixed steps reaches guests in the same frame.
   */
  readonly frameEnd = new Set<() => void>();
  /** Drawn instead of the render bracket while no renderer is installed. */
  fallbackFrame: ((time: number) => void) | null;
  /** Multiplier for the dt handed to update hooks (and so world animation). 0 = frozen; default 1. */
  timeScale = 1;
  /** Real (unscaled, clamped) delta of the current frame. */
  realDt = 0;
  /** Scaled delta of the current frame (what update hooks receive). */
  scaledDt = 0;
  /** Provider ids whose `update` receives the real dt (UI, fx tweens and the audio scheduler never slow down). */
  readonly unscaled = new Set<string>(['ui', 'fx', 'audio']);
  /** Optional: called when a hook gets disabled after repeated failures. */
  onDisable: ((where: string) => void) | null = null;
  /** Fixed steps run in the last frame (diagnostics). */
  stepsLastFrame = 0;
  /** Frame-time sampler (`kernelOf(game).perf`, `window.__perf()`). */
  readonly perf = new Perf();
  /**
   * Battery saver (M-11): while this returns true (title screen, a static menu in solo play) and no input arrived for
   * `IDLE_AFTER_S`, `start()` runs frames at `idleFps` instead of the display rate (the accumulated time is handed to
   * the frame, so nothing slows down). Any input event, or anything held, restores the full rate at once.
   */
  idleWhen: (() => boolean) | null = null;
  /** Frame rate while idle (default 15). */
  idleFps = 15;
  /** True while the last rAF tick was throttled (diagnostics / tests). */
  idling = false;
  private idleAcc = 0;
  private idleSince = 0;
  private lastActivity = -1;

  constructor(private readonly d: LoopDeps) { this.fallbackFrame = d.fallbackFrame ?? null; }

  setCameraSource(fn: (() => CameraState) | null): void { this.cameraSource = fn; }
  setAtmosphereSource(fn: (() => AtmosphereState) | null): void { this.atmosphereSource = fn; }
  /** The installed camera source (null = `game.camera`), e.g. to restore it after a temporary override (title diorama). */
  get cameraSourceFn(): (() => CameraState) | null { return this.cameraSource; }
  /** The installed atmosphere source (null = neutral daylight). */
  get atmosphereSourceFn(): (() => AtmosphereState) | null { return this.atmosphereSource; }

  private timed(h: HookRec, phase: HookPhase, t0: number): void { this.perf.addHook(h.owner, phase, this.perf.clock() - t0); }

  camera(): CameraState {
    if (this.cameraSource) return this.cameraSource();
    const cam = (this.d.game as Partial<Game>).camera;
    this.cam.x = cam ? cam.x : 0; this.cam.y = cam ? cam.y : 0;
    return this.cam;
  }
  atmosphere(): AtmosphereState { return this.atmosphereSource ? this.atmosphereSource() : DEFAULT_ATMOSPHERE; }

  /** Freeze the scaled dt for `ms` of real time (impact freeze-frame). Overlapping calls take the longest. */
  hitstop(ms: number): void {
    const s = Math.min(Math.max(Number(ms) || 0, 0), MAX_HITSTOP_MS) / 1000;
    if (s > this.hitstopLeft) this.hitstopLeft = s;
  }
  /** Seconds of hitstop left. */
  get hitstopRemaining(): number { return this.hitstopLeft; }
  /** Effective scale this frame: 0 during a hitstop, else `timeScale`. */
  get effectiveScale(): number { return this.hitstopLeft > 0 ? 0 : this.timeScale; }
  /** Simulation is held: solo play with timeScale 0. */
  get simulationPaused(): boolean { return this.timeScale === 0 && this.d.net.mode === 'solo'; }

  /** Ids of hooks disabled after repeated failures. */
  disabled(): string[] { const out: string[] = []; for (const h of this.hookList) if (h.disabled) out.push(h.where); for (const h of this.misc.values()) if (h.disabled) out.push(h.where); return out; }
  /** Re-enable disabled hooks (all, or those whose id contains `match`). */
  reenable(match?: string): void {
    for (const h of [...this.hookList, ...this.misc.values()]) if (!match || h.where.includes(match)) { h.disabled = false; h.consecutive = 0; h.total = 0; }
  }
  /** Forget hook health (new session). */
  resetHealth(): void { this.reenable(); }

  /**
   * Run one frame with a real-time delta in seconds. Never throws. `render = false` skips the render bracket and UI
   * (background ticking of a hidden co-op tab keeps the simulation and the net flowing).
   */
  frame(realDt: number, render = true): void {
    const { game, input, clock, net } = this.d;
    const perf = this.perf;
    const detail = perf.detail;
    perf.frameStart();
    const raw = realDt > 0 ? (realDt < MAX_FRAME_DT ? realDt : MAX_FRAME_DT) : 0;
    let scale = this.timeScale > 0 ? this.timeScale : 0;
    if (this.hitstopLeft > 0) { this.hitstopLeft -= raw; if (this.hitstopLeft < 1e-6) this.hitstopLeft = 0; scale = 0; }
    const dt = raw * scale;
    this.realDt = raw;
    this.scaledDt = dt;
    game.dt = dt;
    game.now += raw;
    const providers = this.d.providers();
    const systems = this.d.systems();

    try { input.poll(raw); } catch (e) { this.d.report('input.poll', e); }
    for (let i = 0; i < providers.length; i++) {
      const p = providers[i];
      if (!p.update) continue;
      const h = this.rec(p, 'provider', 'update');
      if (h.disabled) continue;
      const t0 = detail ? perf.clock() : 0;
      try { p.update(this.unscaled.has(p.id) ? raw : dt, game); this.ok(h); } catch (e) { this.fail(h, e); }
      if (detail) this.timed(h, 'update', t0);
    }
    for (let i = 0; i < systems.length; i++) {
      const s = systems[i];
      if (!s.update) continue;
      const h = this.rec(s, 'system', 'update');
      if (h.disabled) continue;
      const t0 = detail ? perf.clock() : 0;
      try { s.update(dt, game); this.ok(h); } catch (e) { this.fail(h, e); }
      if (detail) this.timed(h, 'update', t0);
    }

    let steps = 0;
    if (net.isAuthority && this.d.sessionActive() && !this.simulationPaused) {
      this.acc += raw;
      while (this.acc >= FIXED_DT - 1e-9 && steps < MAX_STEPS) {
        this.acc -= FIXED_DT;
        if (this.acc < 0) this.acc = 0;
        steps++;
        try { clock.step(FIXED_DT); } catch (e) { this.d.report('clock.step', e); }
        for (let i = 0; i < providers.length; i++) {
          const p = providers[i];
          if (!p.simulate) continue;
          const h = this.rec(p, 'provider', 'simulate');
          if (h.disabled) continue;
          const t0 = detail ? perf.clock() : 0;
          try { p.simulate(FIXED_DT, game); this.ok(h); } catch (e) { this.fail(h, e); }
          if (detail) this.timed(h, 'simulate', t0);
        }
        for (let i = 0; i < systems.length; i++) {
          const s = systems[i];
          if (!s.simulate) continue;
          const h = this.rec(s, 'system', 'simulate');
          if (h.disabled) continue;
          const t0 = detail ? perf.clock() : 0;
          try { s.simulate(FIXED_DT, game); this.ok(h); } catch (e) { this.fail(h, e); }
          if (detail) this.timed(h, 'simulate', t0);
        }
      }
      if (this.acc > FIXED_DT * MAX_STEPS) this.acc = 0; // spiral-of-death guard: drop the backlog
    } else this.acc = 0;
    this.stepsLastFrame = steps;

    const r = render ? (game as Partial<Game>).renderer : undefined;
    if (!render) { /* background tick: no drawing */ }
    else if (r) {
      let begun = false;
      try { r.begin(this.camera(), this.atmosphere()); begun = true; } catch (e) { this.d.report('renderer.begin', e); }
      if (begun) {
        for (let i = 0; i < providers.length; i++) {
          const p = providers[i];
          if (!p.draw) continue;
          const h = this.rec(p, 'provider', 'draw');
          if (h.disabled) continue;
          const t0 = detail ? perf.clock() : 0;
          try { p.draw(game); this.ok(h); } catch (e) { this.fail(h, e); }
          if (detail) this.timed(h, 'draw', t0);
        }
        for (let i = 0; i < systems.length; i++) {
          const s = systems[i];
          if (!s.draw) continue;
          const h = this.rec(s, 'system', 'draw');
          if (h.disabled) continue;
          const t0 = detail ? perf.clock() : 0;
          try { s.draw(game); this.ok(h); } catch (e) { this.fail(h, e); }
          if (detail) this.timed(h, 'draw', t0);
        }
        try { r.end(); } catch (e) { this.d.report('renderer.end', e); }
      }
      for (let i = 0; i < providers.length; i++) {
        const p = providers[i];
        if (!p.drawUi) continue;
        const h = this.rec(p, 'provider', 'drawUi');
        if (h.disabled) continue;
        const t0 = detail ? perf.clock() : 0;
        try { p.drawUi(game); this.ok(h); } catch (e) { this.fail(h, e); }
        if (detail) this.timed(h, 'drawUi', t0);
      }
      const present = (r as { present?: () => void }).present;
      if (typeof present === 'function') { try { present.call(r); } catch (e) { this.d.report('renderer.present', e); } }
    } else if (this.fallbackFrame) {
      const h = this.miscRec('fallbackFrame');
      if (!h.disabled) { try { this.fallbackFrame(game.now); this.ok(h); } catch (e) { this.fail(h, e); } }
    }

    this.frames++;
    if (this.frameEnd.size) for (const fn of this.frameEnd) { try { fn(); } catch (e) { this.d.report('loop.frameEnd', e); } }
    perf.frameEnd(raw, steps);
    if (this.afterFrame) { try { this.afterFrame(); } catch (e) { this.d.report('afterFrame', e); } }
  }

  /** Drive frames with requestAnimationFrame (browser). Returns a stop function. */
  start(raf: (cb: (t: number) => void) => number = requestAnimationFrame, cancel: (id: number) => void = cancelAnimationFrame): () => void {
    if (this.running) return () => { this.stop(cancel); };
    this.running = true;
    this.last = -1;
    const tick = (t: number) => {
      if (!this.running) return;
      let dt = this.last < 0 ? FIXED_DT : (t - this.last) / 1000;
      this.last = t;
      if (this.throttled(t, dt)) { this.raf = raf(tick); return; }
      if (this.idleAcc > 0) { dt += this.idleAcc; this.idleAcc = 0; }
      this.frame(dt);
      this.raf = raf(tick);
    };
    this.raf = raf(tick);
    return () => { this.stop(cancel); };
  }
  private stop(cancel: (id: number) => void): void { this.running = false; cancel(this.raf); }

  /** Should this rAF tick be skipped (idle throttle)? `t` in ms, `dt` in s. Skipped time accumulates. */
  throttled(t: number, dt: number): boolean {
    const input = this.d.input;
    const act = input.activity;
    let idle = false;
    try { idle = !!this.idleWhen?.(); } catch { idle = false; }
    if (!idle || act !== this.lastActivity || input.engaged) {
      this.lastActivity = act;
      this.idleSince = t;
      this.idling = false;
      return false;
    }
    if (t - this.idleSince < IDLE_AFTER_S * 1000) { this.idling = false; return false; }
    this.idling = true;
    if (this.idleAcc + dt < 1 / Math.max(1, this.idleFps) - 1e-4) { this.idleAcc += dt; return true; }
    return false;
  }
  get isRunning(): boolean { return this.running; }
  /** Forget the last rAF timestamp (after the tab was hidden) so the next frame is a normal one. */
  resync(): void { this.last = -1; this.acc = 0; this.idleAcc = 0; }

  /**
   * Hidden-tab ticking for co-op (rAF stops in background tabs): run `seconds` of real time as render-less frames of
   * at most MAX_STEPS fixed steps each, capped at `maxSeconds` (the rest is dropped, never a burst on return).
   */
  background(seconds: number, maxSeconds = 2): void {
    let left = Math.min(Math.max(0, seconds), maxSeconds);
    const chunk = FIXED_DT * MAX_STEPS; // a chunk the fixed step can fully consume (no dropped backlog)
    while (left > 1e-4) { const d = Math.min(chunk, left); this.frame(d, false); left -= d; }
  }

  /** Advance `seconds` of game time in fixed frames (tests, headless). */
  run(seconds: number, frameDt = FIXED_DT): void {
    let left = seconds;
    while (left > 1e-9) { const d = Math.min(frameDt, left); this.frame(d); left -= d; }
  }

  // ------------------------------------------------------------------ hook health
  private rec(owner: Provider | GameSystem, kind: 'provider' | 'system', hook: HookName): HookRec {
    let set = this.hooks.get(owner);
    if (!set) {
      const mk = (n: HookName): HookRec => { const r = { where: `${kind}:${owner.id}.${n}`, owner: `${kind}:${owner.id}`, consecutive: 0, total: 0, disabled: false }; this.hookList.push(r); return r; };
      set = { update: mk('update'), simulate: mk('simulate'), draw: mk('draw'), drawUi: mk('drawUi') };
      this.hooks.set(owner, set);
    }
    return set[hook];
  }
  private miscRec(where: string): HookRec {
    let r = this.misc.get(where);
    if (!r) { r = { where, owner: where, consecutive: 0, total: 0, disabled: false }; this.misc.set(where, r); }
    return r;
  }
  private ok(h: HookRec): void { if (h.consecutive) h.consecutive = 0; }
  private fail(h: HookRec, e: unknown): void {
    h.consecutive++; h.total++;
    this.d.report(h.where, e);
    if (h.consecutive >= DISABLE_AFTER_CONSECUTIVE || h.total >= DISABLE_AFTER_TOTAL) {
      h.disabled = true;
      this.d.report(h.where, new Error(`disabled after ${h.total} failures (kernelOf(game).loop.reenable() to retry)`));
      if (this.onDisable) { try { this.onDisable(h.where); } catch { /* ignore */ } }
    }
  }
}
