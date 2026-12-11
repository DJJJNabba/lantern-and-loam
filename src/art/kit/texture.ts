/**
 * Seeded texture generators. Each paints into a region of a canvas (default: whole canvas), optionally clipped to a
 * mask, and TILES SEAMLESSLY across the region when `wrap` is true (default true): use that for terrain fills.
 * Colours come from ramps; each generator documents which steps it uses so you can shift them with `from`.
 */
import { Mask, PixelCanvas, ink, type Ink } from './canvas';
import { fbm, hash3, rng, valueNoise, worley, bayer4 } from './noise';
import { KEY_LIGHT, lightValue, quantize, rampInks, type Vec3 } from './shade';
import { ramp as paletteRamp } from '../palette';

export interface TexOpts {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  seed?: number;
  /** Tile seamlessly across the region (default true). */
  wrap?: boolean;
  /** Only paint where set (canvas coordinates). */
  mask?: Mask;
  /** Ramp override (generator-specific default). */
  ramp?: string;
  /** Horizontal tiling period override in px (e.g. 32 for wall strips that must repeat every two tiles). */
  period?: number;
}

interface Region { x: number; y: number; w: number; h: number; seed: number; wrap: boolean; mask?: Mask }
const region = (c: PixelCanvas, o: TexOpts): Region => ({
  x: o.x ?? 0, y: o.y ?? 0, w: o.w ?? c.w, h: o.h ?? c.h, seed: o.seed ?? 1, wrap: o.wrap ?? true, mask: o.mask,
});
const wrapN = (v: number, n: number): number => ((v % n) + n) % n;
/** Plot into region-local coords (wrapping when enabled). */
const plotter = (c: PixelCanvas, r: Region) => (lx: number, ly: number, col: Ink): void => {
  if (r.wrap) { lx = wrapN(lx, r.w); ly = wrapN(ly, r.h); } else if (lx < 0 || ly < 0 || lx >= r.w || ly >= r.h) return;
  const x = r.x + lx, y = r.y + ly;
  if (r.mask && !r.mask.has(x, y)) return;
  c.set(x, y, col);
};
const eachPx = (r: Region, fn: (lx: number, ly: number, x: number, y: number) => void): void => {
  for (let ly = 0; ly < r.h; ly++)
    for (let lx = 0; lx < r.w; lx++) {
      const x = r.x + lx, y = r.y + ly;
      if (r.mask && !r.mask.has(x, y)) continue;
      fn(lx, ly, x, y);
    }
};
/** Largest divisor-friendly period for noise of the given scale. */
const per = (r: Region, scale: number, axis: 'w' | 'h' = 'w'): number | undefined => (r.wrap ? Math.max(scale, Math.round(r[axis] / scale) * scale) : undefined);

// ---------------------------------------------------------------------------------------------- generic

/** Stepped noise fill: value noise quantised onto ramp steps [from..to]. `dither` softens transitions (big areas only). */
export function noiseFill(c: PixelCanvas, o: TexOpts & { ramp: string; from?: number; to?: number; scale?: number; octaves?: number; dither?: number; bias?: number }): PixelCanvas {
  const r = region(c, o), inks = rampInks(o.ramp, o.from, o.to), sc = o.scale ?? 8;
  eachPx(r, (lx, ly, x, y) => {
    const v = fbm(lx, ly, { seed: r.seed, scale: sc, octaves: o.octaves ?? 2, period: per(r, sc) }) + (o.bias ?? 0);
    c.set(x, y, inks[quantize(Math.max(0, Math.min(1, (v - 0.25) * 2)), inks.length, x, y, o.dither ?? 0)]);
  });
  return c;
}

// ---------------------------------------------------------------------------------------------- ground

/** Random point inside the region, `m` px away from its border (so details never cross a tile seam). */
const inner = (R: ReturnType<typeof rng>, r: Region, m: number): [number, number] => [R.int(m, Math.max(m, r.w - 1 - m)), R.int(m, Math.max(m, r.h - 1 - m))];

