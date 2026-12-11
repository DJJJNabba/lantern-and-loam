/**
 * Pure pitch + note-string utilities (no WebAudio). Grammar documented on `Pattern` in src/core/schema/audio.ts.
 */
import type { Freq } from '@/core/schema/audio';

export const SCALES: Readonly<Record<string, readonly number[]>> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  majorPentatonic: [0, 2, 4, 7, 9],
  minorPentatonic: [0, 3, 5, 7, 10],
  /** Suspended pentatonic (no thirds) - open, airy. */
  suspended: [0, 2, 5, 7, 10],
  wholeTone: [0, 2, 4, 6, 8, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'C4' -> 60, 'A4' -> 69, 'Eb3' -> 51, 'F#6' -> 90. Returns null for anything else. */
export function noteToMidi(name: string): number | null {
  const m = /^([A-G])([#b]?)(-?\d+)$/.exec(name.trim());
  if (!m) return null;
  return LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}

export const midiToFreq = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

/** Hz or note name -> Hz (unknown strings -> 440, never throws). */
export function freqOf(f: Freq): number {
  if (typeof f === 'number') return f;
  const m = noteToMidi(f);
  return m == null ? 440 : midiToFreq(m);
}

/** Tonic pitch class: 'C' -> 0, 'F#' -> 6, 'Bb' -> 10. */
export function keyToPc(key: string): number {
  const m = /^([A-G])([#b]?)$/.exec(key.trim());
  if (!m) return 0;
  return (LETTER[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
}

export function scaleOf(s: string | readonly number[] | undefined): readonly number[] {
  if (Array.isArray(s)) return s.length ? s : SCALES.major;
  return SCALES[(s as string) ?? 'major'] ?? SCALES.major;
}

export type PitchToken =
  | { kind: 'abs'; midi: number }
  | { kind: 'deg'; deg: number; oct: number; acc: number }
  | { kind: 'perc'; name: string };

export interface ParsedNote {
  /** Start, in steps from the pattern start. */
  step: number;
  /** Length in steps (ties included). */
  len: number;
  vel: number;
  prob: number;
  pitches: PitchToken[];
}

export interface ParsedPattern { notes: ParsedNote[]; steps: number; errors: string[] }

function parsePitch(p: string): PitchToken | null {
  const deg = /^([#b]?)(\d+)([',]*)$/.exec(p);
  if (deg) {
    const n = Number(deg[2]);
    if (n < 1) return null;
    let oct = 0;
    for (const c of deg[3]) oct += c === "'" ? 1 : -1;
    return { kind: 'deg', deg: n, oct, acc: deg[1] === '#' ? 1 : deg[1] === 'b' ? -1 : 0 };
  }
  const midi = noteToMidi(p);
  if (midi != null) return { kind: 'abs', midi };
  if (/^[a-z][a-z0-9_]*$/.test(p)) return { kind: 'perc', name: p };
  return null;
}

const TOKEN = /^([^:@?]+)(?::([\d.]+))?(?:@([\d.]+))?(?:\?([\d.]+))?$/;

/** Parse a note string into timed notes (in steps). Bad tokens are skipped and reported in `errors`. */
export function parseNotes(src: string): ParsedPattern {
  const notes: ParsedNote[] = [];
  const errors: string[] = [];
  let step = 0;
  let last: ParsedNote | null = null;
  for (const tok of src.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    if (tok === '-') { if (last) last.len += 1; step += 1; continue; }
    const m = TOKEN.exec(tok);
    if (!m) { errors.push(`bad token "${tok}"`); step += 1; continue; }
    const len = m[2] !== undefined ? Number(m[2]) : 1;
    if (!(len > 0)) { errors.push(`bad length in "${tok}"`); continue; }
    if (m[1] === '.') { step += len; last = null; continue; }
    const pitches: PitchToken[] = [];
    for (const part of m[1].split('+')) {
      const p = parsePitch(part);
      if (p) pitches.push(p); else errors.push(`bad pitch "${part}" in "${tok}"`);
    }
    if (pitches.length) {
      last = {
        step, len,
        vel: m[3] !== undefined ? Math.min(1, Number(m[3])) : 0.8,
        prob: m[4] !== undefined ? Math.min(1, Number(m[4])) : 1,
        pitches,
      };
      notes.push(last);
    }
    step += len;
  }
  return { notes, steps: step, errors };
}

/**
 * Scale degree -> MIDI note. `deg` is 1-based and may exceed the scale length (continues into the next octave).
 * `baseOctave` is the octave of degree 1 (4 -> tonic C4 = 60 in C).
 */
export function degreeToMidi(deg: number, oct: number, acc: number, tonicPc: number, scale: readonly number[], baseOctave: number): number {
  const n = scale.length;
  const i = deg - 1;
  const wrap = Math.floor(i / n);
  const idx = ((i % n) + n) % n;
  return (baseOctave + 1 + oct + wrap) * 12 + tonicPc + scale[idx] + acc;
}

/** Resolve a pitch token to MIDI (null for percussion). */
export function pitchToMidi(p: PitchToken, tonicPc: number, scale: readonly number[], baseOctave: number, transpose = 0): number | null {
  if (p.kind === 'abs') return p.midi + transpose;
  if (p.kind === 'deg') return degreeToMidi(p.deg, p.oct, p.acc, tonicPc, scale, baseOctave) + transpose;
  return null;
}
