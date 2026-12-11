/**
 * Trailer-only sound recipes (SfxDef / AmbienceDef data for the game's own synth). They are registered with the
 * engine ONLY at render time by tools/trailer/audio/render-audio.ts (passed into the offline page); nothing here is
 * added to src/content. Parametric ones (risers, swells) are functions of their length so they end exactly on a
 * frame. Peak levels are set so each sits around -8..-12 dBFS alone at gain 1, like the game's own sfx.
 */
import type { AmbienceDef, SfxDef } from '../../../src/core/schema/audio.ts';

export type Recipe = Omit<SfxDef, 'id'>;

/**
 * Soft whoosh for whip / zoom transitions, `len` seconds, loudest at `peak` seconds (the cut). `dir` -1..1 moves the
 * air from one side to the other (a whip to the right goes left -> right).
 */
export function whoosh(len = 0.5, peak = 0.32, dir = 1): Recipe {
  const rel = Math.max(0.05, len - peak);
  return {
    gain: 0.62, reverb: 0.18,
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.5, pan: -0.45 * dir, filter: { type: 'bandpass', freq: 380, to: 2600, time: peak, q: 0.9 }, env: { a: peak * 0.9, d: 0.06, s: 0.4, h: 0.01, r: rel * 0.8, curve: 'lin' } },
      { kind: 'noise', color: 'pink', gain: 0.42, pan: 0.45 * dir, at: peak * 0.55, filter: { type: 'bandpass', freq: 1800, to: 520, time: rel + peak * 0.45, q: 0.8 }, env: { a: peak * 0.45, d: 0.05, s: 0.5, h: 0.01, r: rel, curve: 'lin' } },
      { kind: 'noise', color: 'white', gain: 0.08, filter: { type: 'highpass', freq: 5200 }, env: { a: peak, d: rel, curve: 'lin' } },
      { kind: 'osc', wave: 'sine', freq: 140, gain: 0.18, sweep: { to: 70, time: len }, env: { a: peak, d: rel, curve: 'lin' } },
    ],
  };
}

/** Low warm "bloom" hit for flashes: a sub thump, a warm D chord breathing out, a little air. */
export function bloom(): Recipe {
  return {
    gain: 0.7, reverb: 0.5,
    layers: [
      { kind: 'osc', wave: 'sine', freq: 92, gain: 0.7, sweep: { to: 52, time: 0.35 }, env: { a: 0.004, d: 1.1 } },
      { kind: 'osc', wave: 'triangle', freq: 'D3', gain: 0.16, env: { a: 0.02, d: 0.3, s: 0.4, h: 0.2, r: 1.2 }, filter: { type: 'lowpass', freq: 900 } },
      { kind: 'osc', wave: 'triangle', freq: 'A3', gain: 0.1, env: { a: 0.04, d: 0.3, s: 0.4, h: 0.2, r: 1.1 }, filter: { type: 'lowpass', freq: 1100 } },
      { kind: 'osc', wave: 'sine', freq: 'F#4', gain: 0.06, env: { a: 0.08, d: 0.3, s: 0.4, h: 0.2, r: 1.0 } },
      { kind: 'noise', color: 'pink', gain: 0.22, filter: { type: 'lowpass', freq: 2400, to: 500, time: 0.6 }, env: { a: 0.003, d: 0.5 } },
      { kind: 'noise', color: 'white', gain: 0.05, filter: { type: 'highpass', freq: 6000 }, env: { a: 0.01, d: 0.9 } },
    ],
  };
}

/** Crash for the storm's flash (bar 28): a bloom with a washy, dark cymbal-like tail. */
export function crash(): Recipe {
  const b = bloom();
  return {
    ...b, gain: 0.72,
    layers: [...b.layers, { kind: 'noise', color: 'white', gain: 0.12, filter: { type: 'bandpass', freq: 5200, q: 0.6, to: 3000, time: 2 }, env: { a: 0.002, d: 2.2 } }],
  };
}

/**
 * Riser of `len` seconds that ends exactly at its length (the bar line): filtered noise opening up, a slow pitch
 * climb an octave, a sub swell. `cut` = it stops dead (4 ms) instead of a short release.
 */
export function riser(len: number, intensity = 1, cut = false): Recipe {
  const r = cut ? 0.004 : 0.03;
  const a = Math.max(0.05, len - r - 0.01);
  return {
    gain: 0.5 * intensity, reverb: cut ? 0 : 0.2,
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.5, filter: { type: 'bandpass', freq: 260, to: 5200, time: len, q: 1.1 }, env: { a, d: 0.01, s: 1, h: 0, r, curve: 'lin' } },
      { kind: 'noise', color: 'white', gain: 0.12, filter: { type: 'highpass', freq: 3000, to: 8000, time: len }, env: { a, d: 0.01, s: 1, h: 0, r, curve: 'lin' } },
      { kind: 'osc', wave: 'saw', freq: 'D3', unison: 3, spread: 14, gain: 0.1, sweep: { to: 'D4', time: len }, filter: { type: 'lowpass', freq: 500, to: 3200, time: len }, env: { a, d: 0.01, s: 1, h: 0, r, curve: 'lin' } },
      { kind: 'osc', wave: 'sine', freq: 'D2', gain: 0.22, sweep: { to: 'A2', time: len }, env: { a, d: 0.01, s: 1, h: 0, r, curve: 'lin' } },
    ],
  };
}

