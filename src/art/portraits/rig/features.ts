/**
 * Facial features. Eyes are column models built from small hand-drawn templates, then transformed by the expression
 * (lid droop, lower-lid lift, wide, closed, gaze), so every emotion reuses the same eye. Brows are short strokes with
 * raise/tilt. Noses are hand-placed stamps. Mouths are drawn per kind at the face's mouth width.
 *
 * Templates describe the NEAR (left) eye with its outer corner on the left; the far eye is mirrored and one column
 * narrower (3/4 foreshortening).
 */
import { pal, rgbOf, shade, type PixelCanvas } from '@/art/kit';

const rgbSum = (i: number): number => { const [r, g, b] = rgbOf(i); return r + g + b; };
import { at, HAIR, skinInks } from './colors';
import type { Geo } from './geom';
import type { BrowShape, EyeShape, Expr, MouthKind, NoseShape, PortraitLook } from './types';

type Sk = [number, number, number, number];

// ---------------------------------------------------------------------------------------------- eyes

/** L lash line, W opening, c crease/socket shade, u lower lid, k lower lash. Opening rows start at the eye line. */
interface EyeTpl { rows: string[]; top: number }
const EYES: Record<EyeShape, EyeTpl> = {
  almond: { top: 1, rows: ['.LLLL', 'LWWWW', '.WWWu', '..uu.'] },
  round: { top: 1, rows: ['.LLL.', 'LWWWL', '.WWWW', '.uWW.', '..u..'] },
  big: { top: 1, rows: ['.LLLL', 'LWWWWL', '.WWWWW', '.WWWW.', '..uuu.'] },
  narrow: { top: 2, rows: ['.ccc.', '.LLLL', 'LWWWW', '..uuu'] },
  droopy: { top: 1, rows: ['..LLL', '.LWWW', 'LWWWu', '.uu..'] },
  upturned: { top: 2, rows: ['L....', '.LLLL', '.WWWW', '..WWu', '...u.'] },
  deepset: { top: 2, rows: ['.cccc', '.LLLL', '.WWWW', '..WWu', '..u..'] },
  bead: { top: 1, rows: ['.LLL', '.WWW', '..u.'] },
  heavy: { top: 2, rows: ['.ccc.', 'LLLLL', '.WWWW', '..uu.'] },
  monolid: { top: 1, rows: ['.LLLL', 'LWWWW', '.WWWW', '...u.'] },
};

interface EyeCol { lash: number[]; open: number[]; crease: number[]; lower: number[] }

function parseEye(t: EyeTpl, mirror: boolean, drop: boolean): EyeCol[] {
  const w = Math.max(...t.rows.map((r) => r.length));
  let cols: EyeCol[] = [];
  for (let i = 0; i < w; i++) {
    const col: EyeCol = { lash: [], open: [], crease: [], lower: [] };
    t.rows.forEach((r, j) => {
      const ch = r[i] ?? '.';
      const y = j - t.top;
      if (ch === 'L') col.lash.push(y);
      else if (ch === 'W') col.open.push(y);
      else if (ch === 'c') col.crease.push(y);
      else if (ch === 'u' || ch === 'k') col.lower.push(y);
    });
    cols.push(col);
  }
  if (drop && cols.length > 3) cols.splice(1, 1); // foreshortened far eye
  if (mirror) cols = cols.reverse();
  return cols;
}

export interface EyeOpts { x0: number; y0: number; far: boolean }

