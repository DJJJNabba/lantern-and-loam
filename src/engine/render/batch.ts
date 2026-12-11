/**
 * Instance staging: every sprite becomes 28 floats (7 vec4 attributes) written straight into a growable Float32Array.
 * No per-sprite objects are allocated in the hot path.
 *
 * Layout (floats):
 *   0  x  y  z  sway            world anchor, height lift, sway amplitude
 *   4  fx fy fw fh              frame rect in atlas px (fw/fh = source size)
 *   8  ax ay sx sy              anchor in frame px, scale (negative sx = flipX). REPEAT: sx/sy = quad size in px
 *   12 rot alpha flash phase
 *   16 r g b flags              multiplicative tint, bit flags (F_*)
 *   20 rowA rowB mix page       palette rows + cross-fade, atlas layer
 *   24 or og ob oa              outline colour (or shadow params for shadow instances)
 */
export const FLOATS = 28;

export const F_UNLIT = 1;
/** No explicit palette: window-glow row applies. */
export const F_DYNPAL = 2;
export const F_OUTLINE = 4;
/** UI tiling: texel coordinates wrap inside the frame. */
export const F_REPEAT = 8;
/** Shadow instance kinds. */
export const F_CAST = 16;
export const F_BLOB = 32;
/** Ground sprite whose watery pixels reflect like water (paddies): writes aux.g in the MRT pass. */
export const F_WET = 64;

export class InstanceList {
  data: Float32Array;
  count = 0;
  /** Sort keys (sortY), only used by sorted layers. */
  keys: Float64Array;

  constructor(capacity = 256) {
    this.data = new Float32Array(capacity * FLOATS);
    this.keys = new Float64Array(capacity);
  }

  /** Reserve one instance; returns its float offset. */
  push(sortKey = 0): number {
    if ((this.count + 1) * FLOATS > this.data.length) this.grow();
    this.keys[this.count] = sortKey;
    return this.count++ * FLOATS;
  }

  reset(): void { this.count = 0; }

  private grow(): void {
    const cap = Math.max(256, (this.data.length / FLOATS) * 2);
    const d = new Float32Array(cap * FLOATS); d.set(this.data); this.data = d;
    const k = new Float64Array(cap); k.set(this.keys); this.keys = k;
  }
}

const STABLE_BITS = 16384;
let scratchKeys = new Float64Array(1024);

/**
 * Stable ascending order of `keys[0..n)` written into `out` (indices). Larger keys draw later (in front).
 * Uses a packed numeric sort (quantised to 1/16 px with the submission index as tiebreak) when possible.
 */
export function stableOrder(keys: Float64Array, n: number, out: Int32Array): Int32Array {
  if (out.length < n) out = new Int32Array(Math.max(n, out.length * 2));
  if (n <= STABLE_BITS) {
    if (scratchKeys.length < n) scratchKeys = new Float64Array(Math.max(n, scratchKeys.length * 2));
    const s = scratchKeys.subarray(0, n);
    for (let i = 0; i < n; i++) {
      const k = keys[i];
      const q = Number.isFinite(k) ? Math.round(k * 16) : 0;
      s[i] = q * STABLE_BITS + i;
    }
    s.sort();
    for (let i = 0; i < n; i++) {
      const v = s[i];
      out[i] = v - Math.floor(v / STABLE_BITS) * STABLE_BITS;
    }
    return out;
  }
  const idx = Array.from({ length: n }, (_, i) => i);
  idx.sort((a, b) => (keys[a] - keys[b]) || (a - b));
  for (let i = 0; i < n; i++) out[i] = idx[i];
  return out;
}

/** Copy instance `src` of list `from` to float offset `dstOff` in `to`. */
export function copyInstance(from: Float32Array, src: number, to: Float32Array, dstOff: number): void {
  const s = src * FLOATS;
  for (let i = 0; i < FLOATS; i++) to[dstOff + i] = from[s + i];
}
