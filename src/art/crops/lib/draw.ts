/**
 * Crop drawing helpers (not an art module). Every helper paints palette names into a PixelCanvas with light from the
 * upper-left. Coordinates: 16x32 crop frame, ground (stem base) at row GY, centre column CX.
 */
import { Mask, PixelCanvas, glint, leafShape, shadeBlob, type Ink } from '@/art/kit';

/** Stem-base row (the soil surface where a field plant stands). */
export const GY = 27;
/** Centre column for 1 px stems (the frame is 16 wide: columns 7|8 straddle the middle). */
export const CX = 7;

export type Pt = readonly [number, number];
const R = (v: number): number => Math.round(v);

// ---------------------------------------------------------------------------------------------- lines

/** 1 px polyline through points. */
export function poly(c: PixelCanvas, pts: readonly Pt[], col: Ink): void {
  for (let i = 1; i < pts.length; i++) c.line(R(pts[i - 1][0]), R(pts[i - 1][1]), R(pts[i][0]), R(pts[i][1]), col);
  if (pts.length === 1) c.set(R(pts[0][0]), R(pts[0][1]), col);
}

/** Quadratic curve from a to b bending through control k, 1 px. Returns the sampled points. */
export function curve(c: PixelCanvas, a: Pt, k: Pt, b: Pt, col: Ink | ((t: number) => Ink)): Pt[] {
  const pts: Pt[] = [];
  const n = Math.max(4, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
  let last = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * k[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * k[1] + t * t * b[1];
    const key = `${R(x)},${R(y)}`;
    if (key === last) continue;
    last = key;
    pts.push([x, y]);
    c.set(R(x), R(y), typeof col === 'function' ? col(t) : col);
  }
  return pts;
}

/** Vertical stem x from y0 (bottom) up to y1, optional lit left pixel column for 2 px stems. */
export function stem(c: PixelCanvas, x: number, y0: number, y1: number, col: Ink, lit?: Ink): void {
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
    if (lit) { c.set(x, y, lit); c.set(x + 1, y, col); } else c.set(x, y, col);
  }
}

/**
 * Grass-like blade from base (x, y) of length `len`, leaning `lean` px at the tip with a droop that curls the last
 * part over. Two tones: lit face `hi`, body `mid`; the tip pixel is `tip` (lighter) unless omitted.
 */
export function blade(c: PixelCanvas, x: number, y: number, len: number, lean: number, mid: Ink, hi?: Ink, tip?: Ink, droop = 0): Pt[] {
  const top: Pt = [x + lean, y - len + droop];
  const ctrl: Pt = [x + lean * 0.15, y - len * 0.75];
  const pts = curve(c, [x, y], ctrl, top, (t) => (t > 0.85 && tip ? tip : t < 0.5 || !hi ? mid : lean <= 0 ? hi : mid));
  if (hi && len >= 5) {
    // widen the lower half by one lit/shaded pixel so blades have a body
    for (const [px, py] of pts) if (py > y - len * 0.45) c.set(R(px) + (lean > 0 ? -1 : 1), R(py), lean > 0 ? hi : mid);
  }
  if (droop > 0) c.set(R(top[0] + Math.sign(lean || 1)), R(top[1] + 1), tip ?? mid);
  return pts;
}

// ---------------------------------------------------------------------------------------------- leaves

export interface LeafStyle {
  ramp: string;
  /** [dark, mid, light, vein] ramp steps. */
  steps?: [number, number, number, number];
  vein?: boolean;
}

/** Lens leaf from base a to tip b (kit leafShape). Returns its mask. */
export function leaf(c: PixelCanvas, a: Pt, b: Pt, width: number, s: LeafStyle): Mask {
  return leafShape(c, a[0], a[1], b[0], b[1], width, { ramp: s.ramp, steps: s.steps ?? [1, 2, 3, 4], vein: s.vein ?? false });
}

/** Leaf from base at angle (radians, 0 = right, -PI/2 = up), length and width. */
export function leafAt(c: PixelCanvas, a: Pt, ang: number, len: number, width: number, s: LeafStyle): Mask {
  return leaf(c, a, [a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len], width, s);
}

/**
 * Tiny round leaf / cotyledon (2-4 px) hand-shaded: lit top-left pixel, dark lower-right. `r` 1 = 2x2, 1.5 = 3x2, 2 = 4x3.
 */
