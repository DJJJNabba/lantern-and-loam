/**
 * Definition helpers that turn drawing code into `SpriteSource`s (what *.art.ts modules default-export).
 * Baking is lazy: nothing is drawn until the sprite store / preview tool calls `bake()`.
 */
import type { AnimDef, BakedSprite, IndexedImage, SpriteMeta, SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, ink, type Ink } from './canvas';
import { ascii, type Legend } from './ascii';
import { outline as outlinePass, type OutlineOpts } from './passes';
import { valueNoise } from './noise';

/** 'bc' bottom-centre (world sprites, default), 'tl' top-left (tiles, icons, UI), 'c' centre (fx), or explicit px. */
export type AnchorSpec = 'bc' | 'tl' | 'c' | [number, number];
const anchorOf = (a: AnchorSpec | undefined, w: number, h: number, dflt: AnchorSpec): [number, number] => {
  const s = a ?? dflt;
  if (Array.isArray(s)) return s;
  return s === 'tl' ? [0, 0] : s === 'c' ? [Math.floor(w / 2), Math.floor(h / 2)] : [Math.floor(w / 2), h];
};

const ID_RE = /^[a-z0-9_]+(\.[a-z0-9_]+)*(@(spring|summer|autumn|winter))?$/;
export function checkId(id: string): void {
  if (!ID_RE.test(id)) throw new Error(`sprite id '${id}' must be dotted lowercase (a-z0-9_), optional @season`);
}

function finish(id: string, w: number, h: number, frames: IndexedImage[], anchor: [number, number], meta?: SpriteMeta, anims?: Record<string, AnimDef>): BakedSprite {
  for (const f of frames) if (f.w !== w || f.h !== h) throw new Error(`sprite '${id}': frame ${f.w}x${f.h} != ${w}x${h}`);
  if (anims)
    for (const [k, a] of Object.entries(anims))
      for (const fi of a.frames) if (fi < 0 || fi >= frames.length) throw new Error(`sprite '${id}': anim '${k}' references frame ${fi}`);
  const s: BakedSprite = { id, w, h, anchor, frames };
  if (meta) s.meta = meta;
  if (anims) s.anims = anims;
  return s;
}

// ---------------------------------------------------------------------------------------------- sprite / sheet

export interface SpriteDef {
  id: string;
  w: number;
  h: number;
  /** Default 'bc' (bottom-centre). */
  anchor?: AnchorSpec;
  meta?: SpriteMeta;
  /** Apply a coloured outline after drawing (leave a 1 px margin). */
  outline?: boolean | OutlineOpts;
  draw(c: PixelCanvas): void;
}

/** A single-frame sprite drawn by code. */
export function sprite(d: SpriteDef): SpriteSource {
  checkId(d.id);
  return {
    id: d.id,
    bake: () => {
      const c = new PixelCanvas(d.w, d.h);
      d.draw(c);
      if (d.outline) outlinePass(c, d.outline === true ? {} : d.outline);
      return finish(d.id, d.w, d.h, [c.toImage()], anchorOf(d.anchor, d.w, d.h, 'bc'), d.meta);
    },
  };
}

export interface SheetDef {
  id: string;
  w: number;
  h: number;
  frames: number;
  anims?: Record<string, AnimDef>;
  anchor?: AnchorSpec;
  meta?: SpriteMeta;
  outline?: boolean | OutlineOpts;
  draw(c: PixelCanvas, frame: number): void;
}

/** A multi-frame sprite (animations, variants, autotile sets). `draw` is called once per frame on a fresh canvas. */
export function sheet(d: SheetDef): SpriteSource {
  checkId(d.id);
  return {
    id: d.id,
    bake: () => {
      const frames: IndexedImage[] = [];
      for (let f = 0; f < d.frames; f++) {
        const c = new PixelCanvas(d.w, d.h);
        d.draw(c, f);
        if (d.outline) outlinePass(c, d.outline === true ? {} : d.outline);
        frames.push(c.toImage());
      }
      return finish(d.id, d.w, d.h, frames, anchorOf(d.anchor, d.w, d.h, 'bc'), d.meta, d.anims);
    },
  };
}

