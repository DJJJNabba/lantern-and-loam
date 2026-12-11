import { describe, expect, it } from 'vitest';
import { BootProgress, STAGES } from './progress';
import { TIPS } from './tips';
import { bootProgress, bootScreen } from './index';

describe('boot progress model', () => {
  it('weights sum to 1 and the value is monotonic', () => {
    expect(STAGES.reduce((s, x) => s + x.weight, 0)).toBeCloseTo(1, 6);
    const p = new BootProgress();
    const a = p.report('content', 0.5);
    expect(a).toBeCloseTo(0.07, 5);
    expect(p.report('content', 0.2)).toBe(a); // never backwards
    const b = p.report('atlas', 0.5);
    expect(b).toBeGreaterThan(a);
    expect(p.current?.id).toBe('atlas');
    p.report('atlas', 1);
    expect(p.current).toBeNull();
    expect(p.report('bogus', 1)).toBe(p.overall()); // unknown stages are harmless
    expect(p.report('session', Number.NaN)).toBeLessThan(1);
    expect(p.report('ready', 0)).toBe(1);
  });

  it('never claims 100% before ready', () => {
    const p = new BootProgress();
    for (const s of STAGES) p.report(s.id, 1);
    expect(p.overall()).toBeLessThan(1);
  });

  it('has 20 short tips and is a no-op outside the browser', () => {
    expect(TIPS.length).toBe(20);
    for (const t of TIPS) expect(t.length).toBeLessThanOrEqual(95);
    expect(() => { bootProgress('atlas', 0.5); bootScreen.done(); bootScreen.error('x'); }).not.toThrow();
    expect(bootScreen.visible).toBe(false);
  });
});
