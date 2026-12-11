/**
 * Pure analysis + export helpers used by the self-test page: peak, RMS, spectral centroid, clipping, audible
 * duration, 16-bit WAV encoding and base64. No WebAudio.
 */

export interface AudioStats {
  /** Seconds until the signal last exceeds -60 dBFS. */
  duration: number;
  peak: number;
  peakDb: number;
  rms: number;
  rmsDb: number;
  /** Magnitude-weighted mean frequency (Hz) over non-silent frames. */
  centroid: number;
  /** Samples at or above full scale (|x| >= 0.999). */
  clipped: number;
}

export const toDb = (x: number): number => (x > 0 ? 20 * Math.log10(x) : -Infinity);

/** In-place iterative radix-2 FFT. `re`/`im` length must be a power of two. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

export function spectralCentroid(x: Float32Array, sampleRate: number, size = 2048): number {
  const re = new Float64Array(size), im = new Float64Array(size);
  let num = 0, den = 0;
  for (let start = 0; start + size <= x.length; start += size) {
    let e = 0;
    for (let i = 0; i < size; i++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
      re[i] = x[start + i] * w; im[i] = 0; e += x[start + i] * x[start + i];
    }
    if (e / size < 1e-8) continue;
    fft(re, im);
    for (let k = 1; k < size / 2; k++) {
      const m = Math.hypot(re[k], im[k]);
      num += m * ((k * sampleRate) / size);
      den += m;
    }
  }
  return den > 0 ? num / den : 0;
}

/** Share 0..1 of spectral energy (power) at or above `cutHz` over non-silent frames. Harshness check (> 6 kHz). */
export function highShare(x: Float32Array, sampleRate: number, cutHz = 6000, size = 2048): number {
  const re = new Float64Array(size), im = new Float64Array(size);
  const k0 = Math.ceil((cutHz * size) / sampleRate);
  let hi = 0, all = 0;
  for (let start = 0; start + size <= x.length; start += size) {
    let e = 0;
    for (let i = 0; i < size; i++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
      re[i] = x[start + i] * w; im[i] = 0; e += x[start + i] * x[start + i];
    }
    if (e / size < 1e-8) continue;
    fft(re, im);
    for (let k = 1; k < size / 2; k++) {
      const p = re[k] * re[k] + im[k] * im[k];
      all += p;
      if (k >= k0) hi += p;
    }
  }
  return all > 0 ? hi / all : 0;
}

export interface EdgeStats {
  /** Mean sample value over the audible part (DC offset). */
  dc: number;
  /** Peak |x| in the first 1.5 ms after onset, as a share of the overall peak (> 0.5 = hard, clicky start). */
  startJump: number;
  /** Places where a signal above 1 % of peak drops to digital silence within one sample (voice cut = click). */
  abrupt: number;
}

/** Click / DC diagnostics for a rendered one-shot. */
export function edges(x: Float32Array, sampleRate: number): EdgeStats {
  let peak = 0, first = -1, last = 0, sum = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    if (a > peak) peak = a;
    if (a > 1e-4) { if (first < 0) first = i; last = i; }
  }
  if (first < 0 || peak <= 0) return { dc: 0, startJump: 0, abrupt: 0 };
  for (let i = first; i <= last; i++) sum += x[i];
  let early = 0;
  const win = Math.ceil(sampleRate * 0.0015);
  for (let i = first; i < Math.min(x.length, first + win); i++) early = Math.max(early, Math.abs(x[i]));
  let abrupt = 0;
  const thr = peak * 0.01, quiet = 1e-6, run = 32;
  // quietRun[i] = number of consecutive near-silent samples starting at i (one backward pass, O(n))
  const quietRun = new Uint16Array(x.length + 1);
  for (let i = x.length - 1; i >= 0; i--) quietRun[i] = Math.abs(x[i]) <= quiet ? Math.min(65535, quietRun[i + 1] + 1) : 0;
  for (let i = first + 1; i + run < x.length; i++) {
    if (Math.abs(x[i - 1]) >= thr && quietRun[i] >= run) { abrupt++; i += run; }
  }
  return { dc: sum / (last - first + 1), startJump: early / peak, abrupt };
}

/** Stats for one or more channels (analysed as their mono sum / channel count). */
export function analyse(channels: Float32Array[], sampleRate: number): AudioStats {
  const n = channels[0]?.length ?? 0;
  const mono = new Float32Array(n);
  let peak = 0, clipped = 0, sum = 0, last = 0;
  for (const ch of channels) {
    for (let i = 0; i < n; i++) {
      const v = ch[i];
      const a = Math.abs(v);
      if (a > peak) peak = a;
      if (a >= 0.999) clipped++;
      if (a > 0.001 && i > last) last = i;
      mono[i] += v / channels.length;
    }
  }
  for (let i = 0; i < n; i++) sum += mono[i] * mono[i];
  // RMS over the audible part only, so long silent tails do not hide loudness
  const audible = Math.max(1, last + 1);
  let s2 = 0;
  for (let i = 0; i < audible; i++) s2 += mono[i] * mono[i];
  const rms = Math.sqrt(s2 / audible);
  void sum;
  return {
    duration: n ? (last + 1) / sampleRate : 0,
    peak, peakDb: toDb(peak), rms, rmsDb: toDb(rms),
    centroid: spectralCentroid(mono, sampleRate),
    clipped,
  };
}

/** Interleaved 16-bit PCM WAV file. */
export function encodeWav(channels: Float32Array[], sampleRate: number): Uint8Array {
  const nc = channels.length, n = channels[0]?.length ?? 0;
  const dataLen = n * nc * 2;
  const buf = new ArrayBuffer(44 + dataLen);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + dataLen, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * nc * 2, true); v.setUint16(32, nc * 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, dataLen, true);
  let o = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < nc; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return new Uint8Array(buf);
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  let chunk = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
    const t = (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
    chunk += B64[(t >> 18) & 63] + B64[(t >> 12) & 63] + (b === undefined ? '=' : B64[(t >> 6) & 63]) + (c === undefined ? '=' : B64[t & 63]);
    if (chunk.length > 65536) { parts.push(chunk); chunk = ''; }
  }
  parts.push(chunk);
  return parts.join('');
}
