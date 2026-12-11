/**
 * Hair: a back mass (behind the body), a cap + fringe + side locks (over the face), and extras (buns, braids, puffs,
 * coils, tails, a pompadour roll). Every style is a small parameter record; the masks are built from the head geometry
 * so a style fits every face shape. Shading is strand-clump based: pixels are grouped into locks fanning out from the
 * parting, each lock lit from the upper-left as part of the whole volume, with a dark seam between locks and a sheen
 * band on the lit crown. 5-step colour sets come from colors.ts (outline, dark, mid, light, sheen).
 */
import { Mask, lightValue, pal, type PixelCanvas } from '@/art/kit';
import { HAIR, skinInks, type Ramp5 } from './colors';
import { S, type Geo } from './geom';
import type { HairColor, HairStyle, PortraitLook } from './types';

type Fringe = 'sweep_near' | 'blunt' | 'swept' | 'sweep_far' | 'curtain' | 'spiky' | 'floppy' | 'high' | 'receded' | 'none' | 'wisps' | 'curly' | 'tufts' | 'low_swept';
type Back = 'none' | 'nape' | 'bob' | 'shoulder' | 'long' | 'waves' | 'mop';
type Extra = 'bun' | 'knot' | 'puff' | 'coil' | 'braid_side' | 'braid_back' | 'ponytail' | 'twin' | 'pomp' | 'crown_braid' | 'locs';
type Texture = 'smooth' | 'wavy' | 'curly' | 'spiky' | 'fuzzy' | 'coarse';

interface StyleDef {
  /** Volume around the skull (px). */
  vol: number;
  /** Parting / crown point relative to (FX, skull top). */
  part: [number, number];
  fringe: Fringe;
  /** Fringe bottom relative to EY (negative = above the eyes). */
  fy: number;
  /** Side locks: 0 none, else last row relative to EY. */
  near: number;
  far: number;
  /** Lock width at the top (px). */
  lockW: number;
  back: Back;
  /** Back mass bottom relative to EY. */
  by: number;
  extras: Extra[];
  clumps: number;
  tex: Texture;
  /** Hairline height on the near temple (relative to EY) when not covered by a lock. */
  temple: number;
}

const D: StyleDef = { vol: 1, part: [0, 0], fringe: 'swept', fy: -5, near: 0, far: 0, lockW: 2, back: 'none', by: 0, extras: [], clumps: 7, tex: 'smooth', temple: -2 };
const st = (o: Partial<StyleDef>): StyleDef => ({ ...D, ...o });

