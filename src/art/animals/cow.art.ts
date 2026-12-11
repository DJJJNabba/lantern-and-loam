/**
 * `animal.shaggy_cow` — Terrace Shag: a short, deep-bodied cow in a long russet coat, a fringe that hides the eyes,
 * wide pale horns turning up at the tips, a pink-grey muzzle. 32x32. Calf `animal.shaggy_cow.baby` (no horns, a
 * smaller fringe). Standard layout (_lib.ts). Coats: base Russet (autumn), v2 Oat (straw), v3 Peat (earth).
 */
import { contactLine } from '@/art/kit';
import { Rig, creature, type Pose } from './_lib';
import { coatFill, drawQuad, type Geo, type QuadSpec } from './_quad';

const COAT = 'autumn';

/** Hanging hair: ragged strands below a mask's lower edge. */
function skirt(r: Rig, g: Geo, x0: number, x1: number, len = 2): void {
  for (let x = Math.round(x0); x <= Math.round(x1); x++) {
    let yb = -1;
    for (let y = r.h - 1; y >= 0; y--) if (g.body.has(r.PX(x), y)) { yb = y; break; }
    if (yb < 0) continue;
    const h = Math.sin(x * 12.7 + 3.1) * 999;
    const l = (h - Math.floor(h)) < 0.5 ? len : len - 1;
    for (let j = 1; j <= l; j++) r.dot(x, yb + j, j === l ? `${COAT}.1` : `${COAT}.2`);
  }
}

function cowHead(r: Rig, g: Geo, calf: boolean): void {
  const { hx, hy, view, sleep, tick } = g;
  const k = calf ? 0.92 : 1.1;
  const flick = g.p.act === 'idle' && tick ? -1 : 0;
  if (view === 'side') {
    // ear behind, sticking out sideways
    r.blob(r.ell(hx - 2.6 * k, hy - 0.8 + flick, 1.8 * k, 1), COAT, { from: 1, to: 3 });
    const skull = r.ell(hx, hy, 3 * k, 2.8 * k).union(r.ell(hx + 2.4 * k, hy + 1.4 * k, 2.2 * k, 2 * k));
    coatFill(r, { coat: COAT, coatFrom: calf ? 2 : 1, coatTo: 4, shaggy: !calf, shagSeed: 3 } as QuadSpec, skull, 0.12);
    contactLine(r.c, skull, g.body, -2);
    // muzzle
    r.blob(r.ell(hx + 3.4 * k, hy + 1.8 * k, 1.5 * k, 1.4 * k), 'skin1', { from: 0, to: 2 });
    r.dot(Math.round(hx + 4.2 * k), Math.round(hy + 1.4 * k), 'skin1.0');
    // horn: from the crown, out and up, pale with a dark tip
    if (!calf) {
      const hx0 = Math.round(hx + 0.4), hy0 = Math.round(hy - 2.6);
      r.dots([[hx0 - 2, hy0], [hx0 - 3, hy0 - 1], [hx0 - 3, hy0 - 2]], 'paper.2'); // far horn, behind
      r.dots([[hx0 - 1, hy0], [hx0, hy0], [hx0 + 1, hy0 - 1], [hx0 + 2, hy0 - 1], [hx0 + 3, hy0 - 2], [hx0 + 4, hy0 - 3]], 'paper.4');
      r.dots([[hx0, hy0 + 1], [hx0 + 1, hy0], [hx0 + 2, hy0], [hx0 + 3, hy0 - 1], [hx0 + 4, hy0 - 2]], 'paper.2');
      r.dots([[hx0 + 4, hy0 - 4], [hx0 + 5, hy0 - 4]], 'wood.1');
    }
    // fringe over the eye: lighter strands falling from the crown
    const fx = Math.round(hx - 0.6), fy = Math.round(hy - 2.2 * k);
    for (let i = 0; i < (calf ? 3 : 4); i++) r.vl(fx + i, fy + (i % 2), fy + (calf ? 2 : 3) + (i === 1 ? 1 : 0), i % 2 ? `${COAT}.5` : `${COAT}.4`);
    if (!sleep) r.dot(fx + (calf ? 2 : 3), fy + (calf ? 3 : 4), 'ink.0'); // one eye peeks out under the fringe
    return;
  }
  const front = view === 'front';
  // ears sideways
  r.blob(r.ell(hx - 4.4 * k, hy - 0.6 + flick, 1.8 * k, 1.1), COAT, { from: 1, to: 3 });
  r.blob(r.ell(hx + 4.4 * k, hy - 0.6, 1.8 * k, 1.1), COAT, { from: 1, to: 3 });
  if (!calf) {
    // broad horns: out, then up at the tips
    const y0 = Math.round(hy - 2.4);
    for (const sgn of [-1, 1]) {
      const px = (d: number): number => Math.round(hx + sgn * d - (sgn > 0 ? 1 : 0));
      r.dots([[px(2), y0], [px(3), y0], [px(4), y0], [px(5), y0 - 1], [px(6), y0 - 1], [px(7), y0 - 2]], 'paper.4');
      r.dots([[px(3), y0 + 1], [px(4), y0 + 1], [px(5), y0], [px(6), y0], [px(7), y0 - 1]], 'paper.2');
      r.dots([[px(7), y0 - 3], [px(8), y0 - 3]], 'wood.1');
    }
  }
  const face = r.ell(hx, hy, 3.2 * k, 3 * k).union(r.ell(hx, hy + 2 * k, 2.6 * k, 2.4 * k));
  coatFill(r, { coat: COAT, coatFrom: calf ? 2 : 1, coatTo: 4, shaggy: !calf, shagSeed: 9 } as QuadSpec, face, 0.12);
  if (front) contactLine(r.c, face, g.body, -2);
  if (!front) return;
  r.blob(r.ell(hx, hy + 3.4 * k, 2.4 * k, 1.5 * k), 'skin1', { from: 0, to: 2 });
  r.dots([[Math.round(hx - 1.4), Math.round(hy + 3.4 * k)], [Math.round(hx + 0.4), Math.round(hy + 3.4 * k)]], 'skin1.0');
  // the fringe: a curtain of strands across the eyes, parted a little in the middle
  const fy = Math.round(hy - 2.4 * k);
  for (let x = Math.round(hx - 3 * k); x <= Math.round(hx + 3 * k) - 1; x++) {
    const mid = Math.abs(x + 0.5 - hx);
    const len = mid < 1 ? 2 : 3 + ((x * 7) % 2);
    r.vl(x, fy, fy + len, x % 2 ? `${COAT}.5` : `${COAT}.4`);
    r.dot(x, fy + len, `${COAT}.2`);
  }
  if (!sleep && g.p.act !== 'happy') r.dot(Math.round(hx + 1), fy + 2, 'ink.0'); // one eye glints through the part
  if (g.p.act === 'happy') r.dots([[Math.round(hx - 2), fy + 3], [Math.round(hx + 1), fy + 3]], `${COAT}.1`);
}

