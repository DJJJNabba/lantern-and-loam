/**
 * Poultry: `animal.hen` (Terrace Russet), `animal.duck` (Paddy Duck) + babies. 16x16, standard layout (_lib.ts).
 * Coats: hen.v2 Mist Cream, hen.v3 Inkfeather · duck.v2 Moss-head drake, duck.v3 Dun.
 */
import { shift } from '@/art/kit';
import { Rig, bob, creature, hop, type Pose } from './_lib';

// ---------------------------------------------------------------------------------------------- hen

/** Body ramp `autumn` (russet), tail `earth`, comb `vermilion`, beak/legs `straw`. */
function hen(r: Rig, p: Pose, baby = false): void {
  const s = baby ? 0.62 : 1;
  const sleeping = p.act === 'sleep';
  const hy = hop(p, 3);
  r.oy = bob(p) + hy + (p.act === 'happy' && p.f === 0 ? 1 : 0);
  const B = baby ? 'straw' : 'autumn', BF = baby ? 2 : 1;
  // feet are drawn in absolute rows (they do not bob); during a hop they leave the ground with the body
  const feetOy = hy;
  if (p.dir === 'right' || p.dir === 'left') {
    const eat = p.act === 'eat';
    const peck = eat ? [4, 5, 4, 5][p.f] : 0;
    r.ox = -1;
    // legs (absolute; follow the hop)
    const saveOy = r.oy; r.oy = feetOy;
    const ph = p.act === 'walk' ? p.f : -1;
    const lx = baby ? [[7, 0], [8, 0]] : ph === 0 ? [[6, 0], [9, 0]] : ph === 2 ? [[9, 0], [6, 0]] : ph >= 0 ? [[7, 1], [8, 0]] : [[7, 0], [9, 0]];
    if (!sleeping) for (const [x, lift] of lx) { r.vl(x, 13 + (baby ? 1 : 0), 15 - lift, 'straw.2'); r.dot(x + 1, 15 - lift, 'straw.3'); }
    r.oy = saveOy + (sleeping ? 2 : 0);
    // tail (raised when pecking)
    const tl = eat ? -1 : 0;
    if (!baby) r.blob(r.poly([[2.2, 5.5 + tl], [4.2, 5 + tl], [6.6, 9], [5.4, 12], [2.4, 10.4]]), 'earth', { from: 1, to: 4 });
    else r.blob(r.ell(4.5, 11, 1.6, 1.4), B, { from: BF, to: 4 });
    // body
    let body = baby ? r.ell(7.5, 12, 3.4, 2.7) : r.ell(7.6, 10.9, 4.6, 3.3);
    if (sleeping) body = body.union(baby ? r.ell(7.5, 12.4, 3.6, 2.5) : r.ell(7.6, 11.2, 4.8 + p.f * 0.3, 3.2 + p.f * 0.2));
    r.blob(body, B, { from: BF, to: 4 });
    // wing: darker crescent with a lit top line
    if (!baby) {
      const wing = r.ell(7.4, 11.4, 2.9, 1.9);
      shift(r.c, wing, -1);
      r.hl(5, 8, 10, 'autumn.4');
      r.dots([[4, 11], [4, 12]], 'autumn.1');
    }
    // neck + head
    const hx = eat ? 0 : p.act === 'walk' && p.f % 2 === 0 ? 1 : 0;
    const hyy = eat ? peck : 0;
    const hcx = (baby ? 10 : 11.4) + hx, hcy = (baby ? 9.4 : 7) + hyy;
    if (sleeping) {
      r.blob(baby ? r.ell(9.6, 10.6, 2.1, 1.9) : r.ell(10.4, 8.6, 2.2, 2.0), B, { from: BF, to: 4 });
      if (!baby) { r.dots([[10, 6], [11, 6]], 'vermilion.2'); }
      r.hl(baby ? 10 : 11, baby ? 10 : 11, baby ? 10 : 8, 'ink.1');
      r.dot(baby ? 11 : 12, baby ? 11 : 9, 'straw.3');
      return;
    }
    if (!baby) r.blob(r.ell(10 + hx * 0.6, 8.6 + hyy * 0.7, 1.8, 2.2), B, { from: BF, to: 4 });
    r.blob(r.ell(hcx, hcy, baby ? 2.1 : 2.1, baby ? 2.0 : 2.1), B, { from: BF, to: 4 });
    const ex = Math.round(hcx + 0.4), ey = Math.round(hcy - 1);
    r.dot(ex, ey, 'ink.0');
    // beak
    r.dot(ex + 2, ey + (eat ? 1 : 0), 'straw.3');
    if (!baby) {
      // comb (three bumps) + wattle
      r.dots([[ex - 2, ey - 2], [ex - 1, ey - 3], [ex - 1, ey - 2], [ex, ey - 2]], 'vermilion.3');
      r.dot(ex - 1, ey - 3, 'vermilion.4');
      r.dots([[ex + 1, ey + 2]], 'vermilion.2');
      // pale cheek
      r.dot(ex, ey + 1, 'autumn.5');
    } else {
      r.dot(ex + 2, ey, 'straw.3');
    }
    return;
  }
  // ---------------- front / back
  const up = p.dir === 'up';
  const ph = p.act === 'walk' ? p.f : -1;
  const saveOy = r.oy; r.oy = feetOy;
  const lifts = ph === 0 ? [1, 0] : ph === 2 ? [0, 1] : [0, 0];
  if (!sleeping) {
    const xs = baby ? [7, 8] : [6, 9];
    xs.forEach((x, i) => { r.vl(x, 13 + (baby ? 1 : 0), 15 - lifts[i], 'straw.2'); if (!up) r.dot(x + (i ? 1 : -1), 15 - lifts[i], 'straw.3'); });
  }
  r.oy = saveOy;
  const sq = p.act === 'happy' && p.f === 0 ? 0.4 : 0;
  const head = (): void => {
    const hcy = baby ? 9.4 : 6.9;
    r.blob(baby ? r.ell(8.5, hcy, 2.5, 2.2) : r.ell(8, hcy, 2.2, 2.1), B, { from: BF, to: 4 });
    if (!baby) {
      r.dots([[7, Math.round(hcy) - 3], [8, Math.round(hcy) - 3], [8, Math.round(hcy) - 4]], 'vermilion.3');
      r.dot(8, Math.round(hcy) - 4, 'vermilion.4');
    }
    if (!up) {
      const ey = Math.round(hcy) - 1;
      if (baby) { r.dots([[7, ey], [9, ey]], 'ink.0'); r.dot(8, ey + 1, 'clay.3'); }
      else {
        r.dots([[6, ey], [9, ey]], 'ink.0');
        r.dots([[7, ey + 1], [8, ey + 1]], 'straw.3');
        r.dot(8, ey + 2, 'vermilion.2');
      }
    }
  };
  if (up) head();
  // wings flare when happy
  if (p.act === 'happy' && (p.f === 1 || p.f === 2) && !baby) {
    r.blob(r.ell(3.2, 9.5, 1.6, 2.4), 'earth', { from: 1, to: 4 });
    r.blob(r.ell(12.8, 9.5, 1.6, 2.4), 'earth', { from: 1, to: 4 });
  }
  const body = baby ? r.ell(8, 12, 3.4, 2.8 - sq) : r.ell(8, 10.9 + sq, 4.4 + sq, 3.4 - sq);
  r.blob(body, B, { from: BF, to: 4 });
  if (!baby) {
    // wings on the sides (darker)
    shift(r.c, r.rect(3, 10, 2, 3).intersect(body), -1);
    shift(r.c, r.rect(11, 10, 2, 3).intersect(body), -1);
    if (!up) r.dots([[7, 10], [8, 10], [7, 11]], 'autumn.5'); // pale breast
  }
  if (up && !baby) r.blob(r.poly([[5.8, 11], [6.6, 6.2], [9.4, 6.2], [10.2, 11]]), 'earth', { from: 1, to: 4 });
  if (!up) head();
}