export const STYLES: Record<HairStyle, StyleDef> = {
  bald: st({ fringe: 'none', vol: 0, temple: 99, clumps: 0 }),
  buzz: st({ fringe: 'high', fy: -7, vol: 0.3, clumps: 0, tex: 'fuzzy', temple: -2 }),
  stubble: st({ fringe: 'high', fy: -7, vol: 0, clumps: 0, tex: 'fuzzy', temple: -2 }),
  bob_blunt: st({ fringe: 'blunt', fy: -4, near: 11, far: 10, lockW: 3, back: 'bob', by: 11, vol: 1.4, part: [-2, 0], clumps: 9 }),
  curls_short: st({ fringe: 'curly', fy: -7, vol: 1.6, tex: 'curly', clumps: 9, temple: -2 }),
  messy_knot: st({ fringe: 'wisps', fy: -6, near: 6, far: 4, lockW: 1, vol: 1, extras: ['knot'], part: [-3, 0], clumps: 8, tex: 'wavy' }),
  braid_crown: st({ fringe: 'curtain', fy: -6, vol: 0.8, extras: ['braid_side'], part: [-1, 0], clumps: 8, temple: -2 }),
  crop_top: st({ fringe: 'swept', fy: -6, vol: 1.6, part: [-4, 0], clumps: 6, temple: -3, tex: 'coarse' }),
  floppy: st({ fringe: 'floppy', fy: -1, near: 4, far: 2, lockW: 2, vol: 1.6, back: 'nape', by: 3, part: [-4, 0], clumps: 7, tex: 'wavy' }),
  long_waves: st({ fringe: 'curtain', fy: -4, near: 30, far: 30, lockW: 3, back: 'waves', by: 30, vol: 1.8, part: [-1, 0], clumps: 9, tex: 'wavy' }),
  close_crop: st({ fringe: 'high', fy: -7, vol: 0.6, clumps: 10, tex: 'fuzzy', temple: -2 }),
  cloud: st({ fringe: 'wisps', fy: -6, near: 2, far: 1, lockW: 2, vol: 3.2, back: 'nape', by: 1, clumps: 10, tex: 'fuzzy', extras: ['bun'] }),
  bun_tight: st({ fringe: 'curtain', fy: -6, vol: 0.6, extras: ['bun'], part: [0, 0], clumps: 8, temple: -2 }),
  spiky_mop: st({ fringe: 'spiky', fy: -4, near: 2, far: 1, vol: 2.8, back: 'mop', by: 2, clumps: 9, tex: 'spiky', part: [-2, 2] }),
  puff: st({ fringe: 'high', fy: -6, vol: 0.6, extras: ['puff'], part: [-2, -1], clumps: 9, tex: 'fuzzy', temple: -2 }),
  long_braid: st({ fringe: 'swept', fy: -5, near: 4, far: 1, vol: 1, extras: ['braid_side'], part: [-2, 0], clumps: 8, tex: 'wavy' }),
  pompadour: st({ fringe: 'none', fy: -7, vol: 1, extras: ['pomp'], back: 'nape', by: 1, clumps: 9, temple: -2 }),
  crop_flat: st({ fringe: 'high', fy: -6, vol: 0.5, clumps: 9, tex: 'coarse', temple: -2 }),
  tufty_crop: st({ fringe: 'tufts', fy: -6, vol: 1.2, clumps: 8, tex: 'coarse', part: [-2, 1], temple: -2 }),
  wild: st({ fringe: 'wisps', fy: -6, near: 6, far: 4, lockW: 3, vol: 3, back: 'mop', by: 6, clumps: 10, tex: 'fuzzy' }),
  shaggy: st({ fringe: 'low_swept', fy: -3, near: 7, far: 5, lockW: 3, vol: 2.2, back: 'mop', by: 8, clumps: 9, tex: 'wavy', part: [-3, 0] }),
  undercut_sweep: st({ fringe: 'sweep_near', fy: 2, near: 9, far: 0, lockW: 3, vol: 1.4, part: [3, 0], clumps: 7, temple: -3 }),
  short_ponytail: st({ fringe: 'swept', fy: -6, vol: 0.9, extras: ['ponytail'], part: [-2, 0], clumps: 8, tex: 'coarse' }),
  grey_crop: st({ fringe: 'swept', fy: -6, vol: 0.8, clumps: 8, tex: 'wavy', temple: -2 }),
  tall_coil: st({ fringe: 'curtain', fy: -7, vol: 0.4, extras: ['coil'], part: [0, 0], clumps: 9, temple: -2 }),
  bald_fringe: st({ fringe: 'none', vol: 0.4, back: 'nape', by: 2, clumps: 6, tex: 'wavy', temple: -1 }),
  long_straight: st({ fringe: 'blunt', fy: -4, near: 30, far: 30, lockW: 2, back: 'long', by: 30, vol: 1.2, clumps: 9 }),
  twin_tails: st({ fringe: 'curtain', fy: -4, near: 3, far: 2, vol: 1, extras: ['twin'], clumps: 8 }),
  side_part: st({ fringe: 'swept', fy: -5, vol: 1.2, part: [-4, 0], clumps: 7, temple: -2 }),
  wavy_shoulder: st({ fringe: 'curtain', fy: -5, near: 16, far: 14, lockW: 3, back: 'shoulder', by: 16, vol: 1.8, clumps: 9, tex: 'wavy' }),
  hidden: st({ fringe: 'none', vol: 0, temple: 99, clumps: 0 }),
};

