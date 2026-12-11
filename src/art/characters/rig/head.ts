/**
 * Head layers: skin head, face features (eyes with facing, brows, nose, mouth, cheeks, glasses, earrings, masks),
 * 32 hair styles (front / back / side) and beards. The head is a skin ellipse; hair is a volume mask with the face
 * window cut out, plus fringe, hanging lengths and extras (buns, tails, braids, puffs).
 */
import { Mask } from '@/art/kit';
import { pal } from '@/art/palette';
import { FrameOps, Z, FW, FH, rect, ell, empty, rows, cols, capsule, type Pt } from './frame';
import { hairMat, type Mat } from './materials';
import type { Face, HairStyle, ResolvedLook } from './options';
import type { Skel } from './pose';

export interface HeadGeo {
  k: Skel; T: number; HR: number; rx: number; ry: number; hx: number; hyC: number;
  /** Eye top row, mouth row, chin row. */
  ey: number; my: number; chin: number;
  head: Mask;
}

export function headGeo(k: Skel): HeadGeo {
  const side = k.view === 'side';
  const rx = side ? k.rx - 0.5 : k.rx;
  const T = k.headT, HR = k.headRows, hyC = T + k.ry;
  const head = ell(k.hx, hyC, rx, k.ry);
  return { k, T, HR, rx, ry: k.ry, hx: k.hx, hyC, ey: T + (k.b.child ? 6 : 7), my: T + (k.b.child ? 9 : 10), chin: T + HR - 1, head };
}

/** Hat interplay: which hair parts survive under the headwear. */
export interface HairCover { hides: 'none' | 'top' | 'all'; brimRow?: number }

// ------------------------------------------------------------------------------------------------ hair styles

type Fringe = 'none' | 'straight' | 'jagged' | 'part' | 'sweep' | 'floppy' | 'spiky' | 'curly' | 'pomp';
interface Extra { at: 'top' | 'back'; m: (g: HeadGeo) => Mask }
interface HP {
  vol: number; top?: number; hl: number; ears?: boolean; frame?: number; hang?: number; hangW?: number; hangFront?: boolean;
  fringe: Fringe; bald?: 'all' | 'crown'; tex?: 'curly' | 'spiky' | 'wave' | 'locs' | 'fluffy'; extras?: Extra[]; asym?: boolean;
  braid?: 'back' | 'side' | 'twin'; tails?: 'pony' | 'stub' | 'pig';
}

const bun = (dy: number, r: number): Extra => ({ at: 'back', m: (g) => g.k.view === 'front' ? ell(g.hx, g.T + dy - 1.5, r, r * 0.6).subtract(rows(full(), g.T + 2, 40)) : g.k.view === 'back' ? ell(g.hx, g.T + dy + 1, r, r * 0.9) : ell(g.hx + g.rx - 0.5, g.T + dy + 0.5, r * 0.9, r * 0.9) });
const topKnot = (r: number, h: number): Extra => ({ at: 'top', m: (g) => ell(g.k.view === 'side' ? g.hx + 0.5 : g.hx, g.T - h * 0.6, r, h) });

