/**
 * Squash-and-stretch springs keyed by anything (object key, crop tile, slot index). `pop(key)` kicks it; view code
 * reads `scale(key)` every frame and multiplies its sprite's scaleX/scaleY. Volume-preserving: wide-and-short first,
 * then tall-and-thin, settling in ~0.45 s. Finished entries are recycled.
 */
export interface PopState {
  readonly key: string;
  /** Current multipliers (1 when settled). */
  sx: number;
  sy: number;
  /** Seconds since the kick. */
  t: number;
  amp: number;
  dur: number;
  active: boolean;
}

const IDENTITY: Readonly<PopState> = Object.freeze({ key: '', sx: 1, sy: 1, t: 0, amp: 0, dur: 0, active: false });

export class PopSet {
  private readonly map = new Map<string, PopState>();
  private readonly free: PopState[] = [];

  /** Kick a squash. `amount` 1 = a solid hit (±22 %), 0.5 = a soft bounce. Returns the live state. */
  pop(key: string | number, amount = 1, seconds = 0.45): PopState {
    const k = String(key);
    let s = this.map.get(k);
    if (!s) {
      s = this.free.pop() ?? ({ key: k, sx: 1, sy: 1, t: 0, amp: 0, dur: 0, active: false } as PopState);
      (s as { key: string }).key = k;
      this.map.set(k, s);
    }
    s.t = 0;
    s.amp = Math.min(2, Math.max(0, amount)) * 0.22;
    s.dur = Math.max(0.1, seconds);
    s.active = true;
    this.eval(s);
    return s;
  }

  /** Current scale for a key ({ sx: 1, sy: 1 } when idle). Never allocates. */
  scale(key: string | number): Readonly<PopState> {
    return this.map.get(typeof key === 'string' ? key : String(key)) ?? IDENTITY;
  }

  get size(): number { return this.map.size; }

  update(dt: number): void {
    if (!(dt > 0) || this.map.size === 0) return;
    for (const s of this.map.values()) {
      s.t += dt;
      if (s.t >= s.dur) {
        s.sx = 1; s.sy = 1; s.active = false;
        this.map.delete(s.key);
        this.free.push(s);
        continue;
      }
      this.eval(s);
    }
  }

  private eval(s: PopState): void {
    const u = s.t / s.dur;
    // damped cosine: starts at full squash, ~1.5 oscillations, decays to rest
    const v = s.amp * Math.exp(-4.5 * u) * Math.cos(u * Math.PI * 3);
    s.sx = 1 + v;
    s.sy = 1 / (1 + v);
  }
}