function drawEye(c: PixelCanvas, look: PortraitLook, sk: Sk, x: Expr, o: EyeOpts, irisCol: number): void {
  const tpl = EYES[look.eyes.shape];
  const cols = parseEye(tpl, o.far, o.far);
  const w = cols.length;
  const lash = pal(look.eyes.lash ?? 'ink.1');
  const softLash = sk[0];
  const sclera = pal('paper.4');
  const irisR = look.eyes.iris;
  const irisDark = at(irisR, 0), irisMid = at(irisR, 1), irisLight = at(irisR, 2);
  const left = o.far ? o.x0 : o.x0 - w + 1; // x0 is the inner corner
  const px = (i: number, y: number, v: number): void => { c.set(left + i, o.y0 + y, v); };
  // closed eyes
  if (x.closed) {
    const allOpen = cols.flatMap((cc) => cc.open);
    const bottom = Math.max(...allOpen);
    const inner = o.far ? 0 : w - 1;
    for (let i = 0; i < w; i++) {
      const cc = cols[i];
      for (const y of cc.crease) px(i, y, sk[1]);
      if (x.closed === 'smile') {
        // ^ arc: ends low, middle high
        const edge = i === 0 || i === w - 1;
        const y = edge ? 1 : 0;
        if (i === inner && w > 3) px(i, y, softLash);
        else px(i, y, lash);
        if (!edge) px(i, 1, sk[2]);
      } else {
        // calm: lid line along the bottom of the opening, lashes on the outer end
        const y = Math.min(bottom, 1);
        px(i, y, i === inner ? softLash : lash);
        if (i === (o.far ? w - 1 : 0)) px(i, y + 1, lash);
        for (let yy = -1; yy < y; yy++) if (cc.open.includes(yy) || cc.lash.includes(yy)) px(i, yy, sk[2]);
      }
    }
    return;
  }
  const lid = Math.round(x.lid), squint = x.squint > 0.5 ? 1 : 0;
  // per column openings after the expression
  const openTops: number[] = [], openBots: number[] = [];
  for (let i = 0; i < w; i++) {
    const cc = cols[i];
    if (!cc.open.length) { openTops.push(99); openBots.push(-99); continue; }
    let top = Math.min(...cc.open), bot = Math.max(...cc.open);
    if (x.wide && cc.lash.length) top -= 1;
    top += lid;
    if (squint && i > 0 && i < w - 1) bot -= 1;
    openTops.push(top);
    openBots.push(bot);
  }
  // iris: 2 px wide (3 for the big eye), centred in the widest row, shifted by gaze
  const irisW = look.eyes.shape === 'big' ? 3 : 2;
  const openIdx = cols.map((cc, i) => (cc.open.length ? i : -1)).filter((i) => i >= 0);
  const mid = (openIdx[0] + openIdx[openIdx.length - 1]) / 2;
  let ix = Math.round(mid - irisW / 2 + 0.5 + irisCol + x.gazeX);
  ix = Math.max(openIdx[0], Math.min(openIdx[openIdx.length - 1] - irisW + 1, ix));
  const minTop = Math.min(...cols.map((cc) => (cc.open.length ? Math.min(...cc.open) : 99)));
  const baseTop = minTop;
  for (let i = 0; i < w; i++) {
    const cc = cols[i];
    for (const y of cc.crease) px(i, y, sk[1]);
    for (const y of cc.lower) {
      const yy = y - (squint && i > 0 && i < w - 1 ? 1 : 0);
      px(i, yy, x.cheek > 0 || squint ? sk[1] : sk[1]);
    }
    if (!cc.open.length) {
      // lash-only columns (outer flick)
      for (const y of cc.lash) px(i, y + lid, lash);
      continue;
    }
    const top = openTops[i], bot = openBots[i];
    // skin where the lid came down / lash moved
    for (const y of cc.lash) px(i, y, lid > 0 ? sk[1] : sk[2]);
    for (let y = Math.min(...cc.open); y < top; y++) px(i, y, sk[2]);
    if (top > bot) {
      px(i, top - 1, lash); // fully covered: lid line
      continue;
    }
    px(i, top - 1, (i === (o.far ? 0 : w - 1) && w > 3) ? softLash : lash);
    for (let y = top; y <= bot; y++) {
      const inIris = i >= ix && i < ix + irisW;
      let v = sclera;
      if (inIris) {
        const r = y - baseTop - Math.round(x.gazeY);
        const ci = i - ix;
        if (r < 0) v = sclera;
        else if (r === 0) v = ci === 0 && !x.shrink ? irisDark : irisDark;
        else if (r === 1) v = irisW === 3 ? (ci === 2 ? irisDark : irisMid) : ci === 0 ? irisMid : irisDark;
        else v = ci === 1 ? irisLight : irisMid;
        if (x.shrink && r >= 0) v = ci === 0 ? irisMid : sclera;
      }
      px(i, y, v);
    }
    if (squint) px(i, bot + 1, sk[1]);
  }
  // catchlight: upper-left visible iris pixel (only when the eye shows 2+ rows)
  const visible: Array<[number, number]> = [];
  for (let i = ix; i < ix + irisW; i++) for (let y = openTops[i]; y <= openBots[i]; y++) visible.push([i, y]);
  const rows = new Set(visible.map((v) => v[1]));
  if (visible.length && (rows.size >= 2 || look.eyes.shape === 'big')) {
    visible.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const [hx, hy] = visible[0];
    px(hx, hy, pal('white'));
  }
}

