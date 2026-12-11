import { describe, expect, it } from 'vitest';
import type { MusicDef } from '@/core/schema/audio';
import { MusicStack, crossfadePlan, equalPowerCurve, restSeconds } from './music-control';
import { compileSong, planSong, sectionInstances, shuffleBag, songEvents } from './schedule';
import { AudioEngine } from './engine';

describe('MusicStack (override stack over the director base)', () => {
  it('top of the stack wins; popping returns to what is below, finally the base', () => {
    const m = new MusicStack();
    m.setBase('spring.day');
    expect(m.want.id).toBe('spring.day');
    m.push('festival', { key: 'festival' });
    m.push('heart', { key: 'cutscene', fade: 1 });
    expect(m.want.id).toBe('heart');
    // the director keeps updating the base underneath without fighting the overrides
    m.setBase('night');
    expect(m.want.id).toBe('heart');
    expect(m.pop('festival')).toBe(2);
    expect(m.want.id).toBe('heart');
    expect(m.pop()).toBe(1);
    expect(m.want.id).toBe('night');
    expect(m.pop()).toBeNull();
  });
  it('same key replaces in place; null pushes silence; clear() empties everything (quit to title)', () => {
    const m = new MusicStack();
    m.setBase('village');
    m.push('boss', { key: 'boss' });
    m.push('shop', { key: 'shop' });
    m.push('boss.victory', { key: 'boss' });
    expect(m.keys()).toEqual(['boss', 'shop']);
    expect(m.want.id).toBe('shop');
    m.push(null, { key: 'cutscene' });
    expect(m.want.id).toBeNull();
    m.clear();
    expect(m.keys()).toEqual([]);
    expect(m.want.id).toBeNull();
  });
  it('carries the rest policy of the request that is on top', () => {
    const m = new MusicStack();
    m.setBase('forest', { rest: { min: 30, max: 90 } });
    expect(m.want.rest).toEqual({ min: 30, max: 90 });
    m.push('boss', { key: 'boss' });
    expect(m.want.rest).toBeNull();
  });
});

describe('cross-fade plan', () => {
  it('overlaps related tempi with equal-power fades', () => {
    expect(crossfadePlan(84, 88, 4)).toEqual({ outFade: 4, inDelay: 0, inFade: 4 });
    expect(crossfadePlan(66, 132, 4).inDelay).toBe(0); // 2:1 shares the pulse
  });
  it('staggers clashing tempi so the two pulses never sit at full level together', () => {
    const p = crossfadePlan(132, 72, 4);
    expect(p.inDelay).toBeGreaterThan(1);
    expect(p.outFade).toBeLessThan(4);
    // at the moment the new track starts, the old one is past half of its fade
    expect(p.inDelay / p.outFade).toBeGreaterThan(0.5);
  });
  it('keeps short fades and silence hand-overs as given', () => {
    expect(crossfadePlan(60, 132, 0.3)).toEqual({ outFade: 0.3, inDelay: 0, inFade: 0.3 });
    expect(crossfadePlan(null, 132, 3).inDelay).toBe(0);
  });
  it('equal-power curves are monotonic and meet at -3 dB', () => {
    const up = equalPowerCurve(33, true), down = equalPowerCurve(33, false);
    expect(up[0]).toBe(0); expect(down[32]).toBe(0);
    expect(up[16]).toBeCloseTo(Math.SQRT1_2, 3);
    expect(up[16] ** 2 + down[16] ** 2).toBeCloseTo(1, 5);
    for (let i = 1; i < 33; i++) { expect(up[i]).toBeGreaterThanOrEqual(up[i - 1]); expect(down[i]).toBeLessThanOrEqual(down[i - 1]); }
  });
  it('rest lengths stay inside the window', () => {
    expect(restSeconds({ min: 30, max: 90 }, 0)).toBe(30);
    expect(restSeconds({ min: 30, max: 90 }, 1)).toBe(90);
    expect(restSeconds({ min: 90, max: 30 }, 0.5)).toBe(60);
  });
});

