/**
 * Body + clothing layers: legs, shoes, skirts/hems, torso garment, arms and sleeves. Tops, bottoms and shoes are
 * table-driven (TOP_SPECS / BOTTOM_SPECS / SHOE_SPECS) so new garments are one line each.
 */
import { pal } from '@/art/palette';
import { FrameOps, Z, capsule, along, rect, ell, empty, rows, type Pt } from './frame';
import { cloth, type Mat } from './materials';
import type { Bottom, ResolvedLook, Shoe, Top } from './options';
import type { Skel } from './pose';

// ------------------------------------------------------------------------------------------------ garment tables

export interface TopSpec {
  sleeves: 'long' | 'short' | 'none' | 'wide' | 'rolled';
  /** Hem length below the waist as a fraction of leg length (0 waist, 1 ankle, 1.2 floor). */
  hem: number;
  flare?: number;
  neck: 'round' | 'v' | 'high' | 'wrap' | 'open';
  /** Coat split from the waist down. */
  split?: boolean;
  /** Undershirt (colour 2) visible at neck/front and as sleeves when this garment has none. */
  under?: 'sleeves' | 'front' | 'both';
  trim?: boolean;
  belt?: boolean;
  pattern?: 'quilt' | 'patch' | 'knit' | 'buttons' | 'pockets' | 'moths' | 'chalk' | 'stripes' | 'buckles';
  /** Over-vest in colour 2 on the torso (shrine vestments). */
  vest?: boolean;
  /** Cape-like layer over the arms (poncho, shawls). */
  cape?: number;
  hood?: boolean;
  loose?: boolean;
}

export const TOP_SPECS: Readonly<Record<Top, TopSpec>> = {
  shirt: { sleeves: 'long', hem: 0.2, neck: 'round' },
  shirt_high: { sleeves: 'long', hem: 0.2, neck: 'high' },
  shirt_billowy: { sleeves: 'wide', hem: 0.25, neck: 'v' },
  tunic: { sleeves: 'long', hem: 0.45, neck: 'v', belt: true },
  sleeveless: { sleeves: 'none', hem: 0.15, neck: 'round' },
  smock: { sleeves: 'rolled', hem: 0.5, flare: 1, neck: 'round', belt: false },
  smock_child: { sleeves: 'short', hem: 0.55, flare: 1, neck: 'round', trim: true },
  pinafore: { sleeves: 'none', hem: 0.65, flare: 1, neck: 'open', under: 'both', pattern: 'pockets' },
  wrap_jacket: { sleeves: 'long', hem: 0.3, neck: 'wrap', belt: true },
  jacket_short: { sleeves: 'long', hem: 0.1, neck: 'open', under: 'front' },
  courier_jacket: { sleeves: 'long', hem: 0.2, neck: 'high', trim: true, pattern: 'buttons' },
  quilted_jacket: { sleeves: 'long', hem: 0.3, neck: 'wrap', pattern: 'quilt' },
  vest_padded: { sleeves: 'none', hem: 0.25, neck: 'open', under: 'both', pattern: 'quilt' },
  vest_fleece: { sleeves: 'none', hem: 0.3, neck: 'open', under: 'both', trim: true, pattern: 'knit' },
  waistcoat: { sleeves: 'none', hem: 0.1, neck: 'v', under: 'both', pattern: 'buttons' },
  cardigan: { sleeves: 'long', hem: 0.35, neck: 'open', under: 'front', pattern: 'knit' },
  coat_long: { sleeves: 'long', hem: 0.75, flare: 1, neck: 'v', split: true, under: 'front', pattern: 'pockets' },
  scholar_coat: { sleeves: 'long', hem: 0.85, flare: 1, neck: 'open', split: true, under: 'front', pattern: 'buttons' },
  shop_coat: { sleeves: 'long', hem: 0.45, neck: 'high', trim: true, pattern: 'buttons' },
  oilskin_coat: { sleeves: 'long', hem: 0.65, flare: 1, neck: 'high', split: true, pattern: 'buckles' },
  patchwork_coat: { sleeves: 'long', hem: 0.8, flare: 1, neck: 'v', split: true, pattern: 'patch' },
  delver_coat: { sleeves: 'long', hem: 0.55, flare: 1, neck: 'high', belt: true, pattern: 'buckles' },
  mason_jacket: { sleeves: 'long', hem: 0.3, neck: 'v', pattern: 'chalk', loose: true },
  coat_hooded: { sleeves: 'long', hem: 0.9, flare: 1, neck: 'wrap', split: true, hood: true, pattern: 'moths' },
  robe: { sleeves: 'wide', hem: 1.2, flare: 1, neck: 'wrap', trim: true },
  vestments: { sleeves: 'wide', hem: 0.6, flare: 1, neck: 'wrap', vest: true },
  poncho: { sleeves: 'long', hem: 0.25, neck: 'round', cape: 0.55, pattern: 'stripes' },
  shawls: { sleeves: 'long', hem: 1.15, flare: 1, neck: 'wrap', cape: 0.7 },
};