const HAIR: Readonly<Record<HairStyle, HP>> = {
  bald: { vol: 0, hl: 0, fringe: 'none', bald: 'all', ears: true },
  balding: { vol: 0.4, hl: 3, fringe: 'none', bald: 'crown', ears: true, hang: 1, hangW: 4 },
  buzz: { vol: 0, hl: 3, fringe: 'none', ears: true },
  crop: { vol: 0.4, hl: 4, fringe: 'jagged', ears: true },
  crop_spiky: { vol: 0.4, hl: 4, fringe: 'jagged', ears: true, extras: [{ at: 'top', m: (g) => spikes(g, 3, 2) }] },
  spiky: { vol: 0.7, hl: 4, fringe: 'spiky', tex: 'spiky' },
  curls_short: { vol: 0.6, hl: 3, fringe: 'curly', tex: 'curly', ears: true },
  curls: { vol: 1.2, hl: 4, fringe: 'curly', tex: 'curly', frame: 9, hang: 2, hangW: 5 },
  parted: { vol: 0.4, hl: 4, fringe: 'part', ears: true },
  floppy: { vol: 0.7, hl: 4, fringe: 'floppy' },
  undercut: { vol: 0.2, top: 1.5, hl: 4, fringe: 'part', ears: true },
  swept: { vol: 0.4, hl: 4, fringe: 'sweep', ears: true, asym: true },
  pompadour: { vol: 0.3, top: 3, hl: 3, fringe: 'pomp', ears: true },
  shaggy: { vol: 1, hl: 4, fringe: 'jagged', frame: 9, hang: 2, hangW: 5, tex: 'curly' },
  wild: { vol: 1.3, hl: 4, fringe: 'jagged', tex: 'spiky', hang: 3, hangW: 5 },
  bob: { vol: 0.7, hl: 5, fringe: 'straight', frame: 11, hang: 0 },
  bob_short: { vol: 0.5, hl: 4, fringe: 'jagged', frame: 9 },
  long: { vol: 0.6, hl: 4, fringe: 'part', frame: 11, hang: 8, hangW: 5, hangFront: true },
  waves: { vol: 1, hl: 4, fringe: 'part', frame: 11, hang: 10, hangW: 5, hangFront: true, tex: 'wave' },
  ponytail: { vol: 0.4, hl: 4, fringe: 'jagged', ears: true, tails: 'pony' },
  ponytail_short: { vol: 0.4, hl: 4, fringe: 'jagged', ears: true, tails: 'stub' },
  braid: { vol: 0.4, hl: 4, fringe: 'part', ears: true, braid: 'back' },
  braid_side: { vol: 0.5, hl: 4, fringe: 'part', ears: true, braid: 'side' },
  twin_braids: { vol: 0.5, hl: 4, fringe: 'jagged', braid: 'twin' },
  pigtails: { vol: 0.5, hl: 4, fringe: 'jagged', tails: 'pig' },
  bun: { vol: 0.3, hl: 3, fringe: 'none', ears: true, extras: [bun(4, 2.3)] },
  bun_messy: { vol: 0.8, hl: 4, fringe: 'jagged', extras: [{ at: 'top', m: (g) => ell(g.k.view === 'side' ? g.hx + 2 : g.hx + 1, g.T, 3, 2.4) }], tex: 'curly' },
  topknot: { vol: 0.3, hl: 3, fringe: 'none', ears: true, extras: [topKnot(1.8, 1.8)] },
  coil: { vol: 0.3, hl: 3, fringe: 'none', ears: true, extras: [topKnot(2.6, 3.4)] },
  puff: { vol: 0.2, hl: 3, fringe: 'none', ears: true, extras: [{ at: 'top', m: (g) => ell(g.k.view === 'side' ? g.hx + 1 : g.hx, g.T - 1.5, 4.2, 3.6) }] },
  cloud: { vol: 1.5, top: 1, hl: 4, fringe: 'curly', tex: 'fluffy' },
  locs: { vol: 0.8, hl: 4, fringe: 'none', hang: 6, hangW: 5, tex: 'locs', frame: 10 },
};

const full = (): Mask => rect(0, 0, FW, FH);

function spikes(g: HeadGeo, n: number, h: number): Mask {
  const m = empty();
  for (let i = 0; i < n; i++) {
    const x = Math.round(g.hx - (n - 1) + i * 2);
    for (let j = 1; j <= h; j++) m.set(x, g.T - j + (i === 1 ? 0 : 1));
  }
  return m;
}

/** Bumpy edge on the upper outline (curls), spikes (spiky), soft lumps (fluffy). */
function texture(m: Mask, kind: HP['tex'], g: HeadGeo): Mask {
  if (!kind || kind === 'wave' || kind === 'locs') return m;
  const out = m.clone();
  const lim = g.hyC + (kind === 'fluffy' ? 3 : 1);
  m.edge().each((x, y) => {
    if (y > lim) return;
    const dx = x + 0.5 - g.hx, dy = y + 0.5 - g.hyC;
    const len = Math.hypot(dx, dy) || 1;
    const ox = Math.round(dx / len), oy = Math.round(dy / len);
    if (kind === 'curly' && (x + y) % 3 === 0) out.set(x + ox, y + oy);
    if (kind === 'fluffy' && (x * 7 + y * 3) % 4 === 0) out.set(x + ox, y + oy);
    if (kind === 'spiky' && (x + 2 * y) % 4 === 0) { out.set(x + ox, y + oy); out.set(x + 2 * ox, y + 2 * oy); }
  });
  if (kind === 'curly' || kind === 'fluffy') m.edge().each((x, y) => { if (y <= lim && (x + y) % 3 === 1 && (x * 5 + y) % 2 === 0) out.set(x, y, false); });
  return out;
}

/** Face window (skin visible) for the hair style, per view. */
function faceWindow(g: HeadGeo, hp: HP): Mask {
  const v = g.k.view;
  if (hp.bald === 'all') return g.head.clone();
  if (v === 'back') {
    if (!hp.ears || hp.hang || hp.braid || hp.tails === 'pony') return empty();
    return g.head.intersect(rect(g.hx - 2, g.chin - 1, 4, 2));
  }
  const hl = g.T + hp.hl;
  if (v === 'side') {
    let w = g.head.intersect(ell(g.hx - 1.5, g.hyC + 1, g.rx - 1.5, g.ry - 0.5)).intersect(cols(full(), 0, Math.floor(g.hx) + (hp.ears ? 1 : 0)));
    w = rows(w, hl, 40);
    if (hp.ears && !hp.frame) w = w.union(rows(g.head, g.ey + 3, 40).intersect(cols(full(), 0, Math.floor(g.hx) + 2)));
    return w;
  }
  const base = hp.ears && !hp.frame ? g.head : g.head.intersect(ell(g.hx, g.hyC + 1, g.rx - 1, g.ry - 0.5));
  let w = rows(base, hl, 40);
  if (hp.ears && !hp.frame) w = w.union(rows(g.head, g.ey + 2, 40));
  return w;
}