export interface GroundOpts extends TexOpts {
  /** Detail clusters per 16x16. */
  tufts?: number;
  /** Soft low-contrast patches (only for big regions; on 16 px tiles they show the grid). Default false. */
  patches?: boolean;
  /** Keep details this many px from the region border (use 2 for terrain tiles with variants). Default 2. */
  margin?: number;
  /** Extra accent pixels (flowers, clover) per 16x16 and their inks. */
  flowers?: Ink[];
  flowerDensity?: number;
}

/**
 * Meadow grass: flat base (step 2) + blade tufts, each a deliberate 3-5 px cluster (light tips over a dark root).
 * Steps used: 1 (roots/notches), 2 (base), 3-4 (blades), 5 (rare sunlit tips).
 */
export function grass(c: PixelCanvas, o: GroundOpts & { base?: number } = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'grass'), put = plotter(c, r), m = o.margin ?? 2;
  const base = o.base ?? 3;
  eachPx(r, (lx, ly, x, y) => {
    let s = base;
    if (o.patches) s = fbm(lx, ly, { seed: r.seed, scale: 16, octaves: 2, period: per(r, 16) }) > 0.58 ? base + 1 : base;
    c.set(x, y, rp[s]);
  });
  // tufts come in small groups (1-3 close together) so the field has rhythm instead of an even sprinkle
  const R = rng(r.seed * 7 + 3), n = Math.round((r.w * r.h) / 256 * (o.tufts ?? 3));
  for (let i = 0; i < n; ) {
    const [gx, gy] = inner(R, r, m + 1), k = R.int(1, 3);
    for (let j = 0; j < k && i < n; j++, i++) {
      const tx = gx + R.int(-3, 3), ty = gy + R.int(-2, 2);
      stamp(put, tx - 2, ty - 2, R.pick(GRASS_TUFTS), rp, base);
    }
  }
  if (o.flowers?.length) {
    const nf = Math.round((r.w * r.h) / 256 * (o.flowerDensity ?? 1));
    for (let i = 0; i < nf; i++) {
      const [tx, ty] = inner(R, r, m);
      const f = R.pick(o.flowers);
      put(tx, ty, f); put(tx + 1, ty, f); put(tx, ty - 1, f);
      put(tx + 1, ty + 1, rp[Math.max(0, base - 2)]);
      put(tx, ty + 1, rp[Math.max(0, base - 1)]);
    }
  }
  return c;
}

/**
 * Grass tuft stamps. Digits are steps RELATIVE to the base step (+1 lighter, -1 darker); '.' = untouched.
 * Each tuft: lit blade tips at the top-left, darker body, a dark root line at the bottom-right.
 */
export const GRASS_TUFTS: readonly string[][] = [
  ['..+..', '.+0+.', '+0-0.', '.--..'],
  ['.+...', '.0+.+', '-00+.', '.--..'],
  ['...+.', '+.+0.', '0+0-.', '-.-..'],
  ['.+.+.', '.00-.', '..-..'],
  ['+....', '0+...', '-0...', '.-...'],
];

/** Stamp a relative-step pattern ('+'= +1, '0' = base, '-' = -1, '=' = -2, '*' = +2). */
export function stamp(put: (x: number, y: number, c: Ink) => void, x: number, y: number, rows: readonly string[], rp: readonly number[], base: number): void {
  const off: Record<string, number> = { '+': 1, '0': 0, '-': -1, '=': -2, '*': 2 };
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const d = off[row[i]];
      if (d === undefined) continue;
      put(x + i, y + j, rp[Math.max(0, Math.min(rp.length - 1, base + d))]);
    }
  });
}

/**
 * Bare soil / dirt path: flat base (step 3), clods (lit top, dark underside), dark pits and a rare pebble.
 * Steps used: 1-4 of `earth` + stone.
 */