export interface BottomSpec { leg: 'full' | 'knee' | 'thigh' | 'none'; skirt?: number; wide?: number; wrap?: boolean }
export const BOTTOM_SPECS: Readonly<Record<Bottom, BottomSpec>> = {
  trousers: { leg: 'full' },
  trousers_wide: { leg: 'full', wide: 1 },
  trousers_rolled: { leg: 'knee' },
  trousers_tucked: { leg: 'full' },
  trousers_baggy: { leg: 'full', wide: 1 },
  shorts: { leg: 'thigh' },
  leggings: { leg: 'full' },
  skirt: { leg: 'none', skirt: 0.6 },
  skirt_long: { leg: 'none', skirt: 1.05 },
  skirt_wrap: { leg: 'none', skirt: 0.85, wrap: true },
  none: { leg: 'full' },
};

export interface ShoeSpec { rows: number; mat: string; sole?: string; skinTop?: boolean; bare?: boolean }
export const SHOE_SPECS: Readonly<Record<Shoe, ShoeSpec>> = {
  boots: { rows: 2, mat: 'wood-' },
  boots_tall: { rows: 3, mat: 'wood-' },
  shoes: { rows: 2, mat: 'charcoal' },
  sandals: { rows: 2, mat: 'straw', skinTop: true },
  clogs: { rows: 2, mat: 'wood+' },
  slippers: { rows: 2, mat: 'clay' },
  barefoot: { rows: 2, mat: 'skin', bare: true },
  felt_boots: { rows: 3, mat: 'mist' },
};

// ------------------------------------------------------------------------------------------------ resolved materials

export interface Paints {
  skin: Mat;
  top: Mat;
  top2: Mat;
  bottom: Mat;
  shoe: Mat;
  extra: Mat[];
}

export function paints(look: ResolvedLook, skin: Mat): Paints {
  const tc = look.top.colors, bc = look.bottom.colors, sc = look.shoes.colors;
  const spec = SHOE_SPECS[look.shoes.id];
  const shoeName = sc[0] && sc[0] !== 'wood' ? sc[0] : spec.mat;
  return {
    skin,
    top: cloth(tc[0] ?? 'cloth'),
    top2: cloth(tc[1] ?? 'paper'),
    bottom: cloth(bc[0] ?? 'earth'),
    shoe: spec.bare ? (sc[0] && sc[0] !== 'wood' ? cloth(sc[0]) : skin) : cloth(shoeName),
    extra: tc.slice(2).map((c) => cloth(c)),
  };
}

// ------------------------------------------------------------------------------------------------ helpers

const hemRows = (frac: number, k: Skel): number => (frac <= 0 ? 0 : Math.max(1, Math.round(frac * (k.legH + 1))));

/** Front/back: x range of leg i (0 viewer-left). */
function legX(k: Skel, i: number): [number, number] {
  const { hipHalf, legW } = k.b;
  return i === 0 ? [k.cx - hipHalf, k.cx - hipHalf + legW - 1] : [k.cx + hipHalf - legW, k.cx + hipHalf - 1];
}

