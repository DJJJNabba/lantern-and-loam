/**
 * Pure sample-generation helpers (Float32Array in, Float32Array out). No WebAudio, unit-testable in Node.
 */
import type { NoiseColor } from '@/core/schema/audio';

/** Small seeded PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Loopable noise of the given colour, normalised to peak ~0.9. */
export function noiseSamples(color: NoiseColor, length: number, seed = 1): Float32Array<ArrayBuffer> {
  const out = new Float32Array(length);
  const rnd = mulberry32(seed);
  if (color === 'white') {
    for (let i = 0; i < length; i++) out[i] = rnd() * 2 - 1;
  } else if (color === 'pink') {
    // Paul Kellet's economy pink filter
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const w = rnd() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      out[i] = b0 + b1 + b2 + w * 0.1848;
    }
  } else {
    let last = 0;
    for (let i = 0; i < length; i++) {
      const w = rnd() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      out[i] = last;
    }
  }
  // remove DC, crossfade the loop seam, normalise
  let mean = 0;
  for (let i = 0; i < length; i++) mean += out[i];
  mean /= length || 1;
  for (let i = 0; i < length; i++) out[i] -= mean;
  const fade = Math.min(2048, length >> 3);
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    out[i] = out[i] * t + out[length - fade + i] * (1 - t);
  }
  const trimmed = out.subarray(0, length - fade);
  normalise(trimmed, 0.9);
  return trimmed.slice();
}

export function normalise(buf: Float32Array, target: number): void {
  let peak = 0;
  for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
  if (peak > 0) { const k = target / peak; for (let i = 0; i < buf.length; i++) buf[i] *= k; }
}

/**
 * Karplus-Strong plucked string. `decay` = seconds to fall ~60 dB, `bright` 0..1 (excitation + loop filter).
 * Uses a fractional delay (linear interpolation) so pitch is accurate at high notes.
 */
export function karplus(sampleRate: number, freq: number, seconds: number, decay: number, bright: number, seed = 7): Float32Array<ArrayBuffer> {
  const n = Math.max(1, Math.floor(sampleRate * seconds));
  const out = new Float32Array(n);
  // loop: 2-tap average (classic KS) + an optional one-pole lowpass for darker tones; compensate their delay
  const c = 0.55 + 0.45 * bright;
  const period = Math.max(2, sampleRate / Math.max(20, freq) - 0.5 - (1 - c) / c);
  const len = Math.floor(period) + 2;
  const line = new Float32Array(len);
  const rnd = mulberry32(seed);
  // excitation: lowpassed noise burst (softer pluck when darker)
  const exLp = 0.15 + 0.8 * bright;
  let s = 0;
  for (let i = 0; i < len; i++) { s += exLp * ((rnd() * 2 - 1) - s); line[i] = s; }
  // remove the burst's DC: the KS loop is a lowpass and would otherwise carry the offset for the whole note
  let mean = 0;
  for (let i = 0; i < len; i++) mean += line[i] / len;
  for (let i = 0; i < len; i++) line[i] -= mean;
  // per-pass loop gain to reach -60 dB after `decay` seconds
  const g = Math.pow(0.001, 1 / Math.max(1, decay * freq));
  const ip = Math.floor(period);
  const frac = period - ip;
  let w = 0, prev = 0, z = 0;
  for (let i = 0; i < n; i++) {
    const r0 = (w - ip + len) % len;
    const r1 = (r0 - 1 + len) % len;
    const y = line[r0] * (1 - frac) + line[r1] * frac;
    z += c * (g * 0.5 * (y + prev) - z);
    prev = y;
    line[w] = z;
    out[i] = y;
    w = (w + 1) % len;
  }
  // tiny fade-out to avoid a click at the buffer end
  const f = Math.min(n, Math.floor(sampleRate * 0.02));
  for (let i = 0; i < f; i++) out[n - 1 - i] *= i / f;
  normalise(out, 0.8);
  return out;
}

/** Stereo reverb impulse: decaying noise that darkens over time, short pre-delay, early reflections. */
export function reverbImpulse(sampleRate: number, seconds: number, seed = 3): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const n = Math.floor(sampleRate * seconds);
  const pre = Math.floor(sampleRate * 0.012);
  const chans: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] = [new Float32Array(n), new Float32Array(n)];
  for (let c = 0; c < 2; c++) {
    const rnd = mulberry32(seed + c * 101);
    const d = chans[c];
    let lp = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / (n - pre);
      const env = Math.pow(1 - t, 2.2) * Math.exp(-3.2 * t);
      const coeff = 0.85 - 0.7 * t; // darker as it decays
      lp += coeff * ((rnd() * 2 - 1) - lp);
      d[i] = lp * env;
    }
    // a few early reflections
    for (let k = 0; k < 6; k++) {
      const at = pre + Math.floor(sampleRate * (0.008 + rnd() * 0.05));
      if (at < n) d[at] += (rnd() < 0.5 ? -1 : 1) * (0.5 - k * 0.06);
    }
    normalise(d, 0.6);
  }
  return chans;
}

/**
 * Master soft limiter transfer curve for a WaveShaperNode fed at HALF gain: the curve's [-1, 1] domain maps actual
 * input [-2, 2] (+6 dBFS headroom). Linear (exactly unity) below `knee`, then a tanh shoulder approaching 1.0.
 */
export function softLimitCurve(knee = 0.65, size = 4096): Float32Array<ArrayBuffer> {
  const out = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = ((i / (size - 1)) * 2 - 1) * 2;
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + (1 - knee) * Math.tanh((a - knee) / (1 - knee));
    out[i] = Math.sign(x) * y;
  }
  return out;
}

/** tanh soft-clip curve for a WaveShaperNode. drive 0..1. */
export function shaperCurve(drive: number, size = 1024): Float32Array<ArrayBuffer> {
  const k = 1 + drive * 12;
  const out = new Float32Array(size);
  const norm = Math.tanh(k);
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    out[i] = Math.tanh(k * x) / norm;
  }
  return out;
}