export function soil(c: PixelCanvas, o: GroundOpts & { pebbles?: number } = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'earth'), st = paletteRamp('stone'), put = plotter(c, r), m = o.margin ?? 2;
  eachPx(r, (lx, ly, x, y) => {
    let s = 3;
    if (o.patches) s = fbm(lx, ly, { seed: r.seed, scale: 16, octaves: 2, period: per(r, 16) }) > 0.6 ? 4 : 3;
    c.set(x, y, rp[s]);
  });
  const R = rng(r.seed * 13 + 5);
  const nc = Math.round((r.w * r.h) / 256 * (o.tufts ?? 4));
  for (let i = 0; i < nc; i++) {
    const [tx, ty] = inner(R, r, m), k = R.int(0, 3);
    if (k === 0) { put(tx, ty, rp[4]); put(tx + 1, ty, rp[4]); put(tx, ty + 1, rp[2]); put(tx + 1, ty + 1, rp[2]); } // clod
    else if (k === 1) { put(tx, ty, rp[4]); put(tx, ty + 1, rp[2]); } // small clod
    else if (k === 2) { put(tx, ty, rp[2]); put(tx + 1, ty, rp[2]); } // pit / crack
    else { put(tx, ty, rp[2]); put(tx + 1, ty + 1, rp[2]); put(tx + 2, ty + 1, rp[2]); } // crack
  }
  const np = Math.round((r.w * r.h) / 256 * (o.pebbles ?? 0.5) + R.next() * 0.6);
  for (let i = 0; i < np; i++) {
    const [tx, ty] = inner(R, r, m);
    put(tx, ty, st[4]); put(tx + 1, ty, st[3]); put(tx, ty + 1, st[2]); put(tx + 1, ty + 1, rp[2]);
  }
  return c;
}

// ---------------------------------------------------------------------------------------------- stone

export interface StoneOpts extends TexOpts {
  /** Mean stone width px. Default 7. */
  size?: number;
  /** Stone height / width. Default 0.6 (laid courses). */
  aspect?: number;
  /** Gap width px. Default 1.1. */
  gap?: number;
  /** Gap colour. Default stone.0. */
  mortar?: Ink;
  /** 0..1 moss coverage on stone tops. */
  moss?: number;
  /** Steps of the ramp used for stone bodies (dark..light). Default [1,2,3,4,5]. */
  steps?: number[];
}

/** Dry-stone / rubble wall: irregular stones with lit top-left bevels, dark bottom-right bevels, dark gaps, optional moss. */
export function stoneWall(c: PixelCanvas, o: StoneOpts = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'stone');
  const steps = (o.steps ?? [1, 2, 3, 4, 5]).map((s) => rp[s]);
  const size = o.size ?? 7, asp = o.aspect ?? 0.6, gap = o.gap ?? 1.1, mortar = ink(o.mortar ?? rp[0]);
  const moss = paletteRamp('moss');
  const per2 = o.period ?? (r.wrap ? r.w : undefined);
  eachPx(r, (lx, ly, x, y) => {
    const wv = worley(lx, ly, { seed: r.seed, scale: size, aspect: asp, period: per2, jitter: 0.7 });
    const e = wv.f2 - wv.f1;
    if (e < gap) { c.set(x, y, mortar); return; }
    // bevel: direction from stone centre, distance to edge
    const dx = (lx - wv.cx) / size, dy = (ly - wv.cy) / (size * asp);
    const edgeNear = e < gap + 1.6;
    const tone = hash3(wv.id, 0, r.seed);
    let s = tone < 0.3 ? 1 : tone < 0.8 ? 2 : 3; // body step index into steps (0..4)
    if (edgeNear && dx + dy * 1.4 < -0.05) s = Math.min(4, s + 1); // lit top-left bevel
    else if (edgeNear && dx + dy * 1.4 > 0.25) s = Math.max(0, s - 1); // shaded bottom-right bevel
    let col = steps[s];
    if (o.moss && dy < -0.05) {
      const m = fbm(lx, ly, { seed: r.seed + 9, scale: 8, period: per2 });
      if (m > 1 - o.moss * 0.7) col = moss[s >= 3 ? 4 : s >= 2 ? 3 : 2];
    }
    c.set(x, y, col);
  });
  return c;
}

