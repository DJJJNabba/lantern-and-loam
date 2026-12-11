import { describe, expect, it } from 'vitest';
import { clampScroll, maxScroll, ScrollState, WHEEL_STEP } from './scroll';

const run = (s: ScrollState, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) s.step(1 / 60); };

describe('scroll clamping and physics', () => {
  it('clamps to [0, content - view]', () => {
    expect(maxScroll(100, 60)).toBe(0);
    expect(maxScroll(100, 250)).toBe(150);
    expect(clampScroll(-5, 100, 250)).toBe(0);
    expect(clampScroll(400, 100, 250)).toBe(150);
    expect(clampScroll(400, 100, 50)).toBe(0);
  });
  it('wheel eases to the target and never past the end', () => {
    const s = new ScrollState(); s.setBounds(100, 250);
    s.wheel(1); run(s, 0.5);
    expect(s.y).toBe(WHEEL_STEP);
    s.wheel(100); run(s, 0.5);
    expect(s.y).toBe(150);
    s.wheel(-100); run(s, 0.5);
    expect(s.y).toBe(0);
  });
  it('finger drag follows the finger, flings and stops at the bounds', () => {
    const s = new ScrollState(); s.setBounds(100, 1000);
    s.beginDrag(200);
    for (let i = 1; i <= 5; i++) s.drag(200 - i * 10, 1 / 60);
    expect(s.y).toBe(50);
    s.endDrag(true);
    expect(s.v).toBeGreaterThan(0);
    run(s, 0.2);
    expect(s.y).toBeGreaterThan(50);
    run(s, 5);
    expect(s.v).toBe(0);
    expect(s.y).toBeLessThanOrEqual(900);
  });
  it('shrinking content re-clamps', () => {
    const s = new ScrollState(); s.setBounds(100, 1000); s.setFraction(1);
    expect(s.y).toBe(900);
    s.setBounds(100, 150);
    expect(s.y).toBe(50);
  });
  it('ensureVisible scrolls just enough', () => {
    const s = new ScrollState(); s.setBounds(100, 1000);
    s.ensureVisible(300, 320); run(s, 1);
    expect(s.y).toBe(224);
    s.ensureVisible(250, 270); run(s, 1);
    expect(s.y).toBe(224);
    s.ensureVisible(10, 30); run(s, 1);
    expect(s.y).toBe(6);
  });
  it('scrollbar thumb geometry', () => {
    const s = new ScrollState(); s.setBounds(100, 400);
    expect(s.thumb(100)).toEqual({ top: 0, h: 25 });
    s.setFraction(1);
    expect(s.thumb(100)).toEqual({ top: 75, h: 25 });
    const none = new ScrollState(); none.setBounds(100, 50);
    expect(none.thumb(100)).toEqual({ top: 0, h: 100 });
  });
});
