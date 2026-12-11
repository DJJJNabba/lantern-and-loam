/**
 * The step runner: pure control flow for one cutscene run (no rendering, no game services). Sequencing, waits on a
 * frame-driven clock, labels / goto / branch on variables or conditions, parallel `together`, variables, the outcome
 * queue and skipping. Visual verbs are supplied as handlers by the stage (stage.ts) or by other systems.
 *
 * Skip contract: `skip()` sets `skipping`, resolves every pending wait/blocker at once, and the runner keeps executing
 * the remaining steps instantly (handlers see `run.skipping` and jump to their end state; choices take their default),
 * so every outcome step on the path is still queued and committed.
 */
import type { CutsceneStep } from '@/core/apis';
import type { Condition } from '@/core/schema/common';
import type { Json } from '@/core/types';
import type { Outcome, StepHandler } from './types';

export interface RunHost {
  handlers: ReadonlyMap<string, StepHandler>;
  /** Send queued outcomes to the authority. `final` = end of the scene. */
  commit(ops: Outcome[], final: boolean): Promise<void>;
  /** Evaluate a game Condition for the local player. */
  test?(cond: Condition): boolean;
  log?(...args: unknown[]): void;
}

class Jump { constructor(readonly label: string) {} }
class End {}

const MAX_STEPS = 5000;

type BranchStep = CutsceneStep & {
  var?: string; eq?: Json; ne?: Json; gt?: number; lt?: number; gte?: number; lte?: number;
  cond?: Condition; flag?: string; notFlag?: string;
  then?: string | CutsceneStep[]; else?: string | CutsceneStep[];
};

export class Run {
  readonly vars: Record<string, Json>;
  readonly queue: Outcome[] = [];
  skipping = false;
  ended = false;
  /** Seconds since the run started (for animation). */
  time = 0;
  private steps = 0;
  private timers: { left: number; resolve: () => void }[] = [];
  private blockers = new Set<() => void>();
  private stage: import('./stage').Stage | null = null;

  constructor(readonly id: string, private readonly list: readonly CutsceneStep[], private readonly host: RunHost, vars: Record<string, Json> = {}) {
    this.vars = { ...vars };
  }

  /** Bind the stage passed to handlers (null = headless). */
  setStage(s: import('./stage').Stage | null): void { this.stage = s; }

  /** Resolve after `seconds` of frame time (instantly when skipping). */
  wait(seconds: number): Promise<void> {
    if (this.skipping || !(seconds > 0)) return Promise.resolve();
    return new Promise((resolve) => { this.timers.push({ left: seconds, resolve }); });
  }

  /** Race a promise with skipping: when skipped, resolves with `onSkip()` instead. */
  until<T>(p: Promise<T>, onSkip: () => T): Promise<T> {
    if (this.skipping) return Promise.resolve(onSkip());
    return new Promise<T>((resolve) => {
      let done = false;
      const fin = (v: T) => { if (!done) { done = true; this.blockers.delete(skipFn); resolve(v); } };
      const skipFn = () => fin(onSkip());
      this.blockers.add(skipFn);
      p.then(fin, () => fin(onSkip()));
    });
  }

  /** Advance the run's clock (called once per frame). */
  tick(dt: number): void {
    this.time += dt;
    if (!this.timers.length) return;
    const due: (() => void)[] = [];
    this.timers = this.timers.filter((t) => { t.left -= dt; if (t.left <= 0) { due.push(t.resolve); return false; } return true; });
    for (const r of due) r();
  }

  skip(): void {
    if (this.skipping || this.ended) return;
    this.skipping = true;
    const ts = this.timers; this.timers = [];
    for (const t of ts) t.resolve();
    for (const b of [...this.blockers]) b();
    this.blockers.clear();
  }

  /** Queue an outcome (committed at the next `commit` step or at the end). */
  push(o: Outcome): void { this.queue.push(o); }

  async flush(final: boolean): Promise<void> {
    const ops = this.queue.splice(0, this.queue.length);
    try { await this.host.commit(ops, final); } catch (e) { this.host.log?.('commit failed', e); }
  }

  /** Run the whole scene; resolves when finished (and committed). Never rejects. */
  async play(): Promise<void> {
    try {
      await this.runList(this.list, true);
    } catch (e) {
      if (!(e instanceof End)) {
        if (e instanceof Jump) this.host.log?.(`unknown label "${e.label}" in ${this.id}`);
        else this.host.log?.(`scene ${this.id} failed`, e);
      }
    }
    this.ended = true;
    // finish whatever is still pending (a step that threw mid-way) and commit
    const ts = this.timers; this.timers = [];
    for (const t of ts) t.resolve();
    await this.flush(true);
  }