/** Cobbles / stepping-stone path: rounded stones on a soil/grout bed. */
export function cobbles(c: PixelCanvas, o: StoneOpts & { bed?: Ink } = {}): PixelCanvas {
  return stoneWall(c, { aspect: 0.8, size: 6, gap: 1.6, mortar: o.bed ?? 'earth.1', ...o });
}

// ---------------------------------------------------------------------------------------------- wood

export interface PlankOpts extends TexOpts {
  /** Board thickness px. Default 4. */
  board?: number;
  dir?: 'h' | 'v';
  /** Board steps (dark..light) used for bodies. Default [2,3,4]. */
  steps?: number[];
  /** Probability of a butt joint per board per 16 px. */
  joints?: number;
}

/** Planks with seams, top-lit board edges, grain streaks and knots. */
export function planks(c: PixelCanvas, o: PlankOpts = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'wood'), bt = o.board ?? 4, vert = o.dir === 'v';
  const steps = (o.steps ?? [2, 3, 4]).map((s) => rp[s]);
  const L = vert ? r.h : r.w;
  eachPx(r, (lx, ly, x, y) => {
    const a = vert ? lx : ly, along = vert ? ly : lx; // a = across boards
    const bi = Math.floor(a / bt), inb = a - bi * bt;
    const tone = hash3(bi, 3, r.seed);
    let s = tone < 0.33 ? 0 : tone < 0.8 ? 1 : 2;
    // butt joint position for this board
    const jx = Math.floor(hash3(bi, 7, r.seed) * L);
    const hasJoint = hash3(bi, 9, r.seed) < (o.joints ?? 0.5);
    if (hasJoint && along === jx) { c.set(x, y, rp[1]); return; }
    if (inb === bt - 1) { c.set(x, y, rp[1]); return; } // seam (shadow side of the board)
    if (inb === 0) s = Math.min(2, s + 1); // lit edge
    // grain: thin streaks of a darker step following the board
    const g = valueNoise(along * 0.5, a * 3 + bi * 11, { seed: r.seed + 5, scale: 4, period: r.wrap ? Math.round(L / 2 / 4) * 4 || undefined : undefined });
    if (inb > 0 && g > 0.72) s = Math.max(0, s - 1);
    c.set(x, y, steps[s]);
  });
  return c;
}

/** Wood grain on a single beam/post area (no seams): streaky value noise on steps. */
export function woodGrain(c: PixelCanvas, o: TexOpts & { dir?: 'h' | 'v'; steps?: number[] } = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'wood'), vert = o.dir === 'v';
  const steps = (o.steps ?? [1, 2, 3]).map((s) => rp[s]);
  eachPx(r, (lx, ly, x, y) => {
    const along = vert ? ly : lx, a = vert ? lx : ly;
    const g = valueNoise(along * 0.25, a * 2.2, { seed: r.seed, scale: 2 });
    c.set(x, y, steps[g > 0.7 ? 0 : g < 0.3 ? 2 : 1]);
  });
  return c;
}

// ---------------------------------------------------------------------------------------------- roofs

export interface RoofOpts extends TexOpts {
  /** Tile course height px. Default 4. */
  row?: number;
  /** Tile width px. Default 6. */
  tile?: number;
  /** 'slate' = overlapping flat shingles; 'channel' = rounded tile columns. */
  style?: 'slate' | 'channel';
  /** Ramp steps dark..light used. Default [1,2,3,4]. */
  steps?: number[];
}

