/**
 * Tileable value-noise texture (RGBA8) used by fog, clouds and water. Each channel is an independent periodic noise
 * at a different base frequency, so shaders can build cheap fbm from a few linear, repeating texture taps.
 */

function hash(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

function periodicNoise(size: number, cells: number, seed: number): Float32Array {
  const out = new Float32Array(size * size);
  const step = size / cells;
  for (let y = 0; y < size; y++) {
    const gy = y / step, y0 = Math.floor(gy), fy = smooth(gy - y0);
    for (let x = 0; x < size; x++) {
      const gx = x / step, x0 = Math.floor(gx), fx = smooth(gx - x0);
      const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
      const a = hash(x0, y0, seed), b = hash(x1, y0, seed), c = hash(x0, y1, seed), d = hash(x1, y1, seed);
      out[y * size + x] = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
    }
  }
  return out;
}

/** RGBA8 tileable noise: R = 4 cells, G = 8 cells, B = 16 cells, A = 2-octave mix of 6+12 cells. */
export function buildNoiseTexture(size = 128): Uint8Array {
  const r = periodicNoise(size, 4, 11);
  const g = periodicNoise(size, 8, 23);
  const b = periodicNoise(size, 16, 37);
  const a1 = periodicNoise(size, 6, 51);
  const a2 = periodicNoise(size, 12, 67);
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    out[i * 4] = Math.round(r[i] * 255);
    out[i * 4 + 1] = Math.round(g[i] * 255);
    out[i * 4 + 2] = Math.round(b[i] * 255);
    out[i * 4 + 3] = Math.round((a1[i] * 0.65 + a2[i] * 0.35) * 255);
  }
  return out;
}