/** Torso mask for the view. */
export function torsoMask(k: Skel, look: ResolvedLook): ReturnType<typeof empty> {
  const m = empty();
  const { torsoHalf, hipHalf, depth, belly } = k.b;
  const loose = TOP_SPECS[look.top.id].loose ? 1 : 0;
  const n = k.torsoH;
  for (let r = 0; r < n; r++) {
    const y = k.torsoTop + r;
    if (k.view === 'side') {
      const shiftTop = r < n / 2 ? k.lean + (k.stoop && r < 2 ? 1 : 0) : 0;
      let x0 = Math.round(k.cx - depth) - shiftTop, x1 = Math.round(k.cx + depth) - 1 - shiftTop;
      if (r === 0) { x0++; x1--; }
      if (belly && r >= n * 0.35 && r < n - 1) x0 -= 1;
      if (k.stoop && r < 3) x1 += 1;
      m.addRect(x0, y, x1 - x0 + 1, 1);
    } else {
      let half = r >= n - 2 && hipHalf < torsoHalf ? hipHalf : torsoHalf;
      if (belly && r >= n * 0.3) half += r < n - 1 ? 1 : 0;
      if (r === 0) half -= 1 + (k.stoop ? 1 : 0);
      if (r === 1 && k.stoop) half -= 0;
      half += loose && r > 0 ? 0 : 0;
      m.addRect(k.cx - half, y, half * 2, 1);
    }
  }
  return m;
}

// ------------------------------------------------------------------------------------------------ legs & shoes