/** Roof tiles. Each course: lit upper face, a dark drip shadow line under the course above. */
export function roofTiles(c: PixelCanvas, o: RoofOpts = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'slate');
  const st = (o.steps ?? [1, 2, 3, 4]).map((s) => rp[s]);
  const rh = o.row ?? 4, tw = o.tile ?? 6;
  eachPx(r, (lx, ly, x, y) => {
    const row = Math.floor(ly / rh), iy = ly - row * rh;
    if (o.style === 'channel') {
      // vertical rounded channels; course lines are thin bands
      const ix = wrapN(lx, tw);
      const u = (ix + 0.5) / tw * 2 - 1;
      let s = u < -0.4 ? 3 : u < 0.25 ? 2 : u < 0.7 ? 1 : 0;
      if (iy === rh - 1) s = Math.max(0, s - 1);
      if (iy === 0) s = Math.min(3, s + (u < 0.4 ? 1 : 0));
      c.set(x, y, st[s]);
      return;
    }
    const off = (row % 2) * Math.floor(tw / 2);
    const col = Math.floor((lx + off) / tw), ix = wrapN(lx + off, tw);
    const tone = hash3(col, row, r.seed);
    let s = tone < 0.25 ? 1 : tone < 0.85 ? 2 : 3;
    if (iy === 0) s = 0; // shadow cast by the course above
    else if (iy === 1) s = Math.min(3, s + 1); // lit top lip
    if (ix === tw - 1 && iy > 0) s = Math.max(0, s - 1); // side gap
    c.set(x, y, st[s]);
  });
  return c;
}

/** Thatch / straw bundles: rows of short vertical strands with dark row shadows. */
export function thatch(c: PixelCanvas, o: TexOpts & { row?: number } = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'straw'), rh = o.row ?? 5;
  eachPx(r, (lx, ly, x, y) => {
    const row = Math.floor(ly / rh), iy = ly - row * rh;
    const strand = hash3(lx, row, r.seed);
    const len = 2 + Math.floor(hash3(lx, row, r.seed + 1) * (rh - 1));
    let s = strand < 0.3 ? 1 : strand < 0.75 ? 2 : 3;
    if (iy >= len) s = Math.max(0, s - 1);
    if (iy === rh - 1) s = 0;
    c.set(x, y, rp[s]);
  });
  return c;
}

// ---------------------------------------------------------------------------------------------- foliage

export interface LeafOpts {
  ramp?: string;
  /** Ramp steps dark..light. Default the whole ramp. */
  steps?: number[];
  /** 0..1 light level of this clump within the whole form (picks its base step). Default 0.5. */
  level?: number;
  /** Horizontal stretch (1 = round; 1.6 = drooping frond). Default 1. */
  stretch?: number;
  seed?: number;
  /** Notch the rim with leaf-tip pixels for an organic silhouette. Default true. */
  notch?: boolean;
  /** Lit crescent size (0..1). Default 0.3. */
  lit?: number;
}

/**
 * One leaf clump with a readable cluster structure: base step from `level`, a lit crescent on its upper-left, and a
 * dark rim on its lower-right that separates it from the clump behind. Returns the clump's mask.
 */
export function leafCluster(c: PixelCanvas, cx: number, cy: number, rad: number, o: LeafOpts = {}): Mask {
  const rp = paletteRamp(o.ramp ?? 'leaf');
  const st = (o.steps ?? rp.map((_, i) => i)).map((s) => rp[s]);
  const n = st.length, m = new Mask(c.w, c.h), seed = o.seed ?? 1;
  const rx = rad * (o.stretch ?? 1), ry = rad * 0.85;
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++)
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      const ang = Math.atan2(dy, dx);
      const wob = o.notch === false ? 0 : (hash3(Math.floor((ang + Math.PI) * 2.6), 0, seed) - 0.5) * 0.36;
      if (dx * dx + dy * dy <= (1 + wob) * (1 + wob)) m.set(x, y);
    }
  const lvl = Math.max(0, Math.min(1, o.level ?? 0.5));
  // the top step is reserved for crescents/tips: a clump body never uses the lightest step
  const b = Math.max(1, Math.min(n - 3, Math.round(lvl * (n - 2))));
  const litT = 1 - (o.lit ?? 0.3) * 2;
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const r = Math.sqrt(u * u + v * v);
    const facing = -(u * 0.6 + v * 0.8) / Math.max(0.35, r); // +1 towards the light
    let s = b;
    if (facing > litT && r > 0.2) s = b + 1;
    if (facing > 0.88 && r > 0.6 && lvl > 0.72) s = b + 2; // sunlit tips on the brightest clumps only
    if (facing < -0.25 && r > 0.6) s = b - 1; // shadow rim (lower-right)
    if (facing < -0.55 && r > 0.85) s = b - 2;
    c.set(x, y, st[Math.max(0, Math.min(n - 1, s))]);
  });
  return m;
}

