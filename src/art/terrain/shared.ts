/**
 * Shared helpers for the outdoor terrain sets (not an art module: no default export).
 *
 * `richTileset` is the kit's dual-grid `tileset` with one extra hook: `deco` receives the terrain's inside-test for
 * coordinates up to 3 px OUTSIDE the tile, so edges can grow blade tips, pebbles and damp rims across the boundary.
 * Because the inside field only depends on shared corners near tile borders, decorations decided from it agree
 * across seams. Rule for deco: never draw a cluster that would cross the tile border (use `fits`).
 */
import { PixelCanvas, dualInside, hash3, ink, worley, fbm, checkId, type EdgeProfile, type Ink } from '@/art/kit';
import type { IndexedImage, SpriteMeta, SpriteSource } from '@/core/art';

export const T = 16;
export type Inside = (x: number, y: number) => boolean;

/** The smoothed inside test exactly as the kit's `dualFrame` computes it (valid for -2..17). */
export function insideFn(mask: number, e: EdgeProfile, size = T): Inside {
  const raw = (x: number, y: number): boolean => dualInside(mask, x, y, e, size);
  return (x, y) => {
    const k = (raw(x - 1, y) ? 1 : 0) + (raw(x + 1, y) ? 1 : 0) + (raw(x, y - 1) ? 1 : 0) + (raw(x, y + 1) ? 1 : 0);
    return raw(x, y) ? k >= 2 : k >= 3;
  };
}

export interface DecoCtx {
  I: Inside;
  mask: number;
  v: number;
  /** Deterministic 0..1 per pixel + salt (varies by mask and variant). */
  h(x: number, y: number, salt?: number): number;
}

export interface RichTilesetDef {
  id: string;
  variants?: number;
  fill(c: PixelCanvas, v: number): void;
  edge?: EdgeProfile;
  meta?: SpriteMeta;
  /** Runs after the fill + edge bands of every non-full frame. */
  deco?(c: PixelCanvas, ctx: DecoCtx): void;
  /** Runs on every frame (including the full mask 15) after deco. */
  post?(c: PixelCanvas, ctx: DecoCtx): void;
}

/** Dual-grid set (frame = variant*16 + mask; TL=1 TR=2 BL=4 BR=8) with an edge decoration hook. */
export function richTileset(d: RichTilesetDef): SpriteSource {
  checkId(d.id);
  const variants = d.variants ?? 1, e = d.edge ?? {};
  return {
    id: d.id,
    bake: () => {
      const frames: IndexedImage[] = [];
      for (let v = 0; v < variants; v++) {
        const full = new PixelCanvas(T, T);
        d.fill(full, v);
        for (let m = 0; m < 16; m++) {
          const c = new PixelCanvas(T, T);
          const I = insideFn(m, e);
          const ctx: DecoCtx = { I, mask: m, v, h: (x, y, s = 0) => hash3(x + 37 * m, y + 53 * v, 911 + s + (e.seed ?? 0)) };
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
            d.deco?.(c, ctx);
          }
          if (m !== 0) d.post?.(c, ctx);
          frames.push(c.toImage());
        }
      }
      return { id: d.id, w: T, h: T, anchor: [0, 0], frames, meta: { ...d.meta, autotile: 'dual', variants } };
    },
  };
}

// ---------------------------------------------------------------------------------------------- tiny drawing helpers

/** True if every [x,y] lies inside the tile (clusters must never be cut by the tile border). */
export const fits = (pts: ReadonlyArray<readonly [number, number]>, w = T, h = T): boolean => pts.every(([x, y]) => x >= 0 && y >= 0 && x < w && y < h);

/**
 * Stamp a small pattern. Legend chars map to inks; '.' or ' ' skip. Returns false (drawing nothing) if the stamp would
 * leave the region [m, size-1-m].
 */
