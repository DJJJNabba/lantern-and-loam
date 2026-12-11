/**
 * Scale policy (ARCHITECTURE §5). Pure functions so they can be unit tested.
 * All sizes are DEVICE pixels (CSS px x devicePixelRatio).
 */

/** Target view heights in world px. */
export const WORLD_TARGET_DESKTOP = 270;
export const WORLD_TARGET_TOUCH = 220;
/** UI safe box. */
export const UI_MIN_W = 400;
export const UI_MIN_H = 216;
/** On mouse devices the UI virtual height must stay >= this (more room). */
export const UI_MOUSE_MIN_H = 256;

/** Integer world scale whose view height is closest to the target (270 desktop / 220 touch), min 2. */
export function pickWorldScale(deviceH: number, touch: boolean): number {
  const target = touch ? WORLD_TARGET_TOUCH : WORLD_TARGET_DESKTOP;
  const h = Math.max(1, deviceH);
  const lo = Math.max(1, Math.floor(h / target));
  const hi = lo + 1;
  const best = Math.abs(h / lo - target) <= Math.abs(h / hi - target) ? lo : hi;
  return Math.max(2, best);
}

/**
 * Largest integer UI scale with a virtual size >= 400x216; on mouse devices additionally capped so the virtual height
 * stays >= 270. Min 1.
 */
export function pickUiScale(deviceW: number, deviceH: number, touch: boolean): number {
  let s = Math.min(Math.floor(deviceW / UI_MIN_W), Math.floor(deviceH / UI_MIN_H));
  if (!touch) s = Math.min(s, Math.floor(deviceH / UI_MOUSE_MIN_H));
  return Math.max(1, s);
}

/** Best guess whether the primary input is touch (coarse pointer, no fine pointer). */
export function detectTouch(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    // `pointer` reflects the PRIMARY pointer: a touchscreen laptop with a mouse still reports `fine`.
    return window.matchMedia?.('(pointer: coarse)').matches ?? false;
  } catch {
    return (navigator.maxTouchPoints ?? 0) > 0;
  }
}
