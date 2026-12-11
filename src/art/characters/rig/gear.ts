/**
 * Headwear, accessories and held props. Hats return how much hair they hide (HairCover). Long props (poles, staffs,
 * nets, umbrellas) are drawn after the outline pass (`post`) with their own 2-tone shading so they stay thin.
 */
import { Mask } from '@/art/kit';
import { pal } from '@/art/palette';
import { FrameOps, Z, FW, FH, rect, ell, empty, rows, cols, capsule, lineMask, poly, type Pt } from './frame';
import type { HairCover, HeadGeo } from './head';
import { PROP, cloth, type Mat } from './materials';
import type { Accessory, Gear, Hat, ResolvedLook } from './options';
import type { Skel } from './pose';

const full = (): Mask => rect(0, 0, FW, FH);

// ------------------------------------------------------------------------------------------------ hats

interface HatDef { colors: [string, string]; draw(fo: FrameOps, g: HeadGeo, c: Mat, c2: Mat, skin: Mat, hair: Mat): HairCover }

/** A brimmed hat: brim disc + crown dome + band. */
function brimmed(fo: FrameOps, g: HeadGeo, c: Mat, c2: Mat, o: { brimRx: number; brimRy: number; brimY: number; crownRx: number; crownRy: number; crownY: number; band?: boolean; droop?: boolean }): Mask {
  const side = g.k.view === 'side';
  const x = side ? g.hx + 0.5 : g.hx;
  let brim = ell(x, g.T + o.brimY, o.brimRx, o.brimRy);
  if (o.droop) {
    const b = brim.bounds();
    if (b) brim = brim.union(rect(b.x, Math.round(g.T + o.brimY), 2, 2)).union(rect(b.x + b.w - 2, Math.round(g.T + o.brimY), 2, 2));
  }
  const crown = ell(x, g.T + o.crownY, o.crownRx, o.crownRy).intersect(rows(full(), -9, Math.round(g.T + o.brimY)));
  fo.add(brim, c, Z.hat, { frac: 0.3 });
  // underside of the brim: one darker row along the bottom edge
  const under: Pt[] = [];
  brim.each((px, py) => { if (!brim.has(px, py + 1)) under.push([px, py]); });
  fo.px(under, c.s, Z.hat + 0.1);
  fo.add(crown, c, Z.hat + 1, { frac: 0.3, sep: true });
  if (o.band) {
    const b = crown.bounds();
    if (b) { const band: Pt[] = []; crown.each((px, py) => { if (py === b.y + b.h - 1) band.push([px, py]); }); fo.px(band, c2.m, Z.hat + 1.2); }
  }
  // shade the face just under the brim
  const brimB = brim.bounds();
  if (brimB && g.k.view === 'front') {
    const y = brimB.y + brimB.h;
    const pts: Pt[] = [];
    for (let px = brimB.x; px < brimB.x + brimB.w; px++) if (g.head.has(px, y)) pts.push([px, y]);
    fo.px(pts, pal('ink.2'), Z.hat - 0.5, { onlyOpaque: true });
  }
  return brim.union(crown);
}

