/**
 * Local (every client) side of fishing: reads the LOCAL player's input while their line is out, runs the live tension
 * fight at 60 Hz, records the hold toggles and sends the one authoritative `fishing.finish`. Also tracks per-angler
 * cosmetic timelines (when each phase was first seen) for the world view and HUD. Nothing here mutates game state.
 */
import type { Game } from '@/core/game';
import type { PlayerId } from '@/core/types';
import { InputLog, SIM_DT, TensionSim, type FightView } from './tension';
import { anglerBot, type Bot } from './bot';
import type { LinePhase, LineResult, LineState, Stores } from './state';

export interface FishingActions {
  hook(a: { seq: number }): Promise<{ phase: string }>;
  reel(a: { seq: number }): Promise<void>;
  finish(a: { seq: number; toggles: number[]; steps: number }): Promise<LineResult | null>;
}

/** Cosmetic timeline of one angler's line (local clock = game.now on this client). */
export interface Timeline {
  seq: number;
  phase: LinePhase;
  /** When the current phase was first seen locally. */
  since: number;
  castAt: number;
  nib: number;
  nibAt: number;
  /** Last result seen (kept through 'reel'/'landed'). */
  result: LineResult | null;
  /** Remote fight wobble seed. */
  wob: number;
}

export interface LocalFight {
  seq: number;
  sim: TensionSim;
  log: InputLog;
  acc: number;
  sent: boolean;
  view: FightView;
  startedAt: number;
  /** Seconds since the last surge start (juice), last phase. */
  lastPhase: string;
  phaseAt: number;
  /** Local outcome flash (before the authority answers). */
  doneAt: number;
}

export class LocalAngler {
  readonly lines = new Map<PlayerId, Timeline>();
  fight: LocalFight | null = null;
  /** Debug/scenario: a bot plays the fight instead of the input. */
  bot: Bot | null = null;
  botOn = false;
  /** Freeze the live fight (screenshots). */
  frozen = false;
  private locked = false;
  private hintUntil = 0;

  constructor(private readonly game: Game, private readonly stores: Stores, private readonly act: FishingActions) {}

  get now(): number { return this.game.now; }

  timeline(id: PlayerId): Timeline | undefined { return this.lines.get(id); }

  /** Track phase changes of every visible angler (cosmetic). Returns the timelines whose phase changed this frame. */
  track(onChange: (id: PlayerId, L: Readonly<LineState>, prev: Timeline | undefined, tl: Timeline) => void): void {
    const g = this.game;
    for (const p of g.players.all()) {
      let L: Readonly<LineState>;
      try { L = this.stores.line.of(p).value; } catch { continue; }
      const tl = this.lines.get(p.id);
      if (!tl) {
        const fresh: Timeline = { seq: L.seq, phase: L.phase, since: this.now, castAt: this.now, nib: L.nib, nibAt: -9, result: L.result, wob: Math.random() * 100 };
        this.lines.set(p.id, fresh);
        if (L.phase !== 'idle') onChange(p.id, L, undefined, fresh);
        continue;
      }
      if (tl.seq !== L.seq || tl.phase !== L.phase || tl.nib !== L.nib) {
        const prev = { ...tl };
        if (tl.seq !== L.seq) { tl.castAt = this.now; tl.seq = L.seq; tl.nib = 0; }
        if (tl.phase !== L.phase) tl.since = this.now;
        if (L.nib !== tl.nib) { tl.nib = L.nib; tl.nibAt = this.now; }
        tl.phase = L.phase;
        if (L.result) tl.result = L.result;
        onChange(p.id, L, prev, tl);
      }
    }
  }

  /** Is the local player in the middle of fishing? */
  localLine(): Readonly<LineState> | null {
    try { return this.stores.line.local.value; } catch { return null; }
  }

