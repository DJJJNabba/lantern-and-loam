/**
 * Shared drawing parts for the flora sprites (trees, shrubs, nodes). Not an art module itself (no `.art.ts`).
 * Light from the upper-left; every helper paints palette names only.
 */
import type { SpriteMeta, SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, canopy, hash3, leafCluster, nameOf, outline, ramp as paletteRamp, rng, shade as shadeOf, sheet, type Ink } from '@/art/kit';

// ---------------------------------------------------------------------------------------------- bark + trunks

export type BarkStyle = 'streak' | 'birch' | 'band' | 'plate' | 'furrow';
export interface Bark {
  ramp: string;
  /** Darkest / lightest ramp step used on the cylinder. */
  from: number;
  to: number;
  style: BarkStyle;
}
export const BARK = {
  brown: { ramp: 'wood', from: 0, to: 3, style: 'streak' },
  cedar: { ramp: 'wood', from: 0, to: 3, style: 'furrow' },
  pine: { ramp: 'earth', from: 1, to: 3, style: 'plate' }, // muted russet-brown (clay read as orange-red)
  birch: { ramp: 'paper', from: 1, to: 4, style: 'birch' },
  silver: { ramp: 'stone', from: 1, to: 4, style: 'band' },
  chestnut: { ramp: 'wood', from: 0, to: 3, style: 'furrow' },
  goldfan: { ramp: 'earth', from: 1, to: 4, style: 'furrow' },
  fruit: { ramp: 'wood', from: 0, to: 3, style: 'streak' },
} satisfies Record<string, Bark>;

const LIGHT_X = -0.6, LIGHT_Y = -0.8;

/** Ramp step names for a bark (dark..light), only the used range. */
export function barkInks(b: Bark): string[] {
  const out: string[] = [];
  for (let s = b.from; s <= b.to; s++) out.push(`${b.ramp}.${s}`);
  return out;
}

/** Light step (0..n-1) for a point on a cylinder of half-width r at offset u (-r..r) from its axis. */
function cylStep(u: number, r: number, n: number): number {
  const t = Math.max(-1, Math.min(1, u / Math.max(0.5, r)));
  // lit left third, mid, shaded right with a reflected rim
  const v = 0.62 - t * 0.55 - (t > 0.75 ? -0.12 : 0);
  return Math.max(0, Math.min(n - 1, Math.round(v * (n - 1))));
}

/**
 * Tapered trunk from `base` (ground row, exclusive) up to `top`, `wBase` px wide at the ground and `wTop` at the top,
 * optionally bending (`lean` px of x offset at the top). Adds root flare and the bark pattern. Returns its mask.
 */