export interface AsciiSpriteDef {
  id: string;
  /** One frame (rows) or several frames (array of rows). All frames must have equal size. */
  rows?: string | readonly string[];
  frames?: ReadonlyArray<string | readonly string[]>;
  legend: Legend;
  anchor?: AnchorSpec;
  meta?: SpriteMeta;
  anims?: Record<string, AnimDef>;
  outline?: boolean | OutlineOpts;
  /** Post-process each frame (shading, glints ...). */
  post?(c: PixelCanvas, frame: number): void;
}

/** A sprite hand-placed as ASCII art. Default anchor 'bc'. */
export function asciiSprite(d: AsciiSpriteDef): SpriteSource {
  checkId(d.id);
  const list = d.frames ?? (d.rows !== undefined ? [d.rows] : []);
  if (!list.length) throw new Error(`asciiSprite '${d.id}': no rows`);
  return {
    id: d.id,
    bake: () => {
      const canv = list.map((r) => ascii(r, d.legend));
      const w = canv[0].w, h = canv[0].h;
      const frames = canv.map((c, i) => {
        if (c.w !== w || c.h !== h) throw new Error(`asciiSprite '${d.id}': frame ${i} is ${c.w}x${c.h}, expected ${w}x${h}`);
        d.post?.(c, i);
        if (d.outline) outlinePass(c, d.outline === true ? {} : d.outline);
        return c.toImage();
      });
      return finish(d.id, w, h, frames, anchorOf(d.anchor, w, h, 'bc'), d.meta, d.anims);
    },
  };
}

/** Item icon: 16x16, top-left anchor, coloured outline by default. Draw within the central 14x14. */
export function icon(d: { id: string; draw(c: PixelCanvas): void; outline?: boolean | OutlineOpts; meta?: SpriteMeta; size?: number }): SpriteSource {
  const s = d.size ?? 16;
  return sprite({ id: d.id, w: s, h: s, anchor: 'tl', meta: d.meta, outline: d.outline ?? true, draw: d.draw });
}

/** `<id>@<season>` */
export const seasonId = (id: string, season: string): string => `${id}@${season}`;

// ---------------------------------------------------------------------------------------------- dual-grid tileset

export interface EdgeProfile {
  /** Edge wobble amplitude (0..0.49). Default 0.4. */
  amp?: number;
  /** Wobble feature size px. Default 4. */
  scale?: number;
  seed?: number;
  /** Inside the terrain, along NORTH-facing boundary, outermost first (lit lip / blade tips). */
  top?: Ink[];
  /** Inside, along SOUTH-facing boundary, outermost first. */
  bottom?: Ink[];
  /** Inside, along west/east boundaries, outermost first. */
  side?: Ink[];
  /** OUTSIDE the terrain, below a south-facing boundary (turf thickness / bank face), nearest first. Max 3. */
  lip?: Ink[];
  /** Extra fill at the centre of diagonal (saddle) masks so diagonal corners connect. Default 0.12. */
  connect?: number;
}

export interface DualTilesetDef {
  id: string;
  /** Paint a full tile (size x size) for variant v. Must tile seamlessly with itself and other variants. */
  fill(c: PixelCanvas, variant: number): void;
  /** Number of fill variants. Frames = 16 * variants; frame = variant * 16 + mask. Default 1. */
  variants?: number;
  edge?: EdgeProfile;
  meta?: SpriteMeta;
  /** Tile size, default 16. */
  size?: number;
  /** Post-process each frame (mask, variant). */
  post?(c: PixelCanvas, mask: number, variant: number, inside: Mask): void;
}

const sat = (t: number, band: number): number => {
  const u = Math.max(0, Math.min(1, (t - band) / (1 - 2 * band)));
  return u * u * (3 - 2 * u);
};