const HATS: Readonly<Record<Exclude<Hat, 'none'>, HatDef>> = {
  sunhat: { colors: ['straw', 'vermilion'], draw: (fo, g, c, c2) => { brimmed(fo, g, c, c2, { brimRx: g.rx + 3, brimRy: 2.2, brimY: 3, crownRx: g.rx - 1.5, crownRy: 2.6, crownY: 1.6, band: true }); return { hides: 'top', brimRow: g.T + 4 }; } },
  sunhat_wide: {
    colors: ['straw', 'straw'], draw: (fo, g, c) => {
      const m = brimmed(fo, g, c, c, { brimRx: g.rx + 4.6, brimRy: g.k.view === 'side' ? 2 : 2.8, brimY: 3, crownRx: g.rx - 2, crownRy: 2.4, crownY: 1.4 });
      // woven rings
      const ring: Pt[] = [];
      const x = g.k.view === 'side' ? g.hx + 0.5 : g.hx;
      m.each((px, py) => { const d = Math.hypot((px + 0.5 - x) / (g.rx + 4.6), (py + 0.5 - g.T - 3) / 2.8); if (d > 0.62 && d < 0.8 && (px + py) % 2 === 0) ring.push([px, py]); });
      fo.px(ring, c.s, Z.hat + 0.2);
      return { hides: 'top', brimRow: g.T + 5 };
    },
  },
  sunhat_flower: {
    colors: ['straw', 'blossom'], draw: (fo, g, c, c2) => {
      const m = brimmed(fo, g, c, c2, { brimRx: g.rx + 4, brimRy: 2.6, brimY: 3, crownRx: g.rx - 1.5, crownRy: 2.6, crownY: 1.5 });
      const b = m.bounds();
      const fl = [pal('blossom.3'), pal('vermilion.3'), pal('straw.4'), pal('snow.3'), pal('plum.4')];
      const y = Math.round(g.T + 2.5);
      const xs = g.k.view === 'side' ? [g.hx - 2, g.hx, g.hx + 2, g.hx + 4] : [g.hx - 4, g.hx - 2, g.hx, g.hx + 2, g.hx + 4];
      xs.forEach((x, i) => fo.px([[Math.round(x) - 1, y]], fl[i % fl.length], Z.hat + 2));
      void b;
      return { hides: 'top', brimRow: g.T + 4 };
    },
  },
  paddy_hat: {
    colors: ['straw', 'straw'], draw: (fo, g, c) => {
      const side = g.k.view === 'side';
      const x = side ? g.hx + 0.5 : g.hx;
      const brim = ell(x, g.T + 2.5, g.rx + 3.8, side ? 1.6 : 2.6);
      fo.add(brim, c, Z.hat, { frac: 0.3 });
      const crown = ell(x, g.T + 1.4, 2.4, 1.4);
      fo.add(crown, c, Z.hat + 1, { frac: 0.4, sep: true });
      // radial ribs
      const rib: Pt[] = [];
      brim.each((px, py) => { const a = Math.atan2(py + 0.5 - g.T - 2.5, px + 0.5 - x); if (Math.abs(Math.sin(a * 4)) < 0.25 && !crown.has(px, py)) rib.push([px, py]); });
      fo.px(rib, c.s, Z.hat + 0.2);
      if (g.k.view === 'front') fo.px([[Math.floor(g.hx - g.rx) + 1, g.T + 5], [Math.floor(g.hx - g.rx) + 1, g.T + 6], [Math.ceil(g.hx + g.rx) - 2, g.T + 5], [Math.ceil(g.hx + g.rx) - 2, g.T + 6]], c.d, Z.hat - 0.2);
      return { hides: 'top', brimRow: g.T + 4 };
    },
  },
  reeve_hat: {
    colors: ['indigo', 'straw'], draw: (fo, g, c, c2) => {
      const side = g.k.view === 'side';
      const x = side ? g.hx + 0.5 : g.hx;
      const brim = ell(x, g.T + 2.5, g.rx + 2.6, side ? 1.4 : 2);
      fo.add(brim, c, Z.hat, { frac: 0.3 });
      const edge: Pt[] = [];
      brim.each((px, py) => { if (!brim.has(px, py + 1)) edge.push([px, py + 1]); });
      fo.px(edge, c.d, Z.hat);
      const crown = rect(x - 3.5, g.T - 0.5, 7, 2).union(ell(x, g.T - 0.5, 3.5, 1));
      fo.add(crown, c, Z.hat + 1, { frac: 0.35, sep: true });
      fo.px([[Math.round(x) - 1, g.T + 1]], c2.m, Z.hat + 1.5);
      return { hides: 'top', brimRow: g.T + 4 };
    },
  },
  brim_hat: { colors: ['cedar', 'wood'], draw: (fo, g, c, c2) => { brimmed(fo, g, c, c2, { brimRx: g.rx + 2.6, brimRy: 1.9, brimY: 3.2, crownRx: g.rx - 1.6, crownRy: 3.2, crownY: 1.2, band: true, droop: true }); return { hides: 'top', brimRow: g.T + 4 }; } },
  felt_hat: {
    colors: ['earth', 'vermilion'], draw: (fo, g, c, c2) => {
      brimmed(fo, g, c, c2, { brimRx: g.rx + 3, brimRy: 2, brimY: 3.2, crownRx: g.rx - 1.4, crownRy: 2.9, crownY: 1.2, band: true, droop: true });
      const fx = g.k.view === 'side' ? Math.round(g.hx + 3) : Math.round(g.hx + 3);
      fo.px([[fx, g.T - 1], [fx + 1, g.T - 2], [fx + 1, g.T - 3]], pal('vermilion.3'), Z.hatDetail);
      fo.px([[fx + 1, g.T], [fx + 2, g.T - 1], [fx + 3, g.T - 2]], pal('water.4'), Z.hatDetail);
      fo.px([[fx - 1, g.T - 1], [fx - 1, g.T - 2]], pal('straw.3'), Z.hatDetail);
      fo.px([[Math.round(g.hx - g.rx - 2), g.T + 5]], pal('straw.4'), Z.hatDetail);
      return { hides: 'top', brimRow: g.T + 4 };
    },
  },
  cap: {
    colors: ['slate', 'slate'], draw: (fo, g, c) => {
      const side = g.k.view === 'side';
      const dome = ell(side ? g.hx + 0.5 : g.hx, g.T + 3, g.rx + 0.6, 3.6).intersect(rows(full(), -9, g.T + 3));
      fo.add(dome, c, Z.hat, { frac: 0.3 });
      if (g.k.view === 'front') fo.add(rect(g.hx - 4, g.T + 4, 8, 1), c, Z.hat + 1, { style: 'flat' }), fo.px([[g.hx - 4, g.T + 4], [g.hx + 3, g.T + 4]], c.s, Z.hat + 1.1);
      else if (side) fo.add(rect(Math.floor(g.hx - g.rx) - 2, g.T + 3, 5, 1), c, Z.hat + 1, { style: 'flat' });
      return { hides: 'top', brimRow: g.T + 4 };
    },
  },
  knit_cap: {
    colors: ['indigo', 'indigo'], draw: (fo, g, c) => {
      const side = g.k.view === 'side';
      const dome = ell(side ? g.hx + 0.5 : g.hx, g.T + 3.2, g.rx + 0.8, 4.2).intersect(rows(full(), -9, g.T + 4));
      fo.add(dome, c, Z.hat, { frac: 0.3, style: 'band' });
      const rib: Pt[] = [];
      dome.each((x, y) => { if (y >= g.T + 3 && x % 2 === 0) rib.push([x, y]); });
      fo.px(rib, c.l, Z.hat + 0.2);
      return { hides: 'top', brimRow: g.T + 5 };
    },
  },
  bandana: {
    colors: ['indigo', 'indigo'], draw: (fo, g, c) => {
      const v = g.k.view, side = v === 'side';
      const dome = ell(side ? g.hx + 0.5 : g.hx, g.T + 2.8, g.rx + 0.7, 3.4).intersect(rows(full(), -9, g.T + 3));
      fo.add(dome, c, Z.hat, { frac: 0.3 });
      fo.px([[Math.round(g.hx) - 2, g.T + 1], [Math.round(g.hx) + 2, g.T + 2]], c.d, Z.hat + 0.2); // scorch marks
      if (v === 'front') fo.add(rect(Math.ceil(g.hx + g.rx), g.T + 3, 2, 1).union(rect(Math.ceil(g.hx + g.rx) + 1, g.T + 4, 1, 2)), c, Z.hat + 1, { frac: 0.5 });
      else if (v === 'back') fo.add(ell(g.hx, g.T + 3.5, 1.5, 1.2).union(rect(g.hx - 1, g.T + 4, 1, 3)).union(rect(g.hx + 1, g.T + 4, 1, 2)), c, Z.hat + 1, { frac: 0.5, sep: true });
      else fo.add(ell(g.hx + g.rx + 0.5, g.T + 3.5, 1.2, 1.2).union(rect(g.hx + g.rx + 1, g.T + 4, 1, 3)), c, Z.hat + 1, { frac: 0.5 });
      return { hides: 'top', brimRow: g.T + 3 };
    },
  },
  headscarf: {
    colors: ['indigo', 'indigo'], draw: (fo, g, c) => {
      const side = g.k.view === 'side';
      const band = ell(side ? g.hx + 0.5 : g.hx, g.hyC, g.rx + 1.1, g.ry + 1.1).intersect(rows(full(), g.T + 2, g.T + 3));
      fo.add(band, c, Z.hat, { frac: 0.3 });
      if (g.k.view === 'front') fo.add(rect(Math.ceil(g.hx + g.rx) - 1, g.T + 3, 2, 2), c, Z.hat + 1, { frac: 0.5 });
      else if (g.k.view === 'back') fo.add(rect(g.hx - 1, g.T + 3, 2, 2), c, Z.hat + 1, { frac: 0.5, sep: true });
      return { hides: 'none' };
    },
  },
  headscarf_bow: {
    colors: ['vermilion', 'vermilion'], draw: (fo, g, c, _c2, _s, hair) => {
      const v = g.k.view, side = v === 'side';
      const x = side ? g.hx + 0.5 : g.hx;
      const wrap = ell(x, g.hyC - 0.5, g.rx + 1, g.ry + 0.8).intersect(rows(full(), -9, v === 'back' ? g.chin - 1 : g.T + 4));
      const face = v === 'side' ? rows(g.head, g.T + 4, 40).intersect(cols(full(), 0, Math.floor(g.hx))) : empty();
      fo.add(wrap.subtract(face), c, Z.hat, { frac: 0.3 });
      const bow = side ? ell(x + 0.5, g.T - 1.2, 2.6, 1.8) : ell(x - 2.6, g.T - 0.8, 2.4, 1.8).union(ell(x + 2.6, g.T - 0.8, 2.4, 1.8));
      fo.add(bow, c, Z.hat + 1, { frac: 0.35, sep: true });
      fo.add(ell(x, g.T - 0.4, 1.1, 1.1), c, Z.hat + 2, { style: 'flat' });
      if (v === 'front') fo.px([[Math.round(g.hx) - 3, g.T + 4], [Math.round(g.hx) - 3, g.T + 5], [Math.round(g.hx) - 2, g.T + 5]], hair.m, Z.hat + 1);
      return { hides: 'all' };
    },
  },
  headscarf_knot: {
    colors: ['water', 'water'], draw: (fo, g, c) => {
      const v = g.k.view, side = v === 'side';
      const x = side ? g.hx + 0.5 : g.hx;
      const wrap = ell(x, g.hyC - 0.5, g.rx + 0.9, g.ry + 0.7).intersect(rows(full(), -9, v === 'back' ? g.chin - 2 : g.T + 3));
      fo.add(wrap, c, Z.hat, { frac: 0.3 });
      const scales: Pt[] = [];
      wrap.each((px, py) => { if ((px + 2 * (py % 2)) % 3 === 0 && py % 2 === 0) scales.push([px, py]); });
      fo.px(scales, c.l, Z.hat + 0.2);
      const kx = side ? x - 2 : x + 2.5;
      fo.add(ell(kx, g.T - 0.2, 1.7, 1.4), c, Z.hat + 1, { frac: 0.4, sep: true });
      fo.px([[Math.round(kx) + 1, g.T - 2], [Math.round(kx) + 2, g.T - 2]], c.m, Z.hat + 1);
      return { hides: 'all' };
    },
  },
  headwrap_tall: {
    colors: ['indigo', 'indigo'], draw: (fo, g, c) => {
      const side = g.k.view === 'side';
      const x = side ? g.hx + 1 : g.hx;
      const wrap = ell(x, g.T + 2.5, g.rx + 0.4, 3.5).intersect(rows(full(), -9, g.T + 4)).union(ell(x, g.T - 2, g.rx - 1.2, 4.4)).intersect(rows(full(), -9, g.T + 4));
      fo.add(wrap, c, Z.hat, { frac: 0.32 });
      const lines: Pt[] = [];
      wrap.each((px, py) => { if ((px - py * 2 + 40) % 5 === 0) lines.push([px, py]); });
      fo.px(lines, c.s, Z.hat + 0.2);
      return { hides: 'top', brimRow: g.T + 5 };
    },
  },
  hood: { colors: ['indigo', 'indigo'], draw: (fo, g, c) => hood(fo, g, c, false) },
  hood_peaked: { colors: ['mist', 'mist'], draw: (fo, g, c) => hood(fo, g, c, true) },
  delver_helmet: {
    colors: ['iron', 'straw'], draw: (fo, g, c) => {
      const v = g.k.view, side = v === 'side';
      const x = side ? g.hx + 0.5 : g.hx;
      const dome = ell(x, g.T + 3, g.rx + 0.9, 3.9).intersect(rows(full(), -9, g.T + 3));
      fo.add(dome, c, Z.hat, { frac: 0.3 });
      fo.add(ell(x, g.T + 3.5, g.rx + 1.4, 1.1).intersect(rows(full(), g.T + 3, g.T + 4)), c, Z.hat + 0.5, { frac: 0.3 });
      fo.px([[Math.round(x) + 2, g.T + 1], [Math.round(x) + 3, g.T + 1]], c.d, Z.hat + 0.6); // dent
      const lampX = v === 'front' ? Math.round(x) - 1 : side ? Math.floor(g.hx - g.rx) : -1;
      if (lampX >= 0) {
        fo.add(rect(lampX - (side ? 1 : 0), g.T, 3, 3), PROP.brass(), Z.hatDetail, { frac: 0.3 });
        fo.px([[lampX + (side ? 0 : 1), g.T + 1]], pal('amber.4'), Z.hatDetail + 1);
        fo.px([[lampX + (side ? -1 : 0), g.T + 1]], pal('amber.3'), Z.hatDetail + 1);
      }
      return { hides: 'top', brimRow: g.T + 5 };
    },
  },
  headband: { colors: ['vermilion', 'vermilion'], draw: (fo, g, c) => { fo.add(ell(g.k.view === 'side' ? g.hx + 0.5 : g.hx, g.hyC, g.rx + 0.8, g.ry + 0.8).intersect(rows(full(), g.T + 3, g.T + 3)), c, Z.hat, { style: 'flat' }); return { hides: 'none' }; } },
};