export function trunk(c: PixelCanvas, cx: number, top: number, base: number, wBase: number, wTop: number, bark: Bark, lean = 0, seed = 1): Mask {
  const inks = barkInks(bark), n = inks.length;
  const m = new Mask(c.w, c.h);
  const H = Math.max(1, base - top);
  for (let y = top; y < base; y++) {
    const t = (base - 1 - y) / H; // 0 at ground .. 1 at top
    const w = wBase + (wTop - wBase) * t;
    const ax = cx + lean * t * t;
    const x0 = Math.round(ax - w / 2), x1 = Math.round(ax + w / 2) - 1;
    for (let x = x0; x <= x1; x++) {
      m.set(x, y);
      const u = x + 0.5 - ax;
      let s = cylStep(u, w / 2, n);
      const hx = hash3(x * 3, y, seed);
      switch (bark.style) {
        case 'streak':
          if (u > w * 0.1 && hash3(1, y, seed) < 0.5 && Math.abs(u - w * 0.22) < 0.6) s = 0;
          if (u < -w * 0.25 && hash3(2, y, seed) < 0.3) s = Math.min(n - 1, s + 1);
          break;
        case 'furrow': {
          // vertical furrows that wander a little
          const f = (x - x0 + Math.floor(hash3(0, Math.floor(y / 3), seed) * 2)) % 3;
          if (f === 0 && s > 0) s -= 1;
          if (hx < 0.08) s = 0;
          break;
        }
        case 'plate': {
          // irregular bark plates separated by dark cracks
          const py = Math.floor((y + Math.floor(hash3(Math.floor((x - x0) / 2), 0, seed) * 4)) / 4);
          const edge = (y + Math.floor(hash3(Math.floor((x - x0) / 2), 0, seed) * 4)) % 4 === 0;
          if (edge && s > 0) s = 0;
          else if (hash3(Math.floor((x - x0) / 2), py, seed) < 0.3) s = Math.min(n - 1, s + 1);
          break;
        }
        case 'birch': {
          // pale bark with dark horizontal lenticel dashes and dark knots
          s = Math.min(n - 1, s + 1);
          const row = hash3(0, y, seed);
          if (row < 0.28 && hash3(x, y, seed + 1) < 0.75) s = -1;
          break;
        }
        case 'band': {
          // silver bark with lighter horizontal bands every few px
          const ph = Math.floor(hash3(Math.floor((y + seed) / 6), 3, seed) * 3);
          if ((y + seed + ph) % 6 === 0 && hash3(x, y, seed) < 0.8) s = Math.min(n - 1, s + 1);
          else if ((y + seed + ph) % 6 === 1 && s > 0 && x > x0) s -= 1;
          break;
        }
      }
      c.set(x, y, s < 0 ? (u < 0 ? 'ink.2' : 'ink.1') : inks[s]);
    }
  }
  // root flare
  const xl = Math.round(cx - wBase / 2), xr = Math.round(cx + wBase / 2) - 1;
  const roots: [number, number, number][] = [[xl - 1, base - 1, 1], [xl - 2, base - 1, 0], [xl - 1, base - 2, 1], [xr + 1, base - 1, 0], [xr + 2, base - 1, 0], [xr + 1, base - 2, 0]];
  if (wBase >= 7) roots.push([xl - 3, base - 1, 0], [xr + 3, base - 1, 0], [xl - 2, base - 2, 1]);
  for (const [x, y, s] of roots) { c.set(x, y, inks[Math.min(n - 1, s + (bark.style === 'birch' ? 1 : 0))]); m.set(x, y); }
  return m;
}

/** A tapered, shaded limb (disc stamping). Lit side up-left. Returns its mask. */
export function limb(c: PixelCanvas, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, bark: Bark, into?: Mask): Mask {
  const inks = barkInks(bark), n = inks.length;
  const m = into ?? new Mask(c.w, c.h);
  const len = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
  const steps = Math.ceil(len * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, r = r0 + (r1 - r0) * t;
    if (r < 0.75) {
      const px = Math.floor(x), py = Math.floor(y);
      if (!m.has(px, py)) c.set(px, py, inks[Math.min(1, n - 1)]);
      m.set(px, py);
      continue;
    }
    for (let yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++)
      for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) {
        const dx = xx + 0.5 - x, dy = yy + 0.5 - y;
        if (dx * dx + dy * dy > r * r) continue;
        const f = (dx * LIGHT_X + dy * LIGHT_Y) / r; // +1 facing light
        const s = f > 0.35 ? n - 1 : f > -0.2 ? Math.max(1, n - 2) : f > -0.65 ? 1 : 0;
        if (bark.style === 'birch' && hash3(xx, yy, 5) < 0.1) { c.set(xx, yy, 'ink.2'); m.set(xx, yy); continue; }
        c.set(xx, yy, inks[Math.min(n - 1, s)]);
        m.set(xx, yy);
      }
  }
  return m;
}

// ---------------------------------------------------------------------------------------------- bare crowns (winter)

export interface CrownOpts {
  bark: Bark;
  /** Starting limbs: [x, y, angle (rad, screen; -PI/2 = up), length, radius]. */
  roots: [number, number, number, number, number][];
  depth?: number;
  /** Angle between the two children. */
  spread?: number;
  /** Length factor per generation. */
  shrink?: number;
  /** Gravity: children bend down by this (rad) per generation (weeping trees). */
  droop?: number;
  /** Keep the crown inside this silhouette. */
  bounds?: Mask;
  /** Children per fork. Default 2 (3 on the first fork when > 2). */
  kids?: number;
  seed?: number | string;
  /** Colour of 1 px twigs. Default the bark's step 1. */
  twig?: Ink;
}

