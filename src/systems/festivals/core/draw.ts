/** Small UI drawing helpers shared by the festival screens and minigames (UI virtual px, no allocation-heavy work). */
import type { RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';

export const C = {
  ink: [0.1, 0.08, 0.14, 1] as RGBA,
  paper: [0.96, 0.92, 0.82, 1] as RGBA,
  paperDim: [0.86, 0.8, 0.66, 1] as RGBA,
  shadow: [0, 0, 0, 0.35] as RGBA,
  red: [0.78, 0.2, 0.17, 1] as RGBA,
  green: [0.35, 0.57, 0.26, 1] as RGBA,
  greenLt: [0.54, 0.73, 0.33, 1] as RGBA,
  amber: [0.97, 0.66, 0.19, 1] as RGBA,
  gold: [0.99, 0.82, 0.38, 1] as RGBA,
  pink: [0.93, 0.64, 0.69, 1] as RGBA,
  indigo: [0.1, 0.12, 0.27, 1] as RGBA,
  water: [0.17, 0.49, 0.56, 1] as RGBA,
  mud: [0.42, 0.27, 0.2, 1] as RGBA,
};

export const alpha = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], c[3] * a];

/** One-pixel frame. */
export function frame(f: UiFrame, x: number, y: number, w: number, h: number, c: RGBA): void {
  f.draw.rect(x, y, w, 1, c); f.draw.rect(x, y + h - 1, w, 1, c);
  f.draw.rect(x, y, 1, h, c); f.draw.rect(x + w - 1, y, 1, h, c);
}

/** A string of triangular pennants along y from x0 to x1 (festive header). */
export function bunting(f: UiFrame, x0: number, x1: number, y: number, t = 0, colors: RGBA[] = [C.red, C.gold, C.greenLt, C.pink]): void {
  f.draw.rect(x0, y, x1 - x0, 1, alpha(C.ink, 0.6));
  let i = 0;
  for (let x = x0 + 2; x < x1 - 6; x += 9, i++) {
    const c = colors[i % colors.length]!;
    const sway = Math.round(Math.sin(t * 2 + i * 0.9) * 0.6);
    for (let r = 0; r < 5; r++) f.draw.rect(x + r + sway * (r > 2 ? 1 : 0), y + 1 + r, 7 - r * 2 > 0 ? 7 - r * 2 : 1, 1, c);
  }
}

/** Filled disc (scanlines). */
export function disc(f: UiFrame, cx: number, cy: number, r: number, c: RGBA): void {
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    f.draw.rect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1, c);
  }
}

/** Soft glow: three discs of falling alpha. */
export function glow(f: UiFrame, cx: number, cy: number, r: number, c: RGBA, a = 1): void {
  disc(f, cx, cy, r, alpha(c, 0.12 * a));
  disc(f, cx, cy, Math.max(1, Math.round(r * 0.6)), alpha(c, 0.22 * a));
  disc(f, cx, cy, Math.max(1, Math.round(r * 0.3)), alpha(c, 0.7 * a));
}

/** Medal colour for a place (1 gold, 2 silver, 3 bronze). */
export function medal(place: number): RGBA {
  return place === 1 ? [0.99, 0.8, 0.3, 1] : place === 2 ? [0.78, 0.8, 0.86, 1] : place === 3 ? [0.82, 0.5, 0.3, 1] : [0.55, 0.5, 0.45, 1];
}

/** Ease-out-back pop 0..1 → scale. */
export function pop(k: number): number {
  const t = Math.max(0, Math.min(1, k));
  const s = 1.70158;
  return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
}

export function reduceMotion(game: { settings: { get<T>(k: string, fallback: T): T } }): boolean {
  try { return !!game.settings.get<boolean>('reduceMotion', false); } catch { return false; }
}

/** Seconds as "0:42". */
export function clockText(s: number): string {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
}
