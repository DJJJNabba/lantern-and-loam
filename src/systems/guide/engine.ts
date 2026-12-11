/**
 * The hint scheduler (pure, no game access): picks at most one hint at a time from the definitions whose condition
 * has held for a moment, never while play is blocked, with a quiet spell between hints; ends the hint when the player
 * does the thing (`done` / `doneEvent`), when it times out, or when dismissed.
 */
import { testCond } from './cond';
import type { ActiveHint, Facts, HintDef } from './types';

export interface EngineOpts {
  /** Quiet seconds after a hint times out or is dismissed. */
  cooldown: number;
  /** Quiet seconds after the player did what a hint said (keeps a teaching chain flowing). */
  afterDone: number;
  /** Quiet seconds at session start. */
  firstDelay: number;
  /** A hint stays at least this long before `done` may close it. */
  minShow: number;
  /** Default seconds on screen. */
  ttl: number;
  /** Fade-out seconds. */
  fade: number;
}

/** Hints at or above this priority skip the quiet spell between hints. */
export const URGENT = 80;

export const DEFAULT_OPTS: EngineOpts = { cooldown: 12, afterDone: 2.5, firstDelay: 2, minShow: 1.4, ttl: 9, fade: 0.35 };

export interface StepCtx {
  facts: Facts;
  /** Hints switched on (Settings). */
  enabled: boolean;
  /** A menu, dialogue, cutscene or summary is up: nothing new shows and the clock of the shown hint pauses. */
  blocked: boolean;
  /** The local line is out: only `duringFishing` hints run. */
  fishing: boolean;
  isSeen(id: string): boolean;
}

export class HintEngine {
  active: ActiveHint | null = null;
  private readonly holdT = new Map<string, number>();
  private quiet: number;

  constructor(private readonly defs: () => readonly HintDef[], readonly opts: EngineOpts = DEFAULT_OPTS) {
    this.quiet = opts.firstDelay;
  }

  /** Seconds before another hint may appear. */
  get quietLeft(): number { return Math.max(0, this.quiet); }

  /** Advance by `dt` seconds. Returns the hint that was just shown (caller marks it seen), if any. */
  step(dt: number, ctx: StepCtx): HintDef | null {
    const a = this.active;
    if (a) {
      if (a.ending) {
        a.out += dt;
        if (a.out >= this.opts.fade) {
          this.quiet = a.ending === 'done' ? this.opts.afterDone : this.opts.cooldown;
          this.active = null;
        }
        return null;
      }
      if (!ctx.enabled) { this.end('disabled'); return null; }
      const paused = ctx.blocked || (ctx.fishing && !a.def.duringFishing);
      if (!paused) a.age += dt;
      if (a.age >= (a.def.ttl ?? this.opts.ttl)) this.end('timeout');
      else if (a.age >= this.opts.minShow && this.isDone(a, ctx.facts)) this.end('done');
      return null;
    }
    if (!ctx.enabled || ctx.blocked) return null;
    this.quiet -= dt;
    let best: HintDef | null = null;
    let waiting = -Infinity; // highest priority still within its hold time
    for (const def of this.defs()) {
      if (!this.eligible(def, ctx)) { this.holdT.delete(def.id); continue; }
      const t = (this.holdT.get(def.id) ?? 0) + dt;
      this.holdT.set(def.id, t);
      if (t < (def.hold ?? 0.6)) { waiting = Math.max(waiting, def.priority ?? 0); continue; }
      if (!best || (def.priority ?? 0) > (best.priority ?? 0)) best = def;
    }
    // a more important hint is about to be ready: let it go first
    // urgent hints (priority >= URGENT: a bite, a friend arriving) skip the quiet spell
    if (!best || waiting > (best.priority ?? 0)) return null;
    if (this.quiet > 0 && (best.priority ?? 0) < URGENT) return null;
    this.show(best, ctx.facts);
    return best;
  }

  /** Put a hint up now (if nothing is showing). */
  force(def: HintDef, facts: Facts): boolean {
    if (this.active && !this.active.ending) return false;
    this.show(def, facts);
    return true;
  }

  /** Start the fade-out of the current hint. */
  end(reason: NonNullable<ActiveHint['ending']>): void {
    if (this.active && !this.active.ending) { this.active.ending = reason; this.active.out = 0; }
  }

  /** Forget hold timers and quiet time (new session). */
  reset(): void { this.active = null; this.holdT.clear(); this.quiet = this.opts.firstDelay; }

  private eligible(def: HintDef, ctx: StepCtx): boolean {
    if (ctx.isSeen(def.id)) return false;
    if (def.modes && !def.modes.includes(ctx.facts.mode)) return false;
    if (ctx.fishing && !def.duringFishing) return false;
    if (!testCond(def.when, ctx.facts)) return false;
    // already done? then it would only flash: skip (not marked seen, so it can still teach later)
    if (def.done && testCond(def.done, ctx.facts)) return false;
    return true;
  }

  private show(def: HintDef, facts: Facts): void {
    const base: Record<string, number> = {};
    for (const e of evs(def.doneEvent)) base[e] = facts.events(e);
    this.active = { def, age: 0, base, ending: null, out: 0 };
    this.holdT.clear();
  }

  private isDone(a: ActiveHint, f: Facts): boolean {
    if (a.def.done && testCond(a.def.done, f)) return true;
    for (const e of evs(a.def.doneEvent)) if (f.events(e) > (a.base[e] ?? 0)) return true;
    return false;
  }
}

const evs = (v: string | string[] | undefined): string[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
