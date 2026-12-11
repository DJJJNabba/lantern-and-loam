/**
 * Built-in synth voices for the sequencer, sfx `note` layers and ambience events.
 * Each voice builds a handful of nodes, schedules them at `t`, and lets them stop themselves.
 * Budget: at most ~4 oscillators / buffer sources per note (pads: 3).
 */
import type { InstrumentPatch, InstrumentType } from '@/core/schema/audio';
import { noiseBuffer, pluckBuffer, type Graph } from './graph';

const MIN = 0.0001;

/** Peak-normalised AD(S)R on a gain param. Returns the time the envelope reaches silence. */
export function envelope(p: AudioParam, t: number, peak: number, a: number, d: number, s: number, h: number, r: number, lin = false): number {
  const pk = Math.max(MIN * 2, peak);
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(pk, t + Math.max(0.001, a));
  const sus = Math.max(MIN, pk * s);
  const td = t + Math.max(0.001, a) + Math.max(0.001, d);
  if (lin) p.linearRampToValueAtTime(s > 0 ? sus : 0, td); else p.exponentialRampToValueAtTime(sus, td);
  if (s <= 0) { p.setValueAtTime(0, td); return td; }
  const th = td + Math.max(0, h);
  p.setValueAtTime(sus, th);
  const end = th + Math.max(0.005, r);
  if (lin) p.linearRampToValueAtTime(0, end); else p.exponentialRampToValueAtTime(MIN, end);
  p.setValueAtTime(0, end);
  return end;
}

export interface VoiceHandle { end: number; sources: AudioScheduledSourceNode[] }

const DEFAULT_GAIN: Record<InstrumentType, number> = { pluck: 0.55, mallet: 0.5, flute: 0.38, pad: 0.22, bell: 0.32, bass: 0.55, perc: 0.5, wood: 0.45 };

export function patchOf(inst: InstrumentType | InstrumentPatch): InstrumentPatch {
  return typeof inst === 'string' ? { type: inst } : inst;
}

function osc(g: Graph, type: OscillatorType, freq: number, t: number, end: number, out: AudioNode, srcs: AudioScheduledSourceNode[], detune = 0): OscillatorNode {
  const o = g.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (detune) o.detune.setValueAtTime(detune, t);
  o.connect(out);
  o.start(t);
  o.stop(end + 0.02);
  srcs.push(o);
  return o;
}

function noiseSrc(g: Graph, t: number, end: number, out: AudioNode, srcs: AudioScheduledSourceNode[], color: 'white' | 'pink' | 'brown' = 'white', rate = 1): AudioBufferSourceNode {
  const b = g.ctx.createBufferSource();
  b.buffer = noiseBuffer(g, color);
  b.loop = true;
  b.playbackRate.value = rate;
  b.connect(out);
  b.start(t, Math.random() * 2);
  b.stop(end + 0.02);
  srcs.push(b);
  return b;
}

function vibrato(g: Graph, target: AudioParam, t: number, end: number, rate: number, depth: number, delay: number, srcs: AudioScheduledSourceNode[]): void {
  if (!depth) return;
  const lfo = g.ctx.createOscillator();
  lfo.frequency.value = rate;
  const amt = g.ctx.createGain();
  amt.gain.setValueAtTime(0, t);
  amt.gain.linearRampToValueAtTime(0, t + delay);
  amt.gain.linearRampToValueAtTime(depth, t + delay + 0.35);
  lfo.connect(amt).connect(target);
  lfo.start(t);
  lfo.stop(end + 0.02);
  srcs.push(lfo);
}

/**
 * Play one note. `note` is a frequency in Hz (or a drum name for perc). `dur` is the gate (sustaining voices).
 * Output goes to `out`. Returns when the voice falls silent.
 */