export function drawLegs(fo: FrameOps, k: Skel, look: ResolvedLook, p: Paints): void {
  const bs = BOTTOM_SPECS[look.bottom.id];
  const ss = SHOE_SPECS[look.shoes.id];
  const legMat = bs.leg === 'none' ? p.skin : p.bottom;
  const cover = (y: number, top: number, bot: number): boolean => {
    if (bs.leg === 'full') return true;
    if (bs.leg === 'none') return false;
    const len = bot - top + 1;
    return y < top + (bs.leg === 'knee' ? Math.ceil(len * 0.55) : Math.ceil(len * 0.4));
  };
  const shoeRows = Math.min(ss.rows + (look.bottom.id === 'trousers_tucked' ? 1 : 0), 5);
  if (k.view === 'side') {
    // canonical: facing left. Near leg i=0 drawn over far leg i=1.
    for (const i of [1, 0]) {
      const foot = k.feet[i];
      const hipX = k.cx - 0.5 + (i === 1 ? 1 : 0) - (k.b.legW > 3 ? 0 : 0);
      const hip: Pt = [hipX, k.legTop];
      const r = (k.b.legW >= 4 ? 3 : 2.6) / 2;
      const ankle: Pt = k.sit ? [hipX - 4, k.ground - 2 - foot.lift] : [hipX + foot.dx, k.ground - 2 - foot.lift];
      let knee: Pt = [(hip[0] + ankle[0]) / 2 - (foot.lift ? 1.5 : 0), (hip[1] + ankle[1]) / 2];
      if (k.sit) knee = [hipX - 4, k.legTop + 0.5];
      const leg = capsule(fo.w, fo.h, hip, knee, r).union(capsule(fo.w, fo.h, knee, ankle, r));
      const z = i === 1 ? Z.legFar : Z.leg;
      const far = i === 1;
      const lm = far ? shadeMat(legMat, -1) : legMat;
      const clothPart = empty(), skinPart = empty();
      leg.each((x, y) => {
        const t = (y - k.legTop) / Math.max(1, ankle[1] - k.legTop);
        const covered = bs.leg === 'full' || (bs.leg !== 'none' && t < (bs.leg === 'knee' ? 0.55 : 0.4));
        (covered ? clothPart : skinPart).set(x, y);
      });
      fo.add(clothPart, lm, z, { frac: 0.4, sep: true });
      fo.add(skinPart, far ? shadeMat(p.skin, -1) : p.skin, z, { frac: 0.4 });
      if (bs.leg === 'knee') fo.px(rowOf(clothPart, 'bottom'), (far ? lm : legMat).l, z);
      // shoe: toe points left
      const sx = Math.round(ankle[0]), sy = Math.round(ankle[1]) + 1;
      const shoe = rect(sx - 2, sy - (shoeRows - 2), 4, shoeRows).union(rect(sx - 3, sy, 1, 1));
      drawShoe(fo, shoe, ss, far ? shadeMat(p.shoe, -1) : p.shoe, p, z + 1, sy);
    }
    return;
  }
  for (const i of [0, 1]) {
    const [x0, x1] = legX(k, i);
    const lift = k.feet[i].lift;
    const footTop = k.ground - 1 - lift;
    const top = k.legTop, bot = footTop - 1;
    const wide = bs.wide ?? 0;
    const clothPart = empty(), skinPart = empty();
    for (let y = top; y <= bot; y++) {
      const w0 = wide && y > (top + bot) / 2 ? (i === 0 ? -wide : 0) : 0, w1 = wide && y > (top + bot) / 2 ? (i === 1 ? wide : 0) : 0;
      for (let x = x0 + w0; x <= x1 + w1; x++) (cover(y, top, bot) ? clothPart : skinPart).set(x, y);
    }
    if (k.sit && k.view === 'front') {
      // knees forward: a lap block across both legs
      for (let x = k.cx - k.b.hipHalf; x < k.cx + k.b.hipHalf; x++) { clothPart.set(x, top); clothPart.set(x, top + 1); }
    }
    const sep = { frac: 0.34, sep: true };
    fo.add(clothPart, legMat === p.skin ? p.skin : p.bottom, Z.leg, sep);
    fo.add(skinPart, p.skin, Z.leg, { frac: 0.34 });
    if (bs.leg === 'knee') fo.px(rowOf(clothPart, 'bottom'), p.bottom.l, Z.leg);
    if (k.sit && k.view === 'front' && i === 0) {
      // thighs come towards the viewer: lit knee caps on the lap, a dark crease where the shins drop
      const lapMat = legMat === p.skin ? p.skin : p.bottom;
      const kn: Pt[] = [], cr: Pt[] = [];
      for (const kx of [legX(k, 0)[0], legX(k, 1)[0]]) { kn.push([kx, top], [kx + 1, top]); }
      for (let x = k.cx - k.b.hipHalf + 1; x < k.cx + k.b.hipHalf - 1; x++) cr.push([x, top + 2]);
      fo.px(kn, lapMat.l, Z.leg + 1, { onlyOpaque: true });
      fo.px(cr, lapMat.s, Z.leg + 1, { onlyOpaque: true });
    }
    const shoe = rect(x0 - (i === 0 ? 1 : 0), footTop - (shoeRows - 2), x1 - x0 + 2, shoeRows);
    drawShoe(fo, shoe, ss, p.shoe, p, Z.shoe, footTop + 1);
  }
}

function drawShoe(fo: FrameOps, m: ReturnType<typeof empty>, ss: ShoeSpec, mat: Mat, p: Paints, z: number, soleY: number): void {
  if (ss.skinTop) {
    fo.add(rows(m, -99, soleY - 1), p.skin, z, { frac: 0.3 });
    fo.add(rows(m, soleY, soleY), mat, z, { style: 'flat' });
    return;
  }
  fo.add(m, mat, z, { frac: 0.35 });
  if (!ss.bare) fo.px(rowOf(m, 'top'), mat.l, z);
}

function rowOf(m: ReturnType<typeof empty>, which: 'top' | 'bottom'): Pt[] {
  const b = m.bounds();
  if (!b) return [];
  const y = which === 'top' ? b.y : b.y + b.h - 1;
  const out: Pt[] = [];
  for (let x = b.x; x < b.x + b.w; x++) if (m.has(x, y) && (which === 'bottom' ? !m.has(x, y + 1) : !m.has(x, y - 1))) out.push([x, y]);
  return out;
}