/** Recursive bare crown. Returns the mask of the THICK limbs (radius >= 1) for outlining. */
export function bareCrown(c: PixelCanvas, o: CrownOpts): Mask {
  const R = rng(o.seed ?? 'crown');
  const thick = new Mask(c.w, c.h);
  const depthMax = o.depth ?? 4, spread = o.spread ?? 0.62, shrink = o.shrink ?? 0.7, droop = o.droop ?? 0;
  const twig = o.twig ?? `${o.bark.ramp}.${Math.min(o.bark.to, o.bark.from + 1)}`;
  const grow = (x: number, y: number, ang: number, len: number, r: number, d: number): void => {
    let x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    if (o.bounds) for (let k = 0; k < 6 && !o.bounds.has(Math.round(x2), Math.round(y2)); k++) { x2 = x + (x2 - x) * 0.7; y2 = y + (y2 - y) * 0.7; }
    if (r >= 0.9) limb(c, x, y, x2, y2, r, Math.max(0.5, r * 0.75), o.bark, thick);
    else c.line(Math.round(x), Math.round(y), Math.round(x2), Math.round(y2), twig);
    if (d >= depthMax) return;
    const kids = o.kids ?? 2;
    for (let i = 0; i < kids; i++) {
      const a = ang + (i - (kids - 1) / 2) * spread * (d === 0 ? 1.1 : 1) + R.range(-0.14, 0.14) + droop * (d + 1) * Math.sign(Math.cos(ang) || 1);
      grow(x2, y2, a, len * R.range(shrink - 0.08, shrink + 0.06), r * 0.62, d + 1);
    }
  };
  for (const [x, y, a, l, r] of o.roots) grow(x, y, a, l, r, 0);
  return thick;
}

// ---------------------------------------------------------------------------------------------- snow

/** Snow lying on the upper surfaces of a mask's forms (evergreen tiers, limbs). Call after `outline`. */
export function snowOnTops(c: PixelCanvas, m: Mask, o: { density?: number; deep?: number; seed?: number; above?: boolean; minDepth?: number } = {}): void {
  const dens = o.density ?? 0.85, seed = o.seed ?? 7, minDepth = o.minDepth ?? 1;
  const b = m.bounds();
  if (!b) return;
  m.each((x, y) => {
    if (m.has(x, y - 1)) return;
    let depth = 0;
    while (depth < 3 && m.has(x, y + depth + 1)) depth++;
    if (depth < minDepth) return;
    if (hash3(x, y, seed) > dens) return;
    const lit = (x - b.x) / Math.max(1, b.w) < 0.6;
    if (o.above) {
      c.set(x, y - 1, lit ? 'snow.3' : 'snow.2');
      if (hash3(x, y, seed + 1) < 0.5) c.set(x, y, 'snow.1');
    } else {
      c.set(x, y, lit ? 'snow.3' : 'snow.2');
      if (depth >= 2 && hash3(x, y, seed + 2) < (o.deep ?? 0.55)) c.set(x, y + 1, lit ? 'snow.2' : 'snow.1');
    }
  });
}

/** Pixels of canvas c whose colour belongs to one of the ramps. */
export function rampMask(c: PixelCanvas, ramps: string[]): Mask {
  const names = new Set(ramps);
  const m = new Mask(c.w, c.h);
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const v = c.get(x, y);
      if (v && names.has(rampName(v))) m.set(x, y);
    }
  return m;
}
const rampName = (i: number): string => nameOf(i).split('.')[0];

// ---------------------------------------------------------------------------------------------- growth stages

export type Variant = 'base' | 'spring' | 'autumn' | 'winter';
export type StageKind = 'broad' | 'conifer' | 'fan' | 'bare';

