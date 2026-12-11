/**
 * Shared helpers for the Hollow Stair art (not an art module: no default export).
 *
 * - `caveTileset`: the kit's dual-grid tileset plus a `deco` hook that sees the inside-test up to 3 px outside the tile
 *   (so edge details agree across seams).
 * - `caveWallSheet`: a cave wall set laid out for the worldview's INTERIOR wall rule (`meta.wall.cap`): 2 face rows
 *   (row 0 = upper face with the brow, row 1 = lower face + foot) and 16 cap frames `cap + mask` (mask bit set where
 *   the neighbour is NOT wall: N1 E2 S4 W8). Reads as cap / face / foot, works for walls of any thickness.
 * - `capTile`: the rock top seen from above with lit rims and small organic bites on open edges.
 * - drawing helpers: `stamp`, `rockBody` (¾ boulder with a lit top face and a darker south face), `sparkle`.
 */
import {
  Mask, PixelCanvas, checkId, dualInside, hash3, ink, outline, sheet, valueNoise, wallSet,
  type EdgeProfile, type Ink,
} from '@/art/kit';
import type { AnimDef, BakedSprite, IndexedImage, SpriteMeta, SpriteSource } from '@/core/art';

export const T = 16;
export const wrap = (x: number, P: number): number => ((x % P) + P) % P;
export type Inside = (x: number, y: number) => boolean;

// ---------------------------------------------------------------------------------------------- stamps

/** Stamp a small pattern; legend chars map to inks, '.' and ' ' skip. Pixels outside the canvas are dropped. */
export function stamp(c: PixelCanvas, x: number, y: number, rows: readonly string[], legend: Record<string, Ink>): void {
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.' || ch === ' ') continue;
      const col = legend[ch];
      if (col !== undefined) c.set(x + i, y + j, col);
    }
}

/** Does the stamp fit inside [m, size-1-m]? */
export function fitsIn(x: number, y: number, rows: readonly string[], w: number, h: number, m: number): boolean {
  const rw = Math.max(...rows.map((r) => r.length));
  return x >= m && y >= m && x + rw - 1 <= w - 1 - m && y + rows.length - 1 <= h - 1 - m;
}

// ---------------------------------------------------------------------------------------------- dual tileset

export function insideFn(mask: number, e: EdgeProfile): Inside {
  const raw = (x: number, y: number): boolean => dualInside(mask, x, y, e, T);
  return (x, y) => {
    const k = (raw(x - 1, y) ? 1 : 0) + (raw(x + 1, y) ? 1 : 0) + (raw(x, y - 1) ? 1 : 0) + (raw(x, y + 1) ? 1 : 0);
    return raw(x, y) ? k >= 2 : k >= 3;
  };
}

export interface DecoCtx { I: Inside; mask: number; v: number; h(x: number, y: number, salt?: number): number }

export interface CaveTilesetDef {
  id: string;
  variants: number;
  fill(c: PixelCanvas, v: number): void;
  edge: EdgeProfile;
  meta?: SpriteMeta;
  /** Runs after fill + edge bands of every non-full frame. */
  deco?(c: PixelCanvas, ctx: DecoCtx): void;
}

/** Dual-grid set (frame = variant*16 + mask; TL=1 TR=2 BL=4 BR=8). */
export function caveTileset(d: CaveTilesetDef): SpriteSource {
  checkId(d.id);
  const e = d.edge;
  return {
    id: d.id,
    bake: () => {
      const frames: IndexedImage[] = [];
      for (let v = 0; v < d.variants; v++) {
        const full = new PixelCanvas(T, T);
        d.fill(full, v);
        for (let m = 0; m < 16; m++) {
          const c = new PixelCanvas(T, T);
          const I = insideFn(m, e);
          if (m === 15) c.blit(full, 0, 0);
          else if (m !== 0) {
            for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (I(x, y)) c.set(x, y, full.get(x, y));
            const top = (e.top ?? []).map(ink), bottom = (e.bottom ?? []).map(ink), side = (e.side ?? []).map(ink), lip = (e.lip ?? []).map(ink);
            for (let y = 0; y < T; y++)
              for (let x = 0; x < T; x++) {
                if (I(x, y)) {
                  let done = false;
                  for (let k = 0; k < bottom.length && !done; k++) if (!I(x, y + k + 1)) { c.set(x, y, bottom[k]); done = true; }
                  for (let k = 0; k < top.length && !done; k++) if (!I(x, y - k - 1)) { c.set(x, y, top[k]); done = true; }
                  for (let k = 0; k < side.length && !done; k++) if (!I(x - k - 1, y) || !I(x + k + 1, y)) { c.set(x, y, side[k]); done = true; }
                } else {
                  for (let k = 0; k < Math.min(3, lip.length); k++) if (I(x, y - k - 1)) { c.set(x, y, lip[k]); break; }
                }
              }
            d.deco?.(c, { I, mask: m, v, h: (x, y, s = 0) => hash3(x + 37 * m, y + 53 * v, 911 + s + (e.seed ?? 0)) });
          }
          frames.push(c.toImage());
        }
      }
      return { id: d.id, w: T, h: T, anchor: [0, 0], frames, meta: { ...d.meta, autotile: 'dual', variants: d.variants } };
    },
  };
}

