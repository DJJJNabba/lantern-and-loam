/**
 * Shared toolkit for `monster.*` sheets (not an art module itself). A monster is ONE draw function of a pose object
 * plus a table of named animations made of poses. `monster()` bakes every distinct pose once (frames are deduped by
 * pose), outlines it, and generates the `die` animation (shrink + poof) from a pose and a poof style.
 * Canonical facing: LEFT / down-left (the game flips horizontally for right-facing).
 */
import type { AnimDef, BakedSprite, IndexedImage, SpriteMeta, SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, checkId, ink, outline, rampOf, shadeBlob, type Ink, type OutlineOpts, type ShadeOpts } from '@/art/kit';
import { EMISSIVE_RAMPS } from '@/art/palette';

/** Generic pose. Each monster interprets the fields it needs (documented beside its draw function). */
export interface Pose {
  /** Squash (-1 flat & wide .. +1 tall & thin). */
  s?: number;
  /** Lift above the ground (px). */
  y?: number;
  /** Horizontal shift (px, + = right/back). */
  x?: number;
  /** Eyes: o open, c closed, x hurt-squint, w wide/glaring, h hidden. */
  e?: 'o' | 'c' | 'x' | 'w' | 'h';
  /** Glow / flare level 0..3 (telegraphs). */
  g?: number;
  /** Free phase 0..n (wing beat, leg cycle...). */
  t?: number;
  /** Monster-specific variant switch. */
  v?: string;
  /** Monster-specific extra number. */
  k?: number;
  /** Boss phase two. */
  p2?: boolean;
}

export interface AnimSpec<P> {
  poses: P[];
  fps: number;
  /** Default true for idle/move, set false for one-shots and held telegraphs. */
  loop?: boolean;
  events?: Record<number, string>;
}

export type PoofStyle = 'dust' | 'leaf' | 'spark' | 'mote' | 'shard' | 'wax' | 'drop';

export interface MonsterDef<P extends Pose> {
  id: string;
  w: number;
  h: number;
  meta?: SpriteMeta;
  draw(c: PixelCanvas, p: P): void;
  anims: Record<string, AnimSpec<P>>;
  /** Generated `die` anim: shrink this pose and burst into a poof. */
  die?: { pose: P; poof: PoofStyle; inks: Ink[]; frames?: number; cy?: number; r?: number; fps?: number };
  outline?: OutlineOpts | false;
  /** Runs after the outline (translucency, emissive specks drawn outside the outline). */
  after?(c: PixelCanvas, p: P): void;
  /** Ink used where the auto-outline would be an emissive colour. Default 'ink.1'. */
  outlineInk?: Ink;
}

const EMIS = new Set(EMISSIVE_RAMPS);
export const isEmissive = (i: number): boolean => {
  const r = rampOf(i);
  return !!r && EMIS.has(r.name) && r.name !== 'moonsteel';
};

function render<P extends Pose>(d: MonsterDef<P>, p: P): PixelCanvas {
  const c = new PixelCanvas(d.w, d.h);
  d.draw(c, p);
  if (d.outline !== false) {
    const before = c.clone();
    outline(c, d.outline ?? {});
    const oi = ink(d.outlineInk ?? 'ink.1');
    for (let k = 0; k < c.idx.length; k++) if (!before.idx[k] && c.idx[k] && isEmissive(c.idx[k])) c.idx[k] = oi;
  }
  d.after?.(c, p);
  return c;
}

/** Nearest-neighbour scale of `src` about (ax, ay) into a new canvas of the same size. */
export function scaled(src: PixelCanvas, s: number, ax: number, ay: number): PixelCanvas {
  const c = new PixelCanvas(src.w, src.h);
  if (s <= 0) return c;
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const sx = Math.floor(ax + (x + 0.5 - ax) / s), sy = Math.floor(ay + (y + 0.5 - ay) / s);
      const v = src.get(sx, sy);
      if (!v) continue;
      c.set(x, y, v);
      if (src.alpha) c.setAlpha(x, y, src.alpha[sy * src.w + sx]);
    }
  return c;
}