/** Fringe pixels added over the face window (front and side). */
function fringe(g: HeadGeo, hp: HP, win: Mask): Mask {
  const m = empty();
  const v = g.k.view;
  if (v === 'back' || hp.fringe === 'none' || hp.bald) return m;
  const y = g.T + hp.hl;
  const b = win.bounds();
  if (!b) return m;
  const L = b.x, R = b.x + b.w - 1;
  const setIf = (x: number, yy: number): void => { if (win.has(x, yy)) m.set(x, yy); };
  if (v === 'side') {
    for (let x = L; x <= L + 3; x++) setIf(x, y);
    if (hp.fringe === 'straight' || hp.fringe === 'floppy' || hp.fringe === 'sweep') for (let x = L; x <= L + 2; x++) setIf(x, y + 1);
    if (hp.fringe === 'jagged' || hp.fringe === 'spiky' || hp.fringe === 'curly') setIf(L, y + 1);
    if (hp.fringe === 'pomp') return empty();
    return m;
  }
  switch (hp.fringe) {
    case 'straight':
      break; // the hairline itself is the fringe (hl = 5)
    case 'jagged':
      for (let x = L; x <= R; x++) if (x % 3 !== 1) setIf(x, y);
      setIf(L, y + 1); setIf(R, y + 1);
      break;
    case 'part':
      for (let x = L; x <= Math.floor(g.hx); x++) setIf(x, y);
      for (let x = L; x <= L + 2; x++) setIf(x, y + 1);
      setIf(R, y);
      break;
    case 'sweep':
      for (let yy = y; yy <= g.ey + 2; yy++) for (let x = L; x <= Math.floor(g.hx) - 1 - Math.max(0, yy - g.ey); x++) setIf(x, yy);
      break;
    case 'floppy':
      for (let x = L; x <= R; x++) setIf(x, y);
      for (let x = L; x <= R; x++) if (x % 4 !== 3) setIf(x, y + 1);
      for (const x of [L + 2, Math.floor(g.hx), R - 1]) setIf(x, y + 2);
      break;
    case 'spiky':
      for (let x = L; x <= R; x++) { setIf(x, y); if (x % 3 === 0) setIf(x, y + 1); }
      break;
    case 'curly':
      for (let x = L; x <= R; x++) if ((x + 1) % 2 === 0) setIf(x, y);
      break;
    case 'pomp':
      break;
  }
  return m;
}

interface HairOut { cap: Mask; behind: Mask; over: Mask; bandPts: Pt[] }

