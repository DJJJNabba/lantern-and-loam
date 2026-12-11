/**
 * RGBA rendering of indexed art for previews, tests and tools (NOT used by the WebGL renderer, which does palette
 * lookup on the GPU). Pure TypeScript. Includes a night simulation (dark ambient, emissive pixels stay bright) and a
 * cheap bloom so lit things can be judged in previews.
 */
import type { IndexedImage, PaletteData } from '@/core/art';
import { palette as master, rowIndex } from '../palette';

export interface RgbaImage {
  w: number;
  h: number;
  data: Uint8Array;
  /** Emissive strength per pixel 0..255 (filled by blitIndexed; used by bloom). */
  emis: Uint8Array;
}

export function rgbaImage(w: number, h: number, fill?: [number, number, number]): RgbaImage {
  const data = new Uint8Array(w * h * 4);
  if (fill) for (let i = 0; i < w * h; i++) data.set([fill[0], fill[1], fill[2], 255], i * 4);
  return { w, h, data, emis: new Uint8Array(w * h) };
}

export interface LightOpts {
  /** Palette row id or index (default base). */
  row?: string | number;
  /** Ambient multiplier (night ~[0.30,0.36,0.62]). Emissive pixels resist it in proportion to their strength. */
  ambient?: readonly [number, number, number];
  palette?: PaletteData;
}

export const NIGHT: readonly [number, number, number] = [0.3, 0.36, 0.62];
export const DUSK: readonly [number, number, number] = [0.72, 0.56, 0.7];

/** Colour of a palette index under a row + ambient. */
export function litColor(i: number, o: LightOpts = {}): [number, number, number, number] {
  const p = o.palette ?? master, row = p.rows[rowIndex(o.row)] ?? p.rows[0];
  const r = row.rgba[i * 4], g = row.rgba[i * 4 + 1], b = row.rgba[i * 4 + 2], e = row.emissive[i] / 255;
  if (!o.ambient) return [r, g, b, row.emissive[i]];
  const [ar, ag, ab] = o.ambient;
  const k = (c: number, a: number): number => Math.min(255, Math.round(c * (a + (1 - a) * e)));
  return [k(r, ar), k(g, ag), k(b, ab), row.emissive[i]];
}

/** Draw an indexed image onto an RGBA image at integer scale. */
export function blitIndexed(dst: RgbaImage, img: IndexedImage, dx: number, dy: number, o: LightOpts & { scale?: number; flipX?: boolean } = {}): void {
  const s = o.scale ?? 1;
  const cache = new Map<number, [number, number, number, number]>();
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const sx = o.flipX ? img.w - 1 - x : x;
      const v = img.idx[y * img.w + sx];
      if (!v) continue;
      let col = cache.get(v);
      if (!col) { col = litColor(v, o); cache.set(v, col); }
      const a = img.alpha ? img.alpha[y * img.w + sx] / 255 : 1;
      for (let j = 0; j < s; j++)
        for (let i = 0; i < s; i++) {
          const px = dx + x * s + i, py = dy + y * s + j;
          if (px < 0 || py < 0 || px >= dst.w || py >= dst.h) continue;
          const k = py * dst.w + px, d = k * 4;
          dst.data[d] = Math.round(dst.data[d] * (1 - a) + col[0] * a);
          dst.data[d + 1] = Math.round(dst.data[d + 1] * (1 - a) + col[1] * a);
          dst.data[d + 2] = Math.round(dst.data[d + 2] * (1 - a) + col[2] * a);
          dst.data[d + 3] = 255;
          dst.emis[k] = Math.max(Math.round(dst.emis[k] * (1 - a)), Math.round(col[3] * a));
        }
    }
}

/** Fill a rect with an RGB colour. */
export function fillRgba(dst: RgbaImage, x: number, y: number, w: number, h: number, c: readonly [number, number, number]): void {
  for (let j = Math.max(0, y); j < Math.min(dst.h, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(dst.w, x + w); i++) {
      dst.data.set([c[0], c[1], c[2], 255], (j * dst.w + i) * 4);
      dst.emis[j * dst.w + i] = 0;
    }
}

export interface PoolLight { x: number; y: number; radius: number; color: readonly [number, number, number]; intensity?: number }

/**
 * Light the image like the renderer does: albedo * (ambient + sum of radial lights); emissive pixels resist darkness
 * in proportion to their strength. Use after drawing everything (backgrounds included) in day colours.
 */
export function darken(dst: RgbaImage, amb: readonly [number, number, number], lights: readonly PoolLight[] = []): void {
  for (let j = 0; j < dst.h; j++)
    for (let i = 0; i < dst.w; i++) {
      const k = j * dst.w + i, e = dst.emis[k] / 255, d = k * 4;
      let lr = amb[0], lg = amb[1], lb = amb[2];
      for (const L of lights) {
        const t = Math.hypot(i - L.x, j - L.y) / L.radius;
        if (t >= 1) continue;
        const f = (1 - t) * (1 - t) * (L.intensity ?? 1);
        lr += L.color[0] * f; lg += L.color[1] * f; lb += L.color[2] * f;
      }
      const m = [lr, lg, lb];
      for (let c = 0; c < 3; c++) dst.data[d + c] = Math.min(255, Math.round(dst.data[d + c] * (m[c] + Math.max(0, 1 - m[c]) * e)));
    }
}

/**
 * Cheap bloom: blur the emissive pixels' colour (box blur, 2 passes) and add it on top. `radius` in output px.
 * Approximates what the renderer's bloom does so night previews can be judged.
 */
export function bloom(dst: RgbaImage, radius = 6, strength = 0.9): void {
  const { w, h } = dst, n = w * h;
  let buf: Float32Array = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const e = dst.emis[k] / 255;
    if (!e) continue;
    buf[k * 3] = dst.data[k * 4] * e;
    buf[k * 3 + 1] = dst.data[k * 4 + 1] * e;
    buf[k * 3 + 2] = dst.data[k * 4 + 2] * e;
  }
  const blur = (src: Float32Array, horiz: boolean): Float32Array => {
    const out = new Float32Array(n * 3), r = radius, norm = 1 / (2 * r + 1);
    const len = horiz ? w : h, lines = horiz ? h : w;
    for (let l = 0; l < lines; l++)
      for (let c = 0; c < 3; c++) {
        let acc = 0;
        const at = (i: number): number => {
          if (i < 0 || i >= len) return 0;
          return src[(horiz ? l * w + i : i * w + l) * 3 + c];
        };
        for (let i = -r; i <= r; i++) acc += at(i);
        for (let i = 0; i < len; i++) {
          out[(horiz ? l * w + i : i * w + l) * 3 + c] = acc * norm;
          acc += at(i + r + 1) - at(i - r);
        }
      }
    return out;
  };
  for (let p = 0; p < 2; p++) buf = blur(blur(buf, true), false);
  for (let k = 0; k < n; k++)
    for (let c = 0; c < 3; c++) dst.data[k * 4 + c] = Math.min(255, Math.round(dst.data[k * 4 + c] + buf[k * 3 + c] * strength * 2));
}
