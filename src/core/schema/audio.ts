/**
 * Audio content schemas. OWNER: audio engine agent. Everything is SYNTHESISED at runtime by `src/engine/audio`; there
 * are no sample files. Definitions live in `src/content/{sfx,music,ambience}/**.ts` and default-export arrays.
 * `id` is the registry key. Full guide with worked examples: `src/engine/audio/README.md`.
 *
 * Units used everywhere below
 *   time      seconds (sfx, ambience) or beats/steps (music patterns)
 *   gain      linear 0..1 (1 = unity). Keep layer gains modest; the engine sums layers.
 *   Freq      Hz as a number (440) or a note name string: 'A4' (= 440 Hz), 'C5', 'Eb3', 'F#6'. Middle C = 'C4'.
 *   pitch     semitones when called `semi`/`pitch` inside ranges; a plain multiplier only in `SfxOpts.pitch`.
 */

// =============================================================================================== shared building blocks

/** Hz (number) or a note name: letter A-G, optional '#' or 'b', octave number. 'A4' = 440 Hz. */
export type Freq = number | string;
export type Wave = 'sine' | 'triangle' | 'square' | 'saw';
/** white = hiss, pink = soft/natural (rain, wind), brown = deep rumble (waterfall, thunder). */
export type NoiseColor = 'white' | 'pink' | 'brown';

/**
 * Amplitude envelope. Total length = a + d + h + r.
 *   a  attack: 0 -> peak (default 0.005). Use >= 0.003 to avoid clicks; 0.02-0.08 for soft/breathy.
 *   d  decay: peak -> s*peak (default 0.1, exponential).
 *   s  sustain level 0..1 (default 0). With s = 0 the sound is a pure "strike" of length a + d.
 *   h  hold at sustain level (default 0; only meaningful when s > 0).
 *   r  release: sustain -> silence (default 0.05).
 *   curve  'exp' (natural, default) or 'lin'.
 * Example, a soft tap: { a: 0.004, d: 0.12 }   a swell: { a: 0.3, d: 0.2, s: 0.7, h: 0.4, r: 0.6 }
 */
export interface Env { a?: number; d?: number; s?: number; h?: number; r?: number; curve?: 'exp' | 'lin' }

/**
 * Biquad filter, optionally swept: starts at `freq` and moves to `to` over `time` seconds (exponential).
 * Example, a closing wah: { type: 'lowpass', freq: 4000, to: 600, time: 0.2, q: 2 }
 */
export interface FilterSpec {
  type: 'lowpass' | 'highpass' | 'bandpass' | 'notch' | 'peaking';
  freq: number;
  /** Resonance (default 0.7; bandpass 1-10 = narrower). */
  q?: number;
  /** dB, peaking only. */
  gain?: number;
  to?: number;
  time?: number;
}

/** Pitch sweep for an oscillator: to an absolute Freq or by a ratio (0.5 = down an octave), over `time` seconds. */
export interface Sweep { to?: Freq; ratio?: number; time: number; curve?: 'exp' | 'lin'; /** wait before sweeping */ delay?: number }

/** Random variation per play. pitch in +-semitones, gain +-fraction (0.2 = +-20 %), at +-seconds of start jitter. */
export interface Vary { pitch?: number; gain?: number; at?: number }

// =============================================================================================== instruments

/**
 * Built-in synth voices (used by music tracks, sfx `note` layers and ambience events).
 *   pluck   Karplus-Strong plucked string - warm guitar/koto-like. Natural decay; `decay` sets ring time.
 *   mallet  soft kalimba / marimba tine: sine body + brief bright "tink".
 *   flute   breathy bamboo flute: triangle + filtered breath noise, slight scoop up, delayed vibrato.
 *   pad     warm pad: detuned saw/triangle pair through a soft lowpass, slow attack and release.
 *   bell    FM bell / chime: inharmonic, long shimmering decay.
 *   bass    soft round bass: sine + filtered triangle.
 *   perc    light hand percussion; notes are DRUM NAMES instead of pitches (see PercName).
 *   wood    pitched woodblock / temple block: short hollow knock at the note pitch.
 */
