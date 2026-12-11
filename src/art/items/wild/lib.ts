/**
 * Shared helpers for the wild item icons (fish, gear, forage, trees, resources, critters).
 * Not an art module itself (no `.art.ts` suffix): the `*.art.ts` files in this folder import it.
 *
 *   wicon(id, draw)             16x16 icon, top-left anchor, coloured outline (emissive-safe)
 *   pix(id, rows, legend, o)    hand-placed ASCII icon, centred in 16x16 (or at o.x/o.y)
 *   R('leaf', 'abcdef')         legend shorthand: a='leaf.0', b='leaf.1', ...
 *   fish(c, spec)               parametric side-view fish (facing left, slight upward tilt)
 */
import type { SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, ascii, contactLine, icon, outline, shadeBlob, type Ink, type Legend } from '@/art/kit';
import { ink, nameOf, pal, rampOf, shade } from '@/art/kit';

export type { Ink, Legend };
export { PixelCanvas };

// ---------------------------------------------------------------------------------------------- outline

/** Outline steps that would glow (darkest step of an emissive ramp) are swapped for a quiet neighbour ramp. */
const QUIET: Record<string, string> = {
  amber: 'wood.1', ember: 'vermilion.0', spirit: 'water.0', firefly: 'tea.1', moonsteel: 'indigo.1',
};

/** Coloured outline like the kit's, but an outline pixel never glows. */
export function wildOutline(c: PixelCanvas): void {
  const before = c.clone();
  outline(c);
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (before.get(x, y)) continue;
      const v = c.get(x, y);
      if (!v) continue;
      const r = rampOf(v);
      if (r && QUIET[r.name]) c.set(x, y, QUIET[r.name]);
    }
}

/** 16x16 item icon with the wild outline. `draw` paints inside the central 14x14. */
export function wicon(id: string, draw: (c: PixelCanvas) => void, after?: (c: PixelCanvas) => void): SpriteSource {
  return icon({ id, outline: false, draw: (c) => { draw(c); wildOutline(c); after?.(c); } });
}

/** Legend shorthand: R('leaf', 'abcdef') -> { a: 'leaf.0', b: 'leaf.1', ... }. Use '_' to skip a step. */
export function R(rampName: string, keys: string): Legend {
  const out: Legend = {};
  [...keys].forEach((k, i) => { if (k !== '_') out[k] = `${rampName}.${i}`; });
  return out;
}

/** Blit ASCII rows onto a canvas (centred unless x/y given). Returns the offset used. */
export function stamp(c: PixelCanvas, rows: string, legend: Legend, x?: number, y?: number): [number, number] {
  const a = ascii(rows, legend, { pad: true });
  const ox = x ?? Math.floor((c.w - a.w) / 2), oy = y ?? Math.floor((c.h - a.h) / 2);
  c.blit(a, ox, oy);
  return [ox, oy];
}

/**
 * Mirror left-half ASCII rows into full rows. Characters on the mirrored (right, shadow) side go through `dark`
 * (e.g. { a: 'b', b: 'c', c: 'd' }) so symmetric forms are still lit from the upper-left.
 */
export function sym(rows: string, dark: Record<string, string>, odd = false): string {
  return rows.split('\n').map((line) => {
    const l = line.trim();
    if (!l) return '';
    const right = [...l].reverse().slice(odd ? 1 : 0).map((ch) => dark[ch] ?? ch).join('');
    return l + right;
  }).filter((r) => r).join('\n');
}

/** Hand-placed ASCII icon. Rows should fit in 14x14; they are centred in the 16x16 frame. */
export function pix(id: string, rows: string, legend: Legend, o: { x?: number; y?: number; post?(c: PixelCanvas): void; after?(c: PixelCanvas): void } = {}): SpriteSource {
  return wicon(id, (c) => { stamp(c, rows, legend, o.x, o.y); o.post?.(c); }, o.after);
}

/** Set many pixels to one ink: dots(c, 'snow.3', [x, y], [x, y] ...). */
export function dots(c: PixelCanvas, k: Ink, ...pts: ReadonlyArray<readonly [number, number]>): void {
  for (const [x, y] of pts) c.set(x, y, k);
}
/** Like dots but only where the canvas is already opaque. */
export function dotsOn(c: PixelCanvas, k: Ink, ...pts: ReadonlyArray<readonly [number, number]>): void {
  for (const [x, y] of pts) if (c.get(x, y)) c.set(x, y, k);
}
/** Darken/lighten an existing pixel along its ramp. */
export function nudge(c: PixelCanvas, x: number, y: number, steps: number): void {
  const v = c.get(x, y);
  if (v) c.set(x, y, shade(v, steps));
}

export { ink, nameOf, pal, shade };

// ---------------------------------------------------------------------------------------------- shapes