describe('shuffle-bag section variation', () => {
  it('uses every variant once per cycle and never repeats across a cycle boundary', () => {
    for (const n of [2, 3, 4, 5]) {
      const seq = Array.from({ length: n * 40 }, (_, k) => shuffleBag(n, 1234 + n, k));
      for (let c = 0; c < 40; c++) expect(new Set(seq.slice(c * n, c * n + n)).size).toBe(n);
      for (let k = 1; k < seq.length; k++) expect(seq[k]).not.toBe(seq[k - 1]);
    }
  });
  it('is deterministic and differs between seeds', () => {
    const a = Array.from({ length: 12 }, (_, k) => shuffleBag(4, 7, k));
    expect(Array.from({ length: 12 }, (_, k) => shuffleBag(4, 7, k))).toEqual(a);
    expect(Array.from({ length: 12 }, (_, k) => shuffleBag(4, 8, k))).not.toEqual(a);
  });
  const song: MusicDef = {
    id: 'bag', bpm: 120, meter: 4, key: 'C', scale: 'major',
    tracks: { lead: { inst: 'mallet', grid: 1, patterns: { a: '1:4', b: '3:4', c: '5:4' } } },
    sections: { A: { bars: 1, play: { lead: { pick: ['a', 'b', 'c'] } } }, B: { bars: 1, play: {} } },
    arrangement: ['A', 'B', 'A'], loop: 0,
  };
  it('counts occurrences of a section name across passes (chunk-invariant)', () => {
    const plan = planSong(song);
    const inst = sectionInstances(plan, 0, 48).filter((i) => i.name === 'A');
    expect(inst.map((i) => i.occ)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
  it('a pick no longer repeats the same variant many passes in a row', () => {
    const c = compileSong(song);
    const firsts = songEvents(c, 0, 4 * 60).filter((e) => e.track === 'lead').map((e) => e.midi[0]);
    let maxRun = 1, run = 1;
    for (let i = 1; i < firsts.length; i++) { run = firsts[i] === firsts[i - 1] ? run + 1 : 1; maxRun = Math.max(maxRun, run); }
    expect(maxRun).toBe(1);
    expect(new Set(firsts).size).toBe(3);
  });
});

describe('AudioEngine music API without WebAudio (headless host / tests)', () => {
  const src = <T extends { id: string }>(list: T[]) => ({ find: (id: string | null | undefined) => list.find((d) => d.id === id), all: () => list });
  const def = (id: string): MusicDef => ({ id, bpm: 80, key: 'D', scale: 'major', tracks: {}, sections: { A: { bars: 1, play: {} } }, arrangement: ['A'] });
  const mk = () => new AudioEngine({ sfx: src([]), music: src(['spring.day', 'festival', 'heart', 'title'].map(def)), ambience: src([]), listen: false, log: () => {} });

  it('push/pop over the base, currentMusic follows the top; stopAll clears the stack (quit to title)', () => {
    const e = mk();
    e.music('spring.day');
    expect(e.currentMusic).toBe('spring.day');
    const k = e.pushMusic('festival', { key: 'festival' });
    expect(k).toBe('festival');
    expect(e.currentMusic).toBe('festival');
    e.pushMusic('heart', { key: 'cutscene' });
    e.music('spring.day'); // the director re-asserting its base must not interrupt the scene
    expect(e.currentMusic).toBe('heart');
    e.popMusic('cutscene');
    expect(e.currentMusic).toBe('festival');
    e.stopAll();
    expect(e.musicStack).toEqual([]);
    expect(e.currentMusic).toBeNull();
    e.music('title');
    expect(e.currentMusic).toBe('title');
  });
  it('unknown ids degrade to silence; sting is safe without a context; the tap sees calls', () => {
    const e = mk();
    const seen: string[] = [];
    e.tap = (kind, id) => seen.push(`${kind}:${id}`);
    e.pushMusic('nope', { key: 'x' });
    expect(e.currentMusic).toBeNull();
    expect(() => e.sting('sting.relit')).not.toThrow();
    e.sfx('ui.click');
    expect(seen).toEqual(['music:(silence)', 'sting:sting.relit', 'sfx:ui.click']);
  });
});