/** Deterministic tiny RNG. */
export function rnd(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return (s % 100000) / 100000;
  };
}
const hashStr = (t: string): number => { let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

/**
 * Poof burst at stage k (0 = first puff .. n-1 = last motes). `inks` light -> dark is NOT required: pass
 * [light, mid, dark] (3 inks). Clusters are >= 2 px, drifting out and up.
 */
export function poof(c: PixelCanvas, k: number, n: number, cx: number, cy: number, r: number, style: PoofStyle, inks: Ink[], seed = 1): void {
  const t = (k + 1) / n;
  const R = rnd(seed + 17);
  const [li, mi, di] = [inks[0], inks[1] ?? inks[0], inks[2] ?? inks[1] ?? inks[0]];
  // cloud puffs (dust, wax, mote) on the early stages
  if ((style === 'dust' || style === 'wax' || style === 'drop') && t < 0.85) {
    const puffs = 5;
    for (let i = 0; i < puffs; i++) {
      const a = (i / puffs) * Math.PI * 2 + 0.4;
      const rr = r * (0.25 + t * 0.7);
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.6 - t * 3;
      const pr = Math.max(1, r * 0.42 * (1 - t * 0.7));
      const m = Mask.ellipse(c.w, c.h, px, py, pr, pr * 0.85);
      shadeBlob(c, m, { ramp: [di, mi, li], ambient: 0.35 });
    }
  }
  // particles
  const count = style === 'spark' || style === 'mote' ? 9 : 8;
  for (let i = 0; i < count; i++) {
    const a = R() * Math.PI * 2, sp = 0.5 + R() * 0.7;
    const dist = r * (0.3 + t * 1.25) * sp;
    const lift = style === 'drop' ? -t * t * 4 : t * (4 + R() * 6);
    const px = Math.round(cx + Math.cos(a) * dist), py = Math.round(cy + Math.sin(a) * dist * 0.7 - lift);
    if (t > 0.6 && R() < (t - 0.6) * 1.6) continue; // thin out at the end
    const col = t < 0.45 ? li : t < 0.8 ? mi : di;
    switch (style) {
      case 'leaf':
        c.set(px, py, col); c.set(px + 1, py, col); if (i % 2) c.set(px + 1, py - 1, li); else c.set(px, py + 1, di);
        break;
      case 'shard':
        c.set(px, py, li); c.set(px, py + 1, mi); if (i % 2) c.set(px + 1, py + 1, di);
        break;
      case 'spark':
      case 'mote':
        c.set(px, py, t < 0.7 ? li : mi); if (t < 0.5) { c.set(px + 1, py, mi); c.set(px, py + 1, mi); }
        break;
      default:
        c.set(px, py, col); c.set(px + 1, py, col); c.set(px, py + 1, di);
    }
  }
}

/** Build the SpriteSource. Frames = distinct poses in order of first use. */
export function monster<P extends Pose>(d: MonsterDef<P>): SpriteSource {
  checkId(d.id);
  return {
    id: d.id,
    bake: (): BakedSprite => {
      const frames: IndexedImage[] = [];
      const keyIdx = new Map<string, number>();
      const anims: Record<string, AnimDef> = {};
      const frameOf = (key: string, make: () => PixelCanvas): number => {
        let i = keyIdx.get(key);
        if (i === undefined) { i = frames.length; frames.push(make().toImage()); keyIdx.set(key, i); }
        return i;
      };
      for (const [name, a] of Object.entries(d.anims)) {
        const def: AnimDef = { frames: a.poses.map((p) => frameOf(JSON.stringify(p), () => render(d, p))), fps: a.fps };
        if (a.loop === false) def.loop = false;
        if (a.events) def.events = a.events;
        anims[name] = def;
      }
      if (d.die && !anims.die) {
        const n = d.die.frames ?? 5, base = render(d, d.die.pose);
        const b = base.mask().bounds() ?? { x: 0, y: 0, w: d.w, h: d.h };
        const cx = d.w / 2, cy = d.die.cy ?? b.y + b.h * 0.55, r = d.die.r ?? Math.max(4, Math.min(b.w, b.h) * 0.55);
        const scales = [1, 0.72, 0.42, 0, 0, 0];
        const seed = hashStr(d.id);
        const list: number[] = [];
        for (let k = 0; k < n; k++)
          list.push(frameOf(`die${k}`, () => {
            const c = scaled(base, scales[Math.min(k, scales.length - 1)], cx, b.y + b.h);
            if (k > 0) poof(c, k - 1, n - 1, cx, cy, r, d.die!.poof, d.die!.inks, seed);
            return c;
          }));
        anims.die = { frames: list, fps: d.die.fps ?? 10, loop: false };
      }
      const s: BakedSprite = { id: d.id, w: d.w, h: d.h, anchor: [Math.floor(d.w / 2), d.h], frames, anims };
      s.meta = { shadow: 'blob', facing: 'left', ...d.meta };
      return s;
    },
  };
}

// ---------------------------------------------------------------------------------------------- pose helpers

/** Telegraph sequence: build-up poses, then alternate two peak poses (a held tremble). Use with loop: false. */
export function hold<P>(build: P[], a: P, b: P, reps = 10): P[] {
  const out = [...build];
  for (let i = 0; i < reps; i++) out.push(i % 2 ? b : a);
  return out;
}

// ---------------------------------------------------------------------------------------------- shape helpers

/** Tapered capsule (a radius ra -> b radius rb) added to a mask. */
export function capsule(m: Mask, ax: number, ay: number, bx: number, by: number, ra: number, rb = ra): Mask {
  const x0 = Math.floor(Math.min(ax - ra, bx - rb)), x1 = Math.ceil(Math.max(ax + ra, bx + rb));
  const y0 = Math.floor(Math.min(ay - ra, by - rb)), y1 = Math.ceil(Math.max(ay + ra, by + rb));
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
      const r = ra + (rb - ra) * t;
      if ((px - ax - dx * t) ** 2 + (py - ay - dy * t) ** 2 <= r * r) m.set(x, y);
    }
  return m;
}