  update(dt: number): void {
    const g = this.game;
    const L = this.localLine();
    const me = g.player;
    if (!L || !me) return;
    const active = L.phase !== 'idle';
    if (active !== this.locked) {
      this.locked = active;
      try { if (active) me.lock('fishing'); else me.unlock('fishing'); } catch { /* fallback players */ }
    }
    if (!active) { this.fight = null; return; }
    const input = g.input;
    const ui = (g as Partial<Game>).ui;
    const blockedByUi = !!ui?.blocking;
    const press = !blockedByUi && this.pressed();
    switch (L.phase) {
      case 'wait':
        if (press || (!blockedByUi && (input.pressed('cancel') || Math.hypot(input.move().x, input.move().y) > 0.6))) {
          this.consume();
          void this.act.reel({ seq: L.seq }).catch(() => {});
        }
        break;
      case 'bite':
        if (press || (this.botOn && this.now - (this.lines.get(me.id)?.since ?? 0) > 0.25)) {
          this.consume();
          void this.act.hook({ seq: L.seq }).catch(() => {});
        }
        break;
      case 'fight':
        this.runFight(dt, L, blockedByUi);
        break;
      default: break;
    }
  }

  private pressed(): boolean {
    const input = this.game.input;
    if (input.pressed('use')) return true;
    const ptr = input.pointer;
    if (!ptr.pressed) return false;
    if (input.mode === 'touch') {
      const ui = (this.game as Partial<Game>).ui;
      return !!ui && ptr.ui.x > ui.w * 0.45;
    }
    return true;
  }

  /** Holding the reel: use button, or a finger on the right half (touch), or the mouse button. */
  holding(): boolean {
    const input = this.game.input;
    if (input.down('use')) return true;
    const ui = (this.game as Partial<Game>).ui;
    const touches = (input as unknown as { touches?: readonly { ui: { x: number }; claimed: boolean; phase: string }[] }).touches;
    if (input.mode === 'touch' && touches && ui) {
      for (const t of touches) if (!t.claimed && t.phase !== 'end' && t.phase !== 'cancel' && t.ui.x > ui.w * 0.45) return true;
    }
    if (input.pointer.down) {
      if (input.mode !== 'touch') return true;
      if (ui && input.pointer.ui.x > ui.w * 0.45) return true;
    }
    return false;
  }

  private consume(): void {
    try { this.game.input.consume('use'); this.game.input.consume('pointer'); } catch { /* optional */ }
  }

  private runFight(dt: number, L: Readonly<LineState>, blocked: boolean): void {
    if (!L.fight) return;
    if (!this.fight || this.fight.seq !== L.seq) {
      const sim = new TensionSim(L.fight);
      this.fight = { seq: L.seq, sim, log: new InputLog(), acc: 0, sent: false, view: sim.view(), startedAt: this.now, lastPhase: sim.phase, phaseAt: this.now, doneAt: 0 };
      this.hintUntil = this.now + 4;
      if (this.botOn) this.bot = anglerBot({ reaction: 0.16 });
    }
    const f = this.fight;
    if (f.sent) return;
    if (this.frozen) { f.sim.view(f.view); return; }
    const input = this.game.input;
    if (!blocked && input.pressed('cancel')) {
      // give up: the authority treats an unfinished replay as a slip
      f.sent = true; f.doneAt = this.now;
      void this.act.finish({ seq: L.seq, toggles: f.log.toggles, steps: f.sim.step }).catch(() => {});
      return;
    }
    f.acc += Math.min(dt, 0.1);
    let n = 0;
    while (f.acc >= SIM_DT && !f.sim.done && n < 12) {
      f.sim.view(f.view);
      const hold = this.botOn && this.bot ? this.bot.decide(f.view) : !blocked && this.holding();
      f.log.record(f.sim.step, hold);
      f.sim.tick(hold);
      f.acc -= SIM_DT;
      n++;
    }
    f.sim.view(f.view);
    if (f.view.phase !== f.lastPhase) { f.lastPhase = f.view.phase; f.phaseAt = this.now; }
    if (f.sim.done && !f.sent) {
      f.sent = true; f.doneAt = this.now;
      void this.act.finish({ seq: L.seq, toggles: f.log.toggles, steps: f.sim.step }).catch(() => {});
    }
  }

  showHint(): boolean { return this.now < this.hintUntil; }
}