export function paintEyes(c: PixelCanvas, g: Geo, look: PortraitLook, x: Expr): void {
  const sk = skinInks(look.skin) as Sk;
  drawEye(c, look, sk, x, { x0: g.nearEyeX, y0: g.EY, far: false }, 0);
  drawEye(c, look, sk, x, { x0: g.farEyeX, y0: g.EY, far: true }, 0);
}

// ---------------------------------------------------------------------------------------------- brows

/** Near brow, outer end first: [dx, dy] pixels; '2' marks a second (thick) row under that pixel. */
const BROWS: Record<BrowShape, Array<[number, number, (0 | 1 | 2)?]>> = {
  thin: [[0, 1], [1, 0], [2, 0], [3, 0], [4, 0]],
  thick: [[0, 1, 1], [1, 0, 1], [2, 0, 1], [3, 0, 1], [4, 0]],
  arched: [[0, 2], [1, 1], [2, 0], [3, 0], [4, 1]],
  heavy: [[-1, 1, 1], [0, 0, 1], [1, 0, 1], [2, 0, 1], [3, 0, 1], [4, 1, 1]],
  sparse: [[0, 1], [2, 0], [3, 0], [4, 0]],
  straight: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
  bushy: [[-1, 1], [0, 0, 1], [1, -1, 1], [2, 0, 1], [3, 0, 1], [4, 0, 1]],
  huge: [[-3, 2], [-2, 0, 1], [-1, -1, 2], [0, -1, 2], [1, -2, 2], [2, -1, 2], [3, -1, 1], [4, 0, 1], [5, 1]],
};

export function paintBrows(c: PixelCanvas, g: Geo, look: PortraitLook, x: Expr): void {
  const col = look.brows.color ? pal(look.brows.color) : HAIR[look.hair.color][1];
  // light brows (grey, white, straw) get a darker under-row so they read on skin
  const light = rgbSum(col) > 300;
  const soft = light ? shade(col, -1) : look.brows.color ? col : HAIR[look.hair.color][2];
  const pts = BROWS[look.brows.shape];
  const by = g.EY - 3 - Math.round(x.browUp);
  // near: outer end at nearEyeX-4, inner end at nearEyeX
  const draw = (far: boolean): void => {
    const n = pts.length;
    pts.forEach(([dx, dy, thick], k) => {
      if (far && k === 0 && n > 4) return; // far brow is shorter
      const innerness = (dx + 1) / 5; // 0 outer .. 1 inner
      const tilt = -Math.round(x.browTilt * Math.max(0, innerness - 0.35) * 1.6);
      const xx = far ? g.farEyeX + (4 - dx) - 1 : g.nearEyeX - 4 + dx;
      const yy = by + dy + tilt - Math.round(far ? x.browFar ?? 0 : x.browNear ?? 0);
      c.set(xx, yy, col);
      if (thick) c.set(xx, yy + 1, light ? soft : k === 0 || k === n - 1 ? soft : col);
      if (thick === 2) c.set(xx, yy + 2, soft);
    });
  };
  draw(false);
  draw(true);
}