export type InstrumentType = 'pluck' | 'mallet' | 'flute' | 'pad' | 'bell' | 'bass' | 'perc' | 'wood';

/**
 * Drum names for `perc` instruments (lowercase words inside note strings):
 *   dum  low frame drum      tek  high hand slap       sh   shaker
 *   clk  high woodblock      tok  low woodblock        rim  rim/stick click
 *   tam  soft tambourine jingle
 */
export type PercName = 'dum' | 'tek' | 'sh' | 'clk' | 'tok' | 'rim' | 'tam';

/**
 * An instrument patch. Only `type` is required; every other field tweaks the voice.
 * Example: { type: 'flute', gain: 0.5, breath: 0.4, vibrato: { rate: 5, depth: 12, delay: 0.25 } }
 */
export interface InstrumentPatch {
  type: InstrumentType;
  /** Output level (default per type, roughly 0.5). */
  gain?: number;
  /** Override attack / release seconds (sustaining voices: flute, pad, bass). */
  attack?: number;
  release?: number;
  /** Ring time seconds for pluck/mallet/bell/wood (default per type). */
  decay?: number;
  /** 0..1 tone brightness (filter opening / pluck stiffness / FM index). Default ~0.5. */
  bright?: number;
  /** Detune spread in cents for multi-oscillator voices (pad), default 4. */
  detune?: number;
  /** Vibrato: rate Hz, depth cents, delay seconds before it fades in. */
  vibrato?: { rate: number; depth: number; delay?: number };
  /** Flute breath noise amount 0..1 (default 0.3). */
  breath?: number;
  /** Transpose the whole instrument by octaves. */
  octave?: number;
}

// =============================================================================================== SFX

interface LayerCommon {
  /** Start offset in seconds from the sound's start (default 0). */
  at?: number;
  /** Layer level (default 0.5). */
  gain?: number;
  env?: Env;
  filter?: FilterSpec;
  /** Soft-clip saturation 0..1 (tanh waveshaper). 0.2 = warmth, 0.8 = crunch. */
  drive?: number;
  /** Stereo position -1..1 within the sound. */
  pan?: number;
  /** Per-layer randomness on top of the def-level `vary`. */
  vary?: Vary;
  /** Probability 0..1 that this layer plays at all on a given trigger (default 1). */
  chance?: number;
}

/**
 * Oscillator layer. Optional FM: a sine modulator at freq*ratio with depth index*freq; `decay` makes the index fall
 * to 0 over that many seconds (bright attack -> mellow tail, great for bells and plucky blips).
 * Example, a coin blip: { kind: 'osc', wave: 'triangle', freq: 'E6', sweep: { to: 'B6', time: 0.04 }, env: { a: 0.002, d: 0.18 } }
 */
export interface OscLayer extends LayerCommon {
  kind: 'osc';
  wave?: Wave;
  freq: Freq;
  /** Cents. */
  detune?: number;
  /** Number of detuned copies (1..4) spread by `spread` cents - thickens without harshness. */
  unison?: number;
  spread?: number;
  sweep?: Sweep;
  fm?: { ratio: number; index: number; decay?: number };
  vibrato?: { rate: number; depth: number };
}

/**
 * Noise layer - shape it with `filter` (bandpass/lowpass) and `env`.
 * `rate` is the noise playback speed (0.25..4): lower = grainier/darker texture.
 * Example, a grass footstep rustle: { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 3200, q: 0.9 }, env: { a: 0.006, d: 0.07 } }
 */
export interface NoiseLayer extends LayerCommon { kind: 'noise'; color?: NoiseColor; rate?: number }

/**
 * Plays one note on a built-in instrument (env is ignored; the instrument has its own). Ideal for melodic stingers.
 * Example: { kind: 'note', inst: 'bell', note: 'G5', dur: 0.6, gain: 0.5 }
 */