/** Soil mound under seeds and sprouts. */
function mound(c: PixelCanvas, cx: number, base: number, w: number, winter: boolean): void {
  const x0 = Math.round(cx - w / 2);
  for (let i = 0; i < w; i++) {
    const edge = i === 0 || i === w - 1;
    c.set(x0 + i, base - 1, edge ? 'earth.1' : i < w / 2 ? 'earth.2' : 'earth.1');
    if (!edge) c.set(x0 + i, base - 2, winter ? (i < w / 2 ? 'snow.3' : 'snow.1') : i < w / 2 ? 'earth.3' : 'earth.2');
  }
}

/** A pair of small leaves (or needles) at (x,y). */
function leafPair(c: PixelCanvas, x: number, y: number, ramp: string, kind: StageKind, big = false): void {
  if (kind === 'conifer') {
    c.set(x - 1, y, `${ramp}.2`); c.set(x + 1, y, `${ramp}.1`); c.set(x - 2, y + 1, `${ramp}.3`); c.set(x + 2, y + 1, `${ramp}.1`);
    return;
  }
  if (kind === 'bare') { c.set(x - 1, y - 1, 'wood.2'); c.set(x + 1, y - 1, 'wood.1'); return; }
  if (kind === 'fan') {
    c.set(x - 1, y - 1, `${ramp}.4`); c.set(x - 2, y - 1, `${ramp}.3`); c.set(x - 2, y - 2, `${ramp}.4`); c.set(x - 3, y - 2, `${ramp}.3`);
    c.set(x + 1, y - 1, `${ramp}.2`); c.set(x + 2, y - 1, `${ramp}.2`); c.set(x + 2, y - 2, `${ramp}.3`); c.set(x + 3, y - 2, `${ramp}.2`);
    return;
  }
  c.set(x - 1, y, `${ramp}.3`); c.set(x - 2, y, `${ramp}.4`); c.set(x - 2, y - 1, `${ramp}.4`);
  c.set(x + 1, y, `${ramp}.2`); c.set(x + 2, y, `${ramp}.3`); c.set(x + 2, y - 1, `${ramp}.2`);
  if (big) { c.set(x - 3, y - 1, `${ramp}.3`); c.set(x + 3, y - 1, `${ramp}.2`); }
}

/**
 * Stages 0..2 shared by every tree: 0 = seed sprouting from a mound, 1 = seedling, 2 = sapling.
 * `ramp` is the foliage ramp, `kind` the leaf type; winter draws bare twigs (deciduous) or snow (conifer).
 */