function hood(fo: FrameOps, g: HeadGeo, c: Mat, peak: boolean): HairCover {
  const v = g.k.view, side = v === 'side';
  const x = side ? g.hx + 1 : g.hx;
  let shell = ell(x, g.hyC - 0.3, g.rx + 1.4, g.ry + 1.1);
  if (peak) shell = shell.union(poly([[x - 3.5, g.T + 1], [x + (side ? 2.5 : 0), g.T - 6.5], [x + 3.5, g.T + 1]]));
  else if (side) shell = shell.union(poly([[x + 2, g.T], [x + g.rx + 2.5, g.T + 3], [x + 3, g.T + 4]]));
  // drape over the shoulders
  const t = g.k.torsoTop;
  const drape = v === 'side' ? rect(Math.round(x) - 3, t - 1, 8, 3) : rect(g.hx - g.k.b.torsoHalf - 0.5, t - 1, g.k.b.torsoHalf * 2 + 1, 3);
  shell = shell.union(drape);
  let open = empty();
  if (v === 'front') open = ell(g.hx, g.hyC + 1.4, g.rx - 1.4, g.ry - 1).intersect(rows(full(), g.T + 3, 40)).intersect(g.head);
  if (side) open = ell(g.hx - 1.8, g.hyC + 1.3, g.rx - 2, g.ry - 1).intersect(rows(full(), g.T + 3, 40)).intersect(g.head);
  fo.add(shell.subtract(open), c, Z.hat, { frac: 0.3 });
  // rim around the face opening
  const rim: Pt[] = [];
  if (open.count()) shell.subtract(open).each((px, py) => { if (open.has(px + 1, py) || open.has(px - 1, py) || open.has(px, py + 1)) rim.push([px, py]); });
  fo.px(rim, c.d, Z.hat + 0.2);
  return { hides: 'top', brimRow: g.T + 5 };
}

export function drawHat(fo: FrameOps, g: HeadGeo, gear: Gear<Hat>, skin: Mat, hair: Mat): HairCover {
  if (gear.id === 'none') return { hides: 'none' };
  const d = HATS[gear.id];
  const c = cloth(gear.colors[0] ?? d.colors[0]), c2 = cloth(gear.colors[1] ?? d.colors[1]);
  return d.draw(fo, g, c, c2, skin, hair);
}

// ------------------------------------------------------------------------------------------------ accessories

interface AccCtx { fo: FrameOps; k: Skel; g: HeadGeo; c: Mat; c2: Mat; look: ResolvedLook; propHand: Pt }
type AccFn = (a: AccCtx) => void;

const front = (k: Skel): boolean => k.view === 'front';
const back = (k: Skel): boolean => k.view === 'back';
const sideV = (k: Skel): boolean => k.view === 'side';
/** Waist row and the half-width of the hips. */
const waist = (k: Skel): number => k.torsoBot;