export interface NoteLayer extends LayerCommon {
  kind: 'note';
  inst: InstrumentType | InstrumentPatch;
  /** Freq, or a PercName for 'perc'. */
  note: Freq;
  /** Gate length seconds (sustaining instruments), default 0.3. */
  dur?: number;
  /** Velocity 0..1 (default 0.8). */
  vel?: number;
}

export type SfxLayer = OscLayer | NoiseLayer | NoteLayer;

/**
 * A one-shot sound: one or more layers rendered together (all layers start at `at`, default 0).
 *
 * Example - a soft UI click:
 *   { id: 'ui.click', gain: 0.6, vary: { pitch: 0.4 },
 *     layers: [ { kind: 'osc', wave: 'sine', freq: 1800, sweep: { to: 900, time: 0.03 }, env: { a: 0.001, d: 0.04 } },
 *               { kind: 'noise', color: 'white', gain: 0.15, filter: { type: 'highpass', freq: 5000 }, env: { d: 0.015 } } ] }
 *
 * Example - an arpeggiated stinger (the whole layer stack replays at each step, transposed):
 *   { id: 'quest.done', duck: { amount: 0.6 }, sequence: { steps: [0, 4, 7, 12], interval: 0.09 },
 *     layers: [ { kind: 'note', inst: 'mallet', note: 'C5' } ] }
 */
export interface SfxDef {
  /** dotted id, e.g. 'ui.click', 'step.grass', 'tool.hoe', 'harvest.pop'. */
  id: string;
  layers: SfxLayer[];
  /** Master level of this sound (default 0.7). Target: peaks around -6 dBFS when played at volume 1. */
  gain?: number;
  /** Randomness per trigger: pitch +-semitones (all layers move together), gain +-fraction, at +-seconds. */
  vary?: Vary;
  /** Send to the shared room reverb 0..1 (default 0.12). */
  reverb?: number;
  /** Echo: time seconds, feedback 0..0.8, mix 0..1. */
  echo?: { time: number; feedback: number; mix: number };
  /** Replay the layer stack per step: `steps` are semitone offsets (null = rest), `interval` seconds apart,
   *  each step `decay` times as loud as the previous (default 1). */
  sequence?: { steps: (number | null)[]; interval: number; decay?: number };
  /** Ignore re-triggers of this id within N ms (default 35). `SfxOpts.throttle` overrides. */
  throttle?: number;
  /** Max simultaneous instances of this id; the oldest is stolen (default 4). */
  maxVoices?: number;
  /** Voice-stealing priority (default 1; UI/stingers 2-3, footsteps 0). Lower priority voices are stolen first. */
  priority?: number;
  /** Duck the music bus while this plays: amount 0..1 of reduction, hold extra seconds (default 0.25). */
  duck?: { amount: number; hold?: number };
  /** Free-form tags for tools/the audition page ('ui', 'step', 'tool' ...). */
  tags?: string[];
}

// =============================================================================================== music

/**
 * A pattern: a compact NOTE STRING or an object with one. Note strings are space-separated tokens; each token
 * occupies one grid step unless it has a `:len`.
 *
 *   1 2 3 5 6     scale degrees of the song key, in the track's octave (1 = tonic). 8, 9 ... continue upward.
 *   5' 1''        ' raises an octave, , lowers one:  5, = degree 5 an octave down.
 *   b3 #4         accidentals on degrees (flat / sharp a semitone).
 *   C5 Eb4 F#3    absolute note names (uppercase letter + octave).
 *   1+3+5         chord: several pitches at once (mix degrees and names freely).
 *   dum sh tek    percussion names (perc instrument only).
 *   .             rest.        -   tie: extends the previous note by one step.      |   bar line (ignored, readability).
 *   :n            length in steps: `3:2` lasts 2 steps, `.:4` rests 4 steps. Fractions allowed (`5:1.5`).
 *   @v            velocity 0..1: `5@0.4`.        ?p   probability 0..1 the note plays: `6?0.5` (generative ghost notes).
 *   Order inside a token: pitch[:len][@vel][?prob], e.g. `5':2@0.7?0.8`.
 *
 * Example (2 bars of 4/4, grid 2 = eighth notes): '3:3 2 1:2 2 3 | 6,:2 1 2 3:4'
 */
