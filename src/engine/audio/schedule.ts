/**
 * Pure music scheduling maths: arrangement timeline, looping, pattern expansion and generative variation.
 * No WebAudio here - the sequencer turns `SongEvent`s into sound. Everything is in BEATS; seconds = beats * 60 / bpm.
 */
import type { InstrumentPatch, InstrumentType, MusicDef, MusicTrack, Pattern, SectionPlay, VaryRules } from '@/core/schema/audio';
import { keyToPc, parseNotes, pitchToMidi, scaleOf, type ParsedNote, type PitchToken } from './notes';

// ------------------------------------------------------------------------------------------- deterministic hash rng

/** Stateless hash of integers -> [0, 1). Same inputs always give the same value (used for generative choices). */
export function hash01(...xs: number[]): number {
  let h = 0x811c9dc5 | 0;
  for (const x of xs) {
    h = Math.imul(h ^ (x | 0), 0x01000193);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
  }
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function strHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// ------------------------------------------------------------------------------------------- timeline

export interface PlanSection {
  name: string; startBeat: number; beats: number;
  /** How many earlier sections of the same name the first pass has (0-based ordinal). */
  ord0: number;
  /** Ordinal among same-named sections inside the loop region (-1 when outside it). */
  ordLoop: number;
}
export interface SongPlan {
  meter: number;
  sections: PlanSection[];
  totalBeats: number;
  /** Arrangement index the loop returns to, or -1 when the song does not loop. */
  loopIndex: number;
  loopStartBeat: number;
  /** Same-named sections in the whole first pass / in the loop region (for shuffle-bag occurrence counts). */
  count0: Record<string, number>;
  countLoop: Record<string, number>;
}

export function planSong(def: MusicDef): SongPlan {
  const meter = def.meter ?? 4;
  const sections: PlanSection[] = [];
  let beat = 0;
  for (const name of def.arrangement) {
    const s = def.sections[name];
    const beats = (s?.bars ?? 0) * meter;
    if (beats <= 0) continue;
    sections.push({ name, startBeat: beat, beats, ord0: 0, ordLoop: -1 });
    beat += beats;
  }
  let loopIndex = 0;
  if (def.loop === false) loopIndex = -1;
  else if (typeof def.loop === 'number') loopIndex = Math.max(0, Math.min(sections.length - 1, def.loop));
  else if (typeof def.loop === 'string') loopIndex = Math.max(0, sections.findIndex((s) => s.name === def.loop));
  if (!sections.length) loopIndex = -1;
  const count0: Record<string, number> = {}, countLoop: Record<string, number> = {};
  sections.forEach((s, i) => {
    s.ord0 = count0[s.name] ?? 0;
    count0[s.name] = s.ord0 + 1;
    if (loopIndex >= 0 && i >= loopIndex) { s.ordLoop = countLoop[s.name] ?? 0; countLoop[s.name] = s.ordLoop + 1; }
  });
  return { meter, sections, totalBeats: beat, loopIndex, loopStartBeat: loopIndex >= 0 ? sections[loopIndex].startBeat : 0, count0, countLoop };
}

/** One occurrence of a section on the infinite song timeline. `serial` is unique per occurrence (seeds variation). */
export interface SectionInstance {
  index: number; name: string; startBeat: number; beats: number; serial: number;
  /** Occurrence number of this section NAME on the infinite timeline (0, 1, 2 ...): drives the shuffle bag. */
  occ: number;
}

/** Section occurrences overlapping [from, to) on the (looping) song timeline. */
export function sectionInstances(plan: SongPlan, from: number, to: number): SectionInstance[] {
  const out: SectionInstance[] = [];
  const n = plan.sections.length;
  if (!n || to <= from) return out;
  const loopLen = plan.loopIndex >= 0 ? plan.totalBeats - plan.loopStartBeat : 0;
  // locate the instance containing `from`
  let pass = 0;
  let base = 0; // absolute beat where this pass's section `startBeat` values are offset from
  if (from >= plan.totalBeats) {
    if (loopLen <= 0) return out;
    pass = Math.floor((from - plan.totalBeats) / loopLen) + 1;
    base = plan.totalBeats + (pass - 1) * loopLen - plan.loopStartBeat;
  }
  let idx = pass === 0 ? 0 : plan.loopIndex;
  while (idx < n && base + plan.sections[idx].startBeat + plan.sections[idx].beats <= Math.max(from, 0)) idx++;
  for (let guard = 0; guard < 10000; guard++) {
    if (idx >= n) {
      if (loopLen <= 0) break;
      pass++;
      base = plan.totalBeats + (pass - 1) * loopLen - plan.loopStartBeat;
      idx = plan.loopIndex;
    }
    const s = plan.sections[idx];
    const start = base + s.startBeat;
    if (start >= to) break;
    const occ = pass === 0 ? s.ord0 : (plan.count0[s.name] ?? 0) + (pass - 1) * (plan.countLoop[s.name] ?? 0) + Math.max(0, s.ordLoop);
    out.push({ index: idx, name: s.name, startBeat: start, beats: s.beats, serial: pass * n + idx, occ });
    idx++;
  }
  return out;
}

/** Off-beat swing: shifts notes that sit on a half beat later by swing/6 beats (swing 1 = triplet feel). */
export function swingBeat(beat: number, swing: number): number {
  if (!swing) return beat;
  const frac = beat - Math.floor(beat);
  return Math.abs(frac - 0.5) < 1e-6 ? beat + swing / 6 : beat;
}

// ------------------------------------------------------------------------------------------- compiled song

export interface CompiledPattern { notes: ParsedNote[]; beats: number; grid: number; octave: number; transpose: number; gain: number }
export interface CompiledTrack { id: string; index: number; def: MusicTrack; patch: InstrumentPatch; patterns: Map<string, CompiledPattern> }
export interface CompiledSong {
  def: MusicDef;
  plan: SongPlan;
  tonicPc: number;
  scale: readonly number[];
  seed: number;
  tracks: Map<string, CompiledTrack>;
  errors: string[];
}

const INST_TYPES: readonly InstrumentType[] = ['pluck', 'mallet', 'flute', 'pad', 'bell', 'bass', 'perc', 'wood'];

export function resolvePatch(def: MusicDef, inst: MusicTrack['inst'], errors?: string[]): InstrumentPatch {
  if (typeof inst === 'object') return inst;
  const named = def.instruments?.[inst];
  if (named) return named;
  if ((INST_TYPES as readonly string[]).includes(inst)) return { type: inst as InstrumentType };
  errors?.push(`unknown instrument "${inst}"`);
  return { type: 'mallet' };
}

function compilePattern(p: Pattern, track: MusicTrack, errors: string[], where: string): CompiledPattern {
  const o = typeof p === 'string' ? { notes: p } : p;
  const parsed = parseNotes(o.notes);
  for (const e of parsed.errors) errors.push(`${where}: ${e}`);
  const grid = o.grid ?? track.grid ?? 2;
  return {
    notes: parsed.notes,
    beats: o.beats ?? parsed.steps / grid,
    grid,
    octave: o.octave ?? track.octave ?? 4,
    transpose: o.transpose ?? 0,
    gain: o.gain ?? 1,
  };
}

export function compileSong(def: MusicDef): CompiledSong {
  const errors: string[] = [];
  const tracks = new Map<string, CompiledTrack>();
  let i = 0;
  for (const [id, t] of Object.entries(def.tracks)) {
    const patterns = new Map<string, CompiledPattern>();
    for (const [pn, p] of Object.entries(t.patterns)) patterns.set(pn, compilePattern(p, t, errors, `${id}.${pn}`));
    tracks.set(id, { id, index: i++, def: t, patch: resolvePatch(def, t.inst, errors), patterns });
  }
  for (const name of def.arrangement) if (!def.sections[name]) errors.push(`arrangement: unknown section "${name}"`);
  for (const [sn, s] of Object.entries(def.sections)) {
    for (const [tid, play] of Object.entries(s.play)) {
      const t = tracks.get(tid);
      if (!t) { errors.push(`section ${sn}: unknown track "${tid}"`); continue; }
      for (const pn of playNames(play)) if (!t.patterns.has(pn)) errors.push(`section ${sn}: track ${tid} has no pattern "${pn}"`);
    }
  }
  return { def, plan: planSong(def), tonicPc: keyToPc(def.key), scale: scaleOf(def.scale), seed: def.seed ?? strHash(def.id), tracks, errors };
}

function playNames(p: SectionPlay): string[] {
  return typeof p === 'string' ? [p] : Array.isArray(p) ? p : p.pick;
}

// ------------------------------------------------------------------------------------------- events

export interface SongEvent {
  track: string;
  /** Absolute beat on the song timeline (swing applied). */
  beat: number;
  /** Gate length in beats. */
  beats: number;
  /** MIDI notes (empty for percussion). */
  midi: number[];
  perc: string[];
  vel: number;
  /** Extra timing offset in seconds (humanize). */
  jitter: number;
}

/**
 * Shuffle bag: the k-th draw from a bag of n items. Every n draws use each item once (a seeded permutation per
 * cycle), and a new cycle never starts with the item that ended the previous one, so no variant repeats back to
 * back and none is starved. Pure and deterministic in (seed, k).
 */
export function shuffleBag(n: number, seed: number, k: number): number {
  if (n <= 1) return 0;
  const cycle = Math.floor(k / n), pos = k % n;
  let prevLast = -1, perm: number[] = [];
  for (let c = 0; c <= cycle; c++) {
    perm = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(hash01(seed, c, i, 7101) * (i + 1)) % (i + 1);
      const t = perm[i]; perm[i] = perm[j]; perm[j] = t;
    }
    if (perm[0] === prevLast) { const t = perm[0]; perm[0] = perm[1]; perm[1] = t; }
    prevLast = perm[n - 1];
  }
  return perm[pos];
}

