/**
 * Frame-time sampler (`kernelOf(game).perf`, `window.__perf()` in the browser). Always on at frame level (two clock
 * reads per frame): CPU ms spent in `loop.frame` and the real interval between frames, in a 600-frame ring.
 * `detail = true` (F3 overlay / QA scripts) also times every provider/system hook (update/simulate/draw/drawUi).
 *
 *   const r = kernelOf(game)!.perf.report();   // { frames, fps, frameMs: {p50,p95,p99,max,avg}, intervalMs, hooks[] }
 *   kernelOf(game)!.perf.detail = true;        // per-hook ms (averaged per frame over the window)
 */
export type HookPhase = 'update' | 'simulate' | 'draw' | 'drawUi';

export interface Percentiles { avg: number; p50: number; p95: number; p99: number; max: number }
export interface HookTiming { id: string; update: number; simulate: number; draw: number; drawUi: number; total: number }
export interface PerfReport {
  /** Frames in the window. */
  frames: number;
  /** Frames per second over the window (from real frame intervals). */
  fps: number;
  /** CPU time spent inside loop.frame (ms). */
  frameMs: Percentiles;
  /** Real time between frames (ms). */
  intervalMs: Percentiles;
  /** Average fixed steps per frame. */
  steps: number;
  /** Per-hook ms per frame (avg over the window), heaviest first; empty unless `detail`. */
  hooks: HookTiming[];
  detail: boolean;
}

const N = 600;
const now: () => number = typeof performance !== 'undefined' && typeof performance.now === 'function'
  ? () => performance.now() : () => Date.now();

export class Perf {
  /** Time every hook (costs ~4 clock reads per hook per frame). */
  detail = false;
  private readonly cpu = new Float32Array(N);
  private readonly gap = new Float32Array(N);
  private readonly stepsRing = new Uint8Array(N);
  private n = 0;
  private i = 0;
  private t0 = 0;
  private readonly hookMs = new Map<string, { update: number; simulate: number; draw: number; drawUi: number }>();
  private hookFrames = 0;
  readonly clock = now;

  frameStart(): void { this.t0 = now(); }
  frameEnd(realDt: number, steps: number): void {
    const i = this.i;
    this.cpu[i] = now() - this.t0;
    this.gap[i] = realDt * 1000;
    this.stepsRing[i] = Math.min(255, steps);
    this.i = (i + 1) % N;
    if (this.n < N) this.n++;
    if (this.detail) this.hookFrames++;
  }
  /** Add `ms` to a hook (called by the loop when `detail`). */
  addHook(id: string, phase: HookPhase, ms: number): void {
    let h = this.hookMs.get(id);
    if (!h) { h = { update: 0, simulate: 0, draw: 0, drawUi: 0 }; this.hookMs.set(id, h); }
    h[phase] += ms;
  }
  /** Forget the window (and hook sums). */
  reset(): void { this.n = 0; this.i = 0; this.hookMs.clear(); this.hookFrames = 0; }

  report(): PerfReport {
    const n = this.n;
    const cpu = Array.from(this.cpu.subarray(0, n)).sort((a, b) => a - b);
    const gap = Array.from(this.gap.subarray(0, n)).sort((a, b) => a - b);
    let steps = 0;
    for (let k = 0; k < n; k++) steps += this.stepsRing[k]!;
    const gapAvg = gap.reduce((a, b) => a + b, 0) / Math.max(1, n);
    const f = Math.max(1, this.hookFrames);
    const hooks: HookTiming[] = [...this.hookMs].map(([id, h]) => {
      const t = { id, update: h.update / f, simulate: h.simulate / f, draw: h.draw / f, drawUi: h.drawUi / f, total: 0 };
      t.total = t.update + t.simulate + t.draw + t.drawUi;
      return t;
    }).sort((a, b) => b.total - a.total);
    return { frames: n, fps: gapAvg > 0 ? 1000 / gapAvg : 0, frameMs: pct(cpu), intervalMs: pct(gap), steps: steps / Math.max(1, n), hooks, detail: this.detail };
  }
}

function pct(sorted: number[]): Percentiles {
  const n = sorted.length;
  if (!n) return { avg: 0, p50: 0, p95: 0, p99: 0, max: 0 };
  const at = (q: number) => sorted[Math.min(n - 1, Math.floor(q * (n - 1) + 0.5))]!;
  const r = (v: number) => Math.round(v * 100) / 100;
  return { avg: r(sorted.reduce((a, b) => a + b, 0) / n), p50: r(at(0.5)), p95: r(at(0.95)), p99: r(at(0.99)), max: r(sorted[n - 1]!) };
}