export function stampAt(c: PixelCanvas, x: number, y: number, rows: readonly string[], legend: Record<string, Ink>, m = 0): boolean {
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.' || ch === ' ') continue;
      const X = x + i, Y = y + j;
      if (X < m || Y < m || X > c.w - 1 - m || Y > c.h - 1 - m) return false;
    }
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.' || ch === ' ') continue;
      const col = legend[ch];
      if (col !== undefined) c.set(x + i, y + j, col);
    }
  return true;
}

// ---------------------------------------------------------------------------------------------- stone generator

export interface DryStoneOpts {
  x?: number; y?: number; w: number; h: number;
  /** Horizontal and vertical tiling periods (px). */
  px: number; py: number;
  size: number; aspect: number;
  seed: number;
  /** Body inks dark..light (bevel uses neighbours). */
  steps: Ink[];
  gap: Ink;
  /** Gap width threshold px. */
  gapW?: number;
  /** Clip predicate (canvas coords). */
  clip?: (x: number, y: number) => boolean;
  /** Called with stone-local info to recolour (moss etc.). Return an ink or undefined. */
  tint?: (x: number, y: number, info: { id: number; dy: number; dx: number; edge: boolean; step: number }) => Ink | undefined;
}

/**
 * Irregular laid stones (Worley cells) tiling in BOTH axes with independent periods: wall strips whose middle row
 * repeats vertically, flagstones, cobbles. Lit top-left bevel, dark bottom-right bevel, dark gaps.
 */
export function dryStone(c: PixelCanvas, o: DryStoneOpts): void {
  const x0 = o.x ?? 0, y0 = o.y ?? 0, gw = o.gapW ?? 1.1, st = o.steps.map(ink), gap = ink(o.gap);
  const cellW = o.px / Math.max(1, Math.round(o.px / o.size));
  const cellH = o.py / Math.max(1, Math.round(o.py / (o.size * o.aspect)));
  const Px = Math.round(o.px / cellW), Py = Math.round(o.py / cellH);
  const mod = (a: number, n: number): number => ((a % n) + n) % n;
  for (let ly = 0; ly < o.h; ly++)
    for (let lx = 0; lx < o.w; lx++) {
      const X = x0 + lx, Y = y0 + ly;
      if (o.clip && !o.clip(X, Y)) continue;
      // worley with separate x/y periods
      const fx = lx / cellW, fy = ly / cellH, ix = Math.floor(fx), iy = Math.floor(fy);
      let f1 = 1e9, f2 = 1e9, id = 0, cx = 0, cy = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const gx = ix + i, gy = iy + j, hx = mod(gx, Px), hy = mod(gy, Py);
          const pxp = (gx + 0.5 + (hash3(hx, hy, o.seed) - 0.5) * 0.75) * cellW;
          const pyp = (gy + 0.5 + (hash3(hx, hy, o.seed + 17) - 0.5) * 0.6) * cellH;
          const dd = Math.hypot((pxp - lx) / 1, (pyp - ly) / 1);
          if (dd < f1) { f2 = f1; f1 = dd; id = hx * 7919 + hy * 104729 + o.seed; cx = pxp; cy = pyp; } else if (dd < f2) f2 = dd;
        }
      const e = f2 - f1;
      if (e < gw) { c.set(X, Y, gap); continue; }
      const dx = (lx - cx) / cellW, dy = (ly - cy) / cellH;
      const near = e < gw + 1.5;
      const tone = hash3(id, 0, o.seed + 3);
      const n = st.length;
      let s = tone < 0.3 ? Math.max(0, n - 4) : tone < 0.8 ? Math.max(0, n - 3) : Math.max(0, n - 2);
      if (near && dx + dy * 1.3 < -0.08) s = Math.min(n - 1, s + 1);
      else if (near && dx + dy * 1.3 > 0.22) s = Math.max(0, s - 1);
      const t = o.tint?.(X, Y, { id, dx, dy, edge: near, step: s });
      c.set(X, Y, t ?? st[s]);
    }
}

/** fbm helper with tiling period. */
export const noise = (x: number, y: number, seed: number, scale: number, period = T): number => fbm(x, y, { seed, scale, octaves: 2, period });
export { worley };