function hairMasks(g: HeadGeo, hp: HP, cover: HairCover): HairOut {
  const v = g.k.view, side = v === 'side';
  const top = hp.top ?? 0;
  const skull = ell(side ? g.hx + 0.5 : g.hx, g.hyC - top / 2, g.rx + hp.vol, g.ry + hp.vol + top / 2);
  const win = faceWindow(g, hp);
  let cap = skull.subtract(win);
  const behind = empty(), over = empty();
  const bandPts: Pt[] = [];
  // how far the sides come down
  const sideEnd = hp.frame ? g.T + hp.frame : hp.ears ? g.ey + (side ? 2 : 1) : g.ey + 2;
  if (v !== 'back') cap = rows(cap, -9, sideEnd);
  else cap = rows(cap, -9, hp.frame ? g.T + hp.frame : g.chin - (hp.ears ? 1 : 0));
  if (hp.asym && v === 'front') cap = cap.subtract(rows(cols(full(), Math.ceil(g.hx) + 3, 40), g.ey - 1, 40));
  if (hp.bald === 'crown') {
    const ring = v === 'back' ? rows(skull, g.T + 4, g.chin - 1) : side ? rows(skull, g.T + 4, g.ey + 2).intersect(cols(full(), Math.floor(g.hx) + 1, 40)) : rows(skull, g.T + 5, g.ey + 1).intersect(cols(full(), 0, Math.floor(g.hx - g.rx) + 1).union(cols(full(), Math.ceil(g.hx + g.rx) - 2, 40)));
    cap = ring.subtract(win);
  }
  if (hp.bald === 'all') cap = empty();
  cap = cap.union(fringe(g, hp, win));
  cap = texture(cap, hp.tex, g);
  // hanging lengths
  if (hp.hang) {
    const y0 = Math.floor(g.hyC), y1 = g.chin + hp.hang;
    const hw = hp.hangW ?? 4;
    if (v === 'back') cap = cap.union(rect(g.hx - hw, g.chin - 2, hw * 2, y1 - g.chin + 3).subtract(rect(g.hx - hw, y1, 1, 1)).subtract(rect(g.hx + hw - 1, y1, 1, 1)));
    else if (side) over.addRect(Math.floor(g.hx) + 1, y0, Math.max(2, Math.round(g.rx + hp.vol) - 1), y1 - y0 + 1);
    else {
      behind.addRect(Math.floor(g.hx - g.rx - hp.vol + 0.5), y0, 3, y1 - y0 + 1).addRect(Math.ceil(g.hx + g.rx + hp.vol - 0.5) - 3, y0, 3, y1 - y0 + 1);
      if (hp.hangFront) over.addRect(Math.floor(g.hx - g.rx), g.chin - 1, 2, hp.hang - 1).addRect(Math.ceil(g.hx + g.rx) - 2, g.chin - 1, 2, hp.hang - 1);
    }
    if (hp.tex === 'locs') for (let y = y0; y <= y1; y++) for (let x = 0; x < FW; x++) if ((x % 2 === 0) && (cap.has(x, y) || over.has(x, y) || behind.has(x, y)) && y > g.chin - 2) bandPts.push([x, y]);
  }
  // tails and braids
  const tail = (x0: number, y0: number, x1: number, y1: number, r: number): Mask => capsule(FW, FH, [x0, y0], [x1, y1], r);
  if (hp.tails === 'pony' || hp.tails === 'stub') {
    const len = hp.tails === 'pony' ? 9 : 3;
    if (v === 'back') { cap = cap.union(tail(g.hx, g.T + 4, g.hx, g.T + 4 + len, 1.4)); bandPts.push([Math.floor(g.hx) - 1, g.T + 4], [Math.floor(g.hx), g.T + 4]); }
    else if (side) { over.addRect(0, 0, 0, 0); const t = tail(g.hx + g.rx, g.T + 3, g.hx + g.rx + 1.5, g.T + 3 + len, 1.4); cap = cap.union(t); bandPts.push([Math.floor(g.hx + g.rx) - 1, g.T + 3]); }
    else behind.addRect(Math.round(g.hx + g.rx) - 1, g.T + 4, 2, len - 1);
  }
  if (hp.tails === 'pig') {
    const y = g.T + 6;
    if (v === 'front' || v === 'back') {
      const a = tail(g.hx - g.rx - 0.5, y, g.hx - g.rx - 2, y + 3, 1.2), b = tail(g.hx + g.rx + 0.5, y, g.hx + g.rx + 2, y + 3, 1.2);
      cap = cap.union(a).union(b);
      bandPts.push([Math.floor(g.hx - g.rx) - 1, y], [Math.ceil(g.hx + g.rx), y]);
    } else cap = cap.union(tail(g.hx + g.rx - 0.5, y, g.hx + g.rx + 1, y + 3, 1.2));
  }
  if (hp.braid) {
    const by0 = g.chin - 1, by1 = g.k.torsoTop + Math.round(g.k.torsoH * 0.8);
    const braidPts = (x: number, y0: number, y1: number): Pt[] => { const out: Pt[] = []; for (let y = y0; y <= y1; y += 2) out.push([x, y], [x - 1, y + 1]); return out; };
    if (v === 'back' && hp.braid !== 'twin') {
      const m = rect(g.hx - 1.5, by0, 3, by1 - by0 + 1);
      cap = cap.union(m);
      bandPts.push(...braidPts(Math.floor(g.hx) + 1, by0, by1));
    } else if (v === 'back') {
      cap = cap.union(rect(g.hx - 4, by0, 2, by1 - by0 - 1)).union(rect(g.hx + 2, by0, 2, by1 - by0 - 1));
    } else if (side) {
      over.addRect(Math.floor(g.hx) + 2, g.hyC, 2, by1 - g.hyC + 1);
      bandPts.push(...braidPts(Math.floor(g.hx) + 3, g.hyC + 1, by1));
    } else if (hp.braid === 'side' || hp.braid === 'twin') {
      const L = Math.floor(g.hx - g.rx) + 1;
      over.addRect(L, g.ey + 1, 2, by1 - g.ey);
      bandPts.push(...braidPts(L + 1, g.ey + 2, by1));
      if (hp.braid === 'twin') { const R = Math.ceil(g.hx + g.rx) - 3; over.addRect(R, g.ey + 1, 2, by1 - g.ey); bandPts.push(...braidPts(R + 1, g.ey + 2, by1)); }
    }
  }
  // extras (buns, knots, puffs)
  for (const e of hp.extras ?? []) {
    if (cover.hides === 'all' || (cover.hides === 'top' && e.at === 'top')) continue;
    cap = cap.union(e.m(g));
  }
  if (cover.hides === 'all') return { cap: empty(), behind: empty(), over: v === 'front' ? empty() : over, bandPts: [] };
  if (cover.hides === 'top' && cover.brimRow !== undefined) cap = cap.subtract(rows(full(), -9, cover.brimRow - 1));
  return { cap, behind, over, bandPts };
}