function cowTail(r: Rig, g: Geo): void {
  const sw = g.p.act === 'idle' ? (g.tick ? 1 : 0) : g.p.act === 'walk' ? (g.p.f % 2) : 0;
  if (g.view === 'side') {
    const x = Math.round(g.bx - g.brx) + 1, y = Math.round(g.by - g.bry * 0.4);
    r.vl(x - 1, y, y + 4, `${COAT}.1`);
    r.dots([[x - 1 - sw, y + 5], [x - 1 - sw, y + 6], [x - sw, y + 6]], `${COAT}.3`);
  } else if (g.view === 'back') {
    const x = Math.round(g.bx) - 1 + (sw ? 1 : 0), y = Math.round(g.by + g.bry * 0.1);
    r.vl(x, y, y + 4, `${COAT}.1`);
    r.dots([[x, y + 5], [x - 1, y + 5], [x, y + 6]], `${COAT}.4`);
  }
}

const spec = (calf: boolean): QuadSpec => ({
  // the calf is leggy and sleek (short soft coat, long legs, head held high) so it never reads as a bear cub
  coat: COAT, coatFrom: calf ? 2 : 1, coatTo: 4, shaggy: !calf, shagSeed: 4,
  len: calf ? 6 : 9.4, depth: calf ? 3.5 : 5.6, width: calf ? 4.2 : 7.4, bodyX: calf ? 13 : 12,
  legLen: calf ? 8 : 5, legW: 2 + (calf ? 0 : 1), legInk: [`${COAT}.3`, `${COAT}.2`], hoof: 'ink.1',
  headDX: calf ? 7.6 : 12, headDY: calf ? -4.2 : -1.2, neckR: calf ? 1.8 : 3.2, frontHeadDY: calf ? -3.4 : -2.2, hop: 2,
  head: (r, g) => cowHead(r, g, calf), tail: cowTail,
  deco: (r, g) => {
    if (g.sleep) return;
    if (g.view === 'side') skirt(r, g, g.bx - g.brx + 2, g.bx + g.brx - 2, calf ? 1 : 2);
    else skirt(r, g, g.bx - g.brx + 1, g.bx + g.brx - 2, calf ? 1 : 2);
  },
});

const draw = (calf: boolean) => (r: Rig, p: Pose): void => { drawQuad(r, p, spec(calf)); };

export default [
  ...creature({ id: 'animal.shaggy_cow', w: 32, h: 32, timing: { walk: 6 }, draw: draw(false), coats: { v2: { autumn: 'straw' }, v3: { autumn: 'earth' } } }),
  ...creature({ id: 'animal.shaggy_cow.baby', w: 32, h: 32, timing: { walk: 7 }, draw: draw(true) }),
];