/** Rotated ellipse mask (angle in radians, 0 = rx along x). Pixel-centre test. */
export function oval(cx: number, cy: number, rx: number, ry: number, ang = 0, size = 16): Mask {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  return Mask.fromFn(size, size, (x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry;
    return u * u + v * v <= 1;
  });
}

/** Thick polyline mask: pixels whose centre is within w/2 of the path. */
export function stroke(pts: ReadonlyArray<readonly [number, number]>, w: number, size = 16): Mask {
  const r = w / 2;
  return Mask.fromFn(size, size, (x, y) => {
    const px = x + 0.5, py = y + 0.5;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
      if (Math.hypot(px - ax - t * dx, py - ay - t * dy) <= r) return true;
    }
    return false;
  });
}

/** Polygon mask. */
export const poly = (pts: ReadonlyArray<readonly [number, number]>, size = 16): Mask => new Mask(size, size).addPolygon(pts);

/** Lit round form on a ramp (upper-left light). */
export function blob(c: PixelCanvas, m: Mask, rampSpec: string | readonly Ink[], o: { ambient?: number; bias?: number; from?: number; to?: number; flat?: number } = {}): Mask {
  shadeBlob(c, m, { ramp: rampSpec, ambient: o.ambient ?? 0.25, bias: o.bias, from: o.from, to: o.to, flat: o.flat });
  return m;
}

/** Plot a 1 px path (no outline of its own); `inks` cycles along the path if an array. */
export function path(c: PixelCanvas, pts: ReadonlyArray<readonly [number, number]>, k: Ink | readonly Ink[]): void {
  const list = Array.isArray(k) ? k : [k];
  pts.forEach(([x, y], i) => c.set(x, y, list[i % list.length] as Ink));
}

export { Mask, contactLine };

// ---------------------------------------------------------------------------------------------- fish

export type TailKind = 'fork' | 'deepfork' | 'round' | 'square' | 'notch' | 'fan' | 'eel' | 'veil' | 'ragged';

/** Fin over u in [a, b] of height h px (dorsal: above the back; anal/pelvic: below the belly). shape: 'tri' rises to the back end, 'sail' rounded, 'flat' even */
export interface Fin { a: number; b: number; h: number; shape?: 'tri' | 'sail' | 'flat' | 'spiny' }

/** Colour zones (each [shadow, base, lit]). */
export interface FishColours {
  back: [Ink, Ink, Ink];
  flank: [Ink, Ink, Ink];
  belly: [Ink, Ink, Ink];
  fin: [Ink, Ink, Ink];
  /** Dorsal fin colours if different from the other fins. */
  dorsal?: [Ink, Ink, Ink];
  /** Band boundaries in normalised t (-1 back edge .. 1 belly edge). Default [-0.4, 0.4]. */
  bands?: [number, number];
}

export interface FishSpec {
  /** Snout x (px) and snout y on the centre line. */
  x0?: number;
  y0?: number;
  /** Snout -> tail root length in px. */
  len: number;
  /** Max body depth in px. */
  depth: number;
  /** u of max depth (0..1). */
  peak?: number;
  /** Share of depth below the centre line (0..1). */
  belly?: number;
  /** How much later (in u) the belly bulges than the back arches. Default 0.12. */
  bellyLag?: number;
  /** Front profile exponent: 0.5 = blunt round head, 1 = pointed. */
  snout?: number;
  /** Tail-root depth in px. */
  ped?: number;
  /** Rise per px towards the head (the upward tilt). Default 0.22. */
  tilt?: number;
  /** Extra centre-line offset in px as a function of u (eels curve). */
  curve?(u: number): number;
  tail: TailKind;
  tailLen?: number;
  /** Half span of the tail in px. */
  tailSpan?: number;
  dorsal?: Fin[];
  anal?: Fin[];
  /** Pelvic fin u (small fin under the belly). */
  pelvic?: number;
  /** Pectoral fin: u position and length px (drawn on the flank behind the gill). */
  pectoral?: { u: number; len: number; drop?: number };
  colours: FishColours;
  /** Eye: u, t, iris ink; size 1 = pupil + glint, 2 = 2x2 eye. eye:false = eyeless. */
  eye?: { u?: number; t?: number; iris?: Ink; size?: 1 | 2; pupil?: Ink; glint?: Ink } | false;
  /** Gill line u (false = none). */
  gill?: number | false;
  /** Markings: return an ink to override the base colour at (u, t). */
  mark?(u: number, t: number, x: number, y: number, base: number): Ink | undefined | void;
  /** Hand-placed pixels after the body (before outline). P(u, t) maps body coords to pixels. */
  post?(c: PixelCanvas, P: (u: number, t: number) => [number, number], g: FishGeom): void;
}