/**
 * Inside test for a dual-grid display tile. Corner bits TL=1, TR=2, BL=4, BR=8. Coordinates may lie up to 3 px outside
 * the tile: the field there depends only on the shared edge corners, so neighbouring tiles agree pixel-for-pixel.
 */
export function dualInside(mask: number, px: number, py: number, e: EdgeProfile = {}, size = 16): boolean {
  if (mask === 0) return false;
  if (mask === 15) return true;
  const band = 3 / size;
  const wx = sat((px + 0.5) / size, band), wy = sat((py + 0.5) / size, band);
  const TL = mask & 1 ? 1 : 0, TR = mask & 2 ? 1 : 0, BL = mask & 4 ? 1 : 0, BR = mask & 8 ? 1 : 0;
  let f = TL * (1 - wx) * (1 - wy) + TR * wx * (1 - wy) + BL * (1 - wx) * wy + BR * wx * wy;
  if (mask === 9 || mask === 6) f += (e.connect ?? 0.12) * 16 * wx * (1 - wx) * wy * (1 - wy);
  const sc = e.scale ?? 4, seed = e.seed ?? 7;
  const n = valueNoise(px, py, { seed, scale: sc, period: size }) * 0.7 + valueNoise(px, py, { seed: seed + 3, scale: sc / 2, period: size }) * 0.3;
  // stretch the noise (value noise clusters around 0.5) and keep |offset| < 0.5 so the 3 px edge bands stay exact
  const amp = Math.min(0.49, e.amp ?? 0.4);
  return f + Math.max(-1, Math.min(1, (n - 0.5) * 3.2)) * amp > 0.5;
}

/** Draw one dual-grid frame: fill texture clipped to the organic mask, plus the edge profile. */
export function dualFrame(full: PixelCanvas, mask: number, e: EdgeProfile = {}, size = 16): { canvas: PixelCanvas; inside: Mask } {
  const c = new PixelCanvas(size, size);
  const raw = (x: number, y: number): boolean => dualInside(mask, x, y, e, size);
  // majority smoothing removes 1 px teeth and notches; it only looks 1 px around, so seams stay consistent
  const I = (x: number, y: number): boolean => {
    const k = (raw(x - 1, y) ? 1 : 0) + (raw(x + 1, y) ? 1 : 0) + (raw(x, y - 1) ? 1 : 0) + (raw(x, y + 1) ? 1 : 0);
    return raw(x, y) ? k >= 2 : k >= 3;
  };
  const inside = Mask.fromFn(size, size, I);
  c.blit(full, 0, 0, { mask: inside });
  const top = (e.top ?? []).map(ink), bottom = (e.bottom ?? []).map(ink), side = (e.side ?? []).map(ink), lip = (e.lip ?? []).map(ink);
  if (mask !== 15)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (I(x, y)) {
          let done = false;
          for (let k = 0; k < bottom.length && !done; k++) if (!I(x, y + k + 1)) { c.set(x, y, bottom[k]); done = true; }
          for (let k = 0; k < top.length && !done; k++) if (!I(x, y - k - 1)) { c.set(x, y, top[k]); done = true; }
          for (let k = 0; k < side.length && !done; k++) if (!I(x - k - 1, y) || !I(x + k + 1, y)) { c.set(x, y, side[k]); done = true; }
        } else {
          for (let k = 0; k < Math.min(3, lip.length); k++) {
            if (I(x, y - k - 1)) { c.set(x, y, lip[k]); break; }
          }
        }
      }
  return { canvas: c, inside };
}

/** Dual-grid terrain set: 16 corner-mask frames per variant (frame = variant*16 + mask; TL=1 TR=2 BL=4 BR=8). */
export function tileset(d: DualTilesetDef): SpriteSource {
  checkId(d.id);
  const size = d.size ?? 16, variants = d.variants ?? 1;
  return {
    id: d.id,
    bake: () => {
      const frames: IndexedImage[] = [];
      for (let v = 0; v < variants; v++) {
        const full = new PixelCanvas(size, size);
        d.fill(full, v);
        for (let m = 0; m < 16; m++) {
          const { canvas, inside } = dualFrame(full, m, d.edge, size);
          d.post?.(canvas, m, v, inside);
          frames.push(canvas.toImage());
        }
      }
      return finish(d.id, size, size, frames, [0, 0], { ...d.meta, autotile: 'dual', variants });
    },
  };
}

