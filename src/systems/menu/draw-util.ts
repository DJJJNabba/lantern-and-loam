/** Small drawing helpers shared by the menu HUD and screens. */
import type { UiFrame } from '@/core/ui';
import type { MenuCtx } from './ctx';

/** A 5×6 padlock pip (favourite lock) drawn from rects, readable on paper and lacquer. */
export function lockPip(f: UiFrame, c: MenuCtx, x: number, y: number): void {
  const d = f.draw;
  d.rect(x + 1, y, 3, 1, c.color('ink.0'));
  d.rect(x, y + 1, 1, 2, c.color('ink.0'));
  d.rect(x + 4, y + 1, 1, 2, c.color('ink.0'));
  d.rect(x - 1, y + 2, 7, 5, c.color('ink.0'));
  d.rect(x, y + 3, 5, 3, c.color('straw.3'));
  d.rect(x + 2, y + 4, 1, 1, c.color('ink.0'));
}

/** Small round badge with a number (tabs, HUD chips). */
export function badge(f: UiFrame, c: MenuCtx, x: number, y: number, n: number, pulse = 0): void {
  if (n <= 0) return;
  const s = n > 99 ? '99+' : String(n);
  const w = Math.max(7, f.measure(s, { font: 'small' }).w + 4);
  const d = f.draw;
  d.rect(x - 1, y + 1, w + 2, 6, c.color('vermilion.0'));
  d.rect(x, y, w, 8, c.color('vermilion.0'));
  d.rect(x, y + 1, w, 6, c.color(pulse > 0.5 ? 'vermilion.3' : 'vermilion.2'));
  f.text(s, x + Math.floor(w / 2) + 1, y + 1, { font: 'small', color: 'paper.4', align: 'center' });
}