/**
 * Which patterns a track plays in a given section occurrence (empty = silent). With `occ` (the occurrence number of
 * the section name) `{ pick }` draws from a shuffle bag; without it, it falls back to a per-serial hash.
 */
export function resolvePlay(play: SectionPlay | undefined, seed: number, serial: number, trackIndex: number, occ?: number, section = ''): string[] {
  if (play === undefined) return [];
  if (typeof play === 'string') return [play];
  if (Array.isArray(play)) return play;
  const r = hash01(seed, serial, trackIndex, 7001);
  if (play.chance !== undefined && r >= play.chance) return [];
  if (!play.pick.length) return [];
  if (occ !== undefined) return [play.pick[shuffleBag(play.pick.length, hash01(seed, trackIndex, strHash(section)) * 4294967296 >>> 0, occ)]];
  return [play.pick[Math.floor(hash01(seed, serial, trackIndex, 7002) * play.pick.length) % play.pick.length]];
}

function degShift(p: PitchToken, by: number): PitchToken {
  // degreeToMidi wraps degrees <= 0 into the octave below, so a plain shift is safe for any scale length.
  return p.kind === 'deg' ? { ...p, deg: p.deg + by } : p;
}

/**
 * All note events of the song that START in [from, to) beats. Deterministic: the same window always yields the same
 * events, and windows can be chunked arbitrarily (live lookahead vs. one offline pass give identical results).
 */