/** Reverse swell ("reverse cymbal" + reversed bell bloom) of `len` seconds into a downbeat; dark variant for the depths. */
export function reverse(len: number, dark = false): Recipe {
  const a = Math.max(0.05, len - 0.03);
  return {
    gain: 0.55, reverb: 0.15,
    layers: [
      { kind: 'noise', color: dark ? 'brown' : 'pink', gain: dark ? 0.7 : 0.4, filter: { type: dark ? 'lowpass' : 'bandpass', freq: dark ? 180 : 1200, to: dark ? 900 : 5200, time: len, q: 0.7 }, env: { a, d: 0.01, s: 1, h: 0, r: 0.02, curve: 'exp' } },
      { kind: 'osc', wave: 'sine', freq: dark ? 'D2' : 'A4', gain: dark ? 0.25 : 0.08, env: { a, d: 0.01, s: 1, h: 0, r: 0.02 } },
      ...(dark ? [] : [{ kind: 'osc' as const, wave: 'sine' as const, freq: 'D5', gain: 0.05, env: { a, d: 0.01, s: 1, h: 0, r: 0.02 } }]),
    ],
  };
}

/** Sub-drop under a big title card: a deep sine falling away, with a little 2nd harmonic so small speakers hear it. */
export function subdrop(): Recipe {
  return {
    gain: 0.75, reverb: 0.1,
    layers: [
      { kind: 'osc', wave: 'sine', freq: 98, gain: 0.8, sweep: { to: 31, time: 1.6 }, env: { a: 0.006, d: 1.8 } },
      { kind: 'osc', wave: 'sine', freq: 196, gain: 0.12, sweep: { to: 62, time: 1.6 }, env: { a: 0.006, d: 1.2 }, drive: 0.2 },
      { kind: 'noise', color: 'brown', gain: 0.2, filter: { type: 'lowpass', freq: 260 }, env: { a: 0.003, d: 0.4 } },
    ],
  };
}

/** Deep drum / boom for the Hollow Stair hits (layered under the score's frame drum). */
export function boom(): Recipe {
  return {
    gain: 0.75, reverb: 0.35,
    layers: [
      { kind: 'osc', wave: 'sine', freq: 110, gain: 0.8, sweep: { to: 41, time: 0.4 }, env: { a: 0.002, d: 0.9 } },
      { kind: 'noise', color: 'brown', gain: 0.35, filter: { type: 'lowpass', freq: 500, to: 120, time: 0.3 }, env: { a: 0.002, d: 0.35 } },
      { kind: 'noise', color: 'pink', gain: 0.12, filter: { type: 'bandpass', freq: 1800, q: 1 }, env: { a: 0.001, d: 0.05 } },
    ],
  };
}

/** An airy tail where a section ends: a breath of filtered noise and a far, pale D chord fading out. */
export function tail(len = 2.6): Recipe {
  return {
    gain: 0.5, reverb: 0.6,
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.3, filter: { type: 'bandpass', freq: 2200, to: 700, time: len, q: 0.6 }, env: { a: 0.25, d: len - 0.25 } },
      { kind: 'osc', wave: 'sine', freq: 'D4', gain: 0.05, env: { a: 0.3, d: len - 0.3 } },
      { kind: 'osc', wave: 'sine', freq: 'A4', gain: 0.04, env: { a: 0.4, d: len - 0.4 } },
    ],
  };
}

/** The inhale before the Wardens (end of bar 47): short, soft, rising. */
export function breath(len = 0.55): Recipe {
  return {
    gain: 0.45, reverb: 0.3,
    layers: [{ kind: 'noise', color: 'pink', gain: 0.4, filter: { type: 'bandpass', freq: 500, to: 2400, time: len, q: 1 }, env: { a: len - 0.04, d: 0.01, s: 1, h: 0, r: 0.03, curve: 'lin' } }],
  };
}

/** Night wind for the cold open: low, slow, hollow gusts (a trailer-only bed). */
export const NIGHT_WIND: AmbienceDef = {
  id: 'trailer.nightwind', gain: 0.7,
  beds: [
    { color: 'brown', filter: { type: 'bandpass', freq: 320, q: 0.7 }, gain: 0.55, width: 0.7, lfo: [{ target: 'freq', rate: 0.06, depth: 140 }, { target: 'gain', rate: 0.11, depth: 0.6 }, { target: 'gain', rate: 0.037, depth: 0.5 }] },
    { color: 'pink', filter: { type: 'bandpass', freq: 900, q: 1.4 }, filter2: { type: 'lowpass', freq: 1800 }, gain: 0.12, width: 0.8, lfo: [{ target: 'freq', rate: 0.09, depth: 300 }, { target: 'gain', rate: 0.17, depth: 0.8 }, { target: 'pan', rate: 0.05, depth: 0.5 }] },
  ],
};