// ---------------------------------------------------------------------------------------------- nose

/** Stamps anchored at the nose tip (row noseY, column FX). h light, s shadow, d deep shade, n nostril. */
const NOSES: Record<NoseShape, { rows: string[]; ax: number; ay: number }> = {
  button: { ax: 1, ay: 2, rows: ['.s.', '..s', 'hss'] },
  small: { ax: 1, ay: 1, rows: ['..s', 'hs.'] },
  straight: { ax: 1, ay: 3, rows: ['.s.', '.s.', '..s', 'hsd'] },
  long: { ax: 1, ay: 4, rows: ['.s.', '.s.', '.s.', '..s', 'hsd'] },
  hooked: { ax: 1, ay: 4, rows: ['.s.', '..s', '..s', '..sd', '.hsd'] },
  broad: { ax: 2, ay: 2, rows: ['..s.', '...s', 'shssd'] },
  knuckle: { ax: 2, ay: 3, rows: ['..s.', '.hss', '.hhsd', 'sssd'] },
  crooked: { ax: 1, ay: 4, rows: ['.s.', '..s', '.s.', '..s.', 'hssd'] },
  pointed: { ax: 1, ay: 3, rows: ['.s.', '..s', '..s.', 'hssd'] },
  snub: { ax: 1, ay: 2, rows: ['..s', '.h.s', 'nss'] },
};

export function paintNose(c: PixelCanvas, g: Geo, look: PortraitLook): void {
  const sk = skinInks(look.skin);
  const t = NOSES[look.nose];
  const map: Record<string, number> = { h: sk[3], s: sk[1], d: sk[0], n: sk[0] };
  t.rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const v = map[r[i]];
      if (v !== undefined) c.set(g.FX + 1 + i - t.ax, g.noseY + j - t.ay, v);
    }
  });
}

// ---------------------------------------------------------------------------------------------- mouth

