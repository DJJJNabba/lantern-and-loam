/**
 * Brush-past reaction: grass, flowers, reeds and leafy objects lean away and spring back when an entity walks
 * through them. A fixed pool of active bends (no allocation per frame), keyed by a number (decor: -(index + 1),
 * objects: uid). `lean(key)` returns the current rotation in radians (0 when idle). Pure apart from the clock.
 */

/** Seconds a bend lasts. */
export const BEND_TIME = 0.7;
/** Peak lean in radians (≈ 11°). */
export const BEND_MAX = 0.2;
const CAP = 64;

/** Damped spring-back: 0 at t=0 rises to the peak quickly, overshoots slightly, settles to 0 at BEND_TIME. */
export function bendCurve(age: number): number {
  if (age <= 0 || age >= BEND_TIME) return 0;
  const k = age / BEND_TIME;
  const attack = Math.min(1, age / 0.08);
  return attack * Math.exp(-4 * k) * Math.cos(k * Math.PI * 2.2);
}

export class BrushField {
  private readonly keys = new Float64Array(CAP);
  private readonly age = new Float32Array(CAP);
  private readonly dir = new Int8Array(CAP);
  private n = 0;
  /** Total bends started (stats / tests). */
  started = 0;

  /** Start a bend unless one is already running for this key (or the pool is full). Returns true if started. */
  trigger(key: number, dir: number): boolean {
    for (let i = 0; i < this.n; i++) if (this.keys[i] === key) { if (this.age[i] > BEND_TIME * 0.6) { this.age[i] = 0; this.dir[i] = dir < 0 ? -1 : 1; } return false; }
    if (this.n >= CAP) return false;
    this.keys[this.n] = key; this.age[this.n] = 0; this.dir[this.n] = dir < 0 ? -1 : 1; this.n++;
    this.started++;
    return true;
  }

  /** Advance all bends; finished ones are dropped (swap-remove). */
  tick(dt: number): void {
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt;
      if (this.age[i] >= BEND_TIME) {
        this.n--;
        this.keys[i] = this.keys[this.n]; this.age[i] = this.age[this.n]; this.dir[i] = this.dir[this.n];
        i--;
      }
    }
  }

  /** Current lean of a key in radians (0 if not bending). */
  lean(key: number): number {
    for (let i = 0; i < this.n; i++) if (this.keys[i] === key) return this.dir[i] * BEND_MAX * bendCurve(this.age[i]);
    return 0;
  }

  get active(): number { return this.n; }
  clear(): void { this.n = 0; }
}
