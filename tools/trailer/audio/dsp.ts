/**
 * Node-side DSP for the trailer mix: EBU R128 / BS.1770 loudness, 4x-oversampled true peak, a look-ahead true-peak
 * limiter, envelope followers, onset detection, 24-bit WAV I/O, and spectrogram / waveform PNGs. Pure and
 * deterministic (no dependencies).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { writePng } from '../../png.ts';

export type Stereo = [Float32Array, Float32Array];
export const dbOf = (x: number): number => (x > 0 ? 20 * Math.log10(x) : -Infinity);
export const gainOf = (db: number): number => Math.pow(10, db / 20);
export const r1 = (x: number): number => (Number.isFinite(x) ? Math.round(x * 10) / 10 : -Infinity);

// ============================================================================================= loudness (BS.1770-4)

function biquad(x: Float32Array, b: number[], a: number[]): Float64Array {
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let n = 0; n < x.length; n++) {
    const v = x[n];
    const o = b[0] * v + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = o; y[n] = o;
  }
  return y;
}
/** K-weighting (48 kHz coefficients from BS.1770). */
function kWeight(x: Float32Array): Float64Array {
  const s1 = biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]);
  const f = new Float32Array(s1);
  return biquad(f, [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]);
}

/** Mean-square power of K-weighted audio in blocks of `win` seconds every `hop` seconds (summed over channels). */
function blockPowers(ch: Stereo, sr: number, win: number, hop: number): Float64Array {
  const kw = ch.map((c) => kWeight(c));
  const W = Math.round(win * sr), H = Math.round(hop * sr);
  const n = Math.max(0, Math.floor((ch[0].length - W) / H) + 1);
  const out = new Float64Array(n);
  // running sums of squares
  const cum = kw.map((k) => { const c = new Float64Array(k.length + 1); for (let i = 0; i < k.length; i++) c[i + 1] = c[i] + k[i] * k[i]; return c; });
  for (let b = 0; b < n; b++) { let z = 0; for (const c of cum) z += (c[b * H + W] - c[b * H]) / W; out[b] = z; }
  return out;
}
const lufsOf = (z: number): number => -0.691 + 10 * Math.log10(Math.max(1e-20, z));

export interface Loudness { integrated: number; lra: number; shortMax: number; momentaryMax: number }
export function loudness(ch: Stereo, sr: number): Loudness {
  const m = blockPowers(ch, sr, 0.4, 0.1);
  const abs = [...m].filter((z) => lufsOf(z) > -70);
  const ungated = abs.reduce((s, z) => s + z, 0) / Math.max(1, abs.length);
  const rel = lufsOf(ungated) - 10;
  const g = abs.filter((z) => lufsOf(z) > rel);
  const integrated = lufsOf(g.reduce((s, z) => s + z, 0) / Math.max(1, g.length));
  const st = blockPowers(ch, sr, 3, 0.1);
  const stA = [...st].filter((z) => lufsOf(z) > -70);
  const stRel = lufsOf(stA.reduce((s, z) => s + z, 0) / Math.max(1, stA.length)) - 20;
  const stL = stA.filter((z) => lufsOf(z) > stRel).map(lufsOf).sort((a, b) => a - b);
  const pct = (p: number) => stL[Math.min(stL.length - 1, Math.max(0, Math.round((p / 100) * (stL.length - 1))))] ?? -Infinity;
  return { integrated, lra: pct(95) - pct(10), shortMax: Math.max(...[...st].map(lufsOf)), momentaryMax: Math.max(...[...m].map(lufsOf)) };
}

// ============================================================================================= true peak

/** 4x polyphase interpolator (windowed sinc, 12 taps per phase). Returns per-sample max |x| over n..n+3/4. */
const TAPS = 12;
const PHASES = (() => {
  const ph: number[][] = [];
  for (let p = 1; p < 4; p++) {
    const frac = p / 4, h: number[] = [];
    let sum = 0;
    for (let k = -TAPS / 2 + 1; k <= TAPS / 2; k++) {
      const t = k - frac; // sample (n+k) contributes to position n+frac
      const sinc = Math.abs(t) < 1e-9 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t);
      const w = 0.42 + 0.5 * Math.cos((Math.PI * t) / (TAPS / 2 + 1)) + 0.08 * Math.cos((2 * Math.PI * t) / (TAPS / 2 + 1));
      h.push(sinc * w); sum += sinc * w;
    }
    ph.push(h.map((v) => v / sum));
  }
  return ph;
})();
export function peakEnvelope(x: Float32Array): Float32Array {
  const n = x.length, out = new Float32Array(n);
  const k0 = -TAPS / 2 + 1;
  for (let i = 0; i < n; i++) {
    let m = Math.abs(x[i]);
    if (i + k0 >= 0 && i + TAPS / 2 < n) {
      for (const h of PHASES) {
        let s = 0;
        for (let k = 0; k < TAPS; k++) s += h[k] * x[i + k0 + k];
        const a = Math.abs(s); if (a > m) m = a;
      }
    }
    out[i] = m;
  }
  return out;
}
export function truePeakDb(ch: Stereo): number {
  let m = 0;
  for (const c of ch) { const e = peakEnvelope(c); for (let i = 0; i < e.length; i++) if (e[i] > m) m = e[i]; }
  return dbOf(m);
}

