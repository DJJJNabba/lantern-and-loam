/**
 * Automatic quality (pure, unit-tested): `quality.auto` steps down to the LOW path (no bloom / fog / cloud passes)
 * after 3 s of slow frames, then (level 2) also drops cast shadows; it steps back up after a stable recovery.
 * Relapsing soon after a restore doubles the recovery time needed next time (no flapping between levels).
 */
export interface AutoQualityState {
  /** 0 = full, 1 = low path (bloom/fog/clouds off), 2 = also shadows off. */
  level: number;
  slowFor: number;
  goodFor: number;
  /** Seconds of good frames needed to step back up (5 s, doubles on relapse, max 80 s). */
  recoverNeed: number;
  /** Time (s) of the last step up. */
  restoredAt: number;
}

/** Smoothed frame interval (ms) above which frames count as slow (~38 fps). */
export const SLOW_MS = 26;
/** Below this the device has headroom (a steady 60 Hz is 16.7 ms). */
export const GOOD_MS = 18.5;
export const SLOW_SECONDS = 3;
export const MAX_LEVEL = 2;

export function autoQualityStep(s: AutoQualityState, frameMs: number, dt: number, now: number): AutoQualityState {
  const o = { ...s };
  if (frameMs > SLOW_MS) {
    o.goodFor = 0;
    o.slowFor += dt;
    if (o.slowFor >= SLOW_SECONDS && o.level < MAX_LEVEL) {
      if (now - o.restoredAt < 15) o.recoverNeed = Math.min(80, o.recoverNeed * 2);   // relapse: wait longer next time
      o.level++;
      o.slowFor = 0;
    }
  } else {
    o.slowFor = 0;
    if (o.level > 0 && frameMs < GOOD_MS) {
      o.goodFor += dt;
      if (o.goodFor >= o.recoverNeed) { o.level--; o.goodFor = 0; o.restoredAt = now; }
    } else o.goodFor = 0;
  }
  return o;
}

/** Frames of a start-up benchmark (about 1 s at 60 Hz); the first BENCH_SKIP are ignored (load hitches). */
export const BENCH_FRAMES = 50;
export const BENCH_SKIP = 8;

/**
 * Quick decision from a short benchmark (session start): the median frame interval (ms) of the samples picks the
 * starting level — slow (> SLOW_MS) -> at least 1, very slow (> 2 x SLOW_MS) -> 2. Never raises quality (recovery is
 * the regular probe's job). Returns `level` when there are too few samples.
 */
export function benchmarkLevel(samples: readonly number[], level: number): number {
  const s = samples.slice(BENCH_SKIP).filter((x) => x > 0 && x < 250).sort((a, b) => a - b);
  if (s.length < 10) return level;
  const med = s[Math.floor(s.length / 2)];
  const want = med > SLOW_MS * 2 ? 2 : med > SLOW_MS ? 1 : 0;
  return Math.min(MAX_LEVEL, Math.max(level, want));
}