export interface CanopyOpts extends LeafOpts {
  /** Clump radius px. Default 5. */
  clump?: number;
  /** Spacing between clump centres as a fraction of the radius. Default 1.1. */
  spacing?: number;
  /** How strongly the whole-form light decides each clump's level (0..1). Default 1. */
  form?: number;
  /** Brightness bias added to every clump's level. */
  bias?: number;
}

/**
 * Fill a canopy-shaped mask with overlapping leaf clumps, back (top) to front (bottom). Each clump's level comes from
 * the whole canopy's ellipsoid lit from the upper-left, so the canopy reads as ONE lit form built of clusters.
 * Paint the interior dark first (e.g. `c.paintMask(shape.shrink(2), 'leaf.0')`) so gaps read as depth.
 */
export function canopy(c: PixelCanvas, shape: Mask, o: CanopyOpts = {}): Mask {
  const b = shape.bounds();
  const out = new Mask(c.w, c.h);
  if (!b) return out;
  const rad = o.clump ?? 5, sp = rad * (o.spacing ?? 1.1), R = rng(o.seed ?? 1);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2, ry = b.h / 2;
  const centres: [number, number, number][] = [];
  let row = 0;
  for (let y = b.y + rad * 0.5; y <= b.y + b.h - rad * 0.3; y += sp * 0.72, row++)
    for (let x = b.x + rad * 0.5 + (row % 2) * sp * 0.5; x <= b.x + b.w - rad * 0.3; x += sp) {
      const jx = x + R.range(-1, 1) * rad * 0.3, jy = y + R.range(-1, 1) * rad * 0.25;
      if (shape.has(Math.floor(jx), Math.floor(jy))) centres.push([jx, jy, rad * R.range(0.8, 1.15)]);
    }
  centres.sort((a, b2) => a[1] - b2[1]);
  const grown = shape.grow(1);
  const prev = c.clip;
  c.clip = prev ? prev.intersect(grown) : grown;
  try {
    for (const [x, y, r] of centres) {
      const u = (x - cx) / rx, v = (y - cy) / ry;
      const g = lightValue([u, v, Math.sqrt(Math.max(0.05, 1 - Math.min(1, u * u + v * v)))], { ambient: 0.05 });
      const level = 0.44 + (g - 0.5) * (o.form ?? 1) * 1.05 + (o.bias ?? 0) + R.range(-0.06, 0.06);
      const m = leafCluster(c, x, y, r, { ...o, level, seed: R.int(0, 1e6) });
      for (let i = 0; i < m.data.length; i++) if (m.data[i] && grown.data[i]) out.data[i] = 1;
    }
  } finally {
    c.clip = prev;
  }
  return out;
}

/**
 * A single leaf (lens shape) from base (ax,ay) to tip (bx,by), `width` px at its widest. Classic two-tone read: the
 * half facing the light is one step lighter than the other half, with a pale midrib. Returns the leaf mask.
 */