// ============================================================================================= limiter

/**
 * Look-ahead, linked-stereo, true-peak limiter: gain never lets the (oversampled) peak exceed `ceilingDb`; it ramps
 * down over `look` seconds before an over and recovers with `release` seconds. Returns the gain-reduction curve.
 */
export function limit(ch: Stereo, sr: number, ceilingDb: number, look = 0.005, release = 0.15): { out: Stereo; minGainDb: number; limitedMs: number } {
  const n = ch[0].length, ceil = gainOf(ceilingDb), L = Math.max(1, Math.round(look * sr));
  const e0 = peakEnvelope(ch[0]), e1 = peakEnvelope(ch[1]);
  const req = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = Math.max(e0[i], e1[i]); req[i] = p > ceil ? ceil / p : 1; }
  // sliding minimum over [i, i+L-1] (monotonic deque)
  const m = new Float32Array(n), dq = new Int32Array(n + L);
  let h = 0, t = 0;
  for (let i = 0, j = 0; i < n; i++) {
    while (j < n && j <= i + L - 1) { while (t > h && req[dq[t - 1]] >= req[j]) t--; dq[t++] = j; j++; }
    while (dq[h] < i) h++;
    m[i] = req[dq[h]];
  }
  // release: recover towards 1 no faster than the time constant, never above the required gain
  const rc = 1 - Math.exp(-1 / (release * sr));
  let r = 1;
  for (let i = 0; i < n; i++) { r = Math.min(m[i], r + (1 - r) * rc); m[i] = r; }
  // box smoothing over L (stays <= required gain: see README)
  const g = new Float32Array(n);
  let acc = 0;
  for (let i = 0; i < n; i++) { acc += m[i]; if (i >= L) acc -= m[i - L]; g[i] = i >= L - 1 ? acc / L : Math.min(...Array.from(m.subarray(0, i + 1))); }
  let minG = 1, limited = 0;
  const out: Stereo = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) { out[0][i] = ch[0][i] * g[i]; out[1][i] = ch[1][i] * g[i]; if (g[i] < minG) minG = g[i]; if (g[i] < 0.999) limited++; }
  return { out, minGainDb: dbOf(minG), limitedMs: (limited / sr) * 1000 };
}

// ============================================================================================= envelopes

/** RMS in dBFS over a centred window, evaluated every `hop` seconds (both channels). */
export function rmsCurve(ch: Stereo, sr: number, win: number, hop: number): Float64Array {
  const n = ch[0].length, H = Math.round(hop * sr), W = Math.round(win * sr);
  const cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + (ch[0][i] * ch[0][i] + ch[1][i] * ch[1][i]) / 2;
  const out = new Float64Array(Math.ceil(n / H));
  for (let k = 0; k < out.length; k++) {
    const c = k * H, a = Math.max(0, c - (W >> 1)), b = Math.min(n, c + (W >> 1));
    out[k] = 10 * Math.log10(Math.max(1e-20, (cum[b] - cum[a]) / Math.max(1, b - a)));
  }
  return out;
}
export function rmsDb(ch: Stereo, a: number, b: number): number {
  let s = 0;
  a = Math.max(0, a); b = Math.min(ch[0].length, b);
  for (let i = a; i < b; i++) s += (ch[0][i] * ch[0][i] + ch[1][i] * ch[1][i]) / 2;
  return 10 * Math.log10(Math.max(1e-20, s / Math.max(1, b - a)));
}
export function peakDb(ch: Stereo, a = 0, b = ch[0].length): number {
  let m = 0;
  for (const c of ch) for (let i = a; i < b; i++) { const v = Math.abs(c[i]); if (v > m) m = v; }
  return dbOf(m);
}

