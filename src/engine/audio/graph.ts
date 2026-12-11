/**
 * The mixer graph shared by the live engine and offline renders:
 *
 *   music bus -> duck -> \
 *   sfx bus ------------> master -> limiter -> destination
 *   ambience bus -------> /
 *   reverb send -> convolver (generated impulse) -> return -> master
 */
import type { NoiseColor } from '@/core/schema/audio';
import { karplus, noiseSamples, reverbImpulse, shaperCurve, softLimitCurve } from './dsp';

export type Bus = 'master' | 'music' | 'sfx' | 'ambience';

export interface Graph {
  ctx: BaseAudioContext;
  master: GainNode;
  music: GainNode;
  /** Music ducking stage (after the music volume). */
  duck: GainNode;
  sfx: GainNode;
  ambience: GainNode;
  /** Reverb input; connect sends here. */
  reverb: GainNode;
  /** Soft limiter stage (null when built without one). */
  limiter: WaveShaperNode | null;
  /** Lighter processing on phones (shorter reverb, fewer voices). */
  lite: boolean;
  cache: GraphCache;
}

export interface GraphCache {
  noise: Map<NoiseColor, AudioBuffer>;
  pluck: Map<string, AudioBuffer>;
  shaper: Map<number, Float32Array<ArrayBuffer>>;
}

export interface GraphOpts { limiter?: boolean; lite?: boolean; reverbSeconds?: number }

export function buildGraph(ctx: BaseAudioContext, opts: GraphOpts = {}): Graph {
  const lite = !!opts.lite;
  const master = ctx.createGain();
  let limiter: WaveShaperNode | null = null;
  if (opts.limiter !== false) {
    // Zero-latency soft limiter: unity below -3.7 dBFS, smooth shoulder to 0 dBFS, handles up to +6 dB of overs.
    // (DynamicsCompressorNode was tried first; Chrome's version smears and over-attenuates short transients.)
    const pre = ctx.createGain();
    pre.gain.value = 0.5;
    limiter = ctx.createWaveShaper();
    limiter.curve = softLimitCurve();
    limiter.oversample = lite ? 'none' : '2x';
    master.connect(pre).connect(limiter).connect(ctx.destination);
  } else {
    master.connect(ctx.destination);
  }
  const music = ctx.createGain();
  const duck = ctx.createGain();
  music.connect(duck).connect(master);
  const sfx = ctx.createGain();
  sfx.connect(master);
  const ambience = ctx.createGain();
  ambience.connect(master);

  const reverb = ctx.createGain();
  const conv = ctx.createConvolver();
  const secs = opts.reverbSeconds ?? (lite ? 1.6 : 2.4);
  const [l, r] = reverbImpulse(ctx.sampleRate, secs);
  const ir = ctx.createBuffer(2, l.length, ctx.sampleRate);
  ir.copyToChannel(l, 0);
  ir.copyToChannel(r, 1);
  conv.buffer = ir;
  const ret = ctx.createGain();
  ret.gain.value = 0.5;
  // a gentle high cut before the convolver keeps the tail soft and warm
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 5200;
  reverb.connect(tone).connect(conv).connect(ret).connect(master);

  return { ctx, master, music, duck, sfx, ambience, reverb, limiter, lite, cache: { noise: new Map(), pluck: new Map(), shaper: new Map() } };
}

export function noiseBuffer(g: Graph, color: NoiseColor): AudioBuffer {
  let b = g.cache.noise.get(color);
  if (!b) {
    const s = noiseSamples(color, Math.floor(g.ctx.sampleRate * 2.5), color === 'white' ? 11 : color === 'pink' ? 23 : 37);
    b = g.ctx.createBuffer(1, s.length, g.ctx.sampleRate);
    b.copyToChannel(s, 0);
    g.cache.noise.set(color, b);
  }
  return b;
}

/** Cached Karplus-Strong buffer, quantised to the nearest quarter-tone so the cache stays small. */
export function pluckBuffer(g: Graph, freq: number, decay: number, bright: number): { buffer: AudioBuffer; rate: number } {
  const q = Math.round(Math.log2(freq / 440) * 24);
  const base = 440 * Math.pow(2, q / 24);
  const key = `${q}:${decay.toFixed(2)}:${bright.toFixed(2)}`;
  let b = g.cache.pluck.get(key);
  if (!b) {
    if (g.cache.pluck.size > 160) g.cache.pluck.clear();
    const secs = Math.min(4, decay * 1.1 + 0.05);
    const s = karplus(g.ctx.sampleRate, base, secs, decay, bright, q + 100);
    b = g.ctx.createBuffer(1, s.length, g.ctx.sampleRate);
    b.copyToChannel(s, 0);
    g.cache.pluck.set(key, b);
  }
  return { buffer: b, rate: freq / base };
}

export function shaper(g: Graph, drive: number): Float32Array<ArrayBuffer> {
  const k = Math.round(drive * 20);
  let c = g.cache.shaper.get(k);
  if (!c) { c = shaperCurve(k / 20); g.cache.shaper.set(k, c); }
  return c;
}

/** Linear 0..1 slider value -> perceptual gain. */
export const sliderToGain = (v: number): number => {
  const c = Math.max(0, Math.min(1, v));
  return c * c;
};