export type Pattern = string | {
  notes: string;
  /** Steps per beat (overrides the track's grid). 1 = quarters, 2 = eighths, 4 = sixteenths, 3 = triplet eighths. */
  grid?: number;
  /** Octave for degree 1 (overrides the track's). */
  octave?: number;
  /** Semitones. */
  transpose?: number;
  /** Multiply velocities. */
  gain?: number;
  /** Explicit pattern length in beats (default: the summed token lengths). Patterns loop to fill their section. */
  beats?: number;
};

/**
 * Generative variation so loops do not feel mechanical. Deterministic per song position (replays identically
 * for the same seed), but different on each pass through the arrangement.
 *   drop      chance each note is skipped (the first note of each pattern is never dropped).
 *   octave    chance a note jumps an octave up.
 *   neighbor  chance a degree note moves to an adjacent scale degree.
 *   ghost     chance to add a soft passing note halfway to the next note.
 *   humanize  +- seconds of timing jitter.      velocity  +- fraction of velocity jitter.
 */
export interface VaryRules { drop?: number; octave?: number; neighbor?: number; ghost?: number; humanize?: number; velocity?: number }

/** One instrument line. Its patterns are referenced by name from sections. */
export interface MusicTrack {
  /** Key into MusicDef.instruments, or an inline patch / type. */
  inst: string | InstrumentPatch | InstrumentType;
  patterns: Record<string, Pattern>;
  /** Default steps per beat for patterns (default 2 = eighths). */
  grid?: number;
  /** Octave of degree 1 (default 4). */
  octave?: number;
  gain?: number;
  /** -1..1 */
  pan?: number;
  /** Reverb send 0..1 (default 0.25). */
  reverb?: number;
  /** Only audible while this dynamic layer is on (its level scales the track). */
  layer?: string;
  /** Audible only while this dynamic layer is OFF (fades out as it turns on). */
  unless?: string;
  vary?: VaryRules;
}

/**
 * What each track plays during a section:
 *   'a'                       loop pattern a for the whole section
 *   ['a', 'b']                play a then b, looping that sequence
 *   { pick: ['a', 'a2'] }      choose one per pass (generative); `chance` = probability the track plays at all.
 * Tracks not listed are silent in that section.
 */
export type SectionPlay = string | string[] | { pick: string[]; chance?: number };

export interface MusicSection { bars: number; play: Record<string, SectionPlay> }

/**
 * A song.
 *
 * Example (minimal):
 *   { id: 'demo', bpm: 90, key: 'D', scale: 'majorPentatonic',
 *     instruments: { gtr: { type: 'pluck' } },
 *     tracks: { lead: { inst: 'gtr', octave: 4, patterns: { a: '1 2 3 5 | 6:2 5 3' } } },
 *     sections: { A: { bars: 2, play: { lead: 'a' } } },
 *     arrangement: ['A'] }
 */