  /** Run a list of steps in order. `top` = the scene's own list (labels resolve here last). */
  async runList(list: readonly CutsceneStep[], top = false): Promise<void> {
    let i = 0;
    while (i < list.length) {
      if (this.ended) return;
      const step = list[i];
      try {
        await this.exec(step);
        i++;
      } catch (e) {
        if (e instanceof Jump) {
          const at = list.findIndex((s) => s.do === 'label' && (s.name === e.label || s.id === e.label));
          if (at < 0) throw e; // bubble to the enclosing list
          i = at + 1;
          continue;
        }
        if (top && !(e instanceof End)) { this.host.log?.(`step ${i} (${step?.do}) of ${this.id} failed`, e); i++; continue; }
        throw e;
      }
    }
  }

  private async exec(step: CutsceneStep): Promise<void> {
    if (!step || typeof step.do !== 'string') return;
    if (++this.steps > MAX_STEPS) { this.host.log?.(`scene ${this.id}: step budget exceeded`); throw new End(); }
    const s = step as CutsceneStep & Record<string, unknown>;
    switch (step.do) {
      case 'label': return;
      case 'goto': throw new Jump(String(s.label ?? s.to ?? ''));
      case 'end': throw new End();
      case 'wait': await this.wait(Number(s.s ?? s.seconds ?? 0)); return;
      case 'set': {
        const k = String(s.var ?? ''); if (!k) return;
        if (s.add !== undefined) this.vars[k] = Number(this.vars[k] ?? 0) + Number(s.add);
        else this.vars[k] = (s.value ?? true) as Json;
        return;
      }
      case 'branch': {
        const b = s as BranchStep;
        const target = this.test(b) ? b.then : b.else;
        if (target === undefined) return;
        if (typeof target === 'string') throw new Jump(target);
        await this.runList(target);
        return;
      }
      case 'seq': await this.runList((s.steps as CutsceneStep[]) ?? []); return;
      case 'together': {
        const items = (s.steps as (CutsceneStep | CutsceneStep[])[]) ?? [];
        await Promise.all(items.map((it) => this.runList(Array.isArray(it) ? it : [it])));
        return;
      }
      case 'commit': await this.flush(false); return;
      // ---- outcomes (queued, committed through one authority action)
      case 'give': this.push({ type: 'give', item: String(s.item ?? s.id), qty: Number(s.qty ?? 1), quality: s.quality as 0 | 1 | 2 | 3 | undefined }); return;
      case 'flag': this.push({ type: 'flag', flag: String(s.flag), value: s.value === undefined ? true : !!s.value }); return;
      case 'friendship': this.push({ type: 'friendship', npc: String(s.npc), points: Number(s.points ?? 0) }); return;
      case 'quest': this.push({ type: 'quest', id: String(s.id ?? s.quest) }); return;
      case 'mail': this.push({ type: 'mail', id: String(s.id ?? s.mail), now: !!s.now }); return;
      case 'money': this.push({ type: 'money', amount: Number(s.amount ?? 0) }); return;
      case 'call': this.push({ type: 'call', id: String(s.id), args: (s.args ?? null) as Json }); return;
      default: {
        const h = this.host.handlers.get(step.do);
        if (!h) { this.host.log?.(`unknown step "${step.do}" in ${this.id}`); return; }
        await h(step, this, this.stage);
      }
    }
  }

  /** Evaluate a branch test: variable comparisons, flags (via cond) or a game Condition. */
  test(b: BranchStep): boolean {
    let ok = true;
    if (b.var !== undefined) {
      const v = this.vars[b.var];
      if (b.eq !== undefined) ok &&= v === b.eq || (typeof v === 'number' && Number(b.eq) === v);
      if (b.ne !== undefined) ok &&= v !== b.ne;
      if (b.gt !== undefined) ok &&= Number(v) > b.gt;
      if (b.lt !== undefined) ok &&= Number(v) < b.lt;
      if (b.gte !== undefined) ok &&= Number(v) >= b.gte;
      if (b.lte !== undefined) ok &&= Number(v) <= b.lte;
      if (b.eq === undefined && b.ne === undefined && b.gt === undefined && b.lt === undefined && b.gte === undefined && b.lte === undefined) ok &&= !!v;
    }
    const cond: Condition | undefined = b.cond ?? (b.flag || b.notFlag ? { ...(b.flag ? { flag: b.flag } : {}), ...(b.notFlag ? { notFlag: b.notFlag } : {}) } : undefined);
    if (cond) ok &&= this.host.test ? this.host.test(cond) : false;
    return ok;
  }
}