export function pad(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, ramp: string, base = 2): Mask {
  const m = new Mask(c.w, c.h).addEllipse(cx, cy, rx, ry);
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const l = -(u * 0.6 + v * 0.8);
    c.set(x, y, `${ramp}.${l > 0.35 ? base + 2 : l > -0.2 ? base + 1 : base}`);
  });
  return m;
}

/** Broad rounded leaf (lettuce/cabbage/squash) as a shaded blob with optional rim notch pattern. */
export function blobLeaf(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, ramp: string, from = 1, to = 4, bias = 0): Mask {
  const m = new Mask(c.w, c.h).addEllipse(cx, cy, rx, ry);
  shadeBlob(c, m, { ramp, from, to, bias, flat: 0.4 });
  return m;
}

// ---------------------------------------------------------------------------------------------- fruit

export interface FruitOpts {
  ramp: string;
  from?: number;
  to?: number;
  /** Glint pixel (top-left of the highlight). Default true. */
  glint?: boolean | Ink;
  bias?: number;
}

/** Shaded round/oval fruit with a glint. Returns its mask. */
export function fruit(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, o: FruitOpts): Mask {
  const m = new Mask(c.w, c.h).addEllipse(cx, cy, rx, ry);
  shadeBlob(c, m, { ramp: o.ramp, from: o.from, to: o.to, bias: o.bias ?? 0.05, ambient: 0.25 });
  if (o.glint !== false && rx >= 1.5 && ry >= 1.5) {
    const gx = Math.floor(cx - rx * 0.45), gy = Math.floor(cy - ry * 0.5);
    if (m.has(gx, gy)) glint(c, gx, gy, typeof o.glint === 'string' || typeof o.glint === 'number' ? o.glint : undefined);
  }
  return m;
}

/** Fruit from an explicit polygon/mask, shaded. */
export function fruitMask(c: PixelCanvas, m: Mask, o: FruitOpts): Mask {
  shadeBlob(c, m, { ramp: o.ramp, from: o.from, to: o.to, bias: o.bias ?? 0.05, ambient: 0.25 });
  return m;
}

/** Elongated hanging pod/fruit from top (x, y) of length len, bending by `bend` px at the tip, width w (1-3). */
export function pod(c: PixelCanvas, x: number, y: number, len: number, bend: number, w: number, ramp: string, steps: [number, number, number] = [1, 2, 3], tipCol?: Ink): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < len; i++) {
    const t = len > 1 ? i / (len - 1) : 0;
    const px = x + bend * t * t, py = y + i;
    pts.push([px, py]);
    const taper = t > 0.75 && w > 1 ? w - 1 : w;
    for (let k = 0; k < taper; k++) c.set(R(px) + k, py, `${ramp}.${steps[k === 0 ? 2 : k === taper - 1 ? 0 : 1]}`);
    if (taper === 1) c.set(R(px), py, `${ramp}.${steps[1]}`);
  }
  if (tipCol) { const [px, py] = pts[pts.length - 1]; c.set(R(px), py, tipCol); }
  return pts;
}

/** Simple five-ish petal flower centred at (cx, cy). size 1 = plus-shape (5 px), 2 = 3x3 + petals (larger bloom). */
export function bloom(c: PixelCanvas, cx: number, cy: number, size: 1 | 2 | 3, petal: [Ink, Ink, Ink], centre: Ink): void {
  const [dk, md, lt] = petal;
  if (size === 1) {
    c.set(cx, cy - 1, lt); c.set(cx - 1, cy, lt); c.set(cx + 1, cy, md); c.set(cx, cy + 1, dk); c.set(cx, cy, centre);
    return;
  }
  if (size === 2) {
    for (const [dx, dy, col] of [[-1, -1, lt], [0, -1, lt], [1, -1, md], [-1, 0, lt], [1, 0, md], [-1, 1, md], [0, 1, dk], [1, 1, dk]] as const) c.set(cx + dx, cy + dy, col);
    c.set(cx, cy, centre);
    return;
  }
  // size 3: 5x4 cup
  const rows: [number, string][] = [[-2, '.LL.L.'], [-1, 'LLMLM'], [0, 'LMCMD'], [1, 'MMMDD'], [2, '.DDD.']];
  for (const [dy, row] of rows)
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '.') continue;
      c.set(cx - 2 + i, cy + dy, ch === 'L' ? lt : ch === 'M' ? md : ch === 'D' ? dk : centre);
    }
}

// ---------------------------------------------------------------------------------------------- ground props