// ---------------------------------------------------------------------------------------------- duck

/** Paddy Duck: brown-and-white. Body `paper` (white), back/head `earth`, bill+feet `clay`/`straw`. */
function duck(r: Rig, p: Pose, baby = false): void {
  const sleeping = p.act === 'sleep';
  const hy = hop(p, 3);
  r.oy = bob(p) + hy + (p.act === 'happy' && p.f === 0 ? 1 : 0);
  const feetOy = hy;
  const ph = p.act === 'walk' ? p.f : -1;
  const BODY = baby ? 'straw' : 'paper', BACK = baby ? 'straw' : 'earth';
  const bF = baby ? 2 : 1, kF = baby ? 2 : 1;
  if (p.dir === 'right' || p.dir === 'left') {
    const eat = p.act === 'eat';
    r.ox = eat ? -1 : 0;
    const save = r.oy; r.oy = feetOy;
    // webbed feet: orange
    if (!sleeping) {
      const lx = ph === 0 ? [6, 9] : ph === 2 ? [9, 6] : ph >= 0 ? [7, 8] : [7, 9];
      lx.forEach((x, i) => {
        const lift = ph === 1 && i === 0 ? 1 : ph === 3 && i === 1 ? 1 : 0;
        r.vl(x, 14, 15 - lift, 'clay.2'); r.dots([[x + 1, 15 - lift]], 'clay.3');
      });
    }
    r.oy = save + (sleeping ? 2 : 0);
    // tail flick
    const wag = p.act === 'idle' ? p.f : p.act === 'walk' ? p.f % 2 : 0;
    // body: long boat shape
    let body = baby ? r.ell(7.5, 12.2, 3.6, 2.5) : r.ell(7.2, 11.4, 5.2, 2.9);
    if (!baby) body = body.union(r.poly([[1.6, 9.6 - wag], [3.6, 9.4], [4, 12], [2.2, 11.4]]));
    r.blob(body, BODY, { from: bF, to: 4 });
    if (!baby) {
      // brown back/wing saddle over the white body
      const back = r.ell(6.6, 10.3, 4.2, 1.9).intersect(body);
      r.blob(back, BACK, { from: 2, to: 5 });
      r.hl(4, 7, 11, 'earth.2');
      r.dots([[3, 11], [2, 10]], 'earth.1');
      // blue-teal wing patch (speculum)
      r.dots([[8, 11], [9, 11]], 'water.3');
    }
    const hx = eat ? 1.5 : 0, hyy = eat ? [4, 5, 4, 5][p.f] : 0;
    if (sleeping) {
      // head tucked onto the back, bill under the wing
      r.blob(baby ? r.ell(9.6, 10.6, 2, 1.8) : r.ell(9.4, 9.4, 2.1, 1.9), BACK, { from: bF + 1, to: 5 });
      r.dot(baby ? 10 : 10, baby ? 10 : 9, 'ink.1');
      r.dot(baby ? 11 : 9, baby ? 10 : 9, baby ? 'ink.1' : 'ink.1');
      return;
    }
    // neck
    if (!baby) r.blob(r.ell(10.4 + hx * 0.5, 8.6 + hyy * 0.6, 1.5, 2.4), BODY, { from: bF, to: 4 });
    const hcx = (baby ? 10.3 : 11) + hx, hcy = (baby ? 9.6 : 6.4) + hyy;
    r.blob(r.ell(hcx, hcy, baby ? 2.1 : 2.0, baby ? 2.0 : 1.9), BACK, { from: kF + 1, to: 5 });
    const ex = Math.round(hcx), ey = Math.round(hcy - 1);
    r.dot(ex, ey, 'ink.0');
    // flat bill: two px long, lit top
    r.dots([[ex + 2, ey + 1], [ex + 3, ey + 1]], 'clay.3');
    r.dot(ex + 2, ey + 2, 'clay.2');
    if (!baby) r.dot(ex - 1, ey + 1, 'paper.4'); // white cheek stripe
    return;
  }
  const up = p.dir === 'up';
  const save = r.oy; r.oy = feetOy;
  if (!sleeping) {
    const lifts = ph === 0 ? [1, 0] : ph === 2 ? [0, 1] : [0, 0];
    [6, 9].forEach((x, i) => { r.vl(x, 14, 15 - lifts[i], 'clay.2'); if (!up) r.dot(x + (i ? 1 : -1), 15 - lifts[i], 'clay.3'); });
  }
  r.oy = save;
  const sq = p.act === 'happy' && p.f === 0 ? 0.4 : 0;
  // waddle sway
  const sway = p.act === 'walk' ? [0, 0, 0, 0][p.f] : 0;
  r.ox = sway;
  const head = (): void => {
    const hcy = baby ? 9.6 : 6.4;
    r.blob(r.ell(8, hcy, 2.1, 2.0), BACK, { from: kF + 1, to: 5 });
    if (!up) {
      const ey = Math.round(hcy) - 1;
      r.dots([[6, ey], [9, ey]], 'ink.0');
      r.dots([[7, ey + 2], [8, ey + 2]], 'clay.3');
      r.dots([[7, ey + 3], [8, ey + 3]], 'clay.2');
    }
  };
  if (up) head();
  if (p.act === 'happy' && (p.f === 1 || p.f === 2) && !baby) {
    r.blob(r.ell(3, 10, 1.5, 2.2), BACK, { from: 2, to: 5 });
    r.blob(r.ell(13, 10, 1.5, 2.2), BACK, { from: 2, to: 5 });
  }
  const body = baby ? r.ell(8, 12.2, 3.4, 2.7) : r.ell(8, 11.3 + sq, 4.3 + sq, 3.1 - sq);
  r.blob(body, BODY, { from: bF, to: 4 });
  if (!baby) {
    if (up) r.blob(r.ell(8, 10.6, 3.6, 2.2).intersect(body), BACK, { from: 2, to: 5 });
    else { shift(r.c, r.rect(3, 10, 2, 3).intersect(body), -1); shift(r.c, r.rect(11, 10, 2, 3).intersect(body), -1); }
    if (up) r.dots([[8, 13], [7, 13]], 'paper.4'); // white tail tip
  }
  if (!up) {
    if (!baby) r.blob(r.ell(8, 8.6, 1.6, 1.6), BODY, { from: bF, to: 4 }); // white neck ring
    head();
  }
  r.ox = 0;
}

export default [
  ...creature({
    id: 'animal.hen', w: 16, h: 16, draw: (r, p) => hen(r, p),
    coats: { v2: { autumn: 'paper', earth: 'stone' }, v3: { autumn: 'slate', earth: 'indigo' } },
  }),
  ...creature({ id: 'animal.hen.baby', w: 16, h: 16, draw: (r, p) => hen(r, p, true) }),
  ...creature({
    id: 'animal.duck', w: 16, h: 16, draw: (r, p) => duck(r, p),
    coats: { v2: { earth: 'moss' }, v3: { paper: 'straw', earth: 'wood' } },
  }),
  ...creature({ id: 'animal.duck.baby', w: 16, h: 16, draw: (r, p) => duck(r, p, true) }),
];
