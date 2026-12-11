/**
 * Renders an SfxDef recipe into a Graph at time `t0`. Used by the live engine, ambience events and offline renders.
 */
import type { FilterSpec, SfxDef, SfxLayer } from '@/core/schema/audio';
import { freqOf } from './notes';
import { envelope, playNote } from './instruments';
import { noiseBuffer, shaper, type Graph } from './graph';
import { sfxDuration } from './recipe';

export interface SfxPlayOpts {
  /** Frequency multiplier. */
  pitch: number;
  gain: number;
  pan: number;
  /** Destination bus (default g.sfx). */
  out?: AudioNode;
  /** Reverb send override 0..1. */
  reverb?: number;
  /** Distance muffling: lowpass cutoff in Hz on the whole voice (dry + reverb send). */
  lowpass?: number;
  rand?: () => number;
}

export interface SfxVoice {
  /** Voice output gain (fade this to steal). */
  node: GainNode;
  sources: AudioScheduledSourceNode[];
  start: number;
  end: number;
}

const WAVE: Record<string, OscillatorType> = { sine: 'sine', triangle: 'triangle', square: 'square', saw: 'sawtooth' };
const spread = (r: () => number, amt: number | undefined) => (amt ? (r() * 2 - 1) * amt : 0);

export function applyFilter(g: Graph, f: FilterSpec, t: number, pitch = 1): BiquadFilterNode {
  const b = g.ctx.createBiquadFilter();
  b.type = f.type;
  const nyq = g.ctx.sampleRate / 2 - 100;
  const f0 = Math.min(nyq, f.freq * pitch);
  b.frequency.setValueAtTime(f0, t);
  if (f.to !== undefined) b.frequency.exponentialRampToValueAtTime(Math.max(20, Math.min(nyq, f.to * pitch)), t + Math.max(0.005, f.time ?? 0.1));
  b.Q.value = f.q ?? (f.type === 'bandpass' ? 1 : 0.7);
  if (f.gain !== undefined) b.gain.value = f.gain;
  return b;
}

function renderLayer(g: Graph, L: SfxLayer, t: number, pitch: number, gain: number, out: AudioNode, srcs: AudioScheduledSourceNode[], r: () => number): void {
  if (L.chance !== undefined && r() >= L.chance) return;
  const ctx = g.ctx;
  const lp = pitch * Math.pow(2, spread(r, L.vary?.pitch) / 12);
  const lg = (L.gain ?? 0.5) * gain * (1 + spread(r, L.vary?.gain));
  const lt = t + Math.max(0, (L.at ?? 0) + spread(r, L.vary?.at));
  // chain tail: [shaper] -> [filter] -> [pan] -> out
  let dest: AudioNode = out;
  if (L.pan) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, L.pan)); p.connect(dest); dest = p; }
  if (L.filter) { const f = applyFilter(g, L.filter, lt, lp); f.connect(dest); dest = f; }
  if (L.drive) { const w = ctx.createWaveShaper(); w.curve = shaper(g, L.drive); w.oversample = 'none'; w.connect(dest); dest = w; }

  if (L.kind === 'note') {
    const lvl = ctx.createGain();
    lvl.gain.value = lg * 2; // instruments are normalised around 0.5
    lvl.connect(dest);
    const target = typeof L.note === 'string' && /^[a-z]/.test(L.note) ? L.note : freqOf(L.note) * lp;
    const v = playNote(g, L.inst, target, lt, L.dur ?? 0.3, L.vel ?? 0.8, lvl);
    srcs.push(...v.sources);
    return;
  }

  const env = ctx.createGain();
  env.gain.value = 0;
  env.connect(dest);
  const e = L.env ?? {};
  const end = envelope(env.gain, lt, lg, e.a ?? 0.005, e.d ?? 0.1, e.s ?? 0, e.h ?? 0, e.r ?? 0.05, e.curve === 'lin');
  const stop = end + 0.03;

  if (L.kind === 'noise') {
    const b = ctx.createBufferSource();
    b.buffer = noiseBuffer(g, L.color ?? 'white');
    b.loop = true;
    b.playbackRate.value = (L.rate ?? 1) * Math.sqrt(lp);
    b.connect(env);
    b.start(lt, r() * 2);
    b.stop(stop);
    srcs.push(b);
    return;
  }

  // oscillator (+ unison, + FM, + sweep, + vibrato)
  const f0 = freqOf(L.freq) * lp;
  const n = Math.max(1, Math.min(4, L.unison ?? 1));
  const uniGain = n > 1 ? 1 / Math.sqrt(n) : 1;
  const sum = n > 1 ? ctx.createGain() : env;
  if (n > 1) { (sum as GainNode).gain.value = uniGain; sum.connect(env); }
  let fmGain: GainNode | null = null;
  if (L.fm) {
    const mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(f0 * L.fm.ratio, lt);
    fmGain = ctx.createGain();
    const idx = L.fm.index * f0;
    fmGain.gain.setValueAtTime(idx, lt);
    if (L.fm.decay) fmGain.gain.exponentialRampToValueAtTime(Math.max(0.5, idx * 0.01), lt + L.fm.decay);
    mod.connect(fmGain);
    mod.start(lt); mod.stop(stop);
    srcs.push(mod);
    if (L.sweep) sweepParam(mod.frequency, L, f0 * L.fm.ratio, lt, lp, L.fm.ratio);
  }
  let vib: GainNode | null = null;
  if (L.vibrato) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = L.vibrato.rate;
    vib = ctx.createGain();
    vib.gain.value = L.vibrato.depth;
    lfo.connect(vib);
    lfo.start(lt); lfo.stop(stop);
    srcs.push(lfo);
  }
  for (let i = 0; i < n; i++) {
    const o = ctx.createOscillator();
    o.type = WAVE[L.wave ?? 'sine'];
    o.frequency.setValueAtTime(f0, lt);
    const det = (L.detune ?? 0) + (n > 1 ? ((i / (n - 1)) * 2 - 1) * (L.spread ?? 8) : 0);
    if (det) o.detune.value = det;
    if (L.sweep) sweepParam(o.frequency, L, f0, lt, lp, 1);
    if (fmGain) fmGain.connect(o.frequency);
    if (vib) vib.connect(o.detune);
    o.connect(sum);
    o.start(lt); o.stop(stop);
    srcs.push(o);
  }
}