// ---------------------------------------------------------------------------------------------- walls

export interface WallSetDef {
  id: string;
  /** Face height in tiles (rows). Default 2. */
  rows?: number;
  /** Number of mid pieces (default 4). The strip texture must repeat every `16 * mids` px (passed as `period`). */
  mids?: number;
  /**
   * Draw a wall strip of `c.w` x `c.h` px (c.h = rows*16). `ends.left/right` say whether the strip ends there.
   * Use `period` as the horizontal tiling period of every texture you draw so mid pieces join seamlessly.
   */
  draw(c: PixelCanvas, ends: { left: boolean; right: boolean; period: number }): void;
  meta?: SpriteMeta;
  outline?: boolean | OutlineOpts;
}

/**
 * Wall / terrace set. Frames are row-major: frame = row * cols + col, with cols =
 * [left, mid0 .. mid(n-1), right, single]. Pick mid piece `tx mod mids` so neighbours join seamlessly.
 * meta.wall = { rows, mids, cols: string[] }.
 */
export function wallSet(d: WallSetDef): SpriteSource {
  checkId(d.id);
  const rows = d.rows ?? 2, mids = d.mids ?? 4, T = 16, H = rows * T, P = mids * T;
  const cols = ['left', ...Array.from({ length: mids }, (_, i) => `mid${i}`), 'right', 'single'];
  return {
    id: d.id,
    bake: () => {
      const strip = (w: number, left: boolean, right: boolean): PixelCanvas => {
        const c = new PixelCanvas(w, H);
        d.draw(c, { left, right, period: P });
        if (d.outline) outlinePass(c, d.outline === true ? {} : d.outline);
        return c;
      };
      // strips are P + 16 wide so x and x+P carry the same texture: left = [0,16), mid i = [16i, 16i+16), right = [P, P+16)
      const open = strip(P + T, false, false), lend = strip(P + T, true, false), rend = strip(P + T, false, true), single = strip(T, true, true);
      const src: Array<[PixelCanvas, number]> = [[lend, 0], ...Array.from({ length: mids }, (_, i): [PixelCanvas, number] => [open, i * T]), [rend, P], [single, 0]];
      const frames: IndexedImage[] = [];
      for (let r = 0; r < rows; r++) for (const [c, x] of src) frames.push(c.sub(x, r * T, T, T).toImage());
      return finish(d.id, T, T, frames, [0, 0], { ...d.meta, wall: { rows, mids, cols } });
    },
  };
}

// ---------------------------------------------------------------------------------------------- connects

/** 4-bit "connects" variants (fences, flumes, paths): frame = mask with N=1, E=2, S=4, W=8. */
export function connects(d: { id: string; w?: number; h?: number; anchor?: AnchorSpec; meta?: SpriteMeta; outline?: boolean | OutlineOpts; draw(c: PixelCanvas, m: { n: boolean; e: boolean; s: boolean; w: boolean; mask: number }): void }): SpriteSource {
  const w = d.w ?? 16, h = d.h ?? 16;
  return sheet({
    id: d.id, w, h, frames: 16, anchor: d.anchor ?? 'bc', outline: d.outline, meta: { ...d.meta, connects: true },
    draw: (c, f) => d.draw(c, { n: !!(f & 1), e: !!(f & 2), s: !!(f & 4), w: !!(f & 8), mask: f }),
  });
}

/** Bake a list of sources, collecting errors instead of throwing (used by the store and the preview tool). */
export function bakeAll(srcs: readonly SpriteSource[], onError?: (id: string, e: unknown) => void): BakedSprite[] {
  const out: BakedSprite[] = [];
  for (const s of srcs) {
    try {
      out.push(s.bake());
    } catch (e) {
      onError?.(s.id, e);
    }
  }
  return out;
}