/** Cheap deterministic hash in [0,1). */
const h01 = (a: number, b: number): number => {
  let n = (a * 374761393 + b * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Fringe bottom row at column x (hair covers rows < return value on the face). */
function fringeY(def: StyleDef, g: Geo, x: number): number {
  const base = g.EY + def.fy;
  const dx = x - g.FX;
  switch (def.fringe) {
    case 'blunt': return base + (x % 3 === 0 ? 1 : 0) * 0 + (dx > 5 ? -1 : 0);
    case 'swept': return Math.round(base - 1 + dx * 0.28 + (h01(x, 3) > 0.6 ? 1 : 0));
    case 'low_swept': return Math.round(base + 0.5 + dx * 0.3 + (x % 2 ? 1 : 0));
    case 'sweep_near': return Math.round(Math.max(g.EY - 8, base - Math.max(0, dx + 3) * 1.4 + (x % 2 ? 0 : 1)));
    case 'sweep_far': return Math.round(base + Math.max(-6, Math.min(4, (dx - 2) * 0.9)) - 4 + (dx > 2 ? 0 : -2));
    case 'floppy': return Math.round(base - 3 + Math.max(0, 4 - Math.abs(dx + 1) * 0.6) + (x % 2 ? 0 : 1) - Math.max(0, dx - 3) * 0.6);
    case 'curtain': return Math.round(base - 1 + Math.min(4, Math.abs(dx + 0.5) * 0.7) - 3 + 1);
    case 'spiky': return base + ([0, 2, 1, 3, 0, 2][((x % 6) + 6) % 6]) - 1;
    case 'curly': return base + (x % 2 ? 0 : 1);
    case 'tufts': return base + ([0, 1, 2, 0, 1][((x % 5) + 5) % 5]);
    case 'wisps': return base + (h01(x, 7) > 0.7 ? 1 : 0) + (dx > 3 ? -1 : 0);
    case 'high': return base + (dx > 4 ? -1 : 0);
    case 'receded': return base - 2;
    case 'none': return -99;
  }
}

export interface HairMasks { back: Mask; front: Mask; extrasBack: Mask; extrasFront: Mask; vol: Mask }

export function hairMasks(look: PortraitLook, g: Geo): HairMasks {
  const def = STYLES[look.hair.style];
  const back = new Mask(S, S), front = new Mask(S, S), extrasBack = new Mask(S, S), extrasFront = new Mask(S, S);
  const top = g.HY - g.ry;
  const vol = def.vol;
  const volMask = Mask.ellipse(S, S, g.HX + 0.4, g.HY - vol * 0.45, g.rx + vol, g.ry + vol);
  if (def.tex === 'spiky' || def.fringe === 'tufts') {
    const tufts = def.fringe === 'tufts';
    // spikes poking out of the silhouette
    const cx = g.HX + 0.4, cy = g.HY - vol * 0.45;
    for (let k = 0; k < (tufts ? 3 : 9); k++) {
      const a = tufts ? Math.PI * (1.3 + k * 0.13) : Math.PI * (0.92 + k * 0.15) + (k % 2 ? 0.05 : -0.04);
      const r0x = g.rx + vol - 1, r0y = g.ry + vol - 1, len = tufts ? 2.2 + (k % 2) * 0.8 : 3.2 + (k % 3) * 0.9;
      const bx = cx + Math.cos(a) * r0x, by = cy + Math.sin(a) * r0y;
      const tx = cx + Math.cos(a) * (r0x + len), ty = cy + Math.sin(a) * (r0y + len);
      const nx = -Math.sin(a) * 1.8, ny = Math.cos(a) * 1.8;
      volMask.addPolygon([[bx + nx, by + ny], [tx, ty], [bx - nx, by - ny]]);
    }
  }
  if (def.fringe === 'none' && !def.extras.length && def.back === 'none' && def.near === 0) return { back, front, extrasBack, extrasFront, vol: volMask };
  const earTop = g.EY + 1;
  // cap: the volume above the hairline. Near temple: hair comes down to the temple line; behind the ear (x < ear) down to the nape.
  const earX = g.L[g.EY + 3];
  if (def.fringe !== 'none' || def.back !== 'none') {
    volMask.each((x, y) => {
      if (def.fringe === 'none') {
        // fringe-less (bald crown, pompadour base): only the back/side band below the crown
        const lx = g.L[Math.min(y, g.chin)];
        const band = y < g.EY - 3 ? 1 + (y - (g.EY - 8)) * 0.5 : 3;
        if (def.back === 'nape' && y > g.EY - 8 && y <= earTop + 1 && x < g.nearEyeX - 6 && x <= lx + band) front.set(x, y);
        if (def.back === 'nape' && y > g.EY - 6 && y <= g.EY + 1 && x >= g.R[y] - 1 && x <= g.R[y] + 1 && look.hair.style === 'bald_fringe') front.set(x, y);
        return;
      }
      const fy = fringeY(def, g, x);
      const templeY = g.EY + def.temple;
      // near side: x left of the near brow end -> temple line
      const nearEdge = g.nearEyeX - 6;
      let limit = fy;
      if (x < nearEdge) limit = Math.max(fy, Math.min(templeY + (nearEdge - x) * 0.9, earTop));
      if (x < earX) limit = earTop + 2; // behind the ear: hair to the nape line
      if (y < limit) front.set(x, y);
    });
  }
  // side locks
  const lock = (far: boolean, end: number): void => {
    if (!end) return;
    const y1 = Math.min(S - 1, g.EY + end);
    for (let y = g.EY - 4; y <= y1; y++) {
      const t = (y - (g.EY - 4)) / Math.max(1, y1 - (g.EY - 4));
      const w = Math.max(1, Math.round((far ? def.lockW - 1.4 : def.lockW - 0.6) * (1 - t * 0.35) + vol * 0.3));
      const edgeIn = far ? g.R[Math.min(y, g.chin)] : g.L[Math.min(y, g.chin)];
      const ein = edgeIn > 90 || edgeIn < -90 ? (far ? g.FX + 6 : g.HX - 9) : edgeIn;
      const out = Math.round((far ? vol * 0.7 : vol) + 0.5 + (def.back === 'waves' ? Math.sin(y * 0.7) * 0.8 : 0) + (y > g.chin ? (y - g.chin) * 0.25 : 0));
      const tip = y === y1 ? 1 : 0;
      if (far) for (let x = ein - w + 1 + tip; x <= ein + out - tip; x++) front.set(x, y);
      else for (let x = ein - out + tip; x <= ein + w - 1 - tip; x++) front.set(x, y);
    }
  };
  lock(false, def.near);
  lock(true, def.far);
  // back mass
  if (def.back !== 'none') {
    const by = Math.min(S, g.EY + def.by);
    volMask.each((x, y) => { if (y >= g.HY - 2) back.set(x, y); });
    const spread = def.back === 'nape' ? 0 : def.back === 'bob' ? 1.5 : def.back === 'mop' ? 2 : 2.5;
    for (let y = g.HY - 2; y < by; y++) {
      const t = (y - g.HY) / Math.max(1, by - g.HY);
      const lx = g.HX - g.rx - vol - spread * t + (def.back === 'nape' ? 2 + t * 2 : 0) + (def.back === 'waves' ? Math.sin(y * 0.55) * 1.2 : 0);
      const rx = g.HX + g.rx + vol + spread * t * 1.2 - (def.back === 'nape' ? 6 : 0) + (def.back === 'waves' ? Math.sin(y * 0.55 + 1.5) * 1.2 : 0);
      const tipCut = y >= by - 2 && def.back !== 'bob' ? (y - (by - 2)) * 1.5 : 0;
      for (let x = Math.round(lx + tipCut); x <= Math.round(rx - tipCut); x++) back.set(x, y);
    }
    if (def.back === 'bob') for (let x = 0; x < S; x++) back.set(x, by - 1, back.has(x, by - 1) && x > g.HX - g.rx - 2);
  }
  // extras
  for (const e of def.extras) extraMask(e, g, def, top, extrasBack, extrasFront);
  return { back, front, extrasBack, extrasFront, vol: volMask };
}

function extraMask(e: Extra, g: Geo, def: StyleDef, top: number, back: Mask, front: Mask): void {
  switch (e) {
    case 'bun': front.addEllipse(g.HX - 8, top + 2.5 - def.vol * 0.4, 4.2, 3.8); break;
    case 'knot': front.addEllipse(g.HX - 3, top - 1, 5.4, 4.2).addPolygon([[g.HX - 8, top - 2], [g.HX - 11, top - 4], [g.HX - 7, top]]).addPolygon([[g.HX + 1, top - 4], [g.HX + 3, top - 7], [g.HX + 2, top - 2]]); break;
    case 'puff': front.addEllipse(g.HX - 1, top - 3.5, 8.5, 7); break;
    case 'coil':
      front.addEllipse(g.HX - 0.5, top - 0.5, 6.8, 3.4).addEllipse(g.HX - 1, top - 4, 5.4, 3).addEllipse(g.HX - 1.5, top - 6.8, 3.6, 2.2);
      break;
    case 'ponytail': back.addPolygon([[g.HX - 8, top + 6], [g.HX - 12.5, top + 8], [g.HX - 14, top + 13], [g.HX - 12, top + 15], [g.HX - 9, top + 11]]); break;
    case 'twin':
      back.addEllipse(g.HX - 12, g.EY + 2, 3, 6).addEllipse(g.HX + 12.5, g.EY + 3, 2.6, 5.5);
      break;
    case 'pomp':
      front.addPolygon([[g.HX - 9, top + 6], [g.HX - 6, top - 1], [g.HX + 1, top - 3.5], [g.FX + 5, top - 3], [g.FX + 8.5, top + 0.5], [g.FX + 8, top + 4], [g.FX + 4, top + 5.5], [g.HX - 2, top + 4.5]]);
      break;
    case 'braid_side': {
      // links falling over the near shoulder
      for (let k = 0; k < 7; k++) front.addEllipse(g.HX - 9 + k * 0.3, g.EY + 4 + k * 3.2, 2.1, 1.9);
      break;
    }
    case 'braid_back': for (let k = 0; k < 6; k++) back.addEllipse(g.HX - 11 - k * 0.4, g.EY + 2 + k * 3, 2, 1.8); break;
    case 'crown_braid': front.addEllipse(g.HX, top + 2, g.rx + 1, 2.2); break;
    case 'locs': break;
  }
}

/** Strand-clump shading over a mask. */
export function shadeHair(c: PixelCanvas, m: Mask, r: Ramp5, g: Geo, look: PortraitLook, o: { px: number; py: number; clumps: number; tex: Texture; flat?: number; cx?: number; cy?: number; rx?: number; ry?: number }): void {
  const cx = o.cx ?? g.HX + 0.5, cy = o.cy ?? g.HY - 1;
  const rx = o.rx ?? g.rx + 3, ry = o.ry ?? g.ry + 3;
  const seed = look.hair.style.length * 7 + look.hair.color.length;
  m.each((x, y) => {
    let u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    // hair hanging below the skull is a vertical drape: light it like a cylinder, not the underside of a ball
    if (v > 0.3) { v = 0.3; u = Math.max(-0.95, Math.min(0.95, u * 1.15)); }
    const r2 = Math.min(0.96, u * u + v * v);
    let val = lightValue([u, v, Math.sqrt(1 - r2) * 1.1], { ambient: 0.3 }) - 0.17 + (o.flat ?? 0);
    // sheen band: a ring on the lit (upper-left) part of the volume
    const rr = Math.sqrt(u * u + v * v);
    if (rr > 0.5 && rr < 0.74 && u < 0.25 && v < -0.05) val += 0.16;
    if (o.clumps > 0) {
      const ang = Math.atan2(y + 0.5 - o.py, x + 0.5 - o.px);
      const dist = Math.hypot(x + 0.5 - o.px, y + 0.5 - o.py);
      let f = (ang / Math.PI) * o.clumps;
      if (o.tex === 'wavy') f += Math.sin(dist * 0.5) * 0.3;
      if (o.tex === 'curly' || o.tex === 'fuzzy') f += Math.sin(dist * 1.1) * 0.35;
      const k = Math.floor(f), s = f - k;
      val += (h01(k, seed) - 0.5) * 0.14; // each lock its own value
      const span = (dist * Math.PI) / o.clumps; // px across one lock at this distance
      const px = s * span; // px from the lock's left seam
      if (px < 0.9 && dist > 2.5 && span > 2.2) val -= 0.2; // a continuous 1 px seam
      else if (px > span - 1.6 && span > 3) val -= 0.06; // shade side of the lock
      else if (px < 2.2) val += 0.05; // lit side of the lock
    }
    const steps = val < 0.3 ? 1 : val < 0.56 ? 2 : val < 0.74 ? 3 : 4;
    c.set(x, y, r[steps]);
  });
}

function streaks(c: PixelCanvas, m: Mask, g: Geo, look: PortraitLook, r: Ramp5): void {
  const s = look.hair.streak;
  if (!s) return;
  const grey = HAIR.grey, white = HAIR.white;
  const idx = (v: number): number => r.indexOf(v);
  m.each((x, y) => {
    const i = idx(c.get(x, y));
    if (i < 0) return;
    let on = false;
    if (s === 'temples') on = x < g.nearEyeX - 4 && y > g.EY - 9 && y < g.EY + 5 && (x + Math.floor(y / 2)) % 3 !== 0;
    if (s === 'salt') on = h01(x * 3, y * 5) > 0.72;
    if (s === 'lock') on = x >= g.FX - 2 && x <= g.FX && y < g.EY - 2;
    if (on) c.set(x, y, (s === 'lock' ? white : grey)[Math.max(1, Math.min(3, i))]);
  });
}

export interface HairLayers { back: PixelCanvas; front: PixelCanvas; masks: HairMasks }

/** Paint hair into two layers (behind body / over face). The front layer's edge over skin casts a 1 px shadow. */
export function paintHair(look: PortraitLook, g: Geo, mk: () => PixelCanvas): HairLayers {
  const def = STYLES[look.hair.style];
  const r = HAIR[look.hair.color];
  const masks = hairMasks(look, g);
  const back = mk(), front = mk();
  const top = g.HY - g.ry;
  const px = g.FX + def.part[0], py = top + def.part[1] - 1;
  const opts = { px, py, clumps: def.clumps, tex: def.tex };
  // back mass is in the head's shade: one step darker overall
  shadeHair(back, masks.back, [r[0], r[1], r[1], r[2], r[3]], g, look, opts);
  shadeHair(front, masks.front, r, g, look, opts);
  if (def.fringe === 'high' && def.clumps === 0) {
    // buzz / stubble: flat short texture
    masks.front.each((x, y) => front.set(x, y, def.vol < 0.2 ? (((x + y) % 3 === 0) ? r[1] : r[2]) : (x + y * 2) % 5 === 0 ? r[1] : y < top + 3 && x < g.HX ? r[3] : r[2]));
  }
  if (look.shaved) {
    const sk = skinInks(look.skin);
    masks.front.each((x, y) => {
      const side = look.shaved === 'far' ? x > g.FX + 1 : x < g.HX - 3;
      if (side && y > top + 2) front.set(x, y, (x + y) % 2 === 0 ? r[1] : (y < g.EY - 2 ? sk[1] : sk[2]));
    });
  }
  for (const e of def.extras) paintExtra(e, back, front, masks, g, look, r, top, def);
  streaks(front, masks.front, g, look, r);
  return { back, front, masks };
}

function paintExtra(e: Extra, back: PixelCanvas, front: PixelCanvas, m: HairMasks, g: Geo, look: PortraitLook, r: Ramp5, top: number, def: StyleDef): void {
  const tie = pal(look.hair.tie ? `${look.hair.tie}.2` : 'ink.1');
  const tieD = pal(look.hair.tie ? `${look.hair.tie}.1` : 'ink.0');
  const region = (mask: Mask, cx: number, cy: number, rx: number, ry: number): Mask => Mask.ellipse(S, S, cx, cy, rx, ry).intersect(mask);
  switch (e) {
    case 'bun': {
      const cx = g.HX - 8, cy = top + 2.5 - def.vol * 0.4;
      const mm = region(m.extrasFront, cx, cy, 5, 5);
      shadeHair(front, mm, r, g, look, { px: cx + 4, py: cy + 2, clumps: 4, tex: 'wavy', cx, cy, rx: 4.2, ry: 3.8 });
      // contact line where the bun sits on the head
      mm.each((x, y) => { if (m.front.has(x + 1, y) && !mm.has(x + 1, y)) front.set(x, y, r[1]); });
      if (look.hair.tie) { front.set(Math.round(cx) + 3, Math.round(cy) + 2, tie); front.set(Math.round(cx) + 3, Math.round(cy) + 1, tieD); }
      break;
    }
    case 'knot': {
      const cx = g.HX - 3, cy = top - 1;
      const mm = region(m.extrasFront, cx, cy, 9, 7);
      shadeHair(front, mm, r, g, look, { px: cx + 1, py: cy + 1, clumps: 5, tex: 'wavy', cx, cy, rx: 5.4, ry: 4.2 });
      // wrap line around the knot
      for (let i = -3; i <= 3; i++) if (mm.has(Math.round(cx + i), Math.round(cy + 1 + i * 0.3))) front.set(Math.round(cx + i), Math.round(cy + 1 + i * 0.3), r[1]);
      break;
    }
    case 'puff': {
      const cx = g.HX - 1, cy = top - 3.5;
      const mm = region(m.extrasFront, cx, cy, 9, 8);
      shadeHair(front, mm, r, g, look, { px: cx, py: cy + 8, clumps: 12, tex: 'fuzzy', cx, cy, rx: 8.5, ry: 7 });
      // cord tie at the base
      for (let x = Math.round(cx) - 3; x <= Math.round(cx) + 3; x++) if (m.extrasFront.has(x, Math.round(cy) + 6)) front.set(x, Math.round(cy) + 6, x < cx ? tie : tieD);
      break;
    }
    case 'coil': {
      // stacked smooth turns, each lit from the upper-left with a groove under it
      const rings: Array<[number, number, number, number]> = [[g.HX - 1.5, top - 6.8, 3.6, 2.2], [g.HX - 1, top - 4, 5.4, 3], [g.HX - 0.5, top - 0.5, 6.8, 3.4]];
      for (const [cx, cy, rx, ry] of rings) {
        const ring = Mask.ellipse(S, S, cx, cy, rx, ry);
        ring.each((x, y) => {
          const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
          let k = u < -0.35 ? 3 : u < 0.4 ? (v < 0 ? 3 : 2) : 2;
          if (u < -0.1 && u > -0.55 && v < -0.1) k = 4;
          if (u > 0.6 || v > 0.6) k = 1;
          front.set(x, y, r[k]);
        });
      }
      break;
    }
    case 'ponytail':
      shadeHair(back, m.extrasBack, r, g, look, { px: g.HX - 8, py: top + 6, clumps: 3, tex: 'coarse' });
      back.set(g.HX - 9, top + 7, tie); back.set(g.HX - 10, top + 8, tie); back.set(g.HX - 9, top + 8, tieD);
      break;
    case 'twin':
      shadeHair(back, m.extrasBack, r, g, look, { px: g.HX, py: g.EY - 6, clumps: 4, tex: 'smooth' });
      break;
    case 'pomp': {
      const mm = m.extrasFront;
      shadeHair(front, mm, r, g, look, { px: g.HX - 12, py: top + 10, clumps: 9, tex: 'wavy', cx: g.HX + 3, cy: top + 1, rx: 10, ry: 6 });
      // the curl of the roll: a dark underside line
      mm.each((x, y) => { if (!mm.has(x, y + 1) && x > g.HX) front.set(x, y, r[1]); });
      break;
    }
    case 'braid_side': {
      const mm = m.extrasFront;
      mm.each((x, y) => {
        const k = Math.floor((y - g.EY - 2.5) / 3.2);
        const local = (y - g.EY - 2.5) - k * 3.2;
        const side = (x + k) % 2 === 0;
        const v = local < 0.9 ? 1 : local < 2.2 ? (side ? 3 : 2) : 2;
        front.set(x, y, r[v]);
      });
      if (look.hair.tie) {
        const yb = Math.round(g.EY + 4 + 6 * 3.2);
        for (let x = g.HX - 11; x <= g.HX - 6; x++) if (mm.has(x, yb)) front.set(x, yb, tie);
      }
      break;
    }
    case 'braid_back':
      shadeHair(back, m.extrasBack, r, g, look, { px: g.HX - 11, py: g.EY, clumps: 2, tex: 'smooth' });
      break;
    case 'crown_braid':
      m.extrasFront.each((x, y) => front.set(x, y, r[(x + y) % 3 === 0 ? 1 : 3]));
      break;
    case 'locs':
      break;
  }
}

/** 1 px shadow the hair casts on the skin just below its edge (forehead under a fringe, cheek beside a lock). */
export function hairShadow(c: PixelCanvas, front: Mask, g: Geo, look: PortraitLook): void {
  const sk = skinInks(look.skin);
  g.head.each((x, y) => {
    if (front.has(x, y)) return;
    if (front.has(x, y - 1) || (front.has(x - 1, y) && y < g.EY + 8)) {
      const v = c.get(x, y);
      if (v === sk[2] || v === sk[3]) c.set(x, y, sk[1]);
    }
  });
}

export const hairColorRamp = (h: HairColor): Ramp5 => HAIR[h];
