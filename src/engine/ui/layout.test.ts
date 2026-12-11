import { describe, expect, it } from 'vitest';
import { centerIn, gridCell, gridSize, inset, intersect, placeAtPointer, placeNear, safeBox, splitH, splitV } from './geom';
import { easeOutBack, springStep } from './anim';
import { computeTouchLayout } from './touch';

describe('safe box', () => {
  it('is at least 400x216 and centred', () => {
    const s = safeBox(506, 234);
    expect(s.w).toBeGreaterThanOrEqual(400);
    expect(s.h).toBeGreaterThanOrEqual(216);
    expect(s.x * 2 + s.w).toBeLessThanOrEqual(506);
    expect(Math.abs(s.x - (506 - s.x - s.w))).toBeLessThanOrEqual(1);
  });
  it('never exceeds the screen and caps growth on large screens', () => {
    expect(safeBox(400, 216)).toEqual({ x: 0, y: 0, w: 400, h: 216 });
    expect(safeBox(380, 200)).toEqual({ x: 0, y: 0, w: 380, h: 200 });
    const big = safeBox(640, 360);
    expect(big.w).toBe(480); expect(big.h).toBe(270);
    expect(big.x).toBe(80); expect(big.y).toBe(45);
  });
  it('typical devices', () => {
    expect(safeBox(480, 270)).toEqual({ x: 0, y: 0, w: 480, h: 270 });
    const phone = safeBox(506, 234);
    expect(phone).toEqual({ x: 13, y: 0, w: 480, h: 234 });
  });
});

describe('rect helpers', () => {
  it('inset / centerIn / intersect', () => {
    expect(inset({ x: 0, y: 0, w: 20, h: 10 }, 2)).toEqual({ x: 2, y: 2, w: 16, h: 6 });
    expect(inset({ x: 0, y: 0, w: 2, h: 2 }, 3)).toEqual({ x: 3, y: 3, w: 0, h: 0 });
    expect(centerIn({ x: 10, y: 10, w: 100, h: 50 }, 21, 10)).toEqual({ x: 49, y: 30, w: 21, h: 10 });
    expect(intersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toEqual({ x: 5, y: 5, w: 5, h: 5 });
    expect(intersect({ x: 0, y: 0, w: 4, h: 4 }, { x: 5, y: 5, w: 1, h: 1 }).w).toBe(0);
  });
  it('grid cells and sizes', () => {
    expect(gridCell(10, 20, 0, 12, 18, 18, 2)).toEqual({ x: 10, y: 20, w: 18, h: 18 });
    expect(gridCell(10, 20, 13, 12, 18, 18, 2)).toEqual({ x: 30, y: 40, w: 18, h: 18 });
    expect(gridSize(36, 12, 18, 18, 2)).toEqual({ w: 238, h: 58 });
    expect(gridSize(3, 12, 18, 18, 2)).toEqual({ w: 58, h: 18 });
  });
  it('splitH/V cover the rect exactly', () => {
    const r = { x: 3, y: 0, w: 101, h: 10 };
    let total = 0;
    for (let i = 0; i < 4; i++) total += splitH(r, 4, i, 1).w;
    expect(total + 3).toBe(101);
    const last = splitH(r, 4, 3, 1);
    expect(last.x + last.w).toBe(104);
    const v = splitV({ x: 0, y: 0, w: 10, h: 50 }, 3, 2, 2);
    expect(v.y + v.h).toBe(50);
  });
  it('tooltips stay on screen', () => {
    const b = { x: 0, y: 0, w: 480, h: 270 };
    const p = placeAtPointer(470, 260, 60, 20, b);
    expect(p.x + p.w).toBeLessThanOrEqual(480); expect(p.y + p.h).toBeLessThanOrEqual(270);
    const above = placeNear({ x: 100, y: 100, w: 18, h: 18 }, 50, 20, b);
    expect(above.y + above.h).toBeLessThanOrEqual(100);
    const flipped = placeNear({ x: 0, y: 2, w: 18, h: 18 }, 50, 20, b);
    expect(flipped.y).toBeGreaterThanOrEqual(20);
    expect(flipped.x).toBe(0);
  });
});

describe('motion', () => {
  it('critically damped spring settles without overshoot', () => {
    const s = { x: 0, v: 0 };
    let max = 0;
    for (let i = 0; i < 120; i++) { springStep(s, 10, 14, 1 / 60); max = Math.max(max, s.x); }
    expect(s.x).toBeCloseTo(10, 3);
    expect(max).toBeLessThanOrEqual(10.0001);
  });
  it('spring is stable for large dt', () => {
    const s = { x: 0, v: 0 };
    springStep(s, 1, 14, 5);
    expect(Number.isFinite(s.x)).toBe(true);
    expect(s.x).toBeCloseTo(1, 3);
  });
  it('easeOutBack overshoots a little and ends at 1', () => {
    let peak = 0;
    for (let t = 0; t <= 1; t += 0.01) peak = Math.max(peak, easeOutBack(t));
    expect(peak).toBeGreaterThan(1.02); expect(peak).toBeLessThan(1.2);
    expect(easeOutBack(1)).toBe(1); expect(easeOutBack(0)).toBe(0);
  });
});

describe('touch layout', () => {
  for (const [w, h] of [[506, 234], [480, 270], [422, 216]] as const) {
    it(`never covers the hotbar and fits on screen (${w}x${h})`, () => {
      const L = computeTouchLayout(w, h);
      const overlaps = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      for (const r of L.reserved) {
        expect(overlaps(r, L.hotbar)).toBe(false);
        expect(r.x).toBeGreaterThanOrEqual(0); expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(w); expect(r.y + r.h).toBeLessThanOrEqual(h);
      }
      expect(overlaps(L.use, L.interact)).toBe(false);
      expect(overlaps(L.use, L.menu)).toBe(false);
      expect(L.use.w).toBeGreaterThanOrEqual(28); // thumb sized
      expect(L.hotbar.w).toBeGreaterThanOrEqual(190);
      expect(L.stickZone.w).toBeCloseTo(w * 0.4, 0);
    });
  }
});