export function smallStage(c: PixelCanvas, stage: 0 | 1 | 2, o: { ramp: string; kind: StageKind; bark: Bark; winter?: boolean; seed?: number }): void {
  const cx = Math.floor(c.w / 2), base = c.h;
  const winter = !!o.winter, kind = winter && o.kind !== 'conifer' ? 'bare' : o.kind;
  if (stage === 0) {
    mound(c, cx, base, 8, winter);
    c.set(cx, base - 3, kind === 'bare' ? 'wood.2' : `${o.ramp}.2`);
    c.set(cx, base - 4, kind === 'bare' ? 'wood.2' : `${o.ramp}.3`);
    leafPair(c, cx, base - 5, o.ramp, kind);
    outline(c, {});
    return;
  }
  if (stage === 1) {
    mound(c, cx, base, 8, winter);
    for (let y = base - 3; y >= base - 11; y--) c.set(cx, y, kind === 'bare' ? 'wood.2' : `${o.ramp}.${y < base - 8 ? 3 : 2}`);
    if (kind === 'conifer') {
      // tiny cone of needles
      for (let j = 0; j < 7; j++) {
        const hw = Math.floor(j / 2) + 1, y = base - 13 + j;
        for (let i = -hw; i <= hw; i++) c.set(cx + i, y, `${o.ramp}.${i < 0 ? 3 : i === 0 ? 2 : 1}`);
        if (j % 2 === 1) c.set(cx + hw, y, `${o.ramp}.0`);
      }
      c.set(cx, base - 14, `${o.ramp}.3`);
      if (winter) { c.set(cx, base - 14, 'snow.3'); c.set(cx - 1, base - 12, 'snow.3'); c.set(cx - 2, base - 10, 'snow.2'); c.set(cx + 1, base - 10, 'snow.2'); }
    } else {
      leafPair(c, cx, base - 6, o.ramp, kind, true);
      leafPair(c, cx, base - 10, o.ramp, kind);
      c.set(cx, base - 12, kind === 'bare' ? 'wood.1' : `${o.ramp}.4`);
    }
    outline(c, {});
    return;
  }
  // sapling: thin trunk with a small crown
  const top = base - 22;
  trunk(c, cx + 0.5, top + 4, base, 3, 2, o.bark, 0, o.seed ?? 3);
  if (kind === 'conifer') {
    const m = new Mask(c.w, c.h).addPolygon([[cx + 0.5, top - 10], [cx + 8, base - 6], [cx - 7, base - 6]]);
    paintTiers(c, m, o.ramp, 4, o.seed ?? 3);
    outline(c, {});
    if (winter) snowOnTops(c, rampMask(c, [o.ramp]), { density: 0.9 });
    return;
  }
  if (kind === 'bare') {
    const thick = bareCrown(c, { bark: o.bark, roots: [[cx + 0.5, top + 5, -Math.PI / 2, 8, 1]], depth: 3, spread: 0.8, seed: o.seed ?? 3 });
    outline(c, { mask: thick.grow(1) });
    if (winter) snowOnTops(c, thick, { above: true, density: 0.8 });
    return;
  }
  limb(c, cx + 0.5, top + 6, cx - 4, top + 1, 0.8, 0.5, o.bark);
  limb(c, cx + 0.5, top + 7, cx + 5, top + 2, 0.8, 0.5, o.bark);
  const clumps: [number, number, number][] = kind === 'fan'
    ? [[cx - 5, top + 2, 3.2], [cx + 6, top + 3, 3.2], [cx + 0.5, top - 3, 3.6]]
    : [[cx - 4, top + 1, 4], [cx + 5, top + 2, 4], [cx + 0.5, top - 3, 4.5], [cx + 0.5, top + 3, 3.5]];
  clumps.forEach(([x, y, r], i) => {
    if (kind === 'fan') fanCluster(c, x, y, r + 1, { ramp: o.ramp, level: i === 2 ? 0.7 : x < cx ? 0.55 : 0.35, seed: i });
    else leafClump(c, x, y, r, o.ramp, x < cx || i === 2 ? 0.62 : 0.38, i + (o.seed ?? 0));
  });
  outline(c, {});
}

// ---------------------------------------------------------------------------------------------- foliage helpers

/** One leafCluster using a ramp with sensible defaults. */
export function leafClump(c: PixelCanvas, x: number, y: number, r: number, ramp: string, level: number, seed = 1, stretch = 1): Mask {
  return leafCluster(c, x, y, r, { ramp, level, seed: seed * 7919 + 13, stretch });
}

/**
 * Conifer tiers inside a cone mask: rows of drooping frond clumps from top to bottom, lower tiers in front.
 * `tiers` rows; each clump's light comes from its position in the cone.
 */
export function paintTiers(c: PixelCanvas, cone: Mask, ramp: string, tiers: number, seed: number, o: { stretch?: number; gap?: boolean } = {}): void {
  const b = cone.bounds();
  if (!b) return;
  const R = rng(seed);
  const cx = b.x + b.w / 2;
  c.paintMask(cone.shrink(2), `${ramp}.0`);
  for (let t = 0; t < tiers; t++) {
    const k = tiers === 1 ? 1 : t / (tiers - 1);
    const ty = b.y + 3 + (b.h - 6) * Math.pow(k, 0.95);
    // half-width of the cone at this row
    let hw = 0;
    for (let x = b.x; x < b.x + b.w; x++) if (cone.has(x, Math.floor(ty))) hw = Math.max(hw, Math.abs(x + 0.5 - cx));
    hw = Math.max(2, hw);
    const r = Math.max(2, 1.8 + hw * 0.28);
    const pts: [number, number][] = [];
    for (let x = -hw + r * 0.6; x <= hw - r * 0.6 + 0.01; x += r * 1.25) pts.push([cx + x + R.range(-0.6, 0.6), ty + Math.pow(Math.abs(x) / hw, 2) * r * 0.9]);
    if (!pts.length) pts.push([cx, ty]);
    pts.sort((a, q) => Math.abs(q[0] - cx) - Math.abs(a[0] - cx));
    for (const [x, y] of pts) {
      const u = (x - cx) / Math.max(4, b.w / 2);
      const level = 0.5 - u * 0.38 - k * 0.12 + R.range(-0.05, 0.05);
      leafCluster(c, x, y, r, { ramp, level, stretch: o.stretch ?? 1.45, seed: R.int(0, 1e6), lit: 0.22 });
    }
  }
}