export interface MusicDef {
  /** e.g. 'spring.day', 'village', 'night', 'depths.1', 'festival'. */
  id: string;
  title?: string;
  bpm: number;
  /** Beats per bar (default 4). */
  meter?: number;
  /** Tonic: 'C', 'D', 'F#', 'Bb' ... */
  key: string;
  /** Named scale (see SCALES in src/engine/audio/notes.ts: major, minor, dorian, mixolydian, lydian, phrygian,
   *  majorPentatonic, minorPentatonic, harmonicMinor, ...) or semitone offsets from the tonic, e.g. [0,2,4,7,9]. */
  scale: string | number[];
  /** 0..1 off-beat swing (1 = full triplet feel). Default 0. */
  swing?: number;
  /** Overall level (default 0.8). */
  gain?: number;
  /** Named instrument patches shared by tracks. */
  instruments?: Record<string, InstrumentPatch>;
  tracks: Record<string, MusicTrack>;
  sections: Record<string, MusicSection>;
  /** Section names in play order. */
  arrangement: string[];
  /** After the last section, jump back to this arrangement index or section name (default 0). false = stop. */
  loop?: number | string | false;
  /** Dynamic layers this song understands, with their default level 0..1 and fade seconds. */
  layers?: Record<string, { default?: number; fade?: number; note?: string }>;
  /** Seed for generative variation (default derived from id). */
  seed?: number;
}

// =============================================================================================== ambience

/** Low-frequency modulation of a bed: gain (depth = fraction 0..1), filter freq (depth = Hz) or pan (depth = -1..1 span). */
export interface Lfo { target: 'gain' | 'freq' | 'pan'; rate: number; depth: number }

/**
 * A continuous noise bed (looped). Stack 2-3 LFOs with unrelated rates (0.05, 0.13, 0.31 Hz) for organic gusts.
 * Example, distant wind: { color: 'pink', filter: { type: 'bandpass', freq: 500, q: 0.8 }, gain: 0.5,
 *                          lfo: [ { target: 'freq', rate: 0.07, depth: 250 }, { target: 'gain', rate: 0.11, depth: 0.6 } ] }
 */
export interface AmbienceBed {
  color?: NoiseColor;
  filter?: FilterSpec;
  /** A second filter in series (e.g. highpass + lowpass to carve a band). */
  filter2?: FilterSpec;
  gain?: number;
  pan?: number;
  /** Stereo width 0..1: >0 uses two decorrelated sources panned apart (default 0.6). */
  width?: number;
  /** Noise playback rate (texture), default 1. */
  rate?: number;
  lfo?: Lfo[];
}

/**
 * Random one-shots scattered over time (Poisson process): bird chirps, drips, crackles, chimes, frog croaks.
 *   sfx     an SfxDef id, or an inline recipe (an SfxDef without id).
 *   rate    average events per second (0.2 = one every ~5 s).
 *   gain    [min, max] level per event.         pitch  [min, max] random semitone offset per event.
 *   pick    alternatively, choose the semitone offset from this list (e.g. a pentatonic set for wind chimes).
 *   pan     [min, max] stereo position.
 *   phrase  each event is a short burst: `count` [min,max] repeats, `gap` [min,max] seconds apart, `step` [min,max]
 *           random semitone walk between repeats (bird songs, cricket trills, crackle clusters).
 */
export interface AmbienceEvent {
  sfx: string | Omit<SfxDef, 'id'>;
  rate: number;
  gain?: [number, number];
  pitch?: [number, number];
  pick?: number[];
  pan?: [number, number];
  phrase?: { count: [number, number]; gap: [number, number]; step?: [number, number] };
}

/**
 * An ambience layer = beds + events. Layers are mixed with `game.audio.ambience({ wind: 0.6, birds: 1 })`.
 * Example, cave drips: { id: 'cave.drips', events: [ { rate: 0.6, pitch: [-5, 7], pan: [-0.8, 0.8],
 *   sfx: { reverb: 0.6, layers: [ { kind: 'osc', wave: 'sine', freq: 1400, sweep: { ratio: 1.8, time: 0.03 }, env: { d: 0.05 } } ] } } ] }
 */
export interface AmbienceDef {
  /** e.g. 'wind', 'rain.light', 'stream', 'crickets', 'birds', 'fire'. */
  id: string;
  /** Overall level (default 0.7). Target: an ambience alone sits around -30 dBFS RMS. */
  gain?: number;
  beds?: AmbienceBed[];
  events?: AmbienceEvent[];
  /** Reverb send for events (default 0.2). */
  reverb?: number;
  tags?: string[];
}