export function shadeMat(m: Mat, d: number): Mat {
  if (d >= 0) return m;
  return { ...m, l: m.m, m: m.s, s: m.d };
}

// ------------------------------------------------------------------------------------------------ skirts & hems

/** Hem (below-waist part of a garment, or a skirt) mask. `rowsBelow` = rows under the torso bottom. */
function hemMask(k: Skel, rowsBelow: number, flare: number, split: boolean, extraBack = 0): ReturnType<typeof empty> {
  const m = empty();
  if (rowsBelow <= 0) return m;
  const y0 = k.torsoBot + 1, yEnd = Math.min(k.ground - 1, k.torsoBot + rowsBelow);
  for (let y = y0; y <= yEnd; y++) {
    const t = (y - y0 + 1) / Math.max(1, yEnd - y0 + 1);
    const f = Math.round(flare * t);
    if (k.view === 'side') {
      const back = Math.round(extraBack * t);
      const x0 = Math.round(k.cx - k.b.depth) - f + (k.feet[0].dx < -1 && !k.sit ? -1 : 0);
      const x1 = Math.round(k.cx + k.b.depth) - 1 + f + back;
      m.addRect(x0, y, x1 - x0 + 1, 1);
    } else {
      const half = Math.max(k.b.hipHalf, k.b.torsoHalf - 1) + f;
      m.addRect(k.cx - half, y, half * 2, 1);
      if (split && k.view === 'front' && t > 0.15) { m.set(k.cx - 1, y, false); m.set(k.cx, y, false); }
    }
  }
  return m;
}

export function drawSkirt(fo: FrameOps, k: Skel, look: ResolvedLook, p: Paints): void {
  const bs = BOTTOM_SPECS[look.bottom.id];
  if (!bs.skirt) return;
  const m = hemMask(k, hemRows(bs.skirt, k) + (k.sit ? -1 : 0), 1, false, 1);
  fo.add(m, p.bottom, Z.skirt, { frac: 0.3 });
  if (bs.wrap && k.view === 'front') {
    const b = m.bounds();
    if (b) fo.px(([[k.cx + 1, b.y + 1], [k.cx + 2, b.y + 2], [k.cx + 2, b.y + 3], [k.cx + 3, b.y + 4]] as Pt[]).filter(([x, y]) => m.has(x, y)),p.bottom.d, Z.skirt);
  }
}

// ------------------------------------------------------------------------------------------------ torso

