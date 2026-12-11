import { describe, expect, it } from 'vitest';
import { CLOSE_TOUCH, touchTarget } from '@/engine/ui/geom';

describe('touchTarget (qa-mobile: small close buttons get a thumb-sized hit area)', () => {
  it('grows an 11 px rect to the minimum around the same centre', () => {
    const r = touchTarget(100, 50, 11, 11, CLOSE_TOUCH, 480, 270);
    expect(r.w).toBe(CLOSE_TOUCH);
    expect(r.h).toBe(CLOSE_TOUCH);
    expect(Math.abs(r.x + r.w / 2 - 105.5)).toBeLessThanOrEqual(1);
    expect(Math.abs(r.y + r.h / 2 - 55.5)).toBeLessThanOrEqual(1);
  });
  it('leaves big rects alone', () => {
    expect(touchTarget(10, 10, 30, 24, 22, 480, 270)).toEqual({ x: 10, y: 10, w: 30, h: 24 });
  });
  it('stays on screen at the corners', () => {
    const r = touchTarget(470, 0, 10, 10, 22, 480, 270);
    expect(r.x).toBe(458);
    expect(r.y).toBe(0);
    expect(r.x + r.w).toBeLessThanOrEqual(480);
  });
});