function apronPanel(a: AccCtx, top: number, bottom: number, inset: number, bib: boolean): void {
  const { fo, k, c } = a;
  const bot = Math.min(k.ground - 2, bottom);
  if (front(k)) {
    const half = k.b.torsoHalf - inset;
    const m = rect(k.cx - half, top, half * 2, bot - top + 1);
    if (bib) m.addRect(k.cx - half + 1, top - 1, half * 2 - 2, 1);
    fo.add(m, c, Z.bodyAcc, { frac: 0.3 });
    fo.px([[k.cx - k.b.torsoHalf, waist(k) - 1], [k.cx + k.b.torsoHalf - 1, waist(k) - 1]], c.s, Z.bodyAcc);
    if (bib) fo.px([[k.cx - half + 1, top - 2], [k.cx + half - 2, top - 2]], c.s, Z.bodyAcc);
  } else if (sideV(k)) {
    const x = Math.round(k.cx - k.b.depth) - 1 - (top < waist(k) - 2 ? 0 : 0);
    const m = rect(x, top, 2, bot - top + 1);
    fo.add(m, c, Z.bodyAcc, { frac: 0.5 });
    fo.px([[x + 2, waist(k) - 1], [x + 3, waist(k) - 1], [x + 4, waist(k) - 1], [x + 5, waist(k) - 1]], c.s, Z.bodyAcc);
  } else {
    const y = waist(k) - 1;
    const pts: Pt[] = [];
    for (let x = k.cx - k.b.torsoHalf; x < k.cx + k.b.torsoHalf; x++) pts.push([x, y]);
    fo.px(pts, c.s, Z.backNear);
    fo.add(ell(k.cx, y + 0.5, 1.6, 1).union(rect(k.cx - 1, y + 1, 1, 3)).union(rect(k.cx, y + 1, 1, 2)), c, Z.backNear, { frac: 0.4 });
    if (bib) fo.px([[k.cx - 2, k.torsoTop + 1], [k.cx - 1, k.torsoTop + 2], [k.cx + 1, k.torsoTop + 1], [k.cx, k.torsoTop + 2]], c.s, Z.backNear);
  }
}

const legBottom = (k: Skel, frac: number): number => waist(k) + Math.round(frac * (k.legH + 1));

/** Vertical pole through a hand (post-outline, 2px wide shaded). */
function pole(fo: FrameOps, x: number, y0: number, y1: number, mat: Mat, width = 2): void {
  const m = rect(x - (width > 1 ? 1 : 0), Math.min(y0, y1), width, Math.abs(y1 - y0) + 1);
  fo.add(m, mat, Z.prop, { post: true, frac: 0.5, rim: true });
}
function stroke(fo: FrameOps, a: Pt, b: Pt, ink: number, z: number = Z.prop, post = true): void {
  const pts: Pt[] = [];
  lineMask(a, b).each((x, y) => pts.push([x, y]));
  fo.px(pts, ink, z, { post });
}

/** Hand-held props are hidden while the hands are busy (tool use, carrying) and while sitting. */
const held = (fn: AccFn): AccFn => (a) => { if (!a.k.busy && !a.k.sit && !a.k.lie) fn(a); };