export function drawTorso(fo: FrameOps, k: Skel, look: ResolvedLook, p: Paints): void {
  const ts = TOP_SPECS[look.top.id];
  const torso = torsoMask(k, look);
  const front = k.view === 'front', side = k.view === 'side';
  const main = ts.vest ? p.top : p.top;
  // garment below the waist (coat tails, tunic skirt, robe)
  const hr = hemRows(ts.hem, k) + (k.sit ? -2 : 0);
  if (hr > 0) {
    const hem = hemMask(k, hr, ts.flare ?? 0, !!ts.split, ts.flare ? 1 + (k.phase % 1 > 0.4 ? 1 : 0) : 0);
    const hemMat = main;
    fo.add(hem, hemMat, Z.skirt + 1, { frac: 0.3 });
    if (ts.trim) fo.px(rowOf(hem, 'bottom'), p.top2.m, Z.skirt + 1);
    if (ts.pattern === 'moths' && front) fo.px(rowOf(hem, 'bottom').filter(([x]) => x % 3 === 0).map(([x, y]) => [x, y - 1] as Pt), pal('straw.3'), Z.skirt + 1);
    if (ts.pattern === 'patch') patches(fo, hem, p, Z.skirt + 1, 3);
    if (ts.pattern === 'pockets' && front) {
      const b = hem.bounds();
      if (b && b.h >= 3) fo.px([[k.cx - 4, b.y + 1], [k.cx - 3, b.y + 1], [k.cx + 2, b.y + 1], [k.cx + 3, b.y + 1]], main.d, Z.skirt + 1);
    }
  }
  const tm = ts.vest ? p.top2 : main;
  fo.add(torso, tm, Z.torso, { frac: side ? 0.36 : 0.3, style: ts.pattern === 'quilt' ? 'band' : 'edge' });
  const T = k.torsoTop, B = k.torsoBot, cx = k.cx;
  const det: Array<[Pt[], number]> = [];
  if (front) {
    // neck / collar
    if (ts.neck === 'v') det.push([[[cx - 1, T], [cx, T], [cx - 1, T + 1]], ts.under ? p.top2.m : p.skin.s]);
    else if (ts.neck === 'round') det.push([[[cx - 1, T], [cx, T]], p.skin.s]);
    else if (ts.neck === 'high') det.push([[[cx - 2, T], [cx - 1, T], [cx, T], [cx + 1, T]], tm.l]);
    else if (ts.neck === 'wrap') det.push([[[cx - 1, T], [cx, T + 1], [cx + 1, T + 2], [cx + 2, T + 3]], tm.d], [[[cx - 1, T + 1]], p.top2.m], [[[cx, T]], p.skin.s]);
    if (ts.under === 'front' || ts.under === 'both' || ts.neck === 'open') {
      const pts: Pt[] = [];
      for (let y = T; y <= B - (ts.under === 'both' && !ts.split ? 1 : 0); y++) pts.push([cx - 1, y], [cx, y]);
      det.push([pts, p.top2.m]);
      det.push([[[cx - 1, T]], p.top2.l]);
    }
    if (ts.pattern === 'buttons') det.push([([[cx - 1, T + 2], [cx - 1, T + 4], [cx - 1, T + 6]] as Pt[]).filter(([, y]) => y <= B),pal('straw.3')]);
    if (ts.pattern === 'buckles') det.push([[[cx + 1, T + 2], [cx + 1, T + 4]], pal('copper.2')]);
    if (ts.pattern === 'chalk') det.push([[[cx - 3, T + 2], [cx - 3, T + 3], [cx - 2, T + 2], [cx - 2, T + 3], [cx + 2, T + 4], [cx + 3, T + 5]], pal('paper.4')]);
    if (ts.pattern === 'knit') { const pts: Pt[] = []; torso.each((x, y) => { if ((x + 1) % 3 === 0 && y > T) pts.push([x, y]); }); det.push([pts, tm.s]); }
    if (ts.pattern === 'stripes') det.push([rowPts(torso, T + 3), p.top2.m], [rowPts(torso, T + 4), p.top2.s]);
    if (ts.pattern === 'patch') patches(fo, torso, p, Z.torso, 0);
    if (ts.trim && !ts.cape) det.push([rowPts(torso, B), p.top2.m]);
  } else if (k.view === 'back') {
    if (ts.neck === 'high') det.push([rowPts(torso, T).slice(1, -1), tm.l]);
    if (ts.pattern === 'patch') patches(fo, torso, p, Z.torso, 0);
    if (ts.pattern === 'stripes') det.push([rowPts(torso, T + 3), p.top2.m]);
    if (ts.hood) {
      const hood = ell(cx, T + 1, 4, 2.5).intersect(rect(0, T - 1, 24, 5));
      fo.add(hood, tm, Z.topDetail, { frac: 0.3 });
    }
  } else {
    // side: collar and front edge
    const xf = Math.round(k.cx - k.b.depth) - k.lean;
    if (ts.neck === 'high') det.push([[[xf + 1, T], [xf + 2, T]], tm.l]);
    if (ts.under === 'front' || ts.under === 'both' || ts.neck === 'open' || ts.neck === 'v') det.push([[[xf + 1, T], [xf + 1, T + 1]], ts.under ? p.top2.m : p.skin.s]);
    if (ts.pattern === 'buttons') det.push([[[xf + 1, T + 3], [xf + 1, T + 5]], pal('straw.3')]);
    if (ts.pattern === 'patch') patches(fo, torso, p, Z.torso, 0);
    if (ts.hood) fo.add(ell(k.cx + 2.5, T + 1, 2.5, 2).intersect(rect(0, T - 1, 24, 5)), tm, Z.topDetail, { frac: 0.3 });
  }
  if (ts.belt) {
    const belt = rows(torso, B - 1, B - 1);
    fo.add(belt, p.top2, Z.topDetail, { style: 'flat' });
    if (front) det.push([[[cx + 2, B], [cx + 3, B]], p.top2.s]);
  }
  for (const [pts, ink] of det) fo.px(pts.filter(([x, y]) => torso.has(x, y) || y > B), ink, Z.topDetail);
  // shrine vestments: robe (main colour) shows as sleeves, collar and the long hem; vest (top2) on the torso
  if (ts.vest && front) fo.px([[cx - 1, T], [cx, T], [cx - 1, T + 1]], p.top.m, Z.topDetail);
}

