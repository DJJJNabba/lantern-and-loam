/**
 * Birds (songbirds live elsewhere):
 *   wild.owl     16x16  cedar owl (Hollis's). Frames: idle 0-1 · turn 2-5 (looks left, front, right, back) ·
 *                       glide.right 6-9 · glide.left 10-13. Anims idle, perch (= idle), turn, glide.<right|left>, glide.
 *   wild.owlet   16x16  fluffy grey owlet, same layout (its glide is a flustered flap).
 *   wild.heron   16x32  grey heron for lake and paddies. stand.<right|left> (2) · step.<dir> (4) · takeoff.<dir> (4,
 *                       no loop) · fly.<dir> (2). Frames: right 0-11 (stand 0-1, step 2-5, takeoff 6-9, fly 10-11), left 12-23.
 */
import { Mask, outline, sheet } from '@/art/kit';
import type { AnimDef, SpriteSource } from '@/core/art';
import { Rig, fluff } from '../animals/_lib';

// ---------------------------------------------------------------------------------------------- owls

function owl(r: Rig, f: number, baby: boolean): void {
  const B = baby ? 'stone' : 'wood';
  const k = baby ? 0.85 : 1;
  if (f >= 6) {
    // glide (side view, facing right): body horizontal, wings beat
    const g = (f - 6) % 4;
    const wy = [-6, -2.5, 4, -2.5][g] * (baby ? 1.1 : 1);
    r.oy = [1, 0, -1, 0][g] - 2;
    const wing = (dx: number, dy: number, from: number, to: number): void => {
      const sx = 8.5 + dx, sy = 9.5 + dy, tx = 2 + dx, ty = 9.5 + wy + dy;
      r.blob(r.poly([[sx + 1.5, sy - 1], [tx + 0.5, ty - 1], [tx - 0.5, ty + 0.5], [sx - 1, sy + 1.5]]), B, { from, to });
      r.dot(Math.round((sx + tx) / 2), Math.round((sy + ty) / 2 + 0.5), `${B}.1`); // barring
    };
    wing(1.5, -0.5, 1, 3); // far wing
    fluff(r.c, r.ell(8.5, 10.5, 4 * k, 2.2 * k), B, { from: 1, to: 4, seed: 3, density: 0.4 });
    r.blob(r.ell(12.4, 9.6, 2.2 * k, 2 * k), B, { from: 2, to: 4 });
    r.dot(13, 9, 'straw.3'); r.dot(14, 10, 'straw.2');
    r.dots([[3, 11], [4, 11]], `${B}.2`); // tail
    wing(0, 0.5, 2, 5); // near wing
    return;
  }
  const blink = f === 1;
  const look = f >= 2 ? [-1, 0, 1, 2][f - 2] : 0; // 2 = back of head
  // perched body: upright egg
  const body = r.ell(8, 10.5 + (baby ? 1 : 0), 4.2 * k, 4.6 * k);
  fluff(r.c, body, B, { from: 1, to: 4, seed: 5, density: baby ? 0.8 : 0.4 });
  // breast streaks
  if (!baby) for (const [x, y] of [[7, 11], [9, 11], [8, 13], [6, 13], [10, 13]] as const) r.dot(x, y, 'wood.2');
  else fluff(r.c, r.ell(8, 12.5, 2.4, 2.4), 'stone', { from: 3, to: 5, seed: 9, density: 0.9 });
  // head
  const hy = baby ? 7.6 : 6.4;
  r.blob(r.ell(8 + look * 0.5, hy, 3.6 * k, 3 * k), B, { from: 2, to: 4 });
  // ear tufts (adult only)
  if (!baby) r.dots([[5 + Math.max(0, look), Math.round(hy - 3)], [10 + Math.min(0, look), Math.round(hy - 3)]], `${B}.2`);
  if (look === 2) { r.dots([[7, Math.round(hy)], [8, Math.round(hy) + 1], [9, Math.round(hy)]], `${B}.2`); }
  else {
    // pale facial disc + eyes
    const fx = 8 + look;
    r.blob(r.ell(fx - 1.6, hy + 0.2, 1.6, 1.6).union(r.ell(fx + 1.6, hy + 0.2, 1.6, 1.6)).intersect(r.ell(8 + look * 0.5, hy, 3.6 * k, 3 * k)), 'paper', { from: 2, to: 4 });
    const ey = Math.round(hy);
    const ex1 = Math.round(fx - 2), ex2 = Math.round(fx + 1);
    if (blink) { r.hl(ex1, ex1 + 1, ey, `${B}.1`); r.hl(ex2, ex2 + 1, ey, `${B}.1`); }
    else {
      r.dots([[ex1, ey], [ex2, ey]], 'straw.3');
      r.dots([[ex1 + 1, ey], [ex2 + 1, ey]], 'ink.0');
      if (baby) r.dots([[ex1, ey - 1], [ex2 + 1, ey - 1]], 'straw.4');
    }
    r.dot(Math.round(fx - 0.5), ey + 1, 'straw.2'); // beak
  }
  // feet gripping (the perch is a separate object)
  r.dots([[6, 15], [7, 15], [9, 15], [10, 15]], 'straw.2');
}