export function playNote(g: Graph, patchIn: InstrumentType | InstrumentPatch, note: number | string, t: number, dur: number, vel: number, out: AudioNode): VoiceHandle {
  const p = patchOf(patchIn);
  const srcs: AudioScheduledSourceNode[] = [];
  const level = (p.gain ?? DEFAULT_GAIN[p.type]) * Math.max(0, Math.min(1, vel));
  const bright = p.bright ?? 0.5;
  const ctx = g.ctx;
  if (p.type === 'perc') return perc(g, typeof note === 'string' ? note : 'tek', t, level, out, srcs);
  let f = typeof note === 'number' ? note : 440;
  if (p.octave) f *= Math.pow(2, p.octave);
  const amp = ctx.createGain();
  amp.gain.value = 0;
  amp.connect(out);
  let end = t;

  switch (p.type) {
    case 'pluck': {
      const decay = p.decay ?? 1.6;
      const { buffer, rate } = pluckBuffer(g, f, decay, bright);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = rate;
      // body: gentle lowpass + a touch of warmth
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800 + 5200 * bright;
      lp.Q.value = 0.5;
      src.connect(lp).connect(amp);
      end = t + Math.min(buffer.duration / rate, Math.max(dur + 0.25, decay));
      amp.gain.setValueAtTime(level, t);
      amp.gain.setValueAtTime(level, end - 0.08);
      amp.gain.linearRampToValueAtTime(0, end);
      src.start(t);
      src.stop(end + 0.02);
      srcs.push(src);
      break;
    }
    case 'mallet': {
      const decay = p.decay ?? 1.1;
      end = t + decay;
      const body = ctx.createGain();
      body.connect(amp);
      envelope(body.gain, t, 1, 0.003, decay, 0, 0, 0);
      osc(g, 'sine', f, t, end, body, srcs);
      const o2g = ctx.createGain();
      o2g.gain.value = 0.18;
      o2g.connect(body);
      osc(g, 'triangle', f * 2, t, end, o2g, srcs);
      // short bright tine "tink"
      const tink = ctx.createGain();
      tink.connect(amp);
      envelope(tink.gain, t, 0.35 * (0.4 + bright), 0.001, 0.06, 0, 0, 0);
      osc(g, 'sine', f * 5.4, t, t + 0.08, tink, srcs);
      amp.gain.setValueAtTime(level, t);
      break;
    }
    case 'bell': {
      const decay = p.decay ?? 2.6;
      end = t + decay;
      const car = ctx.createGain();
      car.connect(amp);
      envelope(car.gain, t, 1, 0.002, decay, 0, 0, 0);
      const c = osc(g, 'sine', f, t, end, car, srcs);
      const modAmt = ctx.createGain();
      const idx = f * (1.2 + 2.5 * bright);
      modAmt.gain.setValueAtTime(idx, t);
      modAmt.gain.exponentialRampToValueAtTime(Math.max(1, idx * 0.05), t + decay * 0.6);
      osc(g, 'sine', f * 3.5, t, end, modAmt, srcs);
      modAmt.connect(c.frequency);
      // a quiet octave partial for shimmer
      const sh = ctx.createGain();
      sh.connect(amp);
      envelope(sh.gain, t, 0.22, 0.002, decay * 0.5, 0, 0, 0);
      osc(g, 'sine', f * 2.01, t, end, sh, srcs);
      amp.gain.setValueAtTime(level, t);
      break;
    }
    case 'wood': {
      const decay = p.decay ?? 0.12;
      end = t + decay + 0.02;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f * 1.5;
      bp.Q.value = 3;
      bp.connect(amp);
      const o = osc(g, 'sine', f, t, end, amp, srcs);
      o.frequency.setValueAtTime(f * 1.06, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.02);
      const nz = ctx.createGain();
      nz.connect(bp);
      envelope(nz.gain, t, 0.6, 0.001, 0.02, 0, 0, 0);
      noiseSrc(g, t, t + 0.04, nz, srcs, 'white');
      envelope(amp.gain, t, level, 0.001, decay, 0, 0, 0);
      break;
    }
    case 'flute': {
      const a = p.attack ?? 0.07, r = p.release ?? 0.18;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = f * (3 + 4 * bright);
      lp.connect(amp);
      const mix = ctx.createGain(); mix.gain.value = 0.5; mix.connect(lp);
      const o = osc(g, 'triangle', f, t, t + dur + r + 0.1, mix, srcs);
      const sine = osc(g, 'sine', f, t, t + dur + r + 0.1, mix, srcs);
      // scoop up into the note
      o.detune.setValueAtTime(-30, t);
      o.detune.linearRampToValueAtTime(0, t + a * 1.5);
      sine.detune.setValueAtTime(-30, t);
      sine.detune.linearRampToValueAtTime(0, t + a * 1.5);
      const vib = p.vibrato ?? { rate: 5.2, depth: 10, delay: 0.25 };
      vibrato(g, o.detune, t, t + dur + r, vib.rate, vib.depth, vib.delay ?? 0.25, srcs);
      vibrato(g, sine.detune, t, t + dur + r, vib.rate, vib.depth, vib.delay ?? 0.25, srcs);
      // breath: band-passed noise around the note, strongest at the attack
      const breath = p.breath ?? 0.3;
      if (breath > 0) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = Math.min(9000, f * 2);
        bp.Q.value = 1.2;
        const bg = ctx.createGain();
        bp.connect(bg).connect(amp);
        bg.gain.setValueAtTime(0, t);
        bg.gain.linearRampToValueAtTime(breath * 0.9, t + a * 0.6);
        bg.gain.exponentialRampToValueAtTime(Math.max(MIN, breath * 0.25), t + a + 0.12);
        bg.gain.setValueAtTime(Math.max(MIN, breath * 0.25), t + dur);
        bg.gain.exponentialRampToValueAtTime(MIN, t + dur + r);
        noiseSrc(g, t, t + dur + r + 0.05, bp, srcs, 'pink');
      }
      end = envelope(amp.gain, t, level, a, 0.15, 0.82, Math.max(0, dur - a - 0.15), r);
      break;
    }
    case 'pad': {
      const a = p.attack ?? 0.7, r = p.release ?? 1.4;
      const det = p.detune ?? 4;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 0.4;
      const cut = Math.min(6000, f * (2 + 4 * bright) + 300);
      lp.frequency.setValueAtTime(cut * 0.5, t);
      lp.frequency.linearRampToValueAtTime(cut, t + a + 0.2);
      lp.connect(amp);
      const sendEnd = t + dur + r + 0.1;
      // saw (detuned down) + triangle (detuned up) + a quiet pure fundamental, summed to ~unity
      const sg = ctx.createGain(); sg.gain.value = 0.3; sg.connect(lp);
      const tg = ctx.createGain(); tg.gain.value = 0.5; tg.connect(lp);
      osc(g, 'sawtooth', f, t, sendEnd, sg, srcs, -det);
      osc(g, 'triangle', f, t, sendEnd, tg, srcs, det);
      osc(g, 'sine', f, t, sendEnd, sg, srcs);
      end = envelope(amp.gain, t, level, a, 0.4, 0.8, Math.max(0, dur - a - 0.4), r, true);
      break;
    }
    case 'bass': {
      const a = p.attack ?? 0.012, r = p.release ?? 0.15;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(f * (4 + 6 * bright), t);
      lp.frequency.exponentialRampToValueAtTime(f * 2.5, t + 0.25);
      lp.connect(amp);
      const end0 = t + dur + r + 0.05;
      const sg = ctx.createGain(); sg.gain.value = 0.7; sg.connect(amp);
      osc(g, 'sine', f, t, end0, sg, srcs);
      const tg = ctx.createGain(); tg.gain.value = 0.35; tg.connect(lp);
      osc(g, 'triangle', f, t, end0, tg, srcs);
      end = envelope(amp.gain, t, level, a, 0.3, 0.65, Math.max(0, dur - a - 0.3), r);
      break;
    }
  }
  return { end, sources: srcs };
}

