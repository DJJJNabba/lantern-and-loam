/**
 * Pure recipe maths + validation for audio defs (no WebAudio). `validate*` return a list of human-readable problems
 * (empty = OK); the provider logs them at boot and the unit tests run them over all shipped content.
 */
import type { AmbienceDef, Env, FilterSpec, InstrumentPatch, InstrumentType, MusicDef, SfxDef, SfxLayer } from '@/core/schema/audio';
import { noteToMidi, SCALES } from './notes';
import { compileSong } from './schedule';

export function envDuration(e: Env | undefined): number {
  const x = e ?? {};
  const a = x.a ?? 0.005, d = x.d ?? 0.1, s = x.s ?? 0, h = x.h ?? 0, r = x.r ?? 0.05;
  return s > 0 ? a + d + h + r : a + d;
}

const NOTE_TAIL: Record<InstrumentType, number> = { pluck: 1.6, mallet: 1.1, bell: 2.6, wood: 0.14, flute: 0.25, pad: 1.4, bass: 0.2, perc: 0.36 };

export function noteDuration(inst: InstrumentType | InstrumentPatch, dur: number): number {
  const p = typeof inst === 'string' ? { type: inst } : inst;
  if (p.type === 'flute' || p.type === 'pad' || p.type === 'bass') return dur + (p.release ?? NOTE_TAIL[p.type]);
  if (p.type === 'perc') return NOTE_TAIL.perc;
  return Math.max(dur, p.decay ?? NOTE_TAIL[p.type]);
}

/** Seconds from the sound's start until this layer is silent (ignoring random variation). */
export function layerEnd(L: SfxLayer): number {
  const at = L.at ?? 0;
  if (L.kind === 'note') return at + noteDuration(L.inst, L.dur ?? 0.3);
  return at + envDuration(L.env);
}

/** Dry length of an sfx in seconds (sequence included, reverb tail excluded). */
export function sfxDuration(def: Omit<SfxDef, 'id'>): number {
  let one = 0;
  for (const L of def.layers) one = Math.max(one, layerEnd(L));
  const steps = def.sequence?.steps.length ?? 1;
  return one + (steps - 1) * (def.sequence?.interval ?? 0) + Math.abs(def.vary?.at ?? 0);
}

// ------------------------------------------------------------------------------------------- validation

const isFreq = (f: unknown): boolean => (typeof f === 'number' && f > 0 && f < 24000) || (typeof f === 'string' && noteToMidi(f) != null);
const INST: readonly string[] = ['pluck', 'mallet', 'flute', 'pad', 'bell', 'bass', 'perc', 'wood'];
const PERC: readonly string[] = ['dum', 'tek', 'sh', 'clk', 'tok', 'rim', 'tam'];

function checkFilter(f: FilterSpec | undefined, where: string, out: string[]): void {
  if (!f) return;
  if (!['lowpass', 'highpass', 'bandpass', 'notch', 'peaking'].includes(f.type)) out.push(`${where}: bad filter type "${f.type}"`);
  if (!(f.freq > 0)) out.push(`${where}: filter freq must be > 0`);
  if (f.to !== undefined && !(f.to > 0)) out.push(`${where}: filter 'to' must be > 0`);
}

function checkGain(v: number | undefined, where: string, out: string[], max = 1.5): void {
  if (v !== undefined && !(v >= 0 && v <= max)) out.push(`${where}: gain ${v} out of range 0..${max}`);
}

function checkInst(inst: unknown, where: string, out: string[]): void {
  const t = typeof inst === 'string' ? inst : (inst as InstrumentPatch | undefined)?.type;
  if (!t || !INST.includes(t)) out.push(`${where}: unknown instrument "${String(t)}"`);
}