export function paintMouth(c: PixelCanvas, g: Geo, look: PortraitLook, kind: MouthKind, dx = 0): void {
  const sk = skinInks(look.skin);
  const w = look.mouth?.w ?? 5;
  const line = sk[0];
  const lip = look.mouth?.lip ? pal(look.mouth.lip) : sk[1];
  const inside = pal('plum.0');
  const teeth = pal('paper.4');
  const tongue = pal('blossom.2');
  const cx = g.FX + dx; // mouth centre column (a touch right of the nose bridge)
  const x0 = cx - Math.ceil(w / 2) + 1 - 1, x1 = x0 + w - 1;
  const y = g.mouthY;
  const set = (xx: number, yy: number, v: number): void => { c.set(xx, yy, v); };
  const gap = look.mouth?.gap, missing = look.mouth?.missing;
  switch (kind) {
    case 'flat':
      for (let x = x0 + 1; x < x1; x++) set(x, y, line);
      set(x0, y, sk[1]); set(x1, y, sk[1]);
      set(cx - 1, y + 1, lip === sk[1] ? sk[1] : lip); set(cx, y + 1, lip === sk[1] ? sk[1] : lip);
      set(cx - 1, y + 2, sk[3]);
      break;
    case 'pressed':
      for (let x = x0; x <= x1; x++) set(x, y, line);
      set(x0, y + 1, sk[1]); set(x1, y + 1, sk[1]);
      set(cx - 1, y + 2, sk[1]);
      break;
    case 'soft': // gentle closed smile
      for (let x = x0 + 1; x < x1; x++) set(x, y, line);
      set(x0, y - 1, sk[1]); set(x1, y - 1, line);
      set(cx - 1, y + 1, sk[1]); set(cx, y + 1, sk[1]);
      break;
    case 'smile':
      for (let x = x0 + 1; x < x1; x++) set(x, y, line);
      set(x0, y - 1, line); set(x1, y - 1, line); set(x0 - 1, y - 2, sk[1]); set(x1 + 1, y - 2, sk[1]);
      set(cx - 1, y + 1, sk[1]); set(cx, y + 1, sk[1]);
      break;
    case 'half': // one corner (far side) lifts
      for (let x = x0; x < x1; x++) set(x, y, line);
      set(x1, y - 1, line); set(x1 + 1, y - 2, sk[1]);
      set(cx - 1, y + 1, sk[1]);
      break;
    case 'smirk': // near corner lifts, far end flat
      for (let x = x0 + 1; x <= x1; x++) set(x, y, line);
      set(x0, y - 1, line);
      set(cx, y + 1, sk[1]);
      break;
    case 'grin': {
      // open smile with a row of teeth
      for (let x = x0; x <= x1; x++) set(x, y - 1, x === x0 || x === x1 ? line : line);
      for (let x = x0 + 1; x < x1; x++) set(x, y, teeth);
      set(x0, y - 2, sk[1]); set(x1, y - 2, line);
      set(x0, y, line); set(x1, y, line);
      for (let x = x0 + 1; x < x1; x++) set(x, y + 1, line);
      set(cx - 1, y + 2, sk[1]);
      if (gap) set(cx, y, line);
      if (missing === 'front') set(cx - 1, y, inside);
      if (missing === 'side') set(x1 - 1, y, inside);
      break;
    }
    case 'laugh': {
      for (let x = x0; x <= x1; x++) set(x, y - 1, line);
      set(x0 - 1, y - 2, line); set(x1 + 1, y - 2, line);
      for (let x = x0; x <= x1; x++) set(x, y, x === x0 || x === x1 ? line : teeth);
      for (let x = x0 + 1; x < x1; x++) set(x, y + 1, x === x0 + 1 || x === x1 - 1 ? inside : tongue);
      for (let x = x0 + 1; x < x1; x++) set(x, y + 2, line);
      set(x0, y + 1, line); set(x1, y + 1, line);
      if (gap) set(cx, y, inside);
      if (missing === 'front') set(cx - 1, y, inside);
      if (missing === 'side') set(x1 - 1, y, inside);
      break;
    }
    case 'shout': {
      for (let x = x0 + 1; x < x1; x++) set(x, y - 1, line);
      for (let x = x0; x <= x1; x++) set(x, y, x === x0 || x === x1 ? line : x === x0 + 1 || x === x1 - 1 ? inside : teeth);
      for (let x = x0; x <= x1; x++) set(x, y + 1, x === x0 || x === x1 ? line : inside);
      for (let x = x0 + 1; x < x1; x++) set(x, y + 2, line);
      break;
    }
    case 'frown':
      for (let x = x0 + 1; x < x1; x++) set(x, y, line);
      set(x0, y + 1, line); set(x1, y + 1, line);
      set(cx - 1, y + 2, sk[1]);
      break;
    case 'wobble':
      set(x0 + 1, y + 1, line); set(x0 + 2, y, line); set(cx, y, line); set(x1 - 1, y + 1, line); set(x1, y + 1, sk[1]);
      if (w >= 6) set(cx + 1, y, line);
      set(cx - 1, y + 2, sk[1]);
      break;
    case 'pout':
      for (let x = x0 + 1; x < x1; x++) set(x, y, line);
      set(cx - 1, y + 1, lip === sk[1] ? sk[3] : lip); set(cx, y + 1, lip === sk[1] ? sk[3] : lip);
      set(cx - 1, y + 2, sk[1]); set(cx, y + 2, sk[1]);
      break;
    case 'o':
      set(cx - 1, y - 1, line); set(cx, y - 1, line);
      set(cx - 2, y, line); set(cx - 1, y, inside); set(cx, y, inside); set(cx + 1, y, line);
      set(cx - 1, y + 1, line); set(cx, y + 1, line);
      break;
    case 'gasp':
      for (let x = cx - 1; x <= cx + 1; x++) set(x, y - 1, line);
      set(cx - 2, y, line); set(cx + 2, y, line);
      for (let x = cx - 1; x <= cx + 1; x++) set(x, y, inside);
      set(cx - 2, y + 1, line); set(cx + 2, y + 1, line);
      for (let x = cx - 1; x <= cx + 1; x++) set(x, y + 1, x === cx ? tongue : inside);
      for (let x = cx - 1; x <= cx + 1; x++) set(x, y + 2, line);
      break;
    case 'teeth': // gritted, corners down
      for (let x = x0 + 1; x < x1; x++) set(x, y - 1, line);
      for (let x = x0; x <= x1; x++) set(x, y, x === x0 || x === x1 ? line : teeth);
      for (let x = x0 + 1; x < x1; x++) set(x, y + 1, line);
      set(x0 - 1, y + 1, sk[1]); set(x1 + 1, y + 1, sk[1]);
      break;
  }
}

