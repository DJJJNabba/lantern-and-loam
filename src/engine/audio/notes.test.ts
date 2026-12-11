import { describe, expect, it } from 'vitest';
import { degreeToMidi, freqOf, keyToPc, midiToFreq, noteToMidi, parseNotes, pitchToMidi, SCALES } from './notes';

describe('note names', () => {
  it('maps names to midi', () => {
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('Eb3')).toBe(51);
    expect(noteToMidi('F#6')).toBe(90);
    expect(noteToMidi('B-1')).toBe(11);
    expect(noteToMidi('H4')).toBeNull();
    expect(noteToMidi('c4')).toBeNull();
  });
  it('converts to frequency', () => {
    expect(midiToFreq(69)).toBeCloseTo(440);
    expect(freqOf('A5')).toBeCloseTo(880);
    expect(freqOf(123)).toBe(123);
    expect(freqOf('nonsense')).toBe(440);
  });
  it('parses keys', () => {
    expect(keyToPc('C')).toBe(0);
    expect(keyToPc('F#')).toBe(6);
    expect(keyToPc('Bb')).toBe(10);
  });
});

describe('scale degrees', () => {
  const D = keyToPc('D');
  it('resolves degrees in a key and octave', () => {
    expect(degreeToMidi(1, 0, 0, D, SCALES.major, 4)).toBe(62); // D4
    expect(degreeToMidi(3, 0, 0, D, SCALES.major, 4)).toBe(66); // F#4
    expect(degreeToMidi(8, 0, 0, D, SCALES.major, 4)).toBe(74); // D5
    expect(degreeToMidi(5, -1, 0, D, SCALES.major, 4)).toBe(57); // A3
    expect(degreeToMidi(3, 0, -1, D, SCALES.major, 4)).toBe(65); // b3 = F4
  });
  it('wraps degree 0 and below into the octave below', () => {
    expect(degreeToMidi(0, 0, 0, 0, SCALES.major, 4)).toBe(59); // B3 in C
    expect(degreeToMidi(0, 0, 0, 0, SCALES.majorPentatonic, 4)).toBe(57); // A3 in C pentatonic
  });
  it('wraps pentatonic degrees past the scale length', () => {
    expect(degreeToMidi(6, 0, 0, 0, SCALES.majorPentatonic, 4)).toBe(72);
  });
});

describe('parseNotes', () => {
  it('parses degrees, ties, rests, lengths and bar lines', () => {
    const p = parseNotes("1 2 - . | 5':2 .:3");
    expect(p.errors).toEqual([]);
    expect(p.steps).toBe(9);
    expect(p.notes.map((n) => [n.step, n.len])).toEqual([[0, 1], [1, 2], [4, 2]]);
    expect(p.notes[2].pitches[0]).toEqual({ kind: 'deg', deg: 5, oct: 1, acc: 0 });
  });
  it('parses chords, names, velocity, probability and accidentals', () => {
    const p = parseNotes('1+3+C5:4@0.5?0.25 b7,');
    const [a, b] = p.notes;
    expect(a.pitches).toHaveLength(3);
    expect(a.pitches[2]).toEqual({ kind: 'abs', midi: 72 });
    expect(a.len).toBe(4);
    expect(a.vel).toBe(0.5);
    expect(a.prob).toBe(0.25);
    expect(b.pitches[0]).toEqual({ kind: 'deg', deg: 7, oct: -1, acc: -1 });
  });
  it('parses percussion names and reports bad tokens without throwing', () => {
    const p = parseNotes('dum sh tek @@ C');
    expect(p.notes.slice(0, 3).map((n) => n.pitches[0])).toEqual([
      { kind: 'perc', name: 'dum' }, { kind: 'perc', name: 'sh' }, { kind: 'perc', name: 'tek' },
    ]);
    expect(p.errors.length).toBeGreaterThan(0);
  });
  it('resolves pitches with transpose', () => {
    expect(pitchToMidi({ kind: 'abs', midi: 60 }, 0, SCALES.major, 4, 12)).toBe(72);
    expect(pitchToMidi({ kind: 'perc', name: 'dum' }, 0, SCALES.major, 4)).toBeNull();
  });
});