export function validateSfxRecipe(def: Omit<SfxDef, 'id'>, name: string): string[] {
  const out: string[] = [];
  if (!Array.isArray(def.layers) || !def.layers.length) { out.push(`${name}: needs at least one layer`); return out; }
  checkGain(def.gain, name, out);
  def.layers.forEach((L, i) => {
    const w = `${name}.layers[${i}]`;
    checkGain(L.gain, w, out);
    checkFilter(L.filter, w, out);
    if (L.drive !== undefined && !(L.drive >= 0 && L.drive <= 1)) out.push(`${w}: drive must be 0..1`);
    if (L.kind === 'osc') {
      if (!isFreq(L.freq)) out.push(`${w}: bad freq ${String(L.freq)}`);
      if (L.wave && !['sine', 'triangle', 'square', 'saw'].includes(L.wave)) out.push(`${w}: bad wave "${L.wave}"`);
      if (L.sweep && L.sweep.to !== undefined && !isFreq(L.sweep.to)) out.push(`${w}: bad sweep.to`);
      if (L.sweep && !(L.sweep.time > 0)) out.push(`${w}: sweep.time must be > 0`);
    } else if (L.kind === 'noise') {
      if (L.color && !['white', 'pink', 'brown'].includes(L.color)) out.push(`${w}: bad noise color "${L.color}"`);
    } else if (L.kind === 'note') {
      checkInst(L.inst, w, out);
      const type = typeof L.inst === 'string' ? L.inst : L.inst.type;
      if (type === 'perc') { if (typeof L.note !== 'string' || !PERC.includes(L.note)) out.push(`${w}: unknown perc "${String(L.note)}"`); }
      else if (!isFreq(L.note)) out.push(`${w}: bad note ${String(L.note)}`);
    } else {
      out.push(`${w}: unknown layer kind "${String((L as { kind?: unknown }).kind)}"`);
    }
  });
  if (def.sequence && !(def.sequence.interval >= 0)) out.push(`${name}: sequence.interval must be >= 0`);
  if (sfxDuration(def) > 12) out.push(`${name}: longer than 12 s - use music or ambience instead`);
  return out;
}

export function validateSfx(def: SfxDef): string[] {
  const out: string[] = [];
  if (!/^[a-z0-9_]+(\.[a-z0-9_]+)*$/.test(def.id ?? '')) out.push(`sfx "${def.id}": id must be dotted lowercase`);
  return out.concat(validateSfxRecipe(def, `sfx ${def.id}`));
}

export function validateMusic(def: MusicDef): string[] {
  const out: string[] = [];
  const n = `music ${def.id}`;
  if (!(def.bpm >= 20 && def.bpm <= 300)) out.push(`${n}: bpm out of range`);
  if (!/^[A-G][#b]?$/.test(def.key ?? '')) out.push(`${n}: bad key "${def.key}"`);
  if (typeof def.scale === 'string' && !SCALES[def.scale]) out.push(`${n}: unknown scale "${def.scale}"`);
  if (!def.arrangement?.length) out.push(`${n}: empty arrangement`);
  for (const [id, t] of Object.entries(def.tracks ?? {})) {
    checkGain(t.gain, `${n}.tracks.${id}`, out);
    if (t.layer && def.layers && !def.layers[t.layer]) out.push(`${n}.tracks.${id}: layer "${t.layer}" not declared in layers`);
    if (t.unless && def.layers && !def.layers[t.unless]) out.push(`${n}.tracks.${id}: layer "${t.unless}" not declared in layers`);
  }
  for (const [k, p] of Object.entries(def.instruments ?? {})) checkInst(p, `${n}.instruments.${k}`, out);
  try {
    const c = compileSong(def);
    for (const e of c.errors) out.push(`${n}: ${e}`);
    for (const t of c.tracks.values()) {
      if (t.patch.type !== 'perc') continue;
      for (const p of t.patterns.values()) for (const note of p.notes) for (const pt of note.pitches) {
        if (pt.kind !== 'perc' || !PERC.includes(pt.name)) out.push(`${n}.tracks.${t.id}: perc track has non-drum note`);
      }
    }
    if (c.plan.totalBeats <= 0) out.push(`${n}: song has no length`);
  } catch (e) {
    out.push(`${n}: ${(e as Error).message}`);
  }
  return out;
}

export function validateAmbience(def: AmbienceDef): string[] {
  const out: string[] = [];
  const n = `ambience ${def.id}`;
  if (!def.beds?.length && !def.events?.length) out.push(`${n}: needs beds or events`);
  checkGain(def.gain, n, out);
  (def.beds ?? []).forEach((b, i) => {
    checkFilter(b.filter, `${n}.beds[${i}]`, out);
    checkFilter(b.filter2, `${n}.beds[${i}]`, out);
    checkGain(b.gain, `${n}.beds[${i}]`, out);
    for (const l of b.lfo ?? []) if (!(l.rate > 0)) out.push(`${n}.beds[${i}]: lfo rate must be > 0`);
  });
  (def.events ?? []).forEach((e, i) => {
    if (!(e.rate > 0)) out.push(`${n}.events[${i}]: rate must be > 0`);
    if (typeof e.sfx !== 'string') out.push(...validateSfxRecipe(e.sfx, `${n}.events[${i}]`));
  });
  return out;
}