// ---------------------------------------------------------------------------------------------- cheeks, lines, marks

export function paintCheeks(c: PixelCanvas, g: Geo, look: PortraitLook, x: Expr): void {
  const sk = skinInks(look.skin);
  const cy = g.EY + 4;
  if (x.cheek > 0) {
    // lifted cheek apples: light cluster just under the lower lid
    c.set(g.nearEyeX - 3, cy - 1, sk[3]); c.set(g.nearEyeX - 2, cy - 1, sk[3]);
  }
  const rosy = (look.marks ?? []).some((m) => m.kind === 'rosy');
  const b = x.blush + (rosy ? 0.5 : 0);
  if (b > 0) {
    const tint = pal(b >= 1.5 ? 'blossom.2' : b >= 1 ? 'blossom.2' : 'blossom.3');
    const tint2 = pal(b >= 1.5 ? 'vermilion.4' : 'blossom.3');
    const nx = g.nearEyeX - 4;
    c.set(nx, cy + 1, tint); c.set(nx + 1, cy + 1, tint); c.set(nx + 2, cy + 1, tint2);
    if (b >= 1) { c.set(nx + 1, cy + 2, tint2); c.set(nx, cy + 2, tint2); }
    const fx = g.farEyeX + 1;
    c.set(fx, cy + 1, tint); c.set(fx + 1, cy + 1, tint2);
    if (b >= 1.5) { c.set(nx + 3, cy + 1, tint2); c.set(fx + 2, cy + 1, tint2); }
  }
}

export function paintAge(c: PixelCanvas, g: Geo, look: PortraitLook, x: Expr): void {
  const sk = skinInks(look.skin);
  const a = look.age;
  if (a <= 0) return;
  const oy = g.EY;
  const nl = g.nearEyeX - 5; // near outer eye corner
  // crow's feet
  c.set(nl, oy + 2, sk[1]);
  if (a >= 2) c.set(nl - 1, oy + 1, sk[1]);
  if (a >= 3 || x.cheek > 0) c.set(nl, oy + 3, sk[1]);
  // under-eye bag
  if (a >= 2) { c.set(g.nearEyeX - 2, oy + 3, sk[1]); c.set(g.nearEyeX - 1, oy + 3, sk[1]); }
  // nasolabial fold from the nose wing towards the mouth corner (near side)
  const mw = look.mouth?.w ?? 5;
  const mx = g.FX - Math.ceil(mw / 2) - 1;
  c.set(mx, g.noseY + 1, sk[1]);
  if (a >= 2) c.set(mx - 1, g.noseY + 2, sk[1]);
  if (a >= 3) { c.set(mx - 1, g.noseY + 3, sk[1]); c.set(mx + 1 + mw, g.noseY + 2, sk[1]); }
  // forehead lines (mostly hidden by fringes)
  if (a >= 3) for (let i = -2; i <= 2; i++) c.set(g.HX + 1 + i, oy - 7, sk[1]);
}