const ACC: Readonly<Record<Accessory, { colors: [string, string]; fn: AccFn }>> = {
  apron: { colors: ['paper', 'paper'], fn: (a) => apronPanel(a, waist(a.k) - 1, legBottom(a.k, 0.55), 1, false) },
  apron_long: { colors: ['indigo', 'indigo'], fn: (a) => apronPanel(a, a.k.torsoTop + 3, a.k.ground - 2, 2, true) },
  apron_chef: { colors: ['white', 'white'], fn: (a) => apronPanel(a, a.k.torsoTop + 3, legBottom(a.k, 0.85), 1, true) },
  apron_leather: {
    colors: ['wood', 'wood'], fn: (a) => {
      apronPanel(a, a.k.torsoTop + 2, legBottom(a.k, 0.6), 1, true);
      if (front(a.k)) a.fo.px([[a.k.cx - 2, a.k.torsoTop + 4], [a.k.cx + 1, a.k.torsoTop + 6], [a.k.cx - 1, waist(a.k) + 2]], a.c.d, Z.bodyAcc + 0.5);
    },
  },
  apron_bib: { colors: ['navy', 'navy'], fn: (a) => apronPanel(a, a.k.torsoTop + 2, legBottom(a.k, 0.85), 1, true) },
  apron_bells: {
    colors: ['straw', 'straw'], fn: (a) => {
      const { k, fo } = a;
      const sw = Math.round(Math.sin(k.phase * Math.PI * 2));
      const x = front(k) ? k.cx + k.b.torsoHalf : back(k) ? k.cx - k.b.torsoHalf - 1 : Math.round(k.cx + k.b.depth);
      const y = waist(k);
      const bells: Pt[] = [[x + sw, y + 1], [x + 1 + sw, y + 3], [x + sw, y + 4]];
      fo.px([[x, y], [x, y + 1], [x + 1, y + 2]], pal('wood.1'), Z.bodyAcc + 1);
      fo.px(bells, pal('straw.3'), Z.handAcc + 1);
      fo.px(bells.map(([bx, by]) => [bx, by + 1] as Pt), pal('straw.1'), Z.handAcc + 1);
    },
  },
  sash: {
    colors: ['vermilion', 'vermilion'], fn: (a) => {
      const { k, fo, c } = a;
      const y = waist(k) - 1;
      const torsoRow = (yy: number): Mask => rows(full(), yy, yy).intersect(sideV(k) ? rect(Math.round(k.cx - k.b.depth) - 1, 0, k.b.depth * 2 + 2, FH) : rect(k.cx - k.b.torsoHalf, 0, k.b.torsoHalf * 2, FH));
      fo.add(torsoRow(y).union(torsoRow(y + 1)), c, Z.bodyAcc, { frac: 0.3 });
      if (!sideV(k)) fo.add(rect(back(k) ? k.cx - 1 : k.cx + 2, y + 2, 1, 2).union(rect(back(k) ? k.cx : k.cx + 3, y + 2, 1, 1)), c, Z.bodyAcc, { style: 'flat' });
    },
  },
  courier_sash: {
    colors: ['vermilion', 'straw'], fn: (a) => {
      const { k, fo, c } = a;
      if (sideV(k)) { fo.add(rect(Math.round(k.cx - 1), k.torsoTop, 2, k.torsoH - 1), c, Z.bodyAcc, { frac: 0.5 }); return; }
      const x0 = k.cx - k.b.torsoHalf + 1, x1 = k.cx + k.b.torsoHalf - 2;
      const m = capsule(FW, FH, [front(k) ? x0 : x1, k.torsoTop + 0.5], [front(k) ? x1 : x0, k.torsoBot - 0.5], 0.9);
      fo.add(m.intersect(rows(full(), k.torsoTop, k.torsoBot)), c, Z.bodyAcc, { frac: 0.3 });
      if (front(k)) fo.px([[k.cx - 2, k.torsoTop + 3], [k.cx - 1, k.torsoTop + 3]], pal('straw.4'), Z.bodyAcc + 1);
    },
  },
  office_cord: {
    colors: ['vermilion', 'vermilion'], fn: (a) => {
      const { k, fo, c } = a;
      if (sideV(k)) return;
      const x0 = k.cx - k.b.torsoHalf + 1, x1 = k.cx + k.b.torsoHalf - 2;
      stroke(fo, [front(k) ? x0 : x1, k.torsoTop], [front(k) ? x1 : x0, k.torsoBot - 1], c.l, Z.bodyAcc, false);
      if (front(k)) fo.add(rect(k.cx, k.torsoTop + 3, 2, 2), c, Z.bodyAcc + 1, { frac: 0.5 });
    },
  },
  rope_sash: {
    colors: ['straw', 'straw'], fn: (a) => {
      const { k, fo, c } = a;
      const y = waist(k) - 1;
      const w0 = sideV(k) ? Math.round(k.cx - k.b.depth) - 1 : k.cx - k.b.torsoHalf - 1, w1 = sideV(k) ? Math.round(k.cx + k.b.depth) : k.cx + k.b.torsoHalf;
      const m = rect(w0, y, w1 - w0 + 1, 2);
      fo.add(m, c, Z.bodyAcc, { frac: 0.3 });
      const tw: Pt[] = [];
      for (let x = w0; x <= w1; x += 2) tw.push([x, y + 1]);
      fo.px(tw, c.d, Z.bodyAcc + 0.1);
      if (!back(k)) {
        const kx = front(k) ? k.cx + k.b.torsoHalf - 2 : Math.round(k.cx) - 1;
        fo.add(ell(kx + 0.5, y + 1, 1.5, 1.2), c, Z.bodyAcc + 0.5, { frac: 0.4 });
        fo.add(rect(kx, y + 3, 2, 2), PROP.brass(), Z.bodyAcc + 1, { frac: 0.5 });
      }
    },
  },
  belt: { colors: ['wood', 'straw'], fn: (a) => { const { k, fo, c } = a; const y = waist(k); fo.add(sideV(k) ? rect(Math.round(k.cx - k.b.depth), y, k.b.depth * 2, 1) : rect(k.cx - k.b.torsoHalf, y, k.b.torsoHalf * 2, 1), c, Z.bodyAcc, { style: 'flat' }); if (front(k)) fo.px([[k.cx - 1, y]], pal('straw.3'), Z.bodyAcc + 1); } },
  tool_belt: {
    colors: ['wood', 'straw'], fn: (a) => {
      ACC.belt.fn(a);
      const { k, fo, c } = a;
      if (front(k) || back(k)) { fo.add(rect(k.cx - k.b.torsoHalf, waist(k) + 1, 2, 2).union(rect(k.cx + k.b.torsoHalf - 2, waist(k) + 1, 2, 2)), c, Z.bodyAcc + 1, { frac: 0.5 }); }
      else fo.add(rect(Math.round(k.cx), waist(k) + 1, 3, 2), c, Z.bodyAcc + 1, { frac: 0.5 });
    },
  },
  scarf: {
    colors: ['clay', 'clay'], fn: (a) => {
      const { k, fo, c } = a;
      const t = k.torsoTop;
      if (sideV(k)) { fo.add(rect(Math.round(k.cx - k.b.depth), t - 1, k.b.depth * 2, 2).union(rect(Math.round(k.cx + k.b.depth) - 2, t + 1, 2, 3)), c, Z.bodyAcc + 2, { frac: 0.3 }); return; }
      const m = rect(k.cx - k.b.torsoHalf + 1, t - 1, k.b.torsoHalf * 2 - 2, 2);
      if (front(k)) m.addRect(k.cx - 3, t + 1, 2, 4);
      fo.add(m, c, Z.bodyAcc + 2, { frac: 0.3 });
      if (front(k)) fo.px([[k.cx - 3, t + 4], [k.cx - 2, t + 2]], c.s, Z.bodyAcc + 2.1);
    },
  },
  neckerchief: { colors: ['vermilion', 'vermilion'], fn: (a) => { const { k, fo, c } = a; if (back(k)) return; const x = sideV(k) ? Math.round(k.cx - k.b.depth) : k.cx - 2; fo.add(sideV(k) ? rect(x, k.torsoTop, 2, 2) : rect(x, k.torsoTop, 4, 1).union(rect(x + 1, k.torsoTop + 1, 2, 1)), c, Z.bodyAcc + 2, { frac: 0.3 }); } },
  sleeve_cords: {
    colors: ['vermilion', 'vermilion'], fn: (a) => {
      const { k, fo, c } = a;
      for (const i of [0, 1]) {
        if (sideV(k) && i === 1) continue;
        const s = k.shoulder[i], h = k.hand[i];
        const t = 0.45, p: Pt = [s[0] + (h[0] - s[0]) * t, s[1] + (h[1] - s[1]) * t];
        const m = capsule(FW, FH, s, h, k.b.armW / 2).intersect(ell(p[0], p[1], 1.6, 0.6));
        const pts: Pt[] = [];
        m.each((x, y) => pts.push([x, y]));
        fo.px(pts, c.m, k.armZ[i] + 0.5);
      }
    },
  },
  floats: {
    colors: ['vermilion', 'straw'], fn: (a) => {
      const { k, fo } = a;
      const x = front(k) ? k.cx + k.b.hipHalf : back(k) ? k.cx - k.b.hipHalf - 1 : Math.round(k.cx + 1);
      const y = waist(k);
      const cs = ['vermilion.3', 'straw.3', 'water.4', 'vermilion.3', 'paper.4'].map(pal);
      fo.px([[x, y], [x, y + 1], [x, y + 2], [x, y + 3]], pal('wood.1'), Z.handAcc);
      cs.slice(0, 4).forEach((col, i) => fo.px([[x + (i % 2 ? 1 : -1) * (front(k) ? 0 : 0), y + i]], col, Z.handAcc + 0.5));
    },
  },
  keys: { colors: ['iron', 'iron'], fn: (a) => { const { k, fo } = a; const x = front(k) ? k.cx - k.b.hipHalf : back(k) ? k.cx + k.b.hipHalf - 1 : Math.round(k.cx); fo.px([[x, waist(k) + 1], [x + 1, waist(k) + 2]], pal('iron.3'), Z.handAcc); fo.px([[x, waist(k) + 2], [x + 1, waist(k) + 1]], pal('iron.2'), Z.handAcc); } },
  jar: { colors: ['sky', 'wood'], fn: (a) => { const { k, fo } = a; const x = front(k) ? k.cx + k.b.hipHalf - 1 : back(k) ? k.cx - k.b.hipHalf - 1 : Math.round(k.cx - k.b.depth); fo.add(rect(x, waist(k) + 1, 2, 3), cloth('sky'), Z.handAcc, { frac: 0.5 }); fo.px([[x, waist(k)], [x + 1, waist(k)]], pal('wood.3'), Z.handAcc + 0.5); } },
  satchel: {
    colors: ['wood', 'vermilion'], fn: (a) => {
      const { k, fo, c, c2 } = a;
      if (sideV(k)) {
        fo.add(rect(Math.round(k.cx - 1), waist(k) - 2, 4, 4), c, Z.handAcc - 1, { frac: 0.35 });
        stroke(fo, [Math.round(k.cx), k.torsoTop], [Math.round(k.cx), waist(k) - 2], c.s, Z.bodyAcc + 1, false);
        return;
      }
      const L = front(k);
      const bx = L ? k.cx - k.b.torsoHalf - 2 : k.cx + k.b.torsoHalf - 2;
      fo.add(rect(bx, waist(k) - 2, 4, 4), c, Z.handAcc - 1, { frac: 0.35 });
      fo.px([[bx + 1, waist(k) - 1], [bx + 2, waist(k) - 1]], c2.m, Z.handAcc - 0.5);
      stroke(fo, [L ? k.cx + k.b.torsoHalf - 1 : k.cx - k.b.torsoHalf, k.torsoTop], [bx + 2, waist(k) - 2], c.s, Z.bodyAcc + 1, false);
    },
  },
  mail_satchel: {
    colors: ['wood', 'slate'], fn: (a) => {
      const { k, fo, c, c2 } = a;
      const bob = Math.round(Math.sin(k.phase * Math.PI * 4));
      if (sideV(k)) {
        const bx = Math.round(k.cx + k.b.depth) - 2;
        fo.add(rect(bx, waist(k) - 3 + bob, 5, 5), c, Z.handAcc - 1, { frac: 0.35 });
        fo.px([[bx, waist(k) - 3 + bob], [bx + 1, waist(k) - 3 + bob], [bx + 2, waist(k) - 3 + bob]], c.d, Z.handAcc - 0.5);
        return;
      }
      const L = !front(k);
      const bx = L ? k.cx - k.b.torsoHalf - 3 : k.cx + k.b.torsoHalf - 2;
      fo.add(rect(bx, waist(k) - 3 + bob, 5, 5), c, Z.handAcc - 1, { frac: 0.35 });
      fo.add(rect(bx, waist(k) - 3 + bob, 5, 2), cloth('wood-'), Z.handAcc - 0.8, { frac: 0.3 });
      fo.px([[bx + 2, waist(k) - 1 + bob]], pal('straw.3'), Z.handAcc - 0.5);
      stroke(fo, [L ? k.cx + k.b.torsoHalf - 1 : k.cx - k.b.torsoHalf, k.torsoTop], [bx + 2, waist(k) - 3], c.s, Z.bodyAcc + 1, false);
      fo.add(rect(front(k) ? k.cx - k.b.torsoHalf : k.cx + k.b.torsoHalf - 3, k.torsoTop - 1, 3, 2), c2, Z.bodyAcc + 1.5, { frac: 0.4 });
    },
  },
  ledger: {
    colors: ['clay', 'paper'], fn: held((a) => {
      const { k, fo, c } = a;
      if (sideV(k)) { fo.add(rect(Math.round(k.cx - 2), k.torsoTop + 3, 5, 2), c, Z.arm + 1, { frac: 0.3 }); fo.px([[Math.round(k.cx - 2), k.torsoTop + 3]], pal('paper.4'), Z.arm + 1.2); return; }
      const x = front(k) ? k.cx + k.b.torsoHalf - 1 : k.cx - k.b.torsoHalf - 1;
      fo.add(rect(x, k.torsoTop + 3, 2, 5), c, Z.arm + 1, { frac: 0.3 });
      fo.px([[x, k.torsoTop + 3], [x, k.torsoTop + 4], [x, k.torsoTop + 5]], pal('paper.4'), Z.arm + 1.2);
    }),
  },
  gauntlet: {
    colors: ['wood', 'wood'], fn: (a) => {
      const { k, fo, c } = a;
      const i = sideV(k) ? 0 : front(k) ? 1 : 0;
      const s = k.shoulder[i], h = k.hand[i];
      const p0: Pt = [s[0] + (h[0] - s[0]) * 0.5, s[1] + (h[1] - s[1]) * 0.5], p1: Pt = [s[0] + (h[0] - s[0]) * 0.85, s[1] + (h[1] - s[1]) * 0.85];
      fo.add(capsule(FW, FH, p0, p1, k.b.armW / 2 + 0.45), c, k.armZ[i] + 0.6, { frac: 0.4 });
    },
  },
  basket: {
    colors: ['straw', 'wood'], fn: (a) => {
      const { k, fo, c } = a;
      const t = k.torsoTop;
      let m: Mask, z: number;
      if (back(k)) { m = rect(k.cx - 5, t - 2, 10, k.torsoH); z = Z.backNear; }
      else if (sideV(k)) { m = rect(Math.round(k.cx + k.b.depth) - 1, t - 2, 5, k.torsoH); z = Z.bodyAcc - 1; }
      else { m = rect(k.cx - 7, t - 5, 14, 7).subtract(rect(k.cx - 7, t - 5, 1, 1)).subtract(rect(k.cx + 6, t - 5, 1, 1)); z = Z.backFar; }
      fo.add(m, c, z, { frac: 0.3 });
      const weave: Pt[] = [];
      m.each((x, y) => { if ((y % 2 === 0 && x % 2 === 0) || (y % 2 === 1 && x % 2 === 1)) weave.push([x, y]); });
      fo.px(weave, c.s, z + 0.1);
      const b = m.bounds()!;
      const rim: Pt[] = [];
      for (let x = b.x; x < b.x + b.w; x++) rim.push([x, b.y]);
      fo.px(rim, c.l, z + 0.2);
      if (back(k)) fo.px([[k.cx - 3, t], [k.cx - 3, t + 1], [k.cx + 2, t], [k.cx + 2, t + 1]], pal('wood.1'), z + 0.3);
    },
  },
  pack_frame: {
    colors: ['wood', 'clay'], fn: (a) => {
      const { k, fo, c, c2 } = a;
      const top = 1;
      const bot = k.torsoBot;
      let x0: number, x1: number, z: number;
      if (sideV(k)) { x0 = Math.round(k.cx + k.b.depth) - 1; x1 = x0 + 5; z = Z.bodyAcc - 1; }
      else { x0 = k.cx - 7; x1 = k.cx + 6; z = back(k) ? Z.backNear : Z.backFar; }
      const frame = rect(x0, top, 1, bot - top + 1).union(rect(x1, top, 1, bot - top + 1)).union(rect(x0, top + 1, x1 - x0 + 1, 1)).union(rect(x0, top + 6, x1 - x0 + 1, 1));
      fo.add(frame, PROP.wood(), z, { frac: 0.5 });
      // bundles, a pot and a lantern piled on the frame
      const cx = (x0 + x1) / 2;
      fo.add(ell(cx - 2, top + 3.5, 2.6, 2), c2, z + 0.2, { frac: 0.35 });
      fo.add(ell(cx + 2.5, top + 4, 2, 1.8), cloth('indigo'), z + 0.3, { frac: 0.35 });
      fo.add(ell(cx + 0.5, top + 1.5, 2.2, 1.4), cloth('straw'), z + 0.25, { frac: 0.35 });
      if (back(k) || sideV(k)) {
        fo.add(ell(cx - 1.5, top + 9, 2.2, 1.8), PROP.iron(), z + 0.4, { frac: 0.4 });
        fo.add(rect(Math.round(cx + 1.5), top + 8, 3, 4), PROP.paper(), z + 0.4, { frac: 0.4 });
        fo.px([[Math.round(cx + 2.5), top + 9]], pal('vermilion.2'), z + 0.5);
      }
      fo.px([[x1, top + 7], [x1 + (sideV(k) ? 1 : 1), top + 8]], pal('straw.3'), z + 0.6);
      void c;
    },
  },
  chart_tube: {
    colors: ['wood', 'straw'], fn: (a) => {
      const { k, fo, c } = a;
      const t = k.torsoTop;
      if (back(k)) {
        const m = capsule(FW, FH, [k.cx - 6, t - 3], [k.cx + 5, k.torsoBot + 1], 1.3);
        fo.add(m, c, Z.backNear, { frac: 0.35 });
        fo.px([[k.cx - 7, t - 4], [k.cx - 6, t - 4], [k.cx + 5, k.torsoBot + 2]], pal('straw.3'), Z.backNear + 0.5);
      } else if (front(k)) {
        fo.add(capsule(FW, FH, [k.cx + 6, t - 4], [k.cx + 4, t - 1], 1.2), c, Z.backFar, { frac: 0.35 });
        fo.add(capsule(FW, FH, [k.cx - 6, k.torsoBot], [k.cx - 7, k.torsoBot + 2], 1.2), c, Z.backFar, { frac: 0.35 });
        stroke(fo, [k.cx + k.b.torsoHalf - 1, t], [k.cx - k.b.torsoHalf, k.torsoBot - 1], pal('wood.1'), Z.bodyAcc + 1, false);
      } else {
        fo.add(capsule(FW, FH, [k.cx + 4, t - 4], [k.cx + 1, k.torsoBot + 1], 1.2), c, Z.bodyAcc - 1, { frac: 0.35 });
        fo.px([[k.cx + 4, t - 5]], pal('straw.3'), Z.bodyAcc);
      }
    },
  },
  steamers: {
    colors: ['bamboo', 'bamboo'], fn: (a) => {
      const { k, fo, c } = a;
      const x = sideV(k) ? Math.round(k.cx + 1) : front(k) ? k.cx + k.b.torsoHalf : k.cx - k.b.torsoHalf;
      const y = k.torsoTop;
      for (let i = 0; i < 3; i++) {
        const m = ell(x, y - 1 - i * 2.4, 3.3, 1.5).union(rect(x - 3, y - 1 - i * 2.4, 6, 1.5));
        fo.add(m, c, Z.prop - 2 + i * 0.1, { frac: 0.35 });
        fo.px(rowPts(m, Math.round(y - i * 2.4)), c.d, Z.prop - 2 + i * 0.1 + 0.05);
      }
      fo.add(ell(x, y - 7.6, 2.6, 1.1), c, Z.prop - 1.5, { frac: 0.4 });
    },
  },
  carpenter_square: {
    colors: ['wood', 'wood'], fn: (a) => {
      const { k, fo } = a;
      const mat = PROP.wood();
      const y = waist(k);
      let m: Mask;
      if (sideV(k)) m = capsule(FW, FH, [k.cx, y - 1], [k.cx + 8, y + 2], 0.7).union(capsule(FW, FH, [k.cx + 8, y + 2], [k.cx + 7, y + 6], 0.7));
      else if (front(k)) { const x = k.cx - k.b.hipHalf - 1.5; m = rect(x - 0.5, y - 4, 2, 10).union(rect(x - 4, y + 4, 4, 2)); }
      else { const x = k.cx + k.b.hipHalf + 0.5; m = rect(x, y - 4, 2, 10).union(rect(x + 2, y + 4, 4, 2)); }
      fo.add(m, mat, front(k) ? Z.armFar - 1 : Z.handAcc, { frac: 0.5 });
      const marks: Pt[] = [];
      m.each((x, yy) => { if ((x + yy) % 3 === 0) marks.push([x, yy]); });
      fo.px(marks, pal('wood.2'), (front(k) ? Z.armFar - 1 : Z.handAcc) + 0.1);
    },
  },
  hammer: {
    colors: ['iron', 'wood'], fn: (a) => {
      const { k, fo } = a;
      const x = front(k) ? k.cx + k.b.hipHalf : back(k) ? k.cx - k.b.hipHalf - 1 : Math.round(k.cx + 1);
      const y = waist(k);
      fo.add(rect(x, y - 1, 1, 5), PROP.wood(), Z.handAcc, { frac: 0.5 });
      fo.add(rect(x - 1, y - 2, 3, 2), PROP.iron(), Z.handAcc + 0.1, { frac: 0.4 });
    },
  },
  staff_bell: {
    colors: ['wood', 'straw'], fn: held((a) => {
      const { fo, propHand: h, g } = a;
      const x = Math.round(h[0]);
      pole(fo, x, a.k.ground - 1, g.T - 4, PROP.wood());
      fo.add(rect(x - 1, g.T - 6, 2, 2), PROP.brass(), Z.prop + 1, { post: true, frac: 0.5 });
      fo.px([[x - 1, g.T - 4]], pal('straw.1'), Z.prop + 1, { post: true });
    }),
  },
  crook: {
    colors: ['wood', 'straw'], fn: held((a) => {
      const { fo, propHand: h, g } = a;
      const x = Math.round(h[0]);
      const top = g.T - 3;
      pole(fo, x, a.k.ground - 1, top, PROP.wood());
      const hook: Pt[] = [[x - 1, top - 1], [x, top - 2], [x + 1, top - 2], [x + 2, top - 1], [x + 2, top], [x + 2, top + 1]];
      fo.px(hook, pal('wood.3'), Z.prop + 1, { post: true });
      fo.px(hook.map(([px, py]) => [px, py + 1] as Pt).filter(([px]) => px > x), pal('wood.1'), Z.prop + 0.9, { post: true });
      fo.px([[x + 2, top + 2], [x + 2, top + 3]], pal('straw.3'), Z.prop + 1, { post: true });
    }),
  },
  cane: {
    colors: ['wood', 'stone'], fn: held((a) => {
      const { fo, propHand: h, k } = a;
      const x = Math.round(h[0]) + (k.view === 'side' ? -1 : 0);
      pole(fo, x + 1, k.ground, Math.round(h[1]) - 1, PROP.wood(), 2);
      fo.add(rect(x - 1, Math.round(h[1]) - 3, 3, 2), PROP.stone(), Z.prop + 1, { post: true, frac: 0.5 });
    }),
  },
  branch_stick: {
    colors: ['wood', 'tea'], fn: held((a) => {
      const { fo, propHand: h, k } = a;
      const x = Math.round(h[0]), y = Math.round(h[1]);
      stroke(fo, [x, y - 3], [x + 1, y + 2], pal('wood.2'));
      stroke(fo, [x + 1, y + 3], [x, k.ground], pal('wood.2'));
      fo.px([[x - 1, y - 4], [x - 1, y - 3]], pal('tea.3'), Z.prop + 1, { post: true });
    }),
  },
  broom: {
    colors: ['wood', 'straw'], fn: held((a) => {
      const { fo, propHand: h, k, g } = a;
      const x = Math.round(h[0]) + (k.view === 'side' ? -2 : 1);
      pole(fo, x, k.ground - 4, g.T - 1, PROP.wood(), 1);
      fo.add(poly([[x - 0.5, k.ground - 4], [x + 1.5, k.ground - 4], [x + 3.5, k.ground + 1], [x - 2.5, k.ground + 1]]), PROP.straw(), Z.prop + 1, { post: true, frac: 0.4 });
      fo.px([[x, k.ground - 4], [x + 1, k.ground - 4]], pal('vermilion.2'), Z.prop + 2, { post: true });
    }),
  },
  umbrella: {
    colors: ['navy', 'wood'], fn: held((a) => {
      const { fo, propHand: h, k, c } = a;
      const x = Math.round(h[0]) + (k.view === 'side' ? -1 : 0);
      const y = Math.round(h[1]);
      const body = poly([[x - 0.2, k.ground], [x + 1.2, k.ground], [x + 2.2, y + 1], [x + 1.4, y - 2], [x - 0.4, y - 2], [x - 1.2, y + 1]]);
      fo.add(body, c, Z.prop, { frac: 0.45, post: false });
      fo.px([[x, y - 3], [x, y - 4], [x + 1, y - 5], [x + 2, y - 4]], pal('wood.3'), Z.prop + 1, { post: true });
    }),
  },
  bug_net: {
    colors: ['wood', 'paper'], fn: held((a) => {
      const { fo, propHand: h, k } = a;
      const x = Math.round(h[0]);
      const top = 4;
      pole(fo, x, Math.round(h[1]) + 3, top + 2, PROP.wood(), 1);
      const hoop = ell(x + 0.5, top, 3, 2.4);
      const ring: Pt[] = [], mesh: Pt[] = [];
      hoop.each((px, py) => { if (hoop.edge().has(px, py)) ring.push([px, py]); else if ((px + py) % 2 === 0) mesh.push([px, py]); });
      fo.px(mesh, pal('paper.3'), Z.prop, { post: true });
      fo.px(ring, pal('wood.3'), Z.prop + 0.5, { post: true });
      void k;
    }),
  },
  stick_sword: {
    colors: ['wood', 'wood'], fn: held((a) => {
      const { fo, propHand: h, k } = a;
      const x = Math.round(h[0]), y = Math.round(h[1]);
      const dir = k.view === 'side' ? -1 : 1;
      stroke(fo, [x, y], [x + dir * 2, y - 5], pal('wood.2'));
      stroke(fo, [x + dir * 2, y - 6], [x + dir * 2, y - 10], pal('wood.2'));
      fo.px([[x + dir * 3, y - 8]], pal('tea.3'), Z.prop + 1, { post: true });
    }),
  },
  ladle: {
    colors: ['wood', 'iron'], fn: held((a) => {
      const { fo, propHand: h, k } = a;
      const x = Math.round(h[0]), y = Math.round(h[1]);
      const dir = k.view === 'side' ? -1 : 1;
      stroke(fo, [x, y], [x + dir, y - 6], pal('wood.3'));
      fo.add(ell(x + dir * 1.5 + 0.5, y - 7, 1.8, 1.3), PROP.iron(), Z.prop + 1, { post: true, frac: 0.5 });
    }),
  },
  lantern_pole: {
    colors: ['wood', 'amber'], fn: held((a) => {
      const { fo, propHand: h, k } = a;
      const x = Math.round(h[0]);
      const top = 2;
      pole(fo, x, k.ground - 1, top, PROP.darkwood(), 1);
      const dir = k.view === 'side' ? -1 : 1;
      const lx = x + 3 * dir;
      fo.px([[x + dir, top - 1], [x + 2 * dir, top - 1], [lx, top - 1], [lx, top]], pal('iron.2'), Z.prop + 1, { post: true });
      // a tiny lit paper lantern on the hook (emissive)
      fo.px([[lx - 1, top + 1], [lx, top + 1], [lx + 1, top + 1], [lx - 1, top + 2], [lx + 1, top + 2], [lx - 1, top + 3], [lx, top + 3], [lx + 1, top + 3]], pal('amber.3'), Z.prop + 2, { post: true });
      fo.px([[lx, top + 2]], pal('amber.4'), Z.prop + 2.5, { post: true });
      fo.px([[lx, top + 4]], pal('vermilion.2'), Z.prop + 2, { post: true });
    }),
  },
  pick_cane: {
    colors: ['wood', 'iron'], fn: held((a) => {
      const { fo, propHand: h, k } = a;
      const x = Math.round(h[0]);
      const y = Math.round(h[1]);
      pole(fo, x, k.ground, y - 1, PROP.wood(), 1);
      fo.add(rect(x - 2, y - 2, 5, 1).union(rect(x - 3, y - 1, 1, 1)).union(rect(x + 3, y - 1, 1, 1)), PROP.iron(), Z.prop + 1, { post: true, style: 'flat' });
    }),
  },
  flower: { colors: ['blossom', 'straw'], fn: (a) => { const { fo, g, k } = a; const x = k.view === 'side' ? Math.round(g.hx + 2) : Math.round(g.hx + g.rx) - 2; fo.px([[x, g.T + 2], [x + 1, g.T + 1], [x + 1, g.T + 3], [x + 2, g.T + 2]], pal('blossom.3'), Z.hatDetail + 1); fo.px([[x + 1, g.T + 2]], pal('straw.4'), Z.hatDetail + 1.1); } },
  crane_pin: {
    colors: ['straw', 'straw'], fn: (a) => {
      const { fo, g, k } = a;
      if (k.view === 'front' || k.view === 'back') { stroke(fo, [Math.round(g.hx) - 3, g.T - 1], [Math.round(g.hx) + 3, g.T - 4], pal('straw.3'), Z.hatDetail + 1, false); fo.px([[Math.round(g.hx) + 3, g.T - 5], [Math.round(g.hx) + 4, g.T - 5]], pal('paper.4'), Z.hatDetail + 1.2); }
      else { stroke(fo, [Math.round(g.hx) - 1, g.T - 2], [Math.round(g.hx) + 4, g.T - 4], pal('straw.3'), Z.hatDetail + 1, false); fo.px([[Math.round(g.hx) - 2, g.T - 3]], pal('paper.4'), Z.hatDetail + 1.2); }
    },
  },
  twig_pin: { colors: ['wood', 'tea'], fn: (a) => { const { fo, g } = a; stroke(fo, [Math.round(g.hx) - 3, g.T - 3], [Math.round(g.hx) + 4, g.T + 1], pal('wood.2'), Z.hatDetail + 1, false); fo.px([[Math.round(g.hx) - 4, g.T - 4]], pal('tea.4'), Z.hatDetail + 1.1); } },
  hairpin: { colors: ['straw', 'straw'], fn: (a) => { const { fo, g, k } = a; if (k.view === 'back') return; const x = k.view === 'side' ? Math.round(g.hx + 1) : Math.round(g.hx - g.rx) + 2; fo.px([[x, g.T + 2], [x + 1, g.T + 3]], pal('straw.4'), Z.hatDetail + 1); } },
  pencil: { colors: ['straw', 'straw'], fn: (a) => { const { fo, g, k } = a; if (k.view === 'back') return; const x = k.view === 'side' ? Math.floor(g.hx) + 1 : Math.ceil(g.hx + g.rx) - 1; fo.px([[x, g.ey - 1], [x + (k.view === 'side' ? 1 : 0), g.ey]], pal('straw.3'), Z.hatDetail + 1); fo.px([[x, g.ey - 2]], pal('blossom.3'), Z.hatDetail + 1); } },
  chopsticks: { colors: ['wood', 'wood'], fn: (a) => { const { fo, g, k } = a; if (k.view === 'back') return; const x = k.view === 'side' ? Math.floor(g.hx) + 1 : Math.ceil(g.hx + g.rx) - 1; stroke(fo, [x - 1, g.T + 2], [x + 2, g.ey + 2], pal('wood.4'), Z.hatDetail + 1, false); } },
  beads: { colors: ['wood', 'wood'], fn: (a) => { const { fo, k } = a; if (!front(k)) return; const t = k.torsoTop; fo.px([[k.cx - 3, t], [k.cx - 3, t + 2], [k.cx - 2, t + 3], [k.cx, t + 4], [k.cx + 1, t + 3], [k.cx + 2, t + 2], [k.cx + 2, t]], pal('wood.3'), Z.bodyAcc + 3); } },
};

function rowPts(m: Mask, y: number): Pt[] {
  const out: Pt[] = [];
  for (let x = 0; x < FW; x++) if (m.has(x, y)) out.push([x, y]);
  return out;
}

export function drawAccessories(fo: FrameOps, k: Skel, g: HeadGeo, look: ResolvedLook): void {
  const propHand: Pt = k.view === 'front' ? k.hand[1] : k.view === 'back' ? k.hand[0] : k.hand[0];
  for (const gear of look.acc) {
    const d = ACC[gear.id];
    if (!d) continue;
    d.fn({ fo, k, g, look, propHand, c: cloth(gear.colors[0] ?? d.colors[0]), c2: cloth(gear.colors[1] ?? d.colors[1]) });
  }
}

/** Accessories whose prop is carried in a hand (the hand holding it is drawn slightly forward). */
export const HELD: ReadonlySet<Accessory> = new Set<Accessory>(['staff_bell', 'crook', 'cane', 'branch_stick', 'broom', 'umbrella', 'bug_net', 'stick_sword', 'ladle', 'lantern_pole', 'pick_cane', 'ledger']);