function sweepParam(p: AudioParam, L: Extract<SfxLayer, { kind: 'osc' }>, f0: number, t: number, pitch: number, ratio: number): void {
  const s = L.sweep!;
  const to = s.to !== undefined ? freqOf(s.to) * pitch * ratio : f0 * (s.ratio ?? 1);
  const ts = t + (s.delay ?? 0);
  if (s.delay) p.setValueAtTime(f0, ts);
  const te = ts + Math.max(0.003, s.time);
  if (s.curve === 'lin') p.linearRampToValueAtTime(to, te); else p.exponentialRampToValueAtTime(Math.max(1, to), te);
}

/** Schedule a whole sfx at t0. Returns the voice (its gain node feeds `opts.out` and the reverb). */
export function playSfx(g: Graph, def: Omit<SfxDef, 'id'>, t0: number, opts: SfxPlayOpts): SfxVoice {
  const ctx = g.ctx;
  const r = opts.rand ?? Math.random;
  const pitch = opts.pitch * Math.pow(2, spread(r, def.vary?.pitch) / 12);
  const gain = (def.gain ?? 0.7) * opts.gain * (1 + spread(r, def.vary?.gain));
  const t = t0 + Math.max(0, spread(r, def.vary?.at));
  const node = ctx.createGain();
  let out: AudioNode = opts.out ?? g.sfx;
  if (opts.pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, opts.pan));
    p.connect(out);
    out = p;
  }
  // `tap` is what the outputs read from: the voice gain, or a distance lowpass after it
  let tap: AudioNode = node;
  if (opts.lowpass && opts.lowpass < ctx.sampleRate / 2 - 200) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = opts.lowpass; lp.Q.value = 0.5;
    node.connect(lp);
    tap = lp;
  }
  tap.connect(out);
  const send = opts.reverb ?? def.reverb ?? 0.12;
  if (send > 0) { const s = ctx.createGain(); s.gain.value = send; tap.connect(s).connect(g.reverb); }
  if (def.echo && def.echo.mix > 0) {
    const d = ctx.createDelay(2);
    d.delayTime.value = Math.min(2, def.echo.time);
    const fb = ctx.createGain(); fb.gain.value = Math.min(0.85, def.echo.feedback);
    const wet = ctx.createGain(); wet.gain.value = def.echo.mix;
    const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 3500;
    tap.connect(d); d.connect(damp).connect(fb).connect(d); damp.connect(wet).connect(out);
  }
  const srcs: AudioScheduledSourceNode[] = [];
  const steps = def.sequence?.steps ?? [0];
  const interval = def.sequence?.interval ?? 0;
  const decay = def.sequence?.decay ?? 1;
  let lvl = 1;
  steps.forEach((st, i) => {
    if (st !== null) {
      const sp = pitch * Math.pow(2, st / 12);
      for (const L of def.layers) renderLayer(g, L, t + i * interval, sp, gain * lvl, node, srcs, r);
    }
    lvl *= decay;
  });
  let end = t + sfxDuration(def);
  if (def.echo && def.echo.mix > 0) end += def.echo.time * 4;
  return { node, sources: srcs, start: t, end };
}