// ------------------------------------------------------------------------------------------------ drawing

export function drawHead(fo: FrameOps, g: HeadGeo, look: ResolvedLook, skin: Mat, cover: HairCover): void {
  const v = g.k.view;
  const hp = HAIR[look.hair.style];
  const hm = hairMat(look.hair.color);
  // skin head (+ nose for profiles)
  fo.add(g.head, skin, Z.head, { style: 'round' });
  const face = look.face;
  if (v !== 'back') drawFace(fo, g, look, skin, hm, hp);
  const { cap, behind, over, bandPts } = hairMasks(g, hp, cover);
  const hairZ = v === 'back' ? Z.hair : Z.hair;
  fo.add(cap, hm, hairZ, { frac: 0.26, rim: false });
  if (v === 'back') fo.add(behind, hm, Z.hair - 1, { frac: 0.3, rim: false });
  else fo.add(behind, hm, Z.hairBack, { frac: 0.3, rim: false });
  fo.add(over, hm, v === 'side' ? Z.hair - 0.5 : Z.hair + 0.5, { frac: 0.35, rim: false, sep: true });
  fo.px(bandPts, hm.d, Z.hair + 1, { onlyOpaque: true });
  if (look.hair.style === 'puff' && cover.hides === 'none') fo.px([[Math.round(g.hx) - 2, g.T + 1], [Math.round(g.hx) - 1, g.T + 1], [Math.round(g.hx), g.T + 1], [Math.round(g.hx) + 1, g.T + 1]], pal('tea.3'), Z.hair + 1.5, { onlyOpaque: true });
  // shine: a small lit cluster at the upper-left of the hair
  if (!hp.bald && cover.hides !== 'all') {
    const sh = cap.intersect(ell(g.hx - (v === 'side' ? 1.5 : 2.5), g.T + 1.8 - (hp.top ?? 0) * 0.5, 2.4, 1.1)).subtract(cap.edge());
    const pts: Pt[] = [];
    sh.each((x, y) => pts.push([x, y]));
    fo.px(pts, hm.l, Z.hair + 0.5);
  }
  if (hp.bald === 'all' || hp.bald === 'crown') {
    // bald dome highlight
    const pts: Pt[] = [];
    g.head.intersect(ell(g.hx - 2, g.T + 2, 1.6, 1)).each((x, y) => pts.push([x, y]));
    fo.px(pts, skin.l, Z.head + 0.5);
  }
  drawBeard(fo, g, face, hm, skin);
}