/** Light hand percussion by name (see PercName in the schema). */
function perc(g: Graph, name: string, t: number, level: number, out: AudioNode, srcs: AudioScheduledSourceNode[]): VoiceHandle {
  const ctx = g.ctx;
  const amp = ctx.createGain();
  amp.connect(out);
  const tone = (f0: number, f1: number, d: number, peak: number, type: OscillatorType = 'sine') => {
    const gg = ctx.createGain(); gg.connect(amp);
    envelope(gg.gain, t, peak, 0.002, d, 0, 0, 0);
    const o = osc(g, type, f0, t, t + d + 0.02, gg, srcs);
    o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.7);
  };
  const hiss = (type: BiquadFilterType, f: number, q: number, a: number, d: number, peak: number) => {
    const bp = ctx.createBiquadFilter(); bp.type = type; bp.frequency.value = f; bp.Q.value = q;
    const gg = ctx.createGain(); bp.connect(gg).connect(amp);
    envelope(gg.gain, t, peak, a, d, 0, 0, 0);
    noiseSrc(g, t, t + a + d + 0.02, bp, srcs, 'white');
  };
  let d = 0.3;
  switch (name) {
    case 'dum': tone(150, 62, 0.32, 1); hiss('lowpass', 900, 0.7, 0.002, 0.04, 0.25); d = 0.34; break;
    case 'tek': tone(420, 330, 0.07, 0.45); hiss('bandpass', 2400, 1.4, 0.001, 0.06, 0.55); d = 0.09; break;
    case 'sh': hiss('highpass', 6500, 0.7, 0.018, 0.05, 0.4); d = 0.09; break;
    case 'tam': hiss('bandpass', 8200, 2, 0.004, 0.16, 0.35); tone(5200, 5150, 0.12, 0.05, 'square'); d = 0.2; break;
    case 'clk': tone(1750, 1680, 0.05, 0.6); hiss('bandpass', 2600, 4, 0.001, 0.015, 0.25); d = 0.06; break;
    case 'tok': tone(820, 780, 0.08, 0.7); hiss('bandpass', 1300, 4, 0.001, 0.015, 0.25); d = 0.09; break;
    case 'rim': tone(1900, 1700, 0.025, 0.4, 'triangle'); hiss('bandpass', 4000, 2, 0.001, 0.02, 0.4); d = 0.04; break;
    default: hiss('bandpass', 2000, 1, 0.001, 0.05, 0.4); d = 0.06;
  }
  amp.gain.value = level;
  return { end: t + d + 0.03, sources: srcs };
}
