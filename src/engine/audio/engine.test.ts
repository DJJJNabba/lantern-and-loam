import { describe, expect, it } from 'vitest';
import type { SfxOpts } from '@/core/services';
import { AudioEngine, defaultThrottle, positional, stackGain } from './engine';

const src = <T extends { id: string }>(list: T[]) => ({ find: (id: string | null | undefined) => list.find((d) => d.id === id), all: () => list });

describe('AudioEngine (no WebAudio: locked / headless host)', () => {
  const mk = () => new AudioEngine({ sfx: src([{ id: 'tool.axe', layers: [] } as never]), music: src([]), ambience: src([]), listen: false, log: () => {} });

  it('mirrors positioned sfx even while audio is locked; never mirrors local or unpositioned sounds', () => {
    const e = mk();
    expect(e.unlocked).toBe(false);
    const seen: [string, SfxOpts][] = [];
    e.onPositional = (id, o) => seen.push([id, o]);
    e.sfx('tool.axe', { x: 10, y: 20, mapId: 'farm' });
    e.sfx('tool.axe', { x: 10, y: 20, mapId: 'farm', throttle: 0, local: true });
    e.sfx('ui.click');
    e.sfx('unknown.id', { x: 1, y: 2 }); // unknown locally: guests may still know it
    expect(seen.map((s) => s[0])).toEqual(['tool.axe', 'unknown.id']);
    expect(seen[0][1]).toMatchObject({ x: 10, y: 20, mapId: 'farm' });
  });

  it('throttles mirrored repeats per id; a throwing hook never breaks sfx()', () => {
    const e = mk();
    let n = 0;
    e.onPositional = () => { n++; };
    for (let i = 0; i < 5; i++) e.sfx('tool.axe', { x: 0, y: 0 });
    expect(n).toBe(1);
    e.onPositional = () => { throw new Error('net down'); };
    expect(() => e.sfx('tool.axe', { x: 0, y: 0, throttle: 0 })).not.toThrow();
  });

  it('layers (IAudio.layers) and stopAll are safe without a context', () => {
    const e = mk();
    e.layers?.({ night: 2, rain: -1 });
    expect(e.layerLevels).toEqual({ night: 1, rain: 0 });
    e.music('nope');
    e.stopAll();
    expect(e.currentMusic).toBeNull();
  });
});

describe('mix helpers', () => {
  it('positional falloff is monotonic, smooth and silent at the edge; muffling closes with distance', () => {
    let prevG = 2, prevLp = Infinity, prevSlope = 0;
    for (let d = 0; d <= 430; d += 5) {
      const p = positional(d, 0);
      expect(p.gain).toBeLessThanOrEqual(prevG + 1e-9);
      expect(p.lowpass).toBeLessThanOrEqual(prevLp + 1e-6);
      if (d > 60 && d < 415) {
        const slope = prevG - p.gain;
        // no kinks: the per-step drop never jumps by more than a small amount
        expect(Math.abs(slope - prevSlope)).toBeLessThan(0.02);
        prevSlope = slope;
      } else prevSlope = prevG === 2 ? 0 : prevG - p.gain;
      prevG = p.gain; prevLp = p.lowpass;
    }
    expect(positional(0, 0)).toMatchObject({ gain: 1, pan: 0 });
    expect(positional(0, 0).lowpass).toBeGreaterThan(15000);
    expect(positional(420, 0).gain).toBe(0);
    expect(positional(400, 0).gain).toBeLessThan(0.01);
    expect(positional(-300, 0).pan).toBeLessThan(-0.8);
  });
  it('default throttles: footsteps 60, background 50, else 35; explicit wins', () => {
    expect(defaultThrottle({ tags: ['step'] })).toBe(60);
    expect(defaultThrottle({ priority: 0 })).toBe(50);
    expect(defaultThrottle({})).toBe(35);
    expect(defaultThrottle({ throttle: 10, tags: ['step'] })).toBe(10);
  });
  it('pile-up gain falls with each recent copy and keeps the sum bounded', () => {
    expect(stackGain(0)).toBe(1);
    let sum = 0;
    for (let n = 0; n < 12; n++) { const g = stackGain(n); if (n) expect(g).toBeLessThan(stackGain(n - 1)); sum += g; }
    expect(sum).toBeLessThan(5.5); // 12 rapid copies sum to ~5x one, not 12x
  });
});