function drawFace(fo: FrameOps, g: HeadGeo, look: ResolvedLook, skin: Mat, hm: Mat, hp: HP): void {
  const k = g.k, f = look.face, ey = g.ey, my = g.my;
  const ink = pal('ink.0'), white = pal('paper.4');
  const z: number = Z.face;
  const child = k.b.child;
  const P = (pts: Pt[], c: number, zz = z): void => { fo.px(pts, c, zz); };
  const eyeStyle = f.has('eyes_wide') || (child && !f.has('eyes_narrow') && !f.has('eyes_sleepy')) ? 'wide' : f.has('eyes_narrow') ? 'narrow' : f.has('eyes_sleepy') ? 'sleepy' : 'round';
  if (k.view === 'side') {
    const b = g.head.intersect(rows(full(), ey, ey)).bounds();
    const L = b ? b.x : Math.floor(g.hx - g.rx);
    const ex = L + 1;
    if (f.has('mask')) { drawMask(fo, g, ex, L); return; }
    // nose: one skin pixel painted over the outline (post), so it is a clean 1-px bump
    fo.px([[L - 1, ey + 2]], skin.m, Z.head, { post: true });
    if (k.eyes === 'closed' || k.eyes === 'happy') P([[ex, ey + 1], [ex + 1, ey + (k.eyes === 'happy' ? 0 : 1)]], skin.d);
    else if (k.eyes === 'squeeze') P([[ex, ey], [ex + 1, ey + 1]], ink);
    else if (eyeStyle === 'narrow' || eyeStyle === 'sleepy') { P([[ex, ey + 1]], ink); P([[ex, ey], [ex + 1, ey]], skin.s); }
    else { P([[ex, ey], [ex, ey + 1]], ink); if (eyeStyle === 'wide') P([[ex + 1, ey]], white); }
    if (f.has('lashes')) P([[ex - 1, ey - 1]], ink);
    brows(fo, g, f, hm, skin, [[ex, ey - 2], [ex + 1, ey - 2]], hp);
    P([[L, my]], k.mouth === 'open' ? pal('ink.1') : skin.s);
    if (k.mouth === 'open') P([[L, my + 1]], pal('ink.1'));
    if (f.has('rosy') || f.has('sunburn')) P([[ex + 2, ey + 2]], pal(f.has('sunburn') ? 'clay.3' : 'blossom.2'));
    if (f.has('freckles')) P([[ex + 1, ey + 2], [ex + 3, ey + 3]], skin.s);
    if (f.has('wrinkles')) P([[ex + 2, ey]], skin.s);
    if (f.has('soot')) P([[ex + 3, ey + 2], [ex + 3, ey + 3]], pal('stone.2'));
    if (f.has('flour')) P([[L - 1, ey + 2]], white, z + 0.2);
    if (f.has('paint')) P([[ex + 3, my]], pal('plum.3'));
    if (f.has('glasses') || f.has('glasses_half')) {
      const gy = f.has('glasses_half') ? ey + 1 : ey;
      P([[ex - 1, gy], [ex + 1, gy], [ex, gy - (f.has('glasses_half') ? 0 : 1)], [ex, gy + 2], [ex + 2, gy], [ex + 3, gy], [ex + 4, gy]], pal('silver.1'), Z.faceAcc);
    }
    const earX = Math.floor(g.hx) + 1;
    if (hp.ears || hp.bald) fo.add(rect(earX, ey + 1, 1, 2), skin, Z.head + 0.2);
    if (f.has('earring') || f.has('earrings')) P([[earX, ey + 3]], pal(f.has('earrings') ? 'straw.3' : 'silver.2'), Z.hat + 1);
    return;
  }
  // front
  const xl = child ? 9 : 9, xr = child ? 14 : 14;
  if (f.has('mask')) { drawMask(fo, g, xl, xl); return; }
  if (k.eyes === 'closed') P([[xl - 1, ey + 1], [xl, ey + 1], [xr, ey + 1], [xr + 1, ey + 1]], skin.d);
  else if (k.eyes === 'happy') P([[xl - 1, ey + 1], [xl, ey], [xl + 1, ey + 1], [xr - 1, ey + 1], [xr, ey], [xr + 1, ey + 1]], ink);
  else if (k.eyes === 'squeeze') P([[xl - 1, ey], [xl, ey + 1], [xr + 1, ey], [xr, ey + 1]], ink);
  else if (eyeStyle === 'wide') {
    P([[xl, ey], [xl, ey + 1], [xl - 1, ey + 1], [xr, ey], [xr, ey + 1], [xr + 1, ey + 1]], ink);
    P([[xl - 1, ey], [xr + 1, ey]], white);
  } else if (eyeStyle === 'narrow') { P([[xl, ey + 1], [xr, ey + 1]], ink); P([[xl, ey], [xr, ey]], skin.s); }
  else if (eyeStyle === 'sleepy') { P([[xl - 1, ey + 1], [xl, ey + 1], [xr, ey + 1], [xr + 1, ey + 1]], ink); P([[xl - 1, ey], [xl, ey], [xr, ey], [xr + 1, ey]], skin.s); }
  else P([[xl, ey], [xl, ey + 1], [xr, ey], [xr, ey + 1]], ink);
  if (f.has('eye_milky') && k.eyes === 'open') P(([[xr, ey], [xr, ey + 1], [xr + 1, ey + 1]] as Pt[]).slice(0, eyeStyle === 'wide' ? 3 : 2),pal('mist.2'), z + 0.1);
  if (f.has('lashes') && k.eyes === 'open') P([[xl - 1, ey], [xr + 1, ey]], ink);
  brows(fo, g, f, hm, skin, [[xl - 1, ey - 2], [xl, ey - 2], [xr, ey - 2], [xr + 1, ey - 2]], hp);
  // nose shadow and mouth
  P([[12, ey + 2]], skin.s);
  if (k.mouth === 'open') P(([[11, my], [12, my], [11, my + 1], [12, my + 1]] as Pt[]).slice(0, child ? 2 : 4),pal('ink.1'));
  else if (f.has('grin') || k.mouth === 'smile') { P([[10, my - 1], [13, my - 1]], skin.s); P([[11, my], [12, my]], f.has('grin') ? pal('ink.1') : skin.d); if (f.has('grin')) P([[11, my]], white); }
  else if (f.has('smile')) { P([[11, my], [12, my]], skin.d); P([[13, my - 1]], skin.s); }
  else P([[11, my], [12, my]], skin.s);
  if (f.has('rosy') || f.has('sunburn')) P([[xl - 1, ey + 2], [xr + 1, ey + 2]], pal(f.has('sunburn') ? 'clay.3' : 'blossom.2'));
  if (f.has('sunburn')) P([[11, ey + 2]], pal('clay.3'));
  if (f.has('freckles')) P([[xl - 1, ey + 3], [xl + 1, ey + 2], [xr - 1, ey + 2], [xr + 1, ey + 3]], skin.s);
  if (f.has('wrinkles')) P([[xl - 2, ey + 1], [xr + 2, ey + 1], [10, my - 1], [13, my - 1]], skin.s);
  if (f.has('soot')) P([[xr + 1, ey + 2], [xr + 2, ey + 3], [xr + 1, ey + 3]], pal('stone.3'));
  if (f.has('flour')) P([[12, ey + 2], [11, ey + 2]], white);
  if (f.has('paint')) P([[xr + 1, my], [xr + 2, my - 1]], pal('plum.3'));
  if (f.has('scar')) P([[13, g.chin]], skin.l);
  if (f.has('stubble')) { const pts: Pt[] = []; g.head.each((x, y) => { if (y >= my && (x + y) % 2 === 0 && !(y === my && x >= 11 && x <= 12)) pts.push([x, y]); }); P(pts, skin.s, z - 0.1); }
  if (f.has('glasses')) {
    const c = pal('silver.1');
    P([[xl - 1, ey - 1], [xl, ey - 1], [xl - 2, ey], [xl + 1, ey], [xl - 2, ey + 1], [xl + 1, ey + 1], [xl - 1, ey + 2], [xl, ey + 2], [11, ey], [12, ey],
      [xr, ey - 1], [xr + 1, ey - 1], [xr - 1, ey], [xr + 2, ey], [xr - 1, ey + 1], [xr + 2, ey + 1], [xr, ey + 2], [xr + 1, ey + 2]], c, Z.faceAcc);
    if (k.eyes === 'open') P([[xl - 1, ey]], pal('snow.2'), Z.faceAcc);
  }
  if (f.has('glasses_half')) P([[xl - 2, ey + 1], [xl - 1, ey + 2], [xl, ey + 2], [xl + 1, ey + 1], [11, ey + 1], [12, ey + 1], [xr - 1, ey + 1], [xr, ey + 2], [xr + 1, ey + 2], [xr + 2, ey + 1]], pal('straw.2'), Z.faceAcc);
  if (f.has('glasses_chain')) {
    const c = pal('straw.3'), T0 = k.torsoTop;
    P([[xl - 2, ey + 2], [xl - 3, ey + 4], [xl - 3, T0], [xl - 2, T0 + 1], [xl - 1, T0 + 2], [11, T0 + 3], [12, T0 + 3], [xr + 1, T0 + 2], [xr + 2, T0 + 1], [xr + 3, T0], [xr + 3, ey + 4], [xr + 2, ey + 2]], c, Z.faceAcc);
  }
  if (f.has('earring')) P([[Math.ceil(g.hx + g.rx) - 1, ey + 3], [Math.ceil(g.hx + g.rx) - 1, ey + 4]], pal('silver.2'), Z.hat + 1);
  if (f.has('earrings')) P([[Math.floor(g.hx - g.rx), ey + 2], [Math.floor(g.hx - g.rx), ey + 3], [Math.floor(g.hx - g.rx), ey + 4]], pal('straw.3'), Z.hat + 1);
}