function rowPts(m: ReturnType<typeof empty>, y: number): Pt[] {
  const out: Pt[] = [];
  for (let x = 0; x < 24; x++) if (m.has(x, y)) out.push([x, y]);
  return out;
}

/** Patchwork: rectangles of the outfit's other colours. */
function patches(fo: FrameOps, m: ReturnType<typeof empty>, p: Paints, z: number, seed: number): void {
  const b = m.bounds();
  if (!b) return;
  const cols = [p.top2, ...p.extra];
  if (!cols.length) return;
  const spots: Array<[number, number, number, number]> = [[1, 1, 3, 2], [5, 3, 2, 3], [2, 5, 3, 2], [6, 0, 2, 2], [0, 3, 2, 2]];
  spots.forEach(([dx, dy, w, h], i) => {
    const pm = m.intersect(rect(b.x + dx + (seed % 2), b.y + dy, w, h));
    if (pm.count() >= 2) fo.add(pm, cols[(i + seed) % cols.length], z + 0.5, { frac: 0.4, rim: false });
  });
}

// ------------------------------------------------------------------------------------------------ arms

export function drawArms(fo: FrameOps, k: Skel, look: ResolvedLook, p: Paints): void {
  const ts = TOP_SPECS[look.top.id];
  const sleeveMat = ts.vest ? p.top : ts.sleeves === 'none' && ts.under !== 'sleeves' && ts.under !== 'both' ? p.skin : ts.sleeves === 'none' ? p.top2 : p.top;
  const sleeves = ts.sleeves === 'none' ? (ts.under === 'sleeves' || ts.under === 'both' ? 'long' : 'none') : ts.sleeves;
  const r = k.b.armW / 2 + (ts.loose ? 0.25 : 0);
  if (k.crossed) { crossedArms(fo, k, p, sleeveMat, sleeves); return; }
  for (const i of [0, 1]) {
    const far = k.view === 'side' && i === 1;
    const s = k.shoulder[i], h = k.hand[i];
    const arm = capsule(fo.w, fo.h, s, h, r);
    const L = Math.hypot(h[0] - s[0], h[1] - s[1]) || 1;
    const handT = Math.max(0, (L - 1.6) / L);
    const sleeveT = sleeves === 'long' || sleeves === 'wide' ? handT : sleeves === 'rolled' ? Math.min(handT, 0.6) : sleeves === 'short' ? 0.42 : 0;
    const sl = empty(), sk = empty();
    arm.each((x, y) => (along(s, h, x, y) < sleeveT ? sl : sk).set(x, y));
    if (sleeves === 'wide') {
      // flared cuff that hides most of the hand
      const cuff = capsule(fo.w, fo.h, [s[0] + (h[0] - s[0]) * 0.7, s[1] + (h[1] - s[1]) * 0.7], [s[0] + (h[0] - s[0]) * handT, s[1] + (h[1] - s[1]) * handT], r + 0.6);
      cuff.each((x, y) => { sl.set(x, y); sk.set(x, y, false); });
    }
    const z = k.armZ[i];
    const mat = far ? shadeMat(sleeveMat, -1) : sleeveMat;
    fo.add(sl, mat, z, { frac: k.view === 'side' ? 0.5 : 0.4, sep: true });
    fo.add(sk, far ? shadeMat(p.skin, -1) : p.skin, z, { frac: 0.4 });
    if ((ts.trim || sleeves === 'rolled') && sleeves !== 'none') {
      const edge: Pt[] = [];
      sl.each((x, y) => { if (sk.has(x, y + 1) || sk.has(x + 1, y) || sk.has(x - 1, y) || sk.has(x, y - 1)) edge.push([x, y]); });
      fo.px(edge, sleeves === 'rolled' ? mat.l : p.top2.m, z);
    }
  }
}

