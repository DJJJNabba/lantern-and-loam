import { describe, expect, it } from 'vitest';
import type { MusicDef } from '@/core/schema/audio';
import { beatsToSeconds, compileSong, hash01, planSong, resolvePlay, sectionInstances, songEvents, swingBeat } from './schedule';

const song: MusicDef = {
  id: 'test', bpm: 120, meter: 4, key: 'C', scale: 'major',
  tracks: {
    lead: { inst: 'mallet', octave: 4, grid: 1, patterns: { a: '1 2 3 4', b: '5:4' } },
    drum: { inst: 'perc', grid: 2, patterns: { p: 'dum sh' } },
  },
  sections: {
    intro: { bars: 1, play: { lead: 'b' } },
    A: { bars: 2, play: { lead: ['a', 'b'], drum: 'p' } },
  },
  arrangement: ['intro', 'A'],
  loop: 'A',
};

describe('timeline', () => {
  it('plans sections and the loop point', () => {
    const p = planSong(song);
    expect(p.totalBeats).toBe(12);
    expect(p.loopIndex).toBe(1);
    expect(p.loopStartBeat).toBe(4);
  });
  it('enumerates instances across the loop with unique serials', () => {
    const p = planSong(song);
    const inst = sectionInstances(p, 0, 30);
    expect(inst.map((i) => [i.name, i.startBeat])).toEqual([['intro', 0], ['A', 4], ['A', 12], ['A', 20], ['A', 28]]);
    expect(new Set(inst.map((i) => i.serial)).size).toBe(inst.length);
    // windows starting mid-song locate the right instance
    expect(sectionInstances(p, 13, 14).map((i) => i.startBeat)).toEqual([12]);
  });
  it('stops when loop is false', () => {
    const p = planSong({ ...song, loop: false });
    expect(sectionInstances(p, 12, 40)).toEqual([]);
  });
  it('converts beats to seconds', () => {
    expect(beatsToSeconds(4, 120)).toBe(2);
  });
});

describe('events', () => {
  const c = compileSong(song);
  it('compiles without errors', () => { expect(c.errors).toEqual([]); });
  it('expands patterns, sequences and percussion into absolute beats', () => {
    const ev = songEvents(c, 0, 12);
    const lead = ev.filter((e) => e.track === 'lead');
    expect(lead.map((e) => e.beat)).toEqual([0, 4, 5, 6, 7, 8]);
    expect(lead[1].midi).toEqual([60]);
    expect(lead[5].midi).toEqual([67]);
    expect(lead[5].beats).toBe(4);
    const drum = ev.filter((e) => e.track === 'drum');
    expect(drum).toHaveLength(16);
    expect(drum[1].perc).toEqual(['sh']);
    expect(drum[1].beat).toBe(4.5);
  });
  it('is chunk-invariant (live lookahead == one offline pass)', () => {
    const whole = songEvents(c, 0, 40);
    const parts = [];
    for (let b = 0; b < 40; b += 0.37) parts.push(...songEvents(c, b, Math.min(40, b + 0.37)));
    expect(parts.map((e) => `${e.track}@${e.beat.toFixed(3)}`)).toEqual(whole.map((e) => `${e.track}@${e.beat.toFixed(3)}`));
  });
  it('applies generative drop deterministically but differently per pass', () => {
    const g = compileSong({ ...song, tracks: { ...song.tracks, lead: { ...song.tracks.lead, vary: { drop: 0.5 } } } });
    const a = songEvents(g, 0, 200).filter((e) => e.track === 'lead').map((e) => e.beat);
    const b = songEvents(g, 0, 200).filter((e) => e.track === 'lead').map((e) => e.beat);
    expect(a).toEqual(b);
    const pass1 = a.filter((x) => x >= 4 && x < 12).map((x) => x - 4);
    const pass2 = a.filter((x) => x >= 12 && x < 20).map((x) => x - 12);
    const pass3 = a.filter((x) => x >= 20 && x < 28).map((x) => x - 20);
    expect(pass1.length).toBeLessThan(5);
    expect(pass1.join() === pass2.join() && pass2.join() === pass3.join()).toBe(false);
  });
  it('swings off-beats only', () => {
    expect(swingBeat(1.5, 0.6)).toBeCloseTo(1.6);
    expect(swingBeat(2, 0.6)).toBe(2);
  });
  it('resolves picks with chance deterministically', () => {
    const r1 = resolvePlay({ pick: ['a', 'b'] }, 1, 5, 0);
    expect(resolvePlay({ pick: ['a', 'b'] }, 1, 5, 0)).toEqual(r1);
    let silent = 0;
    for (let s = 0; s < 200; s++) if (!resolvePlay({ pick: ['a'], chance: 0.25 }, 9, s, 1).length) silent++;
    expect(silent).toBeGreaterThan(110);
    expect(silent).toBeLessThan(190);
  });
  it('hash01 is uniform-ish and stable', () => {
    expect(hash01(1, 2, 3)).toBe(hash01(1, 2, 3));
    let sum = 0;
    for (let i = 0; i < 2000; i++) sum += hash01(7, i);
    expect(sum / 2000).toBeGreaterThan(0.45);
    expect(sum / 2000).toBeLessThan(0.55);
  });
});