function brows(fo: FrameOps, g: HeadGeo, f: Set<Face>, hm: Mat, skin: Mat, pts: Pt[], hp: HP): void {
  const bald = hp.bald !== undefined || hp.fringe === 'none';
  if (f.has('brows_bushy')) {
    const ext: Pt[] = pts.map(([x, y]) => [x, y] as Pt);
    if (g.k.view === 'front') ext.push([pts[0][0] - 1, pts[0][1]], [pts[3][0] + 1, pts[3][1]], [pts[0][0], pts[0][1] - 1], [pts[3][0], pts[3][1] - 1]);
    else ext.push([pts[0][0] - 1, pts[0][1]], [pts[0][0], pts[0][1] - 1]);
    fo.px(ext, hm.l, Z.fringe + 1);
    fo.px(ext.slice(0, 2), hm.m, Z.fringe + 1);
    return;
  }
  if (f.has('brows_thick')) { fo.px([...pts, ...(g.k.view === 'front' ? [[pts[1][0] + 1, pts[1][1]], [pts[2][0] - 1, pts[2][1]]] as Pt[] : [])], hm.d, Z.face); }
  else if (f.has('brows_thin') || bald) fo.px(g.k.view === 'front' ? [pts[0], pts[1], pts[2], pts[3]] : pts, hm.s === hm.d ? hm.d : hm.s, Z.face);
  if (f.has('brow_scar') && g.k.view === 'front') fo.px([pts[3]], skin.l, Z.face + 0.2);
}

