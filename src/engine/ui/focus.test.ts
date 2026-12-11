import { describe, expect, it } from 'vitest';
import { firstInReadingOrder, pickNext, type FocusItem } from './focus';

const grid = (cols: number, rows: number, s = 18, gap = 2): FocusItem[] => {
  const out: FocusItem[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ id: `${c},${r}`, x: c * (s + gap), y: r * (s + gap), w: s, h: s });
  return out;
};

describe('spatial focus navigation', () => {
  const g = grid(4, 3);
  it('moves one cell in each direction', () => {
    expect(pickNext(g, '1,1', 'right')).toBe('2,1');
    expect(pickNext(g, '1,1', 'left')).toBe('0,1');
    expect(pickNext(g, '1,1', 'up')).toBe('1,0');
    expect(pickNext(g, '1,1', 'down')).toBe('1,2');
  });
  it('stays at edges unless wrapping', () => {
    expect(pickNext(g, '3,1', 'right')).toBe('3,1');
    expect(pickNext(g, '3,1', 'right', { wrap: true })).toBe('0,1');
    expect(pickNext(g, '0,0', 'up', { wrap: true })).toBe('0,2');
  });
  it('focuses the first item in reading order when nothing is focused', () => {
    const shuffled = [g[5], g[11], g[0], g[3]];
    expect(pickNext(shuffled, null, 'down')).toBe('0,0');
    expect(pickNext(shuffled, 'gone', 'down')).toBe('0,0');
    expect(firstInReadingOrder([])).toBe(-1);
    expect(pickNext([], null, 'down')).toBeNull();
  });
  it('prefers aligned items over nearer diagonal ones', () => {
    const items: FocusItem[] = [
      { id: 'a', x: 0, y: 0, w: 60, h: 14 },
      { id: 'diag', x: 70, y: 18, w: 20, h: 14 },
      { id: 'below', x: 0, y: 40, w: 60, h: 14 },
    ];
    expect(pickNext(items, 'a', 'down')).toBe('below');
    expect(pickNext(items, 'a', 'right')).toBe('diag');
  });
  it('moves from a wide tab row into a column of buttons and back', () => {
    const items: FocusItem[] = [
      { id: 't0', x: 0, y: 0, w: 50, h: 14 }, { id: 't1', x: 51, y: 0, w: 50, h: 14 }, { id: 't2', x: 102, y: 0, w: 50, h: 14 },
      { id: 'b0', x: 60, y: 30, w: 80, h: 16 }, { id: 'b1', x: 60, y: 50, w: 80, h: 16 },
    ];
    expect(pickNext(items, 't1', 'down')).toBe('b0');
    expect(pickNext(items, 'b0', 'down')).toBe('b1');
    expect(pickNext(items, 'b0', 'up')).toBe('t1');
    expect(pickNext(items, 't0', 'right')).toBe('t1');
  });
  it('respects count (pooled arrays)', () => {
    expect(pickNext(g, '0,0', 'right', { count: 1 })).toBe('0,0');
  });
});