/**
 * Fan-shaped leaf cluster (goldfan): a wedge opening upward/outward from a stalk point at (x,y + r*0.7), with a lit
 * upper rim, radial vein lines and a dark base. `dir` tilts the fan (rad, 0 = up).
 */
export function fanCluster(c: PixelCanvas, x: number, y: number, r: number, o: { ramp: string; level: number; seed?: number; dir?: number; steps?: number[] }): Mask {
  const st = o.steps ?? paletteRamp(o.ramp).map((_, i) => i);
  const n = st.length;
  const ink = (s: number): string => `${o.ramp}.${st[Math.max(0, Math.min(n - 1, s))]}`;
  const m = new Mask(c.w, c.h);
  const dir = o.dir ?? 0;
  const px = x - Math.sin(dir) * r * 0.75, py = y + Math.cos(dir) * r * 0.75; // stalk point
  const base = Math.max(1, Math.min(n - 3, Math.round(o.level * (n - 2))));
  const half = 1.05; // half opening angle (rad)
  for (let yy = Math.floor(py - r * 2); yy <= Math.ceil(py + 2); yy++)
    for (let xx = Math.floor(px - r * 1.6); xx <= Math.ceil(px + r * 1.6); xx++) {
      const dx = xx + 0.5 - px, dy = yy + 0.5 - py;
      const d = Math.hypot(dx, dy);
      const a = Math.atan2(dx, -dy) - dir; // 0 = straight up from the stalk
      const lobe = 1 + 0.08 * Math.cos(a * 9 + (o.seed ?? 0)); // scalloped rim
      if (d > r * 1.5 * lobe || d < 0.6 || Math.abs(a) > half) continue;
      const rim = d / (r * 1.5);
      let s = base;
      if (rim > 0.78 && a < 0.35) s = base + 1; // lit outer rim (left/upper half)
      if (rim > 0.86 && a < -0.2 && o.level > 0.6) s = base + 2;
      if (rim < 0.42) s = base - 1; // dark throat
      if (Math.abs(((a + half) / (2 * half)) * 5 - Math.round(((a + half) / (2 * half)) * 5)) < 0.09 && rim > 0.35 && rim < 0.8) s = base - 1; // veins
      if (a > half * 0.7) s = Math.min(s, base); // shaded right edge
      c.set(xx, yy, ink(s));
      m.set(xx, yy);
    }
  return m;
}

// ---------------------------------------------------------------------------------------------- tree sheet builder

export interface TreeSpec {
  id: string;
  w: number;
  h: number;
  frames: number;
  sway: number;
  variants: Variant[];
  meta?: SpriteMeta;
  draw(c: PixelCanvas, frame: number, v: Variant): void;
}

/** `tree.<id>` plus `tree.<id>@<season>` sheets, all with the same frame layout. */
export function treeSprites(s: TreeSpec): SpriteSource[] {
  return s.variants.map((v) =>
    sheet({
      id: v === 'base' ? `tree.${s.id}` : `tree.${s.id}@${v}`,
      w: s.w,
      h: s.h,
      frames: s.frames,
      meta: { seasonal: true, sway: v === 'winter' ? s.sway * 0.5 : s.sway, shadow: 'cast', ...s.meta },
      draw: (c, f) => s.draw(c, f, v),
    }),
  );
}