function drawMask(fo: FrameOps, g: HeadGeo, ex: number, L: number): void {
  const k = g.k;
  const side = k.view === 'side';
  const face = side ? g.head.intersect(cols(full(), 0, Math.floor(g.hx))).subtract(rows(full(), -9, g.T + 2)) : g.head.subtract(rows(full(), -9, g.T + 2));
  fo.add(face, { d: pal('paper.1'), s: pal('paper.2'), m: pal('paper.4'), l: pal('snow.3'), ramp: 'paper' }, Z.faceAcc, { style: 'round' });
  const slit = pal('spirit.1');
  if (side) fo.px([[ex, g.ey + 1], [ex + 1, g.ey + 1]], slit, Z.faceAcc + 1);
  else {
    fo.px([[8, g.ey + 1], [9, g.ey + 1], [14, g.ey + 1], [15, g.ey + 1]], slit, Z.faceAcc + 1);
    const dots: Pt[] = [[8, g.ey - 1], [9, g.ey - 2], [10, g.ey - 2], [11, g.ey - 3], [12, g.ey - 3], [13, g.ey - 2], [14, g.ey - 2], [15, g.ey - 1]];
    fo.px(dots.filter((_, i) => i % 1 === 0), pal('stone.3'), Z.faceAcc + 1);
  }
  void L;
}

function drawBeard(fo: FrameOps, g: HeadGeo, f: Set<Face>, hm: Mat, skin: Mat): void {
  const k = g.k;
  if (k.view === 'back') return;
  const side = k.view === 'side';
  const my = g.my;
  const front = side ? cols(full(), 0, Math.floor(g.hx)) : full();
  const jaw = (fromRow: number): Mask => rows(g.head, fromRow, 40).intersect(front);
  const below = (n: number, w: number, taper = true): Mask => {
    const m = empty();
    const cx = side ? Math.floor(g.hx - g.rx) + 2 + w / 2 : g.hx;
    for (let i = 1; i <= n; i++) { const hw = taper ? Math.max(1, w / 2 - Math.floor(i * w / (2 * n + 2))) : w / 2; m.addRect(Math.round(cx - hw), g.chin + i, Math.round(hw * 2), 1); }
    return m;
  };
  let beard: Mask | null = null;
  if (f.has('beard_big')) beard = jaw(g.ey + 2).union(below(3, side ? 6 : 9));
  else if (f.has('beard_long')) beard = jaw(my - 1).union(below(Math.max(3, k.torsoBot - g.chin - 1), side ? 4 : 6, false));
  else if (f.has('beard')) beard = jaw(my - 1).union(below(2, side ? 4 : 6));
  else if (f.has('beard_short')) beard = jaw(my).union(below(1, side ? 3 : 4));
  else if (f.has('beard_braid')) beard = jaw(my).union(below(1, side ? 3 : 5));
  if (beard) {
    fo.add(beard, hm, Z.beard, { frac: 0.3, rim: false });
    if (!side) fo.px([[11, my], [12, my]], skin.d, Z.beard + 0.5);
    else { const b = g.head.intersect(rows(full(), my, my)).bounds(); if (b) fo.px([[b.x, my]], skin.d, Z.beard + 0.5); }
  }
  if (f.has('beard_braid')) {
    const x = side ? Math.floor(g.hx - g.rx) + 3 : 11;
    const m = rect(x, g.chin + 1, 2, 5);
    fo.add(m, hm, Z.beard + 1, { frac: 0.5, rim: false });
    fo.px([[x, g.chin + 2], [x + 1, g.chin + 4]], hm.d, Z.beard + 1.2);
    fo.px([[x, g.chin + 5], [x + 1, g.chin + 5]], pal('copper.2'), Z.beard + 1.3);
  }
  if (f.has('moustache') || f.has('moustache_curled')) {
    if (side) {
      const b = g.head.intersect(rows(full(), my - 1, my - 1)).bounds();
      if (b) fo.px([[b.x, my - 1], [b.x + 1, my - 1], [b.x - 1, my - 1], ...(f.has('moustache_curled') ? [[b.x - 2, my - 2]] as Pt[] : [])], hm.m, Z.beard + 1);
    } else {
      fo.px([[10, my - 1], [11, my - 1], [12, my - 1], [13, my - 1]], hm.m, Z.beard + 1);
      if (f.has('moustache_curled')) { fo.px([[9, my - 1], [14, my - 1], [8, my - 2], [15, my - 2]], hm.m, Z.beard + 1); fo.px([[10, my - 1], [13, my - 1]], hm.l, Z.beard + 1.1); }
    }
  }
}

/** Does this style hang long hair behind the shoulders (for back-item placement)? */
export const hairIsLong = (s: HairStyle): boolean => (HAIR[s].hang ?? 0) >= 6;
export const HAIR_PARAMS = HAIR;