/**
 * Scatter clusters into a fill: each entry is [rows, legend, count]. Positions come from a seeded hash and keep a
 * margin of `m` px so the tile stays seamless. Later clusters may overlap earlier ones.
 */
export function clusters(c: PixelCanvas, seed: number, list: ReadonlyArray<readonly [readonly string[], Record<string, Ink>, number]>, m = 2): void {
  let s = seed;
  for (const [rows, legend, n] of list)
    for (let k = 0; k < n; k++) {
      for (let t = 0; t < 12; t++) {
        s++;
        const rw = Math.max(...rows.map((r) => r.length));
        const x = m + Math.floor(hash3(s, 1, seed) * Math.max(1, T - 2 * m - rw + 1));
        const y = m + Math.floor(hash3(s, 2, seed) * Math.max(1, T - 2 * m - rows.length + 1));
        if (!fitsIn(x, y, rows, T, T, m)) continue;
        stamp(c, x, y, rows, legend);
        break;
      }
    }
}

// ---------------------------------------------------------------------------------------------- walls

export interface CapLook {
  /** Rock-top texture, periodic in 16 px (tile-local coords). */
  top(x: number, y: number): Ink;
  /** Lit rim on north / west open edges (outermost first). */
  rimLit: Ink[];
  /** Rim on east open edges (outermost first). */
  rimShade: Ink[];
  /** South open edge: the rim, then a short face going down (top → bottom). */
  southFace: Ink[];
  seed: number;
  /** Optional detail pass after the rims (glints, roots...). Coordinates tile-local. */
  extra?(c: PixelCanvas, mask: number): void;
}

/** Edge wobble depth 0..2 px, periodic in 16 so straight runs of edged caps join. */
const bite = (t: number, seed: number): number => {
  const n = valueNoise(t, 0, { seed, scale: 4, period: 16 });
  return n < 0.38 ? 0 : n < 0.62 ? 1 : 2;
};

/** Rock top seen from above (cap). `mask` bit = open neighbour (N1 E2 S4 W8). Bites are transparent (floor shows). */
export function capTile(c: PixelCanvas, mask: number, L: CapLook): void {
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) c.set(x, y, L.top(x, y));
  const N = !!(mask & 1), E = !!(mask & 2), S = !!(mask & 4), W = !!(mask & 8);
  const dn = (x: number): number => (N ? bite(x, L.seed) : -1);
  const dw = (y: number): number => (W ? bite(y, L.seed + 5) : -1);
  const de = (y: number): number => (E ? bite(y, L.seed + 9) : -1);
  // south edge: rim + short face at the bottom of the tile (a 1-tall wall band still shows its thickness)
  const sf = L.southFace.length;
  const ds = (x: number): number => (S ? Math.min(1, bite(x, L.seed + 13)) : 0);
  for (let x = 0; x < T; x++) {
    if (S) {
      const top = T - sf - ds(x);
      for (let k = 0; k < sf + ds(x); k++) c.set(x, top + k, L.southFace[Math.min(sf - 1, Math.max(0, k - ds(x)))]);
    }
  }
  // cut bites and paint rims
  for (let y = 0; y < T; y++)
    for (let x = 0; x < T; x++) {
      let cut = false;
      if (N && y < dn(x)) cut = true;
      if (W && x < dw(y)) cut = true;
      if (E && x > T - 1 - de(y)) cut = true;
      if (cut) { c.set(x, y, 0); continue; }
      let k = -1, inks: Ink[] | null = null;
      if (N && y - dn(x) < L.rimLit.length) { k = y - dn(x); inks = L.rimLit; }
      else if (W && x - dw(y) < L.rimLit.length) { k = x - dw(y); inks = L.rimLit; }
      else if (E && T - 1 - de(y) - x < L.rimShade.length) { k = T - 1 - de(y) - x; inks = L.rimShade; }
      if (inks && k >= 0 && !(S && y >= T - sf - 1)) c.set(x, y, inks[k]);
    }
  if (S) for (let x = 0; x < T; x++) {
    // the south rim itself (lit edge where the top turns down)
    const y = T - sf - ds(x) - 1;
    if (c.get(x, y) !== 0 && L.rimLit.length) c.set(x, y, L.rimLit[Math.min(1, L.rimLit.length - 1)]);
  }
  L.extra?.(c, mask);
}

export type Ends = { left: boolean; right: boolean; period: number };

/**
 * Cave wall sheet for the interior wall rule: frames 0..13 = face (row * 7 + col, cols left, mid0..3, right, single;
 * row 0 upper face with the brow, row 1 lower face with the foot), frames 14..29 = cap `14 + mask`.
 */
