/**
 * Map transition runner for `world.setTransition`: fade to black, swap (player moves + map switches), hold one frame
 * so the camera snaps and the new map is drawn underneath, then fade back. Frame-driven (`tick`) with a wall-clock
 * safety net, so a hidden tab or a stalled loop can never leave the game stuck behind black.
 */
import type { WorldTransition } from '@/core/world';

export interface FadeTimes { out: number; hold: number; in: number }
export const FADE: Record<'fade' | 'door', FadeTimes> = {
  fade: { out: 0.18, hold: 0.05, in: 0.24 },
  door: { out: 0.26, hold: 0.1, in: 0.32 },
};

type Phase = 'idle' | 'out' | 'hold' | 'in';

export class Transitioner {
  /** 0..1 black overlay alpha this frame. */
  alpha = 0;
  private phase: Phase = 'idle';
  private t = 0;
  private times: FadeTimes = FADE.fade;
  private swap: (() => void) | null = null;
  private done: (() => void) | null = null;
  private framesHeld = 0;
  private safety: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly onSwap: () => void = () => {}) {}

  get active(): boolean { return this.phase !== 'idle'; }

  /** The function to install with `world.setTransition`. */
  readonly runner: WorldTransition = (kind, swap) => {
    this.finishNow();
    if (kind === 'none') { swap(); this.onSwap(); return Promise.resolve(); }
    this.times = FADE[kind === 'door' ? 'door' : 'fade'];
    this.phase = 'out'; this.t = 0; this.framesHeld = 0;
    this.swap = swap;
    return new Promise<void>((resolve) => {
      this.done = resolve;
      const total = (this.times.out + this.times.hold + this.times.in) * 1000;
      this.safety = setTimeout(() => this.finishNow(), total + 1500);
    });
  };

  private doSwap(): void {
    const s = this.swap;
    this.swap = null;
    if (s) { try { s(); } finally { this.onSwap(); } }
  }

  /** Advance by dt seconds (call once per frame before drawing). */
  tick(dt: number): void {
    if (this.phase === 'idle') { this.alpha = 0; return; }
    this.t += Math.min(dt, 0.1);
    const T = this.times;
    if (this.phase === 'out') {
      this.alpha = T.out > 0 ? Math.min(1, this.t / T.out) : 1;
      if (this.t >= T.out) { this.alpha = 1; this.phase = 'hold'; this.t = 0; this.framesHeld = 0; this.doSwap(); }
      return;
    }
    if (this.phase === 'hold') {
      this.alpha = 1;
      // at least two frames fully black after the swap: the camera snaps and the new map is drawn under the black
      if (++this.framesHeld >= 2 && this.t >= T.hold) { this.phase = 'in'; this.t = 0; }
      return;
    }
    const k = T.in > 0 ? Math.min(1, this.t / T.in) : 1;
    this.alpha = 1 - k * k * (3 - 2 * k);
    if (k >= 1) this.finish();
  }

  private finish(): void {
    this.phase = 'idle'; this.alpha = 0;
    if (this.safety) { clearTimeout(this.safety); this.safety = null; }
    const d = this.done;
    this.done = null;
    d?.();
  }

  /** Complete immediately (swapping first if it has not happened yet). */
  finishNow(): void {
    if (this.phase === 'idle' && !this.done) return;
    if (this.swap) this.doSwap();
    this.finish();
  }
}
