/**
 * Easing functions t∈[0,1] -> value (0 at t=0, 1 at t=1; back/elastic overshoot in between).
 * Names are what `fx.tween(..., ease)` accepts. Unknown names fall back to `quadOut`.
 */
export type EaseFn = (t: number) => number;

const C1 = 1.70158;
const C3 = C1 + 1;

function bounceOut(t: number): number {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) { t -= 1.5 / d; return n * t * t + 0.75; }
  if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + 0.9375; }
  t -= 2.625 / d;
  return n * t * t + 0.984375;
}

export const EASINGS: Readonly<Record<string, EaseFn>> = {
  linear: (t) => t,
  quadIn: (t) => t * t,
  quadOut: (t) => t * (2 - t),
  quadInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  cubicIn: (t) => t * t * t,
  cubicOut: (t) => 1 - (1 - t) ** 3,
  cubicInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  sineInOut: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  backOut: (t) => 1 + C3 * (t - 1) ** 3 + C1 * (t - 1) ** 2,
  backIn: (t) => C3 * t * t * t - C1 * t * t,
  elasticOut: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  bounceOut,
};

/** Resolve an easing by name (unknown -> quadOut). */
export function easing(name: string | undefined): EaseFn {
  return (name && EASINGS[name]) || EASINGS.quadOut;
}

/** Apply a named easing to t (clamped to [0,1]). Endpoints are exact: ease(n,0)=0, ease(n,1)=1. */
export function ease(name: string | undefined, t: number): number {
  if (!(t > 0)) return 0;
  if (t >= 1) return 1;
  return easing(name)(t);
}
