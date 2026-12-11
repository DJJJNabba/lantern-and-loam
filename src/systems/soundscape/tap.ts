/**
 * Audio tap: records every sfx / music / sting / ambience call the engine receives (game time + id), for the
 * mix-in-context tools (dev/audio/wiring-*.ts) and the `soundscape tap` console command. Cosmetic, local.
 */
export interface TapEvent { t: number; kind: 'sfx' | 'music' | 'sting' | 'ambience'; id: string; vol?: number; pitch?: number; pos?: boolean }

export class AudioTap {
  readonly events: TapEvent[] = [];
  private t0 = -1;
  constructor(private readonly now: () => number, private readonly max = 50000) {}

  record(kind: TapEvent['kind'], id: string, opts?: unknown): void {
    const t = this.now();
    if (this.t0 < 0) this.t0 = t;
    if (this.events.length >= this.max) this.events.shift();
    const o = (opts ?? {}) as { volume?: number; pitch?: number; x?: number };
    this.events.push({ t: Math.round((t - this.t0) * 1000) / 1000, kind, id, vol: o.volume, pitch: o.pitch, pos: o.x !== undefined });
  }

  clear(): void { this.events.length = 0; this.t0 = -1; }

  /** Per-id table: count, per-minute rate, shortest gap between two plays (s). */
  rates(kind: TapEvent['kind'] = 'sfx'): { id: string; n: number; perMin: number; minGap: number }[] {
    const by = new Map<string, number[]>();
    for (const e of this.events) if (e.kind === kind) (by.get(e.id) ?? by.set(e.id, []).get(e.id)!).push(e.t);
    const span = Math.max(1, (this.events.at(-1)?.t ?? 0) - (this.events[0]?.t ?? 0));
    return [...by].map(([id, ts]) => {
      let minGap = Infinity;
      for (let i = 1; i < ts.length; i++) minGap = Math.min(minGap, ts[i] - ts[i - 1]);
      return { id, n: ts.length, perMin: Math.round((ts.length / span) * 600) / 10, minGap: Number.isFinite(minGap) ? Math.round(minGap * 1000) / 1000 : -1 };
    }).sort((a, b) => b.n - a.n);
  }

  /** Ids that fired more than `perSec` times in any one-second window (spam). */
  spam(perSec = 8): string[] {
    const by = new Map<string, number[]>();
    for (const e of this.events) if (e.kind === 'sfx') (by.get(e.id) ?? by.set(e.id, []).get(e.id)!).push(e.t);
    const out: string[] = [];
    for (const [id, ts] of by) {
      let j = 0;
      for (let i = 0; i < ts.length; i++) { while (ts[i] - ts[j] > 1) j++; if (i - j + 1 > perSec) { out.push(id); break; } }
    }
    return out;
  }
}
