/**
 * Shared helpers for creature sheets (animals + wildlife). Not an art module.
 *
 * Every creature is drawn by a `draw(r, pose)` function written ONCE in "facing right" coordinates for side views
 * plus explicit down/up views. `Rig` mirrors the GEOMETRY for the left facing (masks, dots) and shading happens after
 * that, so light stays upper-left on both facings (handbook rule 2).
 */
import type { AnimDef, SpriteMeta, SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, outline, remap, shadeBlob, shadeFn, sheet, type Ink } from '@/art/kit';
import { lightValue } from '@/art/kit/shade';
import { ink } from '@/art/kit/canvas';

export type Dir = 'down' | 'up' | 'right' | 'left';
/** Standard acts plus species extras ('sit', 'stretch', 'bound', 'turn', 'glide', 'takeoff', 'hop' ...). */
export type Act = 'idle' | 'walk' | 'eat' | 'sleep' | 'happy' | (string & {});
export interface Pose { dir: Dir; act: Act; f: number }

// ---------------------------------------------------------------------------------------------- rig

/** Geometry helper bound to a canvas; `flip` mirrors every coordinate around the canvas centre. */
export class Rig {
  constructor(readonly c: PixelCanvas, readonly flip = false, public ox = 0, public oy = 0) {}
  get w(): number { return this.c.w; }
  get h(): number { return this.c.h; }
  /** continuous x (pixel centre test) */
  X(x: number): number { return this.flip ? this.c.w - (x + this.ox) : x + this.ox; }
  /** integer pixel x */
  PX(x: number): number { return this.flip ? this.c.w - 1 - (x + this.ox) : x + this.ox; }
  ell(cx: number, cy: number, rx: number, ry: number): Mask {
    return Mask.ellipse(this.w, this.h, this.X(cx), cy + this.oy, rx, ry);
  }
  rect(x: number, y: number, w: number, h: number): Mask {
    const x0 = this.flip ? this.c.w - (x + this.ox) - w : x + this.ox;
    return Mask.rect(this.w, this.h, x0, y + this.oy, w, h);
  }
  poly(pts: ReadonlyArray<readonly [number, number]>): Mask {
    return new Mask(this.w, this.h).addPolygon(pts.map(([x, y]) => [this.X(x), y + this.oy] as const));
  }
  empty(): Mask { return new Mask(this.w, this.h); }
  dot(x: number, y: number, k: Ink): this {
    this.c.set(this.PX(x), y + this.oy, k);
    return this;
  }
  dots(list: ReadonlyArray<readonly [number, number]>, k: Ink): this {
    for (const [x, y] of list) this.dot(x, y, k);
    return this;
  }
  hl(x0: number, x1: number, y: number, k: Ink): this {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.dot(x, y, k);
    return this;
  }
  vl(x: number, y0: number, y1: number, k: Ink): this {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.dot(x, y, k);
    return this;
  }
  /** Ellipsoid-shaded fill (light upper-left). */
  blob(m: Mask, rampName: string, o: { from?: number; to?: number; bias?: number; flat?: number; ambient?: number; contrast?: number } = {}): Mask {
    shadeBlob(this.c, m, { ramp: rampName, ...o });
    return m;
  }
  /** Flat fill with ink. */
  fill(m: Mask, k: Ink): Mask { this.c.paintMask(m, k); return m; }
  /** Vertical-gradient shade for legs/posts: lit left column, dark right column. */
  leg(x: number, y0: number, y1: number, light: Ink, dark: Ink, width = 1): this {
    for (let y = y0; y <= y1; y++) for (let i = 0; i < width; i++) this.dot(x + i, y, i === 0 && width > 1 ? light : width > 1 ? dark : light);
    return this;
  }
}

/** Shade a mask with a fixed upper-left-lit ellipsoid using an explicit ink list (dark→light). */
export function shadeInks(c: PixelCanvas, m: Mask, inks: readonly Ink[], o: { bias?: number; flat?: number } = {}): void {
  shadeBlob(c, m, { ramp: inks.map(ink), bias: o.bias, flat: o.flat });
}

/** Fur/wool texture: shade a mask, then sprinkle lit clumps and dark crevices from a hash (deterministic). */
export function fluff(c: PixelCanvas, m: Mask, rampName: string, o: { from?: number; to?: number; bias?: number; seed?: number; density?: number } = {}): void {
  const b = m.bounds();
  if (!b) return;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2, ry = b.h / 2;
  const seed = o.seed ?? 3, dens = o.density ?? 0.5;
  shadeFn(c, m, (x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const r2 = Math.min(0.98, u * u + v * v);
    const z = Math.sqrt(1 - r2);
    const l = Math.hypot(u, v, z) || 1;
    let val = lightValue([u / l, v / l, z / l], { bias: o.bias });
    // clumpy curl texture: 2x2 cells, alternating light/dark nudges
    const cxl = Math.floor((x + (y % 4 < 2 ? 0 : 1)) / 2), cyl = Math.floor(y / 2);
    const hsh = Math.sin(cxl * 12.9898 + cyl * 78.233 + seed * 37.7) * 43758.5453;
    const n = hsh - Math.floor(hsh);
    if (n < dens * 0.35) val -= 0.14; else if (n > 1 - dens * 0.35) val += 0.12;
    return val;
  }, { ramp: rampName, from: o.from, to: o.to });
}

