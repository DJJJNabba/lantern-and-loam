import { describe, expect, it } from 'vitest';
import { DragMachine, DRAG_SLOP_MOUSE, HOLD_TO_DRAG } from './drag';

const stack = { id: 'turnip', qty: 3 };

describe('drag & drop state machine', () => {
  it('a press without movement is a click (no drop)', () => {
    const d = new DragMachine();
    d.press('s/a', 'a', stack, 10, 10);
    expect(d.state).toBe('pending');
    expect(d.move(11, 10, 0.016)).toBeNull();
    expect(d.release('s/a')).toBeNull();
    expect(d.state).toBe('idle');
  });
  it('mouse drag starts past the slop and drops on another slot', () => {
    const d = new DragMachine();
    d.press('s/a', 'a', stack, 10, 10);
    expect(d.move(10 + DRAG_SLOP_MOUSE, 10, 0.016)).toBeNull();
    expect(d.move(10 + DRAG_SLOP_MOUSE + 1, 10, 0.016, 7)).toBe('start');
    expect(d.active).toBe(true);
    expect(d.startedFrame).toBe(7);
    expect(d.move(60, 10, 0.016)).toBeNull();
    const r = d.release('s/b', 'b');
    expect(r).toEqual({ from: 'a', to: 'b', stack });
    expect(d.last).toEqual(r);
    expect(d.state).toBe('idle');
  });
  it('dropping on itself or nothing cancels', () => {
    const d = new DragMachine();
    d.press('s/a', 'a', stack, 0, 0); d.move(20, 0, 0.016);
    expect(d.release('s/a')).toBeNull();
    d.press('s/a', 'a', stack, 0, 0); d.move(20, 0, 0.016);
    expect(d.release(null)).toBeNull();
    d.press('s/a', 'a', stack, 0, 0); d.move(20, 0, 0.016); d.cancel();
    expect(d.state).toBe('idle');
    expect(d.release('s/b')).toBeNull();
  });
  it('touch inside a scroll region: quick swipe scrolls, rest-then-move drags', () => {
    const d = new DragMachine();
    d.press('s/a', 'a', stack, 0, 0, { touch: true, inScroll: true });
    expect(d.move(0, 20, 0.05)).toBe('scroll');
    expect(d.state).toBe('idle');
    d.press('s/a', 'a', stack, 0, 0, { touch: true, inScroll: true });
    expect(d.move(0, 1, HOLD_TO_DRAG + 0.01)).toBeNull();
    expect(d.move(0, 20, 0.016)).toBe('start');
  });
  it('touch outside scroll regions drags immediately past the slop', () => {
    const d = new DragMachine();
    d.press('s/a', 'a', stack, 0, 0, { touch: true });
    expect(d.move(5, 0, 0.016)).toBeNull();
    expect(d.move(12, 0, 0.016)).toBe('start');
  });
});
