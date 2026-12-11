import { describe, expect, it } from 'vitest';
import { FloatTextLayer } from './text';

const measure = (text: string) => ({ layout: null, w: text.length * 6, h: 10 });
const overlaps = (a: number[], b: number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

describe('floating text', () => {
  it('stacks rapid texts at the same spot so they never overlap', () => {
    const L = new FloatTextLayer(48, measure);
    const a = L.spawn('+1', 100, 100, 0)!;
    L.update(0.05);
    const b = L.spawn('+2', 100, 100, 0)!;
    L.update(0.05);
    const c = L.spawn('+3', 102, 100, 0)!;
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    const ra = L.rect(a, false), rb = L.rect(b, false), rc = L.rect(c, false);
    expect(overlaps(ra, rb)).toBe(false);
    expect(overlaps(rb, rc)).toBe(false);
    expect(overlaps(ra, rc)).toBe(false);
    // newest is lowest, oldest highest
    expect(rc[1]).toBeGreaterThan(rb[1]);
    expect(rb[1]).toBeGreaterThan(ra[1]);
  });

  it('spawned at the same instant they still separate', () => {
    const L = new FloatTextLayer(48, measure);
    const list = [L.spawn('+12', 50, 50, 0)!, L.spawn('+3', 52, 50, 0)!, L.spawn('Rare!', 62, 50, 0)!];
    for (let i = 0; i < 30; i++) L.update(1 / 60);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++)
      expect(overlaps(L.rect(list[i], false), L.rect(list[j], false))).toBe(false);
  });

  it('cascades: a bumped text pushes the ones above it too (icons make texts taller)', () => {
    const L = new FloatTextLayer(48, measure);
    const list = [L.spawn('+12', 36, 50, 0)!, L.spawn('+3', 38, 50, 0, { icon: 'item.x' })!, L.spawn('Rare!', 62, 50, 0)!];
    for (let i = 0; i < 40; i++) L.update(1 / 60);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++)
      expect(overlaps(L.rect(list[i], false), L.rect(list[j], false))).toBe(false);
  });

  it('does not stack across maps or far apart, and expires', () => {
    const L = new FloatTextLayer(48, measure);
    const a = L.spawn('+1', 0, 0, 0)!;
    L.spawn('+1', 0, 0, 1);
    L.spawn('+1', 200, 0, 0);
    expect(a.bump).toBe(0);
    L.update(5);
    expect(L.count).toBe(0);
  });

  it('reuses entries and respects the cap', () => {
    const L = new FloatTextLayer(4, measure);
    for (let i = 0; i < 10; i++) L.spawn(String(i), i * 100, 0, 0);
    expect(L.items.length).toBe(4);
    expect(L.count).toBe(4);
  });
});
