/**
 * Small recipe helpers for sfx content files (ignored by the content loader: leading underscore).
 *
 * Tonal centre: every pitched sfx sits in D major pentatonic (D E F# A B) unless it is deliberately "wrong"
 * (errors, monsters). That matches the in-game day theme (`spring.day`, D major), the harvest ladder, the wind
 * chimes and the dawn/day stingers, so sounds never clash with the music or with each other.
 */
import type { Env, FilterSpec, Freq, InstrumentPatch, InstrumentType, NoiseColor, NoiseLayer, NoteLayer, OscLayer, Wave } from '@/core/schema/audio';

/** A run of instrument notes `interval` seconds apart starting at `start`. */
export function arp(inst: InstrumentType | InstrumentPatch, notes: Freq[], interval: number, start = 0, extra: Partial<NoteLayer> = {}): NoteLayer[] {
  return notes.map((note, i) => ({ kind: 'note', inst, note, at: start + i * interval, gain: 0.5, ...extra }));
}

/** Frequency of `base` transposed by `semi` semitones. */
export const semi = (baseHz: number, s: number): number => baseHz * Math.pow(2, s / 12);

/** D major pentatonic semitone offsets from D (two octaves + a third), for ladders and chime picks. */
export const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
export const D5 = 587.33;

/** One instrument note. */
export const note = (inst: InstrumentType | InstrumentPatch, n: Freq, at = 0, gain = 0.5, extra: Partial<NoteLayer> = {}): NoteLayer =>
  ({ kind: 'note', inst, note: n, at, gain, ...extra });

/** An oscillator layer. */
export const tone = (wave: Wave, freq: Freq, env: Env, gain = 0.5, extra: Partial<OscLayer> = {}): OscLayer =>
  ({ kind: 'osc', wave, freq, env, gain, ...extra });

/** A noise layer through one filter. */
export const noise = (color: NoiseColor, filter: FilterSpec | undefined, env: Env, gain = 0.5, extra: Partial<NoiseLayer> = {}): NoiseLayer =>
  ({ kind: 'noise', color, ...(filter ? { filter } : {}), env, gain, ...extra });

/** A low sine "body" that drops in pitch: the weight under every impact. */
export const thump = (from: number, to: number, d: number, gain = 0.6, at = 0): OscLayer =>
  ({ kind: 'osc', wave: 'sine', freq: from, sweep: { to, time: d * 0.8 }, env: { a: 0.002, d }, gain, at });

/** Band-passed noise burst (scrape, rustle, splash, swish). */
export const burst = (color: NoiseColor, freq: number, q: number, d: number, gain = 0.4, at = 0, a = 0.003, extra: Partial<NoiseLayer> = {}): NoiseLayer =>
  ({ kind: 'noise', color, filter: { type: 'bandpass', freq, q }, env: { a, d }, gain, at, ...extra });

/** Swept band-pass noise: whooshes, swishes, pours. */
export const swish = (from: number, to: number, time: number, gain = 0.5, at = 0, q = 1.3, env: Env = { a: 0.03, d: time }): NoiseLayer =>
  ({ kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: from, to, time, q }, env, gain, at });

/** A water "plip": a sine that sweeps up quickly (bubbles, drips, droplets). */
export const plip = (freq: number, at = 0, gain = 0.3, ratio = 2, d = 0.045): OscLayer =>
  ({ kind: 'osc', wave: 'sine', freq, sweep: { ratio, time: d * 0.7 }, env: { a: 0.002, d }, gain, at });

/** A vowel-ish voice blip: a filtered saw/triangle through a formant band-pass (animal calls, voices, monsters). */
export const vox = (freq: Freq, formant: number, env: Env, gain = 0.4, extra: Partial<OscLayer> = {}): OscLayer =>
  ({ kind: 'osc', wave: 'saw', freq, filter: { type: 'bandpass', freq: formant, q: 2.5 }, env, gain, ...extra });

/** A gentle sustained envelope with `hold` seconds of body. */
export const swell = (a: number, hold: number, r: number, s = 0.8): Env => ({ a, d: 0.1, s, h: hold, r });