export interface FishGeom {
  /** half heights above (top) and below (bot) the centre line at u. */
  top(u: number): number;
  bot(u: number): number;
  /** centre line y at u. */
  cy(u: number): number;
  x(u: number): number;
  len: number;
  /** Body mask (no fins). */
  body: (x: number, y: number) => boolean;
}

/**
 * Parametric side-view fish, facing left with a slight upward tilt (head up-left, tail down-right).
 * Body bands (back / flank / belly) are lit from the upper-left; fins are drawn behind the body.
 */
export function fish(c: PixelCanvas, s: FishSpec): FishGeom {
  const x0 = s.x0 ?? 1.5, len = s.len, depth = s.depth, peak = s.peak ?? 0.35, bellyShare = s.belly ?? 0.5;
  const snoutK = s.snout ?? 0.6, ped = s.ped ?? Math.max(1.6, depth * 0.3), tilt = s.tilt ?? 0.22;
  const tailLen = s.tailLen ?? Math.max(2.5, len * 0.28), span = s.tailSpan ?? Math.max(2, depth * 0.55);
  const y0 = s.y0 ?? 6.5;
  const cy = (u: number): number => y0 + tilt * u * len + (s.curve ? s.curve(u) : 0);
  const shape = (u: number, pk: number): number => {
    if (u <= 0 || u >= 1.0001) return u >= 1 ? ped / depth : 0;
    if (u < pk) { const q = (pk - u) / pk; return Math.pow(Math.max(0, 1 - q * q), snoutK); }
    const q = (u - pk) / (1 - pk), r = ped / depth;
    return r + (1 - r) * (0.5 + 0.5 * Math.cos(Math.PI * q));
  };
  // the back arches earlier than the belly bulges
  const bpeak = Math.min(0.7, peak + (s.bellyLag ?? 0.12));
  const top = (u: number): number => depth * (1 - bellyShare) * shape(u, peak);
  const bot = (u: number): number => depth * bellyShare * shape(u, bpeak);
  const X = (u: number): number => x0 + u * len;
  const slope = (u: number): number => (cy(u + 0.02) - cy(u - 0.02)) / (0.04 * len);

  /** Body coords of a pixel centre. */
  const coords = (x: number, y: number): [number, number] => {
    const u = (x + 0.5 - x0) / len;
    const sl = slope(u), k = Math.sqrt(1 + sl * sl);
    const v = (y + 0.5 - cy(u)) / k;
    return [u, v];
  };
  const inBody = (x: number, y: number): boolean => {
    const [u, v] = coords(x, y);
    if (u < 0 || u > 1) return false;
    return v >= -top(u) && v <= bot(u);
  };
  const col = s.colours;
  const [b0, b1] = col.bands ?? [-0.4, 0.4];
  const F = col.fin.map(ink) as [number, number, number];
  const D = (col.dorsal ?? col.fin).map(ink) as [number, number, number];

  // --- fins and tail first (behind the body)
  const finHeight = (f: Fin, u: number): number => {
    const w = (u - f.a) / (f.b - f.a);
    if (w < 0 || w > 1) return 0;
    switch (f.shape ?? 'tri') {
      case 'sail': return f.h * Math.sin(Math.PI * Math.min(1, w * 1.1));
      case 'flat': return f.h * (w < 0.15 ? w / 0.15 : 1);
      case 'spiny': return f.h * (0.55 + 0.45 * Math.abs(Math.sin(w * Math.PI * 2.5))) * (w < 0.1 ? w / 0.1 : 1);
      default: return f.h * (w < 0.75 ? 0.35 + 0.65 * (w / 0.75) : 1 - (w - 0.75) / 0.25 * 0.8);
    }
  };
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const [u, v] = coords(x, y);
      let k = 0;
      // dorsal
      for (const f of s.dorsal ?? []) {
        const h = finHeight(f, u);
        if (h > 0 && v < -top(u) + 0.3 && v >= -top(u) - h) k = v < -top(u) - h * 0.5 ? D[1] : D[0];
      }
      for (const f of s.anal ?? []) {
        const h = finHeight(f, u);
        if (h > 0 && v > bot(u) - 0.3 && v <= bot(u) + h) k = F[0];
      }
      if (s.pelvic !== undefined && Math.abs(u - s.pelvic) < 1.2 / len && v > bot(u) - 0.3 && v <= bot(u) + 1.2) k = F[0];
      // tail
      if (u > 1 && s.tail !== 'eel') {
        const w = (u - 1) * len / tailLen;
        if (w <= 1.05) {
          const av = Math.abs(v), root = ped / 2;
          let out = 0, inner = -1;
          switch (s.tail) {
            case 'fork': out = root + (span - root) * Math.min(1, w * 1.1); inner = w > 0.5 ? (w - 0.5) / 0.5 * span * 0.75 : -1; break;
            case 'deepfork': out = root + (span - root) * Math.min(1, w * 1.1); inner = w > 0.3 ? (w - 0.3) / 0.7 * span * 0.85 : -1; break;
            case 'notch': case 'ragged': out = root + (span - root) * Math.min(1, w * 1.15); inner = w > 0.8 ? (w - 0.8) / 0.2 * span * 0.45 : -1; break;
            case 'square': out = root + (span - root) * Math.min(1, w * 1.2); break;
            case 'round': out = w < 0.45 ? root + (span - root) * (w / 0.45) : span * Math.sqrt(Math.max(0, 1 - ((w - 0.45) / 0.6) ** 2)); break;
            case 'fan': out = root + (span - root) * Math.sqrt(Math.min(1, w * 1.4)); break;
            case 'veil': out = root + (span - root) * Math.min(1, w * 1.1); inner = -1; break;
          }
          if (av <= out && av > inner) k = v < -0.3 ? F[2] : v > 0.6 ? F[0] : F[1];
          if (s.tail === 'ragged' && w > 0.7 && ((x + y) % 3 === 0)) k = 0;
        }
      }
      if (k) c.set(x, y, k);
    }

  // --- body
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (!inBody(x, y)) continue;
      const [u, v] = coords(x, y);
      const t = v < 0 ? v / Math.max(0.01, top(u)) : v / Math.max(0.01, bot(u));
      let zone: [Ink, Ink, Ink], zt: number;
      if (t < b0) { zone = col.back; zt = (t + 1) / (b0 + 1); }
      else if (t < b1) { zone = col.flank; zt = (t - b0) / (b1 - b0); }
      else { zone = col.belly; zt = (t - b1) / (1 - b1); }
      // light from the upper-left: front-upper part of each band is lit, the rear-lower part shaded
      const light = (1 - zt) * 0.8 + (1 - u) * 0.6 - (t > 0.7 ? 0.6 : 0);
      let base = ink(light > 0.95 ? zone[2] : light > 0.45 ? zone[1] : zone[0]);
      const m = s.mark?.(u, t, x, y, base);
      if (m !== undefined && m !== null) base = ink(m as Ink);
      c.set(x, y, base);
    }
  // gill line: a short arc behind the head
  if (s.gill !== false) {
    const ug = s.gill ?? 0.24;
    for (let y = 0; y < c.h; y++) {
      const x = Math.round(X(ug) - 0.5 + Math.pow((y + 0.5 - cy(ug)) / Math.max(1, depth / 2), 2) * -0.8);
      if (!inBody(x, y)) continue;
      const [u, v] = coords(x, y);
      const t = v < 0 ? v / top(u) : v / bot(u);
      if (t > -0.55 && t < 0.75) c.set(x, y, shade(c.get(x, y), -1));
    }
  }
  // pectoral fin: small streak on the flank behind the gill, lit fin colour with a dark lower edge
  if (s.pectoral) {
    const pu = s.pectoral.u, pl = s.pectoral.len, drop = s.pectoral.drop ?? 0.35;
    for (let i = 0; i < pl; i++) {
      const u = pu + i / len;
      const yy = cy(u) + (bot(u) * drop) + i * 0.35;
      const x = Math.floor(X(u)), y = Math.floor(yy);
      c.set(x, y, i === 0 ? F[1] : F[2]);
      if (i > 0) c.set(x, y + 1, F[0]);
    }
  }
  const P = (u: number, t: number): [number, number] => {
    const y = cy(u) + (t < 0 ? t * top(u) : t * bot(u));
    return [Math.floor(X(u)), Math.floor(y)];
  };
  // eye
  if (s.eye !== false) {
    const e = s.eye ?? {};
    const eu = e.u ?? Math.min(0.16, 2.2 / len), et = e.t ?? -0.15;
    let [ex, ey] = P(eu, et);
    // keep the whole eye inside the head (the top row must not merge with the outline)
    for (let k = 0; k < 2 && !(inBody(ex, ey - 1) && inBody(ex + 1, ey - 1)); k++) ey++;
    const pupil = e.pupil ?? 'ink.0', iris = e.iris ?? 'straw.3', gl = e.glint ?? 'snow.3';
    if ((e.size ?? 1) === 2) {
      c.set(ex, ey - 1, gl); c.set(ex + 1, ey - 1, iris); c.set(ex, ey, pupil); c.set(ex + 1, ey, pupil);
      c.set(ex - 1, ey, iris);
    } else {
      c.set(ex, ey, pupil); c.set(ex, ey - 1, iris); c.set(ex + 1, ey - 1, gl);
    }
  }
  const g: FishGeom = { top, bot, cy, x: X, len, body: inBody };
  s.post?.(c, P, g);
  return g;
}

/** Simple speckle hash in [0,1) for markings. */
export const hash = (x: number, y: number, seed = 1): number => {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