/** One-pole smoothing of a control curve (dB per hop), separate attack/release in hops. */
export function smoothCurve(x: Float64Array, attackHops: number, releaseHops: number, downIsAttack = true): Float64Array {
  const y = new Float64Array(x.length);
  let v = x[0] ?? 0;
  const ka = 1 - Math.exp(-1 / Math.max(0.5, attackHops)), kr = 1 - Math.exp(-1 / Math.max(0.5, releaseHops));
  for (let i = 0; i < x.length; i++) { const goingDown = x[i] < v; v += (x[i] - v) * ((goingDown === downIsAttack) ? ka : kr); y[i] = v; }
  return y;
}

/** Apply a dB control curve (one value per `hop` seconds, linearly interpolated) to a stereo signal in place. */
export function applyDbCurve(ch: Stereo, sr: number, curve: Float64Array, hop: number): void {
  const H = hop * sr;
  for (let i = 0; i < ch[0].length; i++) {
    const p = i / H, k = Math.floor(p), f = p - k;
    const db = (curve[Math.min(curve.length - 1, k)] ?? 0) * (1 - f) + (curve[Math.min(curve.length - 1, k + 1)] ?? 0) * f;
    const g = gainOf(db);
    ch[0][i] *= g; ch[1][i] *= g;
  }
}

// ============================================================================================= onsets

/**
 * Onset detection (struck / plucked / percussive attacks), two stages:
 *  1. spectral flux: 1024-point STFT every 2.67 ms, log-compressed magnitudes; flux = summed positive change against
 *     the max of the previous two frames (one bin of frequency tolerance, so vibrato and sustained tones add little).
 *     Peaks above a moving median (+ a floor) are candidate onsets.
 *  2. timing: around each candidate, the 1 ms frame of the 500 Hz high-passed signal with the steepest energy rise,
 *     refined to the first sample reaching 30 % of that attack's peak.
 */
export function onsets(ch: Stereo, sr: number, sensitivity = 0.2): number[] {
  const n = ch[0].length;
  const mono = new Float32Array(n);
  for (let i = 0; i < n; i++) mono[i] = 0.5 * (ch[0][i] + ch[1][i]);
  const N = 1024, HOP = 128, B = N / 2;
  const win = new Float64Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  const frames = Math.floor((n - N) / HOP);
  const flux = new Float64Array(frames);
  const re = new Float64Array(N), im = new Float64Array(N);
  let p1 = new Float64Array(B), p2 = new Float64Array(B), cur = new Float64Array(B);
  const k0 = Math.round((150 * N) / sr), k1 = Math.min(B - 1, Math.round((12000 * N) / sr));
  for (let f = 0; f < frames; f++) {
    const s0 = f * HOP;
    for (let i = 0; i < N; i++) { re[i] = mono[s0 + i] * win[i]; im[i] = 0; }
    fftInPlace(re, im);
    for (let k = 0; k < B; k++) cur[k] = Math.log1p(1000 * Math.hypot(re[k], im[k]) / N);
    let fl = 0;
    for (let k = k0; k <= k1; k++) {
      const ref = Math.max(p1[k - 1], p1[k], p1[k + 1], p2[k - 1], p2[k], p2[k + 1]);
      const d = cur[k] - ref;
      if (d > 0) fl += d;
    }
    flux[f] = fl;
    const t = p2; p2 = p1; p1 = cur; cur = t;
  }
  const sorted = Array.from(flux).sort((a, b) => a - b);
  const floor = (sorted[Math.floor(sorted.length * 0.6)] ?? 0) * 0.5 / sensitivity;
  // high-passed energy in 1 ms frames for timing
  const w0 = (2 * Math.PI * 500) / sr, al = Math.sin(w0) / (2 * 0.7071), cs = Math.cos(w0), a0 = 1 + al;
  const hp = biquad(mono, [(1 + cs) / 2 / a0, -(1 + cs) / a0, (1 + cs) / 2 / a0], [1, (-2 * cs) / a0, (1 - al) / a0]);
  const ms = Math.round(sr / 1000);
  const eMs = new Float64Array(Math.floor(n / ms));
  for (let k = 0; k < eMs.length; k++) { let s = 0; for (let i = 0; i < ms; i++) s += hp[k * ms + i] ** 2; eMs[k] = 10 * Math.log10(s / ms + 1e-14); }
  const out: number[] = [];
  const M = 60; // moving-median half window (frames, ~160 ms)
  let last = -1e9;
  for (let f = 3; f < frames - 3; f++) {
    const v = flux[f];
    if (v <= floor) continue;
    let isMax = true;
    for (let j = f - 4; j <= f + 4; j++) if (j !== f && flux[j] > v) { isMax = false; break; }
    if (!isMax) continue;
    const nb: number[] = [];
    for (let j = Math.max(0, f - M); j < Math.min(frames, f + M); j += 3) nb.push(flux[j]);
    nb.sort((a, b) => a - b);
    if (v < nb[nb.length >> 1] * 1.6 + floor) continue;
    // timing: steepest 1 ms rise of high-passed energy within the analysis window
    const c0 = Math.floor((f * HOP) / ms) - 2, c1 = Math.floor((f * HOP + N) / ms);
    let best = -1e9, bk = c0;
    for (let k = Math.max(4, c0); k < Math.min(eMs.length, c1); k++) {
      const rise = eMs[k] - Math.max(eMs[k - 2], eMs[k - 3], eMs[k - 4]);
      if (rise > best) { best = rise; bk = k; }
    }
    let pk = 0;
    for (let i = (bk - 1) * ms; i < (bk + 4) * ms; i++) pk = Math.max(pk, Math.abs(hp[i] ?? 0));
    let at = bk * ms;
    for (let i = Math.max(0, (bk - 2) * ms); i < (bk + 4) * ms; i++) if (Math.abs(hp[i]) >= 0.3 * pk) { at = i; break; }
    const t = at / sr;
    if (t - last < 0.035) continue;
    out.push(t);
    last = t;
  }
  return out;
}