function owlSheet(id: string, baby: boolean): SpriteSource {
  const anims: Record<string, AnimDef> = {
    idle: { frames: [0, 0, 0, 1], fps: 2 }, turn: { frames: [2, 3, 4, 3], fps: 2 },
    'glide.right': { frames: [6, 7, 8, 9], fps: baby ? 10 : 6 }, 'glide.left': { frames: [10, 11, 12, 13], fps: baby ? 10 : 6 },
  };
  anims.perch = anims.idle; anims.glide = anims['glide.right'];
  anims['turn.back'] = { frames: [5], fps: 1 };
  return sheet({
    id, w: 16, h: 16, frames: 14, anims, meta: { shadow: 'blob' },
    draw: (c, f) => { const r = new Rig(c, f >= 10); owl(r, f >= 10 ? f - 4 : f, baby); outline(c, {}); },
  });
}

// ---------------------------------------------------------------------------------------------- heron

function heron(r: Rig, act: string, f: number): void {
  const G = 31;
  const air = act === 'fly' || (act === 'takeoff' && f >= 2);
  const lift = act === 'takeoff' ? [0, -1, -4, -8][f] : act === 'fly' ? -10 : 0;
  r.oy = lift;
  // legs: long, thin, straw-grey
  if (!air) {
    const ph = act === 'step' ? f : -1;
    const legs: Array<[number, number, number]> = ph === 0 ? [[6, 10, 0], [9, 5, 0]] : ph === 2 ? [[6, 5, 0], [9, 10, 0]] : ph === 1 ? [[6, 7, 0], [9, 8, 2]] : ph === 3 ? [[6, 8, 2], [9, 7, 0]] : [[6, 6, 0], [9, 9, 0]];
    legs.forEach(([hip, foot, up], i) => {
      for (let y = 20; y <= G - up; y++) r.dot(Math.round(hip + ((foot - hip) * (y - 20)) / (G - 20)), y, i ? 'earth.2' : 'earth.3');
      r.dots([[foot - 1, G - up], [foot + 1, G - up]], 'straw.1');
    });
    if (act === 'takeoff' && f === 1) r.oy = -1;
  } else {
    r.dots([[3, 21], [2, 21], [1, 22]], 'straw.1'); // trailing legs
  }
  const wingUp = act === 'takeoff' ? [0, 1, 2, -1][f] : act === 'fly' ? [2, -2][f] : 0;
  // body: long grey wedge
  const body = air ? r.ell(8, 19, 5, 2.4) : r.ell(7.5, 17, 3.4, 4);
  if (air || act === 'takeoff') {
    const span = act === 'takeoff' && f === 0 ? 2 : 6;
    r.blob(r.poly([[5, 17], [8 - span * 0.3, 17 - span * wingUp * 0.9], [12, 16 - span * wingUp * 0.6], [11, 18]]), 'slate', { from: 1, to: 3 });
  }
  r.blob(body, 'mist', { from: 0, to: 3 });
  r.blob(body.intersect(air ? r.rect(3, 15, 10, 4) : r.rect(4, 13, 6, 9)).intersect(air ? Mask.rect(r.w, r.h, 0, 0, 16, 32) : r.rect(3, 12, 4, 12)), 'slate', { from: 1, to: 3 });
  // neck + head
  if (air) {
    r.blob(r.ell(12.5, 18, 1.6, 1.5), 'mist', { from: 1, to: 4 }); // neck tucked in flight
    r.dots([[14, 18], [15, 18]], 'straw.3');
    r.dot(12, 17, 'ink.0');
  } else {
    const bob = act === 'stand' && f === 1 ? 1 : act === 'step' && f % 2 ? 1 : 0;
    const neck: Array<[number, number]> = [[8.6, 13.5], [9.6, 11], [8.6, 8.5 + bob], [9.2, 6.5 + bob]];
    let m = r.empty();
    for (const [x, y] of neck) m = m.union(r.ell(x, y, 1.2, 1.3));
    r.blob(m, 'mist', { from: 1, to: 4 });
    const hy = 5.4 + bob;
    r.blob(r.ell(9.6, hy, 1.8, 1.4), 'mist', { from: 2, to: 4 });
    r.hl(8, 10, Math.round(hy) - 1, 'ink.1'); // black crest stripe
    r.dot(7, Math.round(hy) - 1, 'ink.1'); r.dot(6, Math.round(hy), 'ink.1'); // plume
    r.dot(10, Math.round(hy), 'straw.4'); // eye ring
    r.hl(12, 14, Math.round(hy) + 1, 'straw.3'); r.dot(11, Math.round(hy) + 1, 'straw.2'); // dagger bill
  }
}

function heronSheet(): SpriteSource {
  const acts: Array<[string, number]> = [['stand', 2], ['step', 4], ['takeoff', 4], ['fly', 2]];
  const frames: Array<[string, number, boolean]> = [];
  const anims: Record<string, AnimDef> = {};
  for (const left of [false, true]) for (const [a, n] of acts) {
    const start = frames.length;
    for (let i = 0; i < n; i++) frames.push([a, i, left]);
    anims[`${a}.${left ? 'left' : 'right'}`] = { frames: Array.from({ length: n }, (_, i) => start + i), fps: a === 'stand' ? 1 : a === 'fly' ? 4 : 6, ...(a === 'takeoff' ? { loop: false } : {}) };
  }
  anims.stand = anims['stand.right']; anims.idle = anims.stand;
  return sheet({
    id: 'wild.heron', w: 16, h: 32, frames: frames.length, anims, meta: { shadow: 'blob' },
    draw: (c, i) => { const [a, f, left] = frames[i]; heron(new Rig(c, left), a, f); outline(c, {}); },
  });
}

export default [owlSheet('wild.owl', false), owlSheet('wild.owlet', true), heronSheet()];