/** Earth heaped around a stem base (grounding pixels). w = half width. */
export function moundBase(c: PixelCanvas, cx: number, y: number, w: number): void {
  for (let x = R(cx - w); x <= R(cx + w); x++) {
    const edge = x === R(cx - w) || x === R(cx + w);
    c.set(x, y, edge ? 'earth.2' : x < cx ? 'earth.4' : 'earth.3');
    if (!edge) c.set(x, y + 1, 'earth.1');
  }
}

/** Shallow-water ripple ring around stems standing in a paddy: a pale broken ellipse + a darker under-line. */
export function ripple(c: PixelCanvas, cx: number, y: number, w: number): void {
  for (let x = R(cx - w); x <= R(cx + w); x++) {
    const d = Math.abs(x - cx) / Math.max(1, w);
    const yy = y + (d > 0.7 ? 0 : 1);
    if (c.get(x, yy) === 0) c.set(x, yy, d > 0.85 ? 'water.4' : 'water.5');
    if (c.get(x, yy + 1) === 0 && d < 0.8) c.set(x, yy + 1, 'water.2');
  }
}

/** Glossy dot (single-pixel highlight). */
export const dot = (c: PixelCanvas, x: number, y: number, col: Ink): void => { c.set(R(x), R(y), col); };

/**
 * Hand-placed pixel stamp: rows of chars, `.`/space = skip, other chars looked up in `map` (palette names).
 * (x, y) = top-left. `flip` mirrors horizontally (geometry only; pass a mirrored map if lighting must stay top-left).
 */
export function stamp(c: PixelCanvas, x: number, y: number, rows: readonly string[], map: Readonly<Record<string, Ink>>, flip = false): void {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '.' || ch === ' ') continue;
      const col = map[ch];
      if (col === undefined) continue;
      c.set(x + (flip ? row.length - 1 - i : i), y + j, col);
    }
  });
}

/** Map L/M/D/H (light/mid/dark/highlight) + O (darkest) to steps of a ramp. */
export const tones = (ramp: string, d = 1, m = 2, l = 3, h = 4, o = 0): Record<string, string> => ({ O: `${ramp}.${o}`, D: `${ramp}.${d}`, M: `${ramp}.${m}`, L: `${ramp}.${l}`, H: `${ramp}.${h}` });

/**
 * 2 px wide tubular leaf/stalk (onion, rush, rice blade) from base (x, y) up `len` px, the tip leaning `lean` px with a
 * quadratic bend; the last third tapers to 1 px. steps = [shade, lit, tip] of `ramp`. Returns the pixels' mask.
 */
export function tube(c: PixelCanvas, x: number, y: number, len: number, lean: number, ramp: string, steps: [number, number, number] = [2, 3, 4]): Mask {
  const m = new Mask(c.w, c.h);
  let px = x, py = y;
  for (let i = 0; i < len; i++) {
    const t = len > 1 ? i / (len - 1) : 1;
    const nx = Math.round(x + lean * t * t), ny = y - i + Math.round(Math.max(0, Math.abs(lean) - len * 0.45) * t * t * t);
    // keep the line connected when it leans hard
    if (Math.abs(nx - px) > 1) { const mx = Math.round((nx + px) / 2); c.set(mx, ny, `${ramp}.${steps[1]}`); m.set(mx, ny); }
    px = nx; py = ny;
    const thin = t > 0.66;
    if (thin) { c.set(nx, ny, `${ramp}.${t > 0.9 ? steps[2] : steps[1]}`); m.set(nx, ny); }
    else { c.set(nx, ny, `${ramp}.${steps[1]}`); c.set(nx + 1, ny, `${ramp}.${steps[0]}`); m.set(nx, ny); m.set(nx + 1, ny); }
  }
  void py;
  return m;
}

/**
 * Lance leaf as a drooping ribbon from (x, y): goes out `dx` px, rises `rise` then droops `droop` at the tip; 2 px thick
 * through the middle third, 1 px at base and tip. Lit upper edge `ramp.hi`, body `ramp.mid`.
 */
export function lance(c: PixelCanvas, x: number, y: number, dx: number, rise: number, droop: number, ramp: string, mid = 2, hi = 3): Mask {
  const m = new Mask(c.w, c.h);
  const n = Math.max(3, Math.abs(dx) + 2);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const px = Math.round(x + dx * t);
    const py = Math.round(y - rise * Math.sin(t * Math.PI * 0.6) + droop * t * t * t);
    const thick = t > 0.2 && t < 0.75;
    c.set(px, py, `${ramp}.${thick ? hi : mid}`); m.set(px, py);
    if (thick) { c.set(px, py + 1, `${ramp}.${mid}`); m.set(px, py + 1); }
  }
  return m;
}
