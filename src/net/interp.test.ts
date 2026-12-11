import { describe, expect, it } from 'vitest';
import { ClockOffset, InterpBuffer, MAX_EXTRAPOLATE, SNAP_DIST } from './interp';

const s = (t: number, x: number, y = 0, f = 'down', a = 'walk') => ({ t, x, y, f, a });

describe('InterpBuffer', () => {
  it('interpolates linearly between the samples around t, with velocity', () => {
    const b = new InterpBuffer();
    b.push(s(0, 0)); b.push(s(0.1, 10)); b.push(s(0.2, 30));
    expect(b.sample(0.05)).toMatchObject({ x: 5, vx: 100 });
    expect(b.sample(0.15)!.x).toBeCloseTo(20);
    expect(b.sample(0.15)!.vx).toBeCloseTo(200);
  });

  it('holds the first sample before it and stops after a short extrapolation', () => {
    const b = new InterpBuffer();
    b.push(s(1, 50)); b.push(s(1.1, 60));
    expect(b.sample(0.5)).toMatchObject({ x: 50, vx: 0 });
    expect(b.sample(1.1 + MAX_EXTRAPOLATE / 2)!.x).toBeCloseTo(60 + 100 * MAX_EXTRAPOLATE / 2);
    expect(b.sample(5)).toMatchObject({ x: 60, vx: 0, vy: 0 });
  });

  it('snaps across teleports instead of sliding', () => {
    const b = new InterpBuffer();
    b.push(s(0, 0)); b.push(s(0.1, SNAP_DIST + 50));
    expect(b.sample(0.05)!.x).toBe(SNAP_DIST + 50);
  });

  it('inserts a hold point after silence so a resting entity does not drift', () => {
    const b = new InterpBuffer(32, 0.1);
    b.push(s(0, 0));            // stood here
    b.push(s(5, 10));           // starts moving 5 s later
    expect(b.sample(2)!.x).toBe(0);      // still standing at t=2 (not 4 px along a 5-second slide)
    expect(b.sample(4.95)!.x).toBeCloseTo(5);
  });

  it('drops out-of-order samples and trims old ones', () => {
    const b = new InterpBuffer(4);
    b.push(s(0.2, 2)); b.push(s(0.1, 1));
    expect(b.samples.map((x) => x.t)).toEqual([0.2]);
    for (let i = 3; i < 10; i++) b.push(s(i / 10, i));
    expect(b.samples.length).toBe(4);
    b.sample(0.85);
    expect(b.samples.length).toBe(2);
  });

  it('takes facing/anim from the nearer sample', () => {
    const b = new InterpBuffer();
    b.push(s(0, 0, 0, 'left', 'idle')); b.push(s(0.1, 5, 0, 'right', 'walk.right'));
    expect(b.sample(0.02)).toMatchObject({ f: 'left', a: 'idle' });
    expect(b.sample(0.08)).toMatchObject({ f: 'right', a: 'walk.right' });
  });
});

describe('ClockOffset', () => {
  it('tracks the least-delayed packet and renders INTERP_DELAY behind', () => {
    const c = new ClockOffset(0);
    c.observe(100.05, 0);   // 50 ms late
    c.observe(100.12, 0.1); // 20 ms late -> new minimum
    c.observe(100.3, 0.2);  // 100 ms late (jitter) -> ignored
    expect(c.value).toBeCloseTo(100.02);
    expect(c.renderTime(100.3, 0.1)).toBeCloseTo(0.18);
  });

  it('creeps up so a permanently slower route is followed', () => {
    const c = new ClockOffset(0.1);
    c.observe(10, 0);
    c.observe(20, 9); // 10 s later, offset may have crept by 1 s -> min(11, 11)
    expect(c.value).toBeCloseTo(11);
  });
});
