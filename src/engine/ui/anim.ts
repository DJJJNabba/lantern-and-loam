/** Easing and springs for UI motion (pure). */

export interface Spring { x: number; v: number }

/**
 * Critically damped spring step (exact solution, stable for any dt): moves `s` towards `target` without overshoot.
 * `omega` is the angular frequency; ~12 feels snappy, ~6 lazy. Settles within ~5/omega seconds.
 */
export function springStep(s: Spring, target: number, omega: number, dt: number): number {
  if (!(dt > 0)) return s.x;
  const w = Math.max(0.001, omega);
  const x0 = s.x - target;
  const e = Math.exp(-w * dt);
  const c = s.v + w * x0;
  s.x = target + (x0 + c * dt) * e;
  s.v = (s.v - w * c * dt) * e;
  if (Math.abs(s.x - target) < 1e-4 && Math.abs(s.v) < 1e-3) { s.x = target; s.v = 0; }
  return s.x;
}

/** Ease-out with a little overshoot (screens and toasts pop in). t in 0..1. */
export function easeOutBack(t: number, overshoot = 1.4): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const u = t - 1;
  return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
}

export function easeOutCubic(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const u = 1 - t;
  return 1 - u * u * u;
}

export function easeInCubic(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * t;
}

/** Screen open/close envelope: returns { k: 0..1 progress with overshoot, alpha }. */
export function screenEnvelope(age: number, closing: number | null, out: { k: number; alpha: number } = { k: 0, alpha: 0 }, openDur = 0.24, closeDur = 0.12): { k: number; alpha: number } {
  if (closing !== null) {
    const t = Math.min(1, closing / closeDur);
    out.k = 1 - easeInCubic(t);
    out.alpha = out.k;
    return out;
  }
  const t = Math.min(1, age / openDur);
  out.k = easeOutBack(t);
  out.alpha = easeOutCubic(Math.min(1, t * 1.6));
  return out;
}