export function leafShape(c: PixelCanvas, ax: number, ay: number, bx: number, by: number, width: number, o: { ramp?: string; steps?: [number, number, number, number]; vein?: boolean } = {}): Mask {
  const rp = paletteRamp(o.ramp ?? 'leaf');
  const [dark, mid, light, vein] = (o.steps ?? [1, 2, 3, 4]).map((s) => rp[s]);
  const len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len;
  // which side of the midrib faces the upper-left light?
  const nx = -uy, ny = ux, litSide = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
  const m = new Mask(c.w, c.h);
  const x0 = Math.floor(Math.min(ax, bx) - width), x1 = Math.ceil(Math.max(ax, bx) + width);
  const y0 = Math.floor(Math.min(ay, by) - width), y1 = Math.ceil(Math.max(ay, by) + width);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay;
      const t = (px * ux + py * uy) / len, d = px * nx + py * ny;
      if (t < 0 || t > 1) continue;
      const half = (width / 2) * Math.sin(Math.PI * Math.pow(t, 0.8));
      if (Math.abs(d) > half) continue;
      m.set(x, y);
      const onRib = Math.abs(d) < 0.5 && t > 0.08 && t < 0.85;
      c.set(x, y, onRib && o.vein !== false ? vein : Math.sign(d || 1) === litSide ? light : Math.abs(d) > half - 1 ? dark : mid);
    }
  return m;
}

// ---------------------------------------------------------------------------------------------- water, cloth, paper

/** Water surface: flat base with short ripple highlights (step 3 dash with a step 4 crest). `frame` animates them. */
export function waterSurface(c: PixelCanvas, o: GroundOpts & { frame?: number; frames?: number } = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'water'), put = plotter(c, r), m = o.margin ?? 2;
  eachPx(r, (_lx, _ly, x, y) => c.set(x, y, rp[2]));
  const R = rng(r.seed + 31), n = Math.round((r.w * r.h) / 256 * (o.tufts ?? 2.5)), f = o.frame ?? 0, nf = o.frames ?? 1;
  for (let i = 0; i < n; i++) {
    const [tx, ty] = inner(R, r, m + 1), len = R.int(3, 5), ph = R.next();
    const shift = Math.round(Math.sin((f / nf + ph) * Math.PI * 2));
    for (let k = 0; k < len; k++) put(tx + k + shift - 1, ty, k === 1 ? rp[4] : rp[3]);
  }
  return c;
}

/** Plain-weave fabric: checker of two adjacent steps with a slight slub noise. */
export function fabric(c: PixelCanvas, o: TexOpts & { steps?: [number, number] } = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'cloth'), [a, b] = o.steps ?? [2, 3];
  eachPx(r, (lx, ly, x, y) => {
    const slub = hash3(lx >> 2, ly, r.seed) > 0.9;
    c.set(x, y, rp[((lx + ly) & 1) === 0 && !slub ? b : a]);
  });
  return c;
}

/** Mulberry paper: flat light step with sparse soft fibres (keep it quiet: UI text sits on it). */
export function paperFibre(c: PixelCanvas, o: TexOpts & { step?: number; fibres?: number } = {}): PixelCanvas {
  const r = region(c, o), rp = paletteRamp(o.ramp ?? 'paper'), base = o.step ?? 3, put = plotter(c, r);
  eachPx(r, (_lx, _ly, x, y) => c.set(x, y, rp[base]));
  const R = rng(r.seed + 77), n = Math.round((r.w * r.h) / 256 * (o.fibres ?? 2));
  for (let i = 0; i < n; i++) {
    let fx = R.int(0, r.w - 1), fy = R.int(0, r.h - 1);
    const len = R.int(2, 5), dir = R.chance(0.5) ? 1 : -1, col = R.chance(0.6) ? rp[base - 1] : rp[Math.min(rp.length - 1, base + 1)];
    for (let k = 0; k < len; k++) {
      put(fx, fy, col);
      fx += 1;
      if (R.chance(0.35)) fy += dir;
    }
  }
  return c;
}

/** Light helper for scattering detail: deterministic pseudo-random points with a minimum spacing (Poisson-ish). */
export function scatter(w: number, h: number, count: number, minDist: number, seed = 1): [number, number][] {
  const R = rng(seed), pts: [number, number][] = [];
  for (let tries = 0; pts.length < count && tries < count * 40; tries++) {
    const p: [number, number] = [R.int(0, w - 1), R.int(0, h - 1)];
    if (pts.every((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 >= minDist * minDist)) pts.push(p);
  }
  return pts;
}

export { KEY_LIGHT, bayer4 };
