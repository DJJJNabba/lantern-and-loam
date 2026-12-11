/** Shared night-sky backdrop for the summary (and the pass-time fade): gradient, twinkling stars, moon, hills. */
import type { Game } from '@/core/game';
import type { RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';

const hash = (i: number, k: number): number => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a: RGBA, b: RGBA, t: number, alpha = 1): RGBA => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, alpha];

export function drawNightSky(f: UiFrame, game: Game, t: number, alpha = 1): void {
  const C = (n: string) => game.ui.color(n);
  const top = C('indigo.0'), mid = C('indigo.1'), low = C('plum.1');
  const bands = 18;
  const bh = Math.ceil(f.h / bands);
  for (let i = 0; i < bands; i++) {
    const k = i / (bands - 1);
    const c = k < 0.6 ? mix(top, mid, k / 0.6, alpha) : mix(mid, low, (k - 0.6) / 0.4, alpha);
    f.draw.rect(0, i * bh, f.w, bh + 1, c);
  }
  // stars
  const star = C('paper.4'), warm = C('amber.4');
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash(i, 1) * f.w), y = Math.floor(hash(i, 2) * f.h * 0.72);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + hash(i, 3) * 1.8) + hash(i, 4) * 6.28));
    const c = hash(i, 5) > 0.85 ? warm : star;
    const a = tw * alpha * (0.5 + 0.5 * hash(i, 6));
    f.draw.rect(x, y, 1, 1, [c[0], c[1], c[2], a]);
    if (hash(i, 7) > 0.9) {
      f.draw.rect(x - 1, y, 3, 1, [c[0], c[1], c[2], a * 0.45]);
      f.draw.rect(x, y - 1, 1, 3, [c[0], c[1], c[2], a * 0.45]);
    }
  }
  // moon
  const mx = f.w - 46, my = 14;
  f.sprite('ui.icon.moon', mx, my, { scale: 2, alpha });
  // two ridges of hills
  const far = C('indigo.1'), near = C('ink.0');
  for (let x = 0; x < f.w; x += 2) {
    const h1 = 26 + 7 * Math.sin(x * 0.017 + 0.6) + 4 * Math.sin(x * 0.051 + 2);
    f.draw.rect(x, f.h - h1, 2, h1, [far[0], far[1], far[2], alpha]);
  }
  for (let x = 0; x < f.w; x += 2) {
    const h2 = 13 + 5 * Math.sin(x * 0.023 + 3.1) + 3 * Math.sin(x * 0.07);
    f.draw.rect(x, f.h - h2, 2, h2, [near[0], near[1], near[2], alpha]);
  }
  // a few farmhouse windows glowing on the near ridge
  const glow = C('amber.3');
  for (let i = 0; i < 4; i++) {
    const x = Math.floor(f.w * (0.12 + i * 0.23 + hash(i, 9) * 0.05));
    const h2 = 13 + 5 * Math.sin(x * 0.023 + 3.1) + 3 * Math.sin(x * 0.07);
    const fl = 0.75 + 0.25 * Math.sin(t * 2.3 + i);
    f.draw.rect(x, Math.floor(f.h - h2 + 4), 2, 2, [glow[0], glow[1], glow[2], fl * alpha]);
  }
}