// ============================================================================================= WAV I/O

export function writeWav24(path: string, ch: Stereo, sr: number): number {
  const n = ch[0].length, data = n * 2 * 3;
  const b = Buffer.alloc(44 + data);
  b.write('RIFF', 0); b.writeUInt32LE(36 + data, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 6, 28); b.writeUInt16LE(6, 32); b.writeUInt16LE(24, 34); b.write('data', 36); b.writeUInt32LE(data, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) {
    const v = Math.max(-8388608, Math.min(8388607, Math.round(ch[c][i] * 8388607)));
    b.writeIntLE(v, o, 3); o += 3;
  }
  writeFileSync(path, b);
  return n;
}
export function readWav24(path: string): { sr: number; samples: number; ch: Stereo } {
  const b = readFileSync(path);
  const sr = b.readUInt32LE(24), bits = b.readUInt16LE(34);
  let p = 12;
  while (p < b.length && b.toString('ascii', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4);
  const size = b.readUInt32LE(p + 4), n = size / 6;
  if (bits !== 24) throw new Error(`${path}: ${bits}-bit`);
  const ch: Stereo = [new Float32Array(n), new Float32Array(n)];
  let o = p + 8;
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { ch[c][i] = b.readIntLE(o, 3) / 8388607; o += 3; }
  return { sr, samples: n, ch };
}

// ============================================================================================= pictures

const FONT: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '.': '000000000000010', '-': '000000111000000', ':': '000010000010000', ' ': '000000000000000',
  '/': '001001010100100', '#': '101111101111101',
};
export type RGB = [number, number, number];
export class Canvas {
  readonly px: Uint8Array;
  constructor(readonly w: number, readonly h: number, bg: RGB) {
    this.px = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) { this.px[i * 4] = bg[0]; this.px[i * 4 + 1] = bg[1]; this.px[i * 4 + 2] = bg[2]; this.px[i * 4 + 3] = 255; }
  }
  set(x: number, y: number, c: RGB, a = 1): void {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 4;
    for (let k = 0; k < 3; k++) this.px[o + k] = Math.round(this.px[o + k] * (1 - a) + c[k] * a);
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, a = 1): void { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); }
  text(x: number, y: number, s: string, c: RGB, scale = 1): void {
    for (const ch of s.toUpperCase()) {
      const g = FONT[ch] ?? FONT[' '];
      for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g[r * 3 + q] === '1') this.rect(x + q * scale, y + r * scale, scale, scale, c);
      x += 4 * scale;
    }
  }
  save(path: string): void { writePng(path, this.w, this.h, this.px); }
}

function fftInPlace(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k], ai = im[i + k], br = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, bi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ar + br; im[i + k] = ai + bi; re[i + k + len / 2] = ar - br; im[i + k + len / 2] = ai - bi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

const ramp = (v: number): RGB => {
  // dark blue -> purple -> orange -> pale yellow
  const stops: [number, RGB][] = [[0, [8, 8, 20]], [0.3, [70, 20, 110]], [0.6, [210, 70, 60]], [0.85, [250, 180, 60]], [1, [255, 250, 200]]];
  v = Math.max(0, Math.min(1, v));
  for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) {
    const [a, ca] = stops[i - 1], [b, cb] = stops[i], f = (v - a) / (b - a);
    return [ca[0] + (cb[0] - ca[0]) * f, ca[1] + (cb[1] - ca[1]) * f, ca[2] + (cb[2] - ca[2]) * f] as RGB;
  }
  return stops[stops.length - 1][1];
};