// ---------------------------------------------------------------------------------------------- standard layout

/**
 * Standard livestock frame layout (shared by every `animal.*` and most `wild.*` quadruped/bird sheets):
 *  0-1 idle.down · 2-3 idle.up · 4-5 idle.right · 6-7 idle.left
 *  8-11 walk.down · 12-15 walk.up · 16-19 walk.right · 20-23 walk.left
 *  24-27 eat (right) · 28-31 eat.left · 32-33 sleep · 34-37 happy
 */
export const STD_POSES: Pose[] = (() => {
  const p: Pose[] = [];
  for (const d of ['down', 'up', 'right', 'left'] as Dir[]) for (let f = 0; f < 2; f++) p.push({ dir: d, act: 'idle', f });
  for (const d of ['down', 'up', 'right', 'left'] as Dir[]) for (let f = 0; f < 4; f++) p.push({ dir: d, act: 'walk', f });
  for (const d of ['right', 'left'] as Dir[]) for (let f = 0; f < 4; f++) p.push({ dir: d, act: 'eat', f });
  for (let f = 0; f < 2; f++) p.push({ dir: 'right', act: 'sleep', f });
  for (let f = 0; f < 4; f++) p.push({ dir: 'down', act: 'happy', f });
  return p;
})();

export interface AnimTiming { idle?: number; walk?: number; eat?: number; sleep?: number; happy?: number }

export function stdAnims(t: AnimTiming = {}): Record<string, AnimDef> {
  const a: Record<string, AnimDef> = {};
  const dirs: Dir[] = ['down', 'up', 'right', 'left'];
  dirs.forEach((d, i) => {
    a[`idle.${d}`] = { frames: [i * 2, i * 2 + 1], fps: t.idle ?? 2 };
    a[`walk.${d}`] = { frames: [8 + i * 4, 9 + i * 4, 10 + i * 4, 11 + i * 4], fps: t.walk ?? 8, events: { 0: 'step', 2: 'step' } };
  });
  a.idle = a['idle.down'];
  a.walk = a['walk.down'];
  a.eat = { frames: [24, 25, 26, 27], fps: t.eat ?? 4 };
  a['eat.right'] = a.eat;
  a['eat.left'] = { frames: [28, 29, 30, 31], fps: t.eat ?? 4 };
  a.sleep = { frames: [32, 33], fps: t.sleep ?? 1 };
  a.happy = { frames: [34, 35, 36, 37], fps: t.happy ?? 8, loop: false };
  return a;
}

/** Colour variant: ramp remaps applied after drawing (before the outline). */
export type Coat = Record<string, string>;

export interface CreatureSpec {
  id: string;
  w: number;
  h: number;
  draw(r: Rig, p: Pose): void;
  poses?: Pose[];
  anims?: Record<string, AnimDef>;
  timing?: AnimTiming;
  meta?: SpriteMeta;
  /** id suffix → ramp remap, e.g. { v2: { autumn: 'paper' } } makes `<id>.v2`. */
  coats?: Record<string, Coat>;
  /** Appended after the coat: `<id>[.<coat>]<suffix>` (e.g. '.shorn'). */
  suffix?: string;
  /** Skip the automatic outline (draw it yourself). */
  noOutline?: boolean;
  /** Post-pass after remap+outline (e.g. glints). */
  post?(c: PixelCanvas, p: Pose): void;
}

/** Build the main sheet plus one sheet per coat. */
export function creature(s: CreatureSpec): SpriteSource[] {
  const poses = s.poses ?? STD_POSES;
  const anims = s.anims ?? stdAnims(s.timing);
  const mk = (id: string, coat?: Coat): SpriteSource =>
    sheet({
      id, w: s.w, h: s.h, frames: poses.length, anims, meta: { shadow: 'blob', ...s.meta, coat: coat ? Object.keys(coat).join(',') : 'base' },
      draw: (c, f) => {
        const p = poses[f];
        const r = new Rig(c, p.dir === 'left');
        s.draw(r, p);
        if (coat) remap(c, coat);
        if (!s.noOutline) outline(c, {});
        s.post?.(c, p);
      },
    });
  const sfx = s.suffix ?? '';
  const out = [mk(s.id + sfx)];
  for (const [k, coat] of Object.entries(s.coats ?? {})) out.push(mk(`${s.id}.${k}${sfx}`, coat));
  return out;
}

/** Walk-cycle helpers: bob (0 on contact frames, -1 on passing frames) and leg phase (+1/-1). */
export const bob = (p: Pose): number => (p.act === 'walk' ? (p.f % 2 === 1 ? -1 : 0) : 0);
export const legPhase = (p: Pose): number => (p.act === 'walk' ? (p.f === 0 ? 1 : p.f === 2 ? -1 : 0) : 0);
/** Happy hop height per frame (crouch, up, up-high, land). */
export const hop = (p: Pose, hgt = 3): number => (p.act === 'happy' ? [0, -Math.ceil(hgt / 2), -hgt, -1][p.f] : 0);
export const breathe = (p: Pose): number => (p.act === 'idle' || p.act === 'sleep' ? p.f % 2 : 0);