export function songEvents(song: CompiledSong, from: number, to: number): SongEvent[] {
  const out: SongEvent[] = [];
  const swing = song.def.swing ?? 0;
  for (const inst of sectionInstances(song.plan, from, to)) {
    const section = song.def.sections[inst.name];
    for (const [tid, play] of Object.entries(section.play)) {
      const track = song.tracks.get(tid);
      if (!track) continue;
      const names = resolvePlay(play, song.seed, inst.serial, track.index, inst.occ, inst.name);
      const pats = names.map((n) => track.patterns.get(n)).filter((p): p is CompiledPattern => !!p && p.beats > 0);
      if (!pats.length) continue;
      const cycle = pats.reduce((s, p) => s + p.beats, 0);
      const vary: VaryRules = track.def.vary ?? {};
      const secEnd = inst.startBeat + inst.beats;
      const lo = Math.max(from, inst.startBeat);
      const hi = Math.min(to, secEnd);
      if (hi <= lo) continue;
      const firstRep = Math.max(0, Math.floor((lo - inst.startBeat) / cycle) - 1);
      for (let rep = firstRep; inst.startBeat + rep * cycle < hi; rep++) {
        let off = inst.startBeat + rep * cycle;
        for (let pi = 0; pi < pats.length; pi++) {
          const pat = pats[pi];
          const stepBeats = 1 / pat.grid;
          for (let ni = 0; ni < pat.notes.length; ni++) {
            const n = pat.notes[ni];
            const rawBeat = off + n.step * stepBeats;
            if (rawBeat < lo - 1e-9 || rawBeat >= hi - 1e-9) continue;
            const r = (salt: number) => hash01(song.seed, inst.serial, track.index, rep, pi, ni, salt);
            if (n.prob < 1 && r(1) >= n.prob) continue;
            if (vary.drop && ni > 0 && r(2) < vary.drop) continue;
            let pitches = n.pitches;
            if (vary.neighbor && r(3) < vary.neighbor) pitches = pitches.map((p) => degShift(p, r(4) < 0.5 ? -1 : 1));
            const octUp = vary.octave && r(5) < vary.octave ? 12 : 0;
            const midi: number[] = [];
            const perc: string[] = [];
            for (const p of pitches) {
              if (p.kind === 'perc') { perc.push(p.name); continue; }
              const m = pitchToMidi(p, song.tonicPc, song.scale, pat.octave, pat.transpose + octUp);
              if (m != null) midi.push(m);
            }
            const vj = vary.velocity ? (r(6) * 2 - 1) * vary.velocity : 0;
            const vel = Math.max(0.05, Math.min(1, n.vel * pat.gain * (1 + vj)));
            const jitter = vary.humanize ? (r(7) * 2 - 1) * vary.humanize : 0;
            const len = Math.min(n.len * stepBeats, secEnd - rawBeat);
            out.push({ track: tid, beat: swingBeat(rawBeat, swing), beats: len, midi, perc, vel, jitter });
            // ghost: a soft neighbour note halfway to the next note
            if (vary.ghost && midi.length && r(8) < vary.ghost && n.len >= 2) {
              const gb = rawBeat + (n.len * stepBeats) / 2;
              const gp = pitches.map((p) => degShift(p, r(9) < 0.5 ? -1 : 1));
              const gm = gp.map((p) => pitchToMidi(p, song.tonicPc, song.scale, pat.octave, pat.transpose + octUp)).filter((m): m is number => m != null);
              if (gm.length && gb < secEnd) out.push({ track: tid, beat: swingBeat(gb, swing), beats: (n.len * stepBeats) / 2, midi: gm.slice(0, 1), perc: [], vel: vel * 0.45, jitter });
            }
          }
          off += pat.beats;
        }
      }
    }
  }
  out.sort((a, b) => a.beat - b.beat);
  return out;
}

export const beatsToSeconds = (beats: number, bpm: number): number => (beats * 60) / bpm;
export const secondsToBeats = (sec: number, bpm: number): number => (sec * bpm) / 60;