/** Draw `fn` on a smaller canvas (w x h) and place it bottom-centre on `c` (the "young tree" stage). */
export function young(c: PixelCanvas, w: number, h: number, fn: (k: PixelCanvas) => void): void {
  const k = new PixelCanvas(w, h);
  fn(k);
  c.blit(k, Math.floor((c.w - w) / 2), c.h - h);
}

/** Standard stage dispatcher: frames 0..2 small stages, `stages` = young frame index, `stages+1` = mature. */
export function stageFrame(c: PixelCanvas, frame: number, o: {
  ramp: string; kind: StageKind; bark: Bark; winter: boolean; youngSize: [number, number];
  mature: (k: PixelCanvas) => void; seed?: number;
}): void {
  if (frame <= 2) { smallStage(c, frame as 0 | 1 | 2, { ramp: o.ramp, kind: o.kind, bark: o.bark, winter: o.winter, seed: o.seed }); return; }
  if (frame === 3) { young(c, o.youngSize[0], o.youngSize[1], o.mature); return; }
  o.mature(c);
}

// ---------------------------------------------------------------------------------------------- layered canopies

export interface Tier {
  shape: Mask;
  ramp?: string;
  steps?: number[];
  clump?: number;
  bias?: number;
  spacing?: number;
  seed?: number;
}

/**
 * Canopy tiers drawn in order (first = furthest back / lowest). Each tier is painted dark inside, filled with lit
 * clumps by `canopy()`, then laid over what is already there after casting a 1-2 px contact shade onto it, so every
 * tier reads as its own layer. Returns the union mask of all foliage.
 */
export function layeredCanopy(c: PixelCanvas, tiers: Tier[], o: { ramp: string; clump: number; shade?: Ink } = { ramp: 'leaf', clump: 5 }): Mask {
  let all = new Mask(c.w, c.h);
  tiers.forEach((t, i) => {
    const ramp = t.ramp ?? o.ramp;
    const st = t.steps;
    const layer = new PixelCanvas(c.w, c.h);
    layer.paintMask(t.shape.shrink(2), `${ramp}.${st ? st[0] : 0}`);
    canopy(layer, t.shape, { ramp, steps: st, clump: t.clump ?? o.clump, spacing: t.spacing ?? 1.08, bias: t.bias ?? 0, seed: t.seed ?? i * 17 + 3 });
    const m = layer.mask();
    m.shift(1, 1).union(m.shift(0, 2)).subtract(m).each((x, y) => {
      const v = c.get(x, y);
      if (v) c.set(x, y, o.shade ?? shadeOf(v, -2));
    });
    c.blit(layer, 0, 0);
    all = all.union(m);
  });
  return all;
}

/** Union of ellipses [cx, cy, rx, ry]. */
export function lobes(w: number, h: number, list: ReadonlyArray<readonly [number, number, number, number]>): Mask {
  const m = new Mask(w, h);
  for (const [x, y, rx, ry] of list) m.addEllipse(x, y, rx, ry);
  return m;
}

/** Small 2x2 clusters of `inks` scattered over the opaque, inner part of `within` (blossoms, flowers, berries). */
export function sprinkle(c: PixelCanvas, within: Mask, count: number, inks: [Ink, Ink, Ink, Ink?], o: { seed?: number | string; region?: (x: number, y: number) => boolean; size?: 1 | 2 | 3 } = {}): void {
  const R = rng(o.seed ?? 'sprinkle');
  const inner = within.shrink(1);
  const b = inner.bounds();
  if (!b) return;
  let placed = 0;
  for (let tries = 0; tries < count * 12 && placed < count; tries++) {
    const x = R.int(b.x, b.x + b.w - 1), y = R.int(b.y, b.y + b.h - 1);
    if (!inner.has(x, y) || !inner.has(x + 1, y + 1) || (o.region && !o.region(x, y))) continue;
    placed++;
    const [a, bb, cc, dd] = inks;
    if ((o.size ?? 2) === 1) { c.set(x, y, a); continue; }
    c.set(x, y, a); c.set(x + 1, y, bb); c.set(x, y + 1, bb); c.set(x + 1, y + 1, cc);
    if (dd !== undefined && (o.size === 3 || R.chance(0.4))) c.set(x - 1, y, dd);
  }
}