function crossedArms(fo: FrameOps, k: Skel, p: Paints, sleeveMat: Mat, sleeves: string): void {
  const r = k.b.armW / 2;
  const y = k.torsoTop + 4;
  if (k.view === 'side') {
    const s = k.shoulder[0];
    const el: Pt = [s[0] + 0.5, y + 1];
    const hand: Pt = [s[0] - 3.5, y];
    const m = capsule(fo.w, fo.h, s, el, r).union(capsule(fo.w, fo.h, el, hand, r));
    fo.add(m, sleeves === 'none' ? p.skin : sleeveMat, Z.arm, { frac: 0.4, sep: true });
    return;
  }
  if (k.view === 'back') {
    for (const i of [0, 1]) {
      const s = k.shoulder[i];
      fo.add(capsule(fo.w, fo.h, s, [s[0] + (i ? -0.5 : 0.5), y + 1], r), sleeves === 'none' ? p.skin : sleeveMat, Z.arm, { frac: 0.4, sep: true });
    }
    return;
  }
  const upper = empty();
  for (const i of [0, 1]) { const s = k.shoulder[i]; upper.addRect(Math.round(s[0] - r), Math.round(s[1] - r), k.b.armW, Math.round(y - s[1] + r + 1)); }
  const x0 = Math.round(k.shoulder[0][0] - r), x1 = Math.round(k.shoulder[1][0] + r) - 1;
  const fore = rect(x0, y, x1 - x0 + 1, 2);
  const mat = sleeves === 'none' ? p.skin : sleeveMat;
  fo.add(upper, mat, Z.arm, { frac: 0.4, sep: true });
  fo.add(fore, mat, Z.arm + 1, { frac: 0.2, sep: true });
  fo.px([[x0 + 1, y + 1], [x1 - 1, y]], p.skin.m, Z.arm + 1);
}

/** Cape layer (poncho / shawls) over the arms. */
export function drawCape(fo: FrameOps, k: Skel, look: ResolvedLook, p: Paints): void {
  const ts = TOP_SPECS[look.top.id];
  if (!ts.cape) return;
  const len = Math.round(k.torsoH * ts.cape) + 1;
  const m = empty();
  for (let r = 0; r < len; r++) {
    const y = k.torsoTop + r;
    if (k.view === 'side') {
      const x0 = Math.round(k.cx - k.b.depth) - 1 - k.lean, x1 = Math.round(k.cx + k.b.depth) + Math.min(2, r >> 1) - k.lean;
      m.addRect(x0, y, x1 - x0 + 1, 1);
    } else {
      const half = Math.min(k.b.torsoHalf + k.b.armW, k.b.torsoHalf - 1 + Math.ceil(r * 0.9));
      m.addRect(k.cx - half, y, half * 2, 1);
    }
  }
  const mat = look.top.id === 'shawls' ? cloth(look.top.colors[2] ?? 'mist') : p.top;
  fo.add(m, mat, Z.armOver + 1, { frac: 0.3 });
  if (look.top.id === 'shawls') {
    const m2 = m.intersect(rect(0, k.torsoTop, 24, Math.max(2, len - 3)));
    fo.add(m2, cloth((look.top.colors[2] ?? 'mist') + '+'), Z.armOver + 1.5, { frac: 0.3 });
  }
  if (ts.pattern === 'stripes') fo.px(rowPts(m, k.torsoTop + len - 2), p.top2.m, Z.armOver + 2);
}