export function caveWallSheet(id: string, face: (c: PixelCanvas, e: Ends) => void, cap: CapLook, meta?: SpriteMeta): SpriteSource {
  const f = wallSet({ id, rows: 2, mids: 4, draw: face });
  const caps = sheet({ id, w: T, h: T, frames: 16, anchor: 'tl', draw: (c, m) => capTile(c, m, cap) });
  return {
    id,
    bake: (): BakedSprite => {
      const a = f.bake(), k = caps.bake();
      const wall = a.meta?.wall as { rows: number; mids: number; cols: string[] };
      return { ...a, frames: [...a.frames, ...k.frames], meta: { ...a.meta, ...meta, wall: { ...wall, cap: a.frames.length } } };
    },
  };
}

/**
 * Shared face framing: a lit brow at the top (rock turning down from the cap), contact shade at the foot, and the
 * corner treatment at run ends (left: inner-corner shade; right: crease). `body` must already be painted.
 */
export function faceFrame(c: PixelCanvas, e: Ends, o: { brow: Ink[]; underBrow: Ink; foot: Ink[]; crease: Ink; shade: (i: Ink) => Ink }): void {
  const W = c.w, H = c.h, P = e.period;
  for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    o.brow.forEach((b, k) => c.set(x, k, b));
    if (hash3(wx, 1, 77) < 0.65) c.set(x, o.brow.length, o.underBrow);
    o.foot.forEach((b, k) => { const y = H - o.foot.length + k; if (k > 0 || hash3(wx, 2, 77) < 0.7) c.set(x, y, b); });
  }
  if (e.left) for (let y = o.brow.length; y < H; y++) {
    c.set(0, y, o.crease);
    for (let k = 1; k < 4; k++) if (k < 3 || y % 2 === 0) c.set(k, y, o.shade(c.get(k, y)));
  }
  if (e.right) for (let y = o.brow.length; y < H; y++) c.set(W - 1, y, o.crease);
}

// ---------------------------------------------------------------------------------------------- props

/**
 * ¾ boulder: silhouette from a mask, lit TOP face (upper part of each column) over a darker SOUTH face, a lit brow
 * where they meet. `tone(x, y, top)` returns a 0..n step index into `steps` (dark→light) or an ink override.
 */
export function rockBody(c: PixelCanvas, shape: Mask, steps: readonly Ink[], o: { topShare?: number; brow?: Ink; foot?: Ink } = {}): { faceY: (x: number) => number; topY: (x: number) => number } {
  const W = c.w, H = c.h, n = steps.length;
  const top: number[] = [], bot: number[] = [];
  for (let x = 0; x < W; x++) {
    let y = 0; while (y < H && !shape.has(x, y)) y++; top[x] = y;
    let b = H - 1; while (b >= 0 && !shape.has(x, b)) b--; bot[x] = b;
  }
  const share = o.topShare ?? 0.5;
  const faceY = (x: number): number => top[x] + Math.max(2, Math.floor((bot[x] - top[x] + 1) * share));
  const b = shape.bounds();
  const x0 = b ? b.x : 0, bw = b ? b.w : W;
  shape.each((x, y) => {
    const u = (x - x0) / Math.max(1, bw);
    let s: number;
    if (y < faceY(x)) s = u < 0.4 ? n - 1 : u < 0.75 ? n - 2 : n - 3;
    else s = u < 0.25 ? n - 3 : u < 0.8 ? n - 4 : n - 5;
    if (y >= bot[x] - 1) s -= 1;
    c.set(x, y, steps[Math.max(0, Math.min(n - 1, s))]);
  });
  if (o.brow) for (let x = 0; x < W; x++) { const y = faceY(x) - 1; if (shape.has(x, y) && shape.has(x, y + 1) && (x - x0) / bw < 0.7) c.set(x, y, o.brow); }
  if (o.foot) for (let x = 0; x < W; x++) if (bot[x] >= 0 && shape.has(x, bot[x])) c.set(x, bot[x], o.foot);
  return { faceY, topY: (x) => top[x] };
}

/** Outline with the ramp's darkest step, but never with an emissive colour (emissive outlines would glow). */
export function outlineDark(c: PixelCanvas, color?: Ink): void {
  outline(c, color !== undefined ? { color } : {});
}

/** Polygon mask helper. */
export const poly = (w: number, h: number, pts: Array<[number, number]>): Mask => new Mask(w, h).addPolygon(pts);

/** Named-anim helper: `{ name: [frames], fps }`. */
export const anims = (o: Record<string, [number[], number, boolean?]>): Record<string, AnimDef> =>
  Object.fromEntries(Object.entries(o).map(([k, [frames, fps, loop]]) => [k, loop === false ? { frames, fps, loop } : { frames, fps }]));

/** Soft alpha blob: paint `inkAt(d)` where d = 0 centre .. 1 edge, alpha falling off with a bayer-free smooth curve. */
export function softBlob(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, inkAt: (d: number, x: number, y: number) => Ink | null, alphaAt: (d: number, x: number, y: number) => number): void {
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (d >= 1) continue;
      const i = inkAt(d, x, y);
      if (i === null) continue;
      const a = Math.round(Math.max(0, Math.min(255, alphaAt(d, x, y))));
      if (a <= 0) continue;
      c.set(x, y, i);
      c.setAlpha(x, y, a);
    }
}