/**
 * Log-frequency spectrogram (30 Hz - 20 kHz) of [t0, t1) seconds, with an RMS waveform strip on top, bar lines
 * (`barSec` grid, labelled from `firstBar`) and frequency guides. dB scale -110..-10 dBFS per bin.
 */
export function spectrogram(path: string, ch: Stereo, sr: number, t0: number, t1: number, o: { width: number; height: number; barSec: number; title: string; marks?: { t: number; label: string; bright?: boolean }[] }): void {
  const top = 70, W = o.width, Hs = o.height, H = Hs + top + 18;
  const c = new Canvas(W, H, [14, 13, 18]);
  const N = 4096, re = new Float64Array(N), im = new Float64Array(N), win = new Float64Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  const lo = Math.log2(30), hi = Math.log2(20000);
  const a0 = Math.round(t0 * sr), a1 = Math.round(t1 * sr);
  for (let x = 0; x < W; x++) {
    const s = Math.round(a0 + ((a1 - a0) * x) / W) - N / 2;
    for (let i = 0; i < N; i++) { const k = s + i; re[i] = k >= 0 && k < ch[0].length ? 0.5 * (ch[0][k] + ch[1][k]) * win[i] : 0; im[i] = 0; }
    fftInPlace(re, im);
    for (let y = 0; y < Hs; y++) {
      const fA = Math.pow(2, hi - (y / Hs) * (hi - lo)), fB = Math.pow(2, hi - ((y + 1) / Hs) * (hi - lo));
      let kA = Math.round((fB * N) / sr), kB = Math.round((fA * N) / sr);
      if (kB < kA) [kA, kB] = [kB, kA];
      let m = 0;
      for (let k = Math.max(1, kA); k <= Math.min(N / 2 - 1, kB); k++) m = Math.max(m, Math.hypot(re[k], im[k]));
      const db = 20 * Math.log10(m / (N / 4) + 1e-12);
      c.set(x, top + y, ramp((db + 110) / 100));
    }
    // waveform strip: peak and RMS of this column
    const b0 = Math.round(a0 + ((a1 - a0) * x) / W), b1 = Math.round(a0 + ((a1 - a0) * (x + 1)) / W);
    let pk = 0, ss = 0;
    for (let k = b0; k < b1; k++) { const v = Math.max(Math.abs(ch[0][k] ?? 0), Math.abs(ch[1][k] ?? 0)); pk = Math.max(pk, v); ss += ((ch[0][k] ?? 0) ** 2 + (ch[1][k] ?? 0) ** 2) / 2; }
    const toY = (v: number) => { const d = Math.max(-60, dbOf(v)); return 14 + ((-d) / 60) * 50; };
    const yr = toY(Math.sqrt(ss / Math.max(1, b1 - b0))), yp = toY(pk);
    for (let y = Math.round(yp); y < 64; y++) c.set(x, y, y >= yr ? [230, 165, 75] : [120, 90, 50]);
  }
  for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) {
    const y = top + ((hi - Math.log2(f)) / (hi - lo)) * Hs;
    for (let x = 0; x < W; x += 3) c.set(x, y, [255, 255, 255], 0.25);
    c.text(2, Math.round(y) - 6, f >= 1000 ? `${f / 1000}K` : String(f), [200, 200, 200]);
  }
  // -12 / -24 / -48 dBFS guides on the waveform strip
  for (const d of [-12, -24, -48]) { const y = 14 + (-d / 60) * 50; for (let x = 0; x < W; x += 4) c.set(x, y, [255, 255, 255], 0.2); }
  if (o.barSec > 0) {
    const firstBar = Math.floor(t0 / o.barSec + 1e-6);
    for (let b = firstBar; b * o.barSec < t1; b++) {
      const x = ((b * o.barSec - t0) / (t1 - t0)) * W;
      for (let y = 10; y < H - 16; y += 2) c.set(x, y, [255, 255, 255], 0.18);
      c.text(Math.round(x) + 2, H - 13, String(b + 1), [180, 180, 180]);
    }
  }
  for (const m of o.marks ?? []) {
    const x = ((m.t - t0) / (t1 - t0)) * W;
    if (x < 0 || x >= W) continue;
    for (let y = 0; y < H - 16; y++) c.set(x, y, m.bright ? [120, 220, 255] : [255, 255, 255], m.bright ? 0.7 : 0.35);
    c.text(Math.round(x) + 3, 2, m.label, m.bright ? [120, 220, 255] : [230, 230, 230]);
  }
  c.text(W - 4 * o.title.length - 4, 2, o.title, [240, 200, 120]);
  c.save(path);
}
