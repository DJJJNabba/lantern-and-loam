/**
 * Entity motion smoothing (pure maths, unit-tested).
 *
 * Remote positions arrive as timestamped samples in the SENDER's clock. `ClockOffset` estimates
 * (receiverTime - senderTime) as the minimum observed one-way gap (jitter only ever makes a packet later), and the
 * view renders each entity at `senderNow - INTERP_DELAY`, interpolating between the two samples around that time.
 */

/** Render remote entities this far in the past (s): one 10 Hz gap plus jitter headroom. */
export const INTERP_DELAY = 0.1;
/** Gaps larger than this between consecutive samples are treated as "was standing still" (see `push`). */
export const MAX_GAP = 0.25;
/** A jump larger than this (px) between samples is a teleport: snap instead of sliding across the map. */
export const SNAP_DIST = 96;
/** How far past the newest sample we extrapolate before holding (s). */
export const MAX_EXTRAPOLATE = 0.05;

export interface MotionSample { t: number; x: number; y: number; f: string; a: string }
export interface MotionState { x: number; y: number; vx: number; vy: number; f: string; a: string }

export class InterpBuffer {
  readonly samples: MotionSample[] = [];
  constructor(private readonly cap = 32, private readonly nominal = 0.1) {}

  get last(): MotionSample | undefined { return this.samples[this.samples.length - 1]; }

  push(s: MotionSample): void {
    const last = this.last;
    if (last && s.t <= last.t) {
      if (s.t === last.t) this.samples[this.samples.length - 1] = s;
      return; // out of order: drop
    }
    // After a long silence the entity was standing still at `last` until just before this sample:
    // insert a hold point so we do not slowly slide from a position that is seconds old.
    if (last && s.t - last.t > MAX_GAP) this.samples.push({ ...last, t: Math.max(last.t, s.t - this.nominal) });
    this.samples.push(s);
    if (this.samples.length > this.cap) this.samples.splice(0, this.samples.length - this.cap);
  }

  clear(): void { this.samples.length = 0; }

  /** State at time `t` (sender clock), or null when empty. Drops samples that are no longer needed. */
  sample(t: number): MotionState | null {
    const s = this.samples;
    if (s.length === 0) return null;
    while (s.length > 2 && s[1]!.t <= t) s.shift();
    const a = s[0]!;
    if (t <= a.t || s.length === 1) return { x: a.x, y: a.y, vx: 0, vy: 0, f: a.f, a: a.a };
    const b = s[1]!;
    const dt = b.t - a.t;
    const dx = b.x - a.x, dy = b.y - a.y;
    if (dx * dx + dy * dy > SNAP_DIST * SNAP_DIST) return { x: b.x, y: b.y, vx: 0, vy: 0, f: b.f, a: b.a };
    const vx = dt > 0 ? dx / dt : 0, vy = dt > 0 ? dy / dt : 0;
    if (t >= b.t) {
      // Briefly extrapolate across a late packet; once it is clearly late, the entity stopped: hold the last point.
      const ex = t - b.t;
      if (ex > MAX_EXTRAPOLATE) return { x: b.x, y: b.y, vx: 0, vy: 0, f: b.f, a: b.a };
      return { x: b.x + vx * ex, y: b.y + vy * ex, vx, vy, f: b.f, a: b.a };
    }
    const k = dt > 0 ? (t - a.t) / dt : 1;
    const near = k < 0.5 ? a : b;
    return { x: a.x + dx * k, y: a.y + dy * k, vx, vy, f: near.f, a: near.a };
  }
}

/**
 * Estimates receiver-minus-sender clock offset. The minimum observed gap is the best estimate (least delayed
 * packet); it creeps upward slowly so a clock that drifts or a route that got permanently slower is followed.
 */
export class ClockOffset {
  private off: number | null = null;
  private lastLocal = 0;
  constructor(private readonly creep = 0.01) {}

  observe(local: number, remote: number): void {
    const o = local - remote;
    if (this.off === null) { this.off = o; this.lastLocal = local; return; }
    this.off += Math.max(0, local - this.lastLocal) * this.creep;
    this.lastLocal = local;
    if (o < this.off) this.off = o;
  }

  get value(): number | null { return this.off; }

  /** Sender-clock time to render at, given the local time now. */
  renderTime(local: number, delay = INTERP_DELAY): number {
    return local - (this.off ?? 0) - delay;
  }
}
