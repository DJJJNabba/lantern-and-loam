import { describe, expect, it } from 'vitest';
import { karplus, noiseSamples, reverbImpulse, softLimitCurve } from './dsp';
import { analyse, edges, encodeWav, fft, highShare, spectralCentroid, toBase64 } from './analysis';

const SR = 44100;
const sine = (f: number, secs: number, amp = 0.5) => Float32Array.from({ length: Math.floor(SR * secs) }, (_, i) => amp * Math.sin((2 * Math.PI * f * i) / SR));

/** Fundamental via autocorrelation peak search between 50 Hz and 2 kHz. */
function pitchOf(x: Float32Array): number {
  const n = Math.min(x.length, 8192);
  let best = 0, bestLag = 0;
  for (let lag = Math.floor(SR / 2000); lag < SR / 50; lag++) {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += x[i] * x[i + lag];
    if (s > best) { best = s; bestLag = lag; }
  }
  return SR / bestLag;
}

describe('dsp', () => {
  it('karplus is in tune, decays and is normalised', () => {
    for (const f of [110, 220, 440]) {
      const x = karplus(SR, f, 1.5, 1.2, 0.5);
      expect(Math.abs(1200 * Math.log2(pitchOf(x.subarray(2000)) / f))).toBeLessThan(20); // cents
      const early = analyse([x.subarray(0, 4410)], SR).rms;
      const late = analyse([x.subarray(SR, SR + 4410)], SR).rms;
      expect(late).toBeLessThan(early * 0.5);
      expect(Math.abs(edges(x, SR).dc)).toBeLessThan(0.002); // no DC offset from the excitation burst
    }
  });
  it('noise colours are normalised and spectrally ordered', () => {
    const c = (['white', 'pink', 'brown'] as const).map((col) => {
      const x = noiseSamples(col, SR);
      expect(analyse([x], SR).peak).toBeCloseTo(0.9, 2);
      return spectralCentroid(x, SR);
    });
    expect(c[0]).toBeGreaterThan(c[1]);
    expect(c[1]).toBeGreaterThan(c[2]);
  });
  it('soft limiter is unity below the knee and never exceeds 1', () => {
    const c = softLimitCurve(0.65, 4097);
    const at = (v: number) => c[Math.round(((v / 2 + 1) / 2) * 4096)];
    expect(at(0.5)).toBeCloseTo(0.5, 2);
    expect(at(-0.3)).toBeCloseTo(-0.3, 2);
    expect(at(1)).toBeLessThan(1);
    expect(at(2)).toBeLessThanOrEqual(1);
    for (let i = 1; i < c.length; i++) expect(c[i]).toBeGreaterThanOrEqual(c[i - 1]);
  });
  it('reverb impulse is stereo, decorrelated and decays', () => {
    const [l, r] = reverbImpulse(SR, 1.5);
    expect(l.length).toBe(Math.floor(SR * 1.5));
    expect(analyse([l.subarray(SR)], SR).rms).toBeLessThan(analyse([l.subarray(1000, 5000)], SR).rms * 0.2);
    let same = 0;
    for (let i = 0; i < 1000; i++) if (l[2000 + i] === r[2000 + i]) same++;
    expect(same).toBeLessThan(10);
  });
});

describe('analysis', () => {
  it('fft finds a sine bin', () => {
    const n = 1024, re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = Math.sin((2 * Math.PI * 64 * i) / n);
    fft(re, im);
    let best = 0;
    for (let k = 1; k < n / 2; k++) if (Math.hypot(re[k], im[k]) > Math.hypot(re[best], im[best])) best = k;
    expect(best).toBe(64);
  });
  it('measures a sine: peak, rms, centroid, duration, clipping', () => {
    const x = new Float32Array(SR);
    x.set(sine(1000, 0.5), 0);
    const s = analyse([x, x], SR);
    expect(s.peak).toBeCloseTo(0.5, 2);
    expect(s.rms).toBeCloseTo(0.5 / Math.SQRT2, 2);
    expect(Math.abs(s.centroid - 1000)).toBeLessThan(60);
    expect(s.duration).toBeCloseTo(0.5, 2);
    expect(s.clipped).toBe(0);
    expect(analyse([sine(100, 0.1, 1.2)], SR).clipped).toBeGreaterThan(0);
  });
  it('encodes a valid WAV and base64 matches Node', () => {
    const wav = encodeWav([sine(440, 0.01), sine(440, 0.01)], SR);
    const head = String.fromCharCode(...wav.subarray(0, 4)) + String.fromCharCode(...wav.subarray(8, 12));
    expect(head).toBe('RIFFWAVE');
    expect(wav.length).toBe(44 + 441 * 2 * 2);
    for (const n of [0, 1, 2, 3, 100, 101]) {
      const b = wav.subarray(0, n);
      expect(toBase64(b)).toBe(Buffer.from(b).toString('base64'));
    }
  });
});

describe('mix diagnostics', () => {
  it('highShare separates a low tone from hiss', () => {
    expect(highShare(sine(440, 0.5), SR)).toBeLessThan(0.01);
    expect(highShare(sine(9000, 0.5), SR)).toBeGreaterThan(0.95);
  });
  it('edges finds DC, hard starts and abrupt cuts', () => {
    const x = sine(440, 0.2);
    const cut = new Float32Array(SR * 0.4); cut.set(x.subarray(0, 4410 + 30)); // stops mid-cycle (~0.5 amplitude)
    expect(edges(cut, SR).abrupt).toBe(1);
    const faded = Float32Array.from(x, (v, i) => v * Math.min(1, i / 200, (x.length - i) / 200));
    const e = edges(faded, SR);
    expect(e.abrupt).toBe(0);
    expect(e.startJump).toBeLessThan(0.5);
    expect(Math.abs(e.dc)).toBeLessThan(0.01);
    expect(edges(Float32Array.from(x, (v) => v + 0.2), SR).dc).toBeCloseTo(0.2, 2);
  });
});