/** Quadratic bezier stroke with tapering radius. */
export function curve(m: Mask, p0: [number, number], p1: [number, number], p2: [number, number], r0: number, r1: number, steps = 16): Mask {
  let px = p0[0], py = p0[1];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    capsule(m, px, py, x, y, r0 + (r1 - r0) * ((i - 1) / steps), r0 + (r1 - r0) * t);
    px = x; py = y;
  }
  return m;
}

export const E = (c: { w: number; h: number }, cx: number, cy: number, rx: number, ry: number): Mask => Mask.ellipse(c.w, c.h, cx, cy, rx, ry);
export const R = (c: { w: number; h: number }, x: number, y: number, w: number, h: number): Mask => Mask.rect(c.w, c.h, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
export const P = (c: { w: number; h: number }, pts: Array<[number, number]>): Mask => new Mask(c.w, c.h).addPolygon(pts);
export const C = (c: { w: number; h: number }, ax: number, ay: number, bx: number, by: number, ra: number, rb = ra): Mask => capsule(new Mask(c.w, c.h), ax, ay, bx, by, ra, rb);

/** Shade a form (ellipsoid light from the upper-left). */
export function blob(c: PixelCanvas, m: Mask, ramp: ShadeOpts['ramp'], o: Partial<ShadeOpts> & { flat?: number } = {}): Mask {
  shadeBlob(c, m, { ramp, ...o });
  return m;
}

/** Bead eye: 2x2 (or 1x1 when small) dark bead with a top-left glint. kind: o open, c closed (line), x squint, w glare. */
export function eye(c: PixelCanvas, x: number, y: number, kind: Pose['e'] = 'o', o: { size?: 1 | 2 | 3; dark?: Ink; glint?: Ink; lid?: Ink } = {}): void {
  const size = o.size ?? 2, dark = o.dark ?? 'ink.0', gl = o.glint ?? 'white', lid = o.lid ?? dark;
  if (kind === 'h') return;
  if (kind === 'c') { c.hline(x, x + size - 1, y + size - 1, lid); return; }
  if (kind === 'x') {
    if (size === 1) { c.set(x, y, lid); return; }
    c.set(x, y, lid); c.set(x + 1, y + 1, lid); c.set(x, y + 1, lid);
    return;
  }
  c.rect(x, y, size, size, dark);
  if (size === 1) return;
  c.set(x, y, gl);
  if (kind === 'w') c.set(x + size - 1, y + size - 1, gl);
}

/** Paint a set of [x,y,ink] dots. */
export function dots(c: PixelCanvas, list: Array<[number, number, Ink]>): void {
  for (const [x, y, i] of list) c.set(x, y, i);
}

/** Fade the opaque pixels of a mask to an alpha (translucent ghosts, glass). */
export function fade(c: PixelCanvas, m: Mask, a: number): void {
  m.each((x, y) => { if (c.get(x, y)) c.setAlpha(x, y, Math.round(a)); });
}

/** Mask of every opaque pixel that uses one of these ramps. */
export function rampMask(c: PixelCanvas, ramps: string[]): Mask {
  return c.mask((i) => { const r = rampOf(i); return !!r && ramps.includes(r.name); });
}

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Boss helper: copy every anim as `p2.<name>` with `p2: true` merged into each pose (phase-two look). */
export function withP2<P extends Pose>(anims: Record<string, AnimSpec<P>>, only?: string[]): Record<string, AnimSpec<P>> {
  const out: Record<string, AnimSpec<P>> = { ...anims };
  for (const [k, a] of Object.entries(anims)) {
    if (only && !only.includes(k)) continue;
    out[`p2.${k}`] = { ...a, poses: a.poses.map((p) => ({ ...p, p2: true })) };
  }
  return out;
}

/** Shear rows of `src` horizontally around row `pivot` (k px per row; + leans the top left) and copy into `c`. */
export function shearInto(c: PixelCanvas, src: PixelCanvas, k: number, pivot: number): void {
  for (let y = 0; y < src.h; y++) {
    const sh = Math.round((pivot - y) * k);
    for (let x = 0; x < src.w; x++) {
      const v = src.get(x, y);
      if (!v) continue;
      c.set(x - sh, y, v);
      if (src.alpha) c.setAlpha(x - sh, y, src.alpha[y * src.w + x]);
    }
  }
}

/** Dust shockwave ring (impact frames): broken ellipse of clusters around (cx, cy). */
export function shockRing(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, inks: Ink[] = ['paper.3', 'earth.3']): void {
  const n = Math.max(10, Math.round(rx * 1.4));
  for (let i = 0; i < n; i++) {
    if (i % 4 === 3) continue;
    const a = (i / n) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
    c.set(x, y, inks[0]); c.set(x + 1, y, inks[1] ?? inks[0]);
  }
}
