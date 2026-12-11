/**
 * Mistglass Seams creatures (floors 31–40): crystalline and fog-pale — mist, snow and sky ramps, glass with
 * per-pixel alpha, rainbow refractions as the accent. mist_lurcher (chase, stealth) · prism_mite (hop, splits;
 * plus `monster.prism_mite.small`) · glasswing (swoop, glass wings) · seam_eel (burrow through mist banks).
 */
import type { PixelCanvas } from '@/art/kit';
import { C, E, P, blob, curve, dots, eye, fade, hold, isEmissive, monster, rampMask, type Pose } from './lib';
import { Mask } from '@/art/kit';

// ---------------------------------------------------------------------------------------------- mist lurcher 32x24
/** t gait (0..3) · g eye glint tell · v 'lunge' (stretched, jaws open) / 'crouch' · x shift · e eyes */
function mistLurcher(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, t = p.t ?? 0, g = p.g ?? 0, v = p.v;
  const crouch = v === 'crouch' ? 2 : 0, lunge = v === 'lunge';
  const by = 22, hip = 24 + dx, sh = (lunge ? 9 : 11) + dx;
  const back = by - 9 + crouch;
  // legs: long, thin, gait-phased
  const legs: Array<[number, number, string]> = [[sh + 1, 0, 'mist.1'], [hip - 1, 2, 'mist.1'], [sh - 1, 1, 'mist.2'], [hip + 1, 3, 'mist.2']];
  for (const [lx, ph, col] of legs) {
    const ang = Math.sin(((t + ph) / 4) * Math.PI * 2) * (lunge ? 0 : 2);
    const fx = lunge ? (lx < 18 ? lx - 3 : lx + 3) : lx + ang;
    c.line(Math.round(lx), back + 2, Math.round(fx), by, col);
    c.set(Math.round(fx) - 1, by, col);
  }
  // body: deep chest, tucked waist
  const body = C(c, sh, back, hip, back + 0.5, 3.4, 2.4);
  // tail: a long plume ending in mist
  const tail = new Mask(c.w, c.h);
  curve(tail, [hip + 1.5, back - 0.5], [hip + 6, back - 4 - (t % 2)], [30 + dx * 0.5, back - 7 + (t % 2)], 1.4, 0.6);
  // head + snout + swept-back ears
  const hx = sh - 4 + (lunge ? -2 : 0), hy = back - 3 + (lunge ? 2 : 0) + crouch * 0.5;
  const head = E(c, hx, hy, 3, 2.4).union(C(c, hx - 1, hy + 0.5, hx - 5.5, hy + 1.5, 1.7, 1.1));
  const ear = P(c, [[hx + 0.5, hy - 1.5], [hx + 4.5, hy - 4], [hx + 2.5, hy - 0.5]]);
  blob(c, body.union(tail), 'mist', { from: 0, to: 3, ambient: 0.3 });
  blob(c, head.union(ear), 'mist', { from: 0, to: 4, ambient: 0.3 });
  // fur striping and a darker saddle
  for (let i = 0; i < 4; i++) c.set(Math.round(sh + 3 + i * 3), back - 2 + (i % 2), 'mist.0');
  // jaws
  if (lunge) dots(c, [[Math.round(hx - 6), Math.round(hy + 2), 'ink.1'], [Math.round(hx - 5), Math.round(hy + 2), 'ink.1'], [Math.round(hx - 4), Math.round(hy + 3), 'mist.1'], [Math.round(hx - 6), Math.round(hy + 3), 'snow.3']]);
  c.set(Math.round(hx - 6), Math.round(hy + 1), 'ink.1');
  // eyes: pale, low, glinting
  const ex = Math.round(hx - 1), ey = Math.round(hy - 0.5);
  if (p.e === 'x') c.set(ex, ey, 'mist.0');
  else if (g) dots(c, [[ex, ey, 'white'], [ex - 1, ey, 'spirit.3'], [ex + 1, ey, 'spirit.3'], [ex, ey - 1, 'spirit.3'], [ex, ey + 1, 'spirit.2'], [ex - 2, ey, 'spirit.2'], [ex + 2, ey, 'spirit.2'], [ex, ey - 2, 'spirit.1'], [ex - 3, ey, 'spirit.1'], [ex + 3, ey, 'spirit.1'], [ex + 3, ey - 1, 'white'], [ex + 4, ey - 1, 'spirit.3']]);
  else dots(c, [[ex, ey, 'spirit.2'], [ex + 1, ey, 'spirit.1']]);
}
function lurcherAlpha(c: PixelCanvas): void {
  // the back half and tail thin into fog
  const m = c.mask();
  m.each((x, y) => {
    if (isEmissive(c.get(x, y))) return;
    const a = x < 20 ? 255 : Math.max(90, 255 - (x - 20) * 16);
    c.setAlpha(x, y, a);
  });
}

const lurcherSrc = monster<Pose>({
  id: 'monster.mist_lurcher', w: 32, h: 24, meta: { shadowW: 18, stealth: true }, draw: mistLurcher, after: lurcherAlpha,
  anims: {
    idle: { fps: 3, poses: [{ t: 0 }, { t: 0, v: 'crouch' }] },
    move: { fps: 10, poses: [{ t: 0 }, { t: 1 }, { t: 2 }, { t: 3 }] },
    windup: { fps: 10, loop: false, poses: hold([{ v: 'crouch' }], { v: 'crouch', g: 1 }, { v: 'crouch', g: 1, x: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'lunge', x: 1 }, { v: 'lunge', x: -3 }, { t: 1, x: -2 }, { t: 2 }] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1, v: 'crouch' }, { e: 'x' }] },
  },
  die: { pose: { e: 'x', v: 'crouch' }, poof: 'dust', inks: ['mist.4', 'mist.2', 'mist.0'] },
});

// ---------------------------------------------------------------------------------------------- prism mite 16x16
/** k size (1 normal, 0.65 small) · s squash · y lift · g refract glow (rainbow facets) · t legs · e eyes · x shift */
function prismMite(c: PixelCanvas, p: Pose): void {
  const k = p.k ?? 1, sq = p.s ?? 0, lift = p.y ?? 0, g = p.g ?? 0, dx = p.x ?? 0, t = p.t ?? 0;
  const cx = 8.5 + dx, by = 14.5 - lift;
  const rx = 4.6 * k * (1 - sq * 0.2), ry = 3.6 * k * (1 + sq * 0.3);
  const cy = by - ry - 0.5;
  // legs
  if (!lift)
    for (let i = 0; i < 3; i++) {
      const lx = Math.round(cx - rx + 1.5 + i * rx * 0.8), up = (t + i) % 2;
      dots(c, [[lx, Math.round(by), 'indigo.2'], [lx - 1, Math.round(by + 0.5) - up, 'indigo.1']]);
    }
  // faceted body: an elongated gem with a ridge, facets cut by lines
  const body = P(c, [[cx - rx, cy + 0.5], [cx - rx * 0.5, cy - ry], [cx + rx * 0.6, cy - ry], [cx + rx, cy], [cx + rx * 0.5, cy + ry], [cx - rx * 0.5, cy + ry]]);
  blob(c, body, 'sky', { from: 0, to: 3, ambient: 0.35, flat: 0.5 });
  c.line(Math.round(cx - rx * 0.5), Math.round(cy - ry + 1), Math.round(cx), Math.round(cy + ry - 1), 'snow.2');
  c.line(Math.round(cx), Math.round(cy + ry - 1), Math.round(cx + rx * 0.6), Math.round(cy - ry + 1), 'sky.1');
  dots(c, [[Math.round(cx - rx * 0.3), Math.round(cy - ry * 0.4), 'snow.3'], [Math.round(cx - rx * 0.3) + 1, Math.round(cy - ry * 0.4), 'white']]);
  if (g) {
    const rainbow = ['vermilion.4', 'straw.4', 'tea.4', 'spirit.2', 'plum.4'];
    rainbow.forEach((col, i) => c.set(Math.round(cx - rx + 2 + i * rx * 0.4), Math.round(cy + (i % 2) - 0.5), col));
    if (g >= 2) dots(c, [[Math.round(cx - rx - 1), Math.round(cy - ry - 1), 'firefly.2'], [Math.round(cx + rx + 1), Math.round(cy - ry - 2), 'spirit.3'], [Math.round(cx), Math.round(cy - ry - 2), 'white']]);
  }
  // small head + eyes at the front-left
  const head = E(c, cx - rx - 0.5, cy + 1, 1.8 * Math.max(0.8, k), 1.5 * Math.max(0.8, k));
  blob(c, head, 'indigo', { from: 1, to: 4 });
  eye(c, Math.round(cx - rx - 1.5), Math.round(cy + 0.5), p.e ?? 'o', { size: 1, dark: g ? 'spirit.3' : 'ink.0' });
}
const miteAnims = (k: number) => ({
  idle: { fps: 4, poses: [{ k }, { k, t: 1 }] },
  move: { fps: 10, poses: [{ k, s: -0.3 }, { k, s: 0.3, y: 3 }, { k, y: 4 }, { k, s: -0.1, y: 1 }] },
  windup: { fps: 12, loop: false, poses: hold([{ k, g: 1, s: -0.2 }], { k, g: 2, s: -0.35 }, { k, g: 1, s: -0.35, x: 1 }) },
  attack: { fps: 12, loop: false, events: { 2: 'impact' }, poses: [{ k, s: 0.4, y: 3, g: 1 }, { k, s: 0.2, y: 5, x: -2, g: 1 }, { k, s: -0.4, x: -3 }, { k, x: -2 }] },
  hurt: { fps: 8, loop: false, poses: [{ k, e: 'x' as const, x: 1, s: -0.2 }, { k, e: 'x' as const }] },
});
const miteSrc = monster<Pose>({
  id: 'monster.prism_mite', w: 16, h: 16, meta: { shadowW: 10, small: 'monster.prism_mite.small' }, draw: prismMite,
  anims: { ...miteAnims(1), split: { fps: 12, loop: false, events: { 1: 'split' }, poses: [{ e: 'x', g: 2 }, { e: 'x', g: 2, s: -0.4 }] } },
  die: { pose: { e: 'x', g: 1 }, poof: 'shard', inks: ['snow.3', 'sky.2', 'plum.4'] },
});
const miteSmallSrc = monster<Pose>({
  id: 'monster.prism_mite.small', w: 16, h: 16, meta: { shadowW: 7 }, draw: prismMite,
  anims: miteAnims(0.65),
  die: { pose: { k: 0.65, e: 'x' }, poof: 'shard', inks: ['snow.3', 'sky.2', 'plum.4'], r: 4 },
});

// ---------------------------------------------------------------------------------------------- glasswing 24x24
/** Seen from above. t wing beat (0..2) · g chime (wings flash, sparkle) · v 'dive' (wings swept) · y lift · x shift */
function glasswing(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, lift = p.y ?? 0, g = p.g ?? 0, dive = p.v === 'dive', t = p.t ?? 1;
  const cx = 12 + dx, top = 6 - lift;
  // four wings (left pair drawn, mirrored); glass = sky with alpha
  const spread = dive ? -4 : [2, 0, -2][t];
  const fore = P(c, [[11.5 + dx, top + 4], [2 + dx, top + 1 - spread], [1 + dx, top + 3 - spread], [11.5 + dx, top + 6]]);
  const hind = P(c, [[11.5 + dx, top + 7], [3 + dx, top + 8 + spread * 0.5], [3.5 + dx, top + 10 + spread * 0.5], [11.5 + dx, top + 9]]);
  const swept = dive ? P(c, [[11.5 + dx, top + 4], [7 + dx, top + 12], [9 + dx, top + 14], [11.5 + dx, top + 8]]) : null;
  const wingL = swept ?? fore.union(hind);
  const wings = wingL.union(wingL.flipX().shift(2 * dx, 0));
  blob(c, wings, g ? 'snow' : 'sky', { from: g ? 1 : 1, to: 3, ambient: 0.5 });
  // leading-edge veins
  if (!dive) for (const s of [1, -1]) {
    const X = (x: number): number => (s > 0 ? x : 23 - x) + dx;
    c.line(X(11), Math.round(top + 4), X(2), Math.round(top + 1 - spread), g ? 'white' : 'sky.0');
    c.line(X(11), Math.round(top + 7), X(3), Math.round(top + 8 + spread * 0.5), g ? 'snow.3' : 'sky.0');
  }
  // body: big compound-eyed head, thorax, long segmented tail
  const head = E(c, cx, top + 2, 2.4, 1.8);
  const thorax = E(c, cx, top + 5.5, 1.8, 2.4);
  const tail = C(c, cx, top + 8, cx, top + 17, 1.2, 0.8);
  blob(c, thorax.union(tail), 'indigo', { from: 1, to: 4 });
  for (let i = 0; i < 4; i++) c.set(cx - 1 + (i % 2), Math.round(top + 9 + i * 2), 'spirit.1');
  blob(c, head, 'sky', { from: 0, to: 2 });
  dots(c, [[cx - 2, top + 1, g ? 'white' : 'sky.3'], [cx + 1, top + 1, g ? 'white' : 'sky.2']]);
  if (p.e === 'x') dots(c, [[cx - 2, top + 2, 'indigo.0'], [cx + 1, top + 2, 'indigo.0']]);
  if (g) dots(c, [[cx - 10, top - 1 - spread, 'white'], [cx + 9, top - 2, 'spirit.3'], [cx - 6, top + 12, 'spirit.2'], [cx + 7, top + 11, 'white']]);
}
function glassAlpha(c: PixelCanvas, p: Pose): void {
  const glass = rampMask(c, p.g ? ['snow'] : ['sky']);
  // the head is sky too; keep it solid (it is inside the central column)
  glass.each((x, y) => { if (Math.abs(x - 11.5 - (p.x ?? 0)) > 2.5) c.setAlpha(x, y, p.g ? 230 : 140); });
  void fade;
}

const glasswingSrc = monster<Pose>({
  id: 'monster.glasswing', w: 24, h: 24, meta: { shadowW: 12, flying: true, hover: 12 }, draw: glasswing, after: glassAlpha,
  anims: {
    idle: { fps: 12, poses: [{ t: 0 }, { t: 1, y: 1 }, { t: 2, y: 1 }, { t: 1 }] },
    move: { fps: 16, poses: [{ t: 0 }, { t: 1 }, { t: 2 }, { t: 1 }] },
    windup: { fps: 12, loop: false, poses: hold([{ t: 0, g: 1 }], { t: 2, g: 1, y: 1 }, { t: 0, g: 1, y: 2 }) },
    attack: { fps: 14, loop: false, events: { 1: 'impact' }, poses: [{ v: 'dive', x: -1 }, { v: 'dive', x: -2 }, { t: 2, x: -1 }, { t: 1 }] },
    hurt: { fps: 8, loop: false, poses: [{ t: 2, e: 'x', x: 1 }, { t: 1, e: 'x' }] },
  },
  die: { pose: { t: 1, e: 'x' }, poof: 'shard', inks: ['snow.3', 'sky.2', 'sky.0'] },
});

// ---------------------------------------------------------------------------------------------- seam eel 32x24
/** v 'under' (ripple only, k size 0..2) / 'rise' (k height 0..3) / 'flop' (stranded, t) · g tell · e eyes · x shift */
function seamEel(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, v = p.v ?? 'rise', k = p.k ?? 2, g = p.g ?? 0;
  const cx = 16 + dx, gy = 21.5;
  const pool = (rx: number): void => {
    const m = E(c, cx, gy, rx, 2.2);
    blob(c, m, 'mist', { from: 1, to: 4, ambient: 0.5 });
    for (let i = 0; i < 3; i++) c.hline(Math.round(cx - rx + 2 + i * 3), Math.round(cx - rx + 3 + i * 3), Math.round(gy - 1 + (i % 2)), 'snow.2');
  };
  if (v === 'under') {
    pool(5 + k * 1.5);
    // the fin cutting through the fog
    const fh = 2 + k;
    const fin = P(c, [[cx - 1, gy - 0.5], [cx + 1 + k * 0.5, gy - fh], [cx + 3, gy - 0.5]]);
    blob(c, fin, 'sky', { from: 0, to: 3 });
    if (g) dots(c, [[Math.round(cx - 6 - k), Math.round(gy), 'snow.3'], [Math.round(cx + 7 + k), Math.round(gy), 'snow.3'], [Math.round(cx - 8 - k), Math.round(gy + 1), 'mist.3']]);
    return;
  }
  if (v === 'flop') {
    const t = p.t ?? 0;
    const body = new Mask(c.w, c.h);
    curve(body, [6 + dx, 19 - t], [16 + dx, 23 - t * 2], [27 + dx, 18 + t], 2.4, 1.2);
    blob(c, body, 'mist', { from: 0, to: 3, ambient: 0.3 });
    const fin = P(c, [[13 + dx, 18 - t], [16 + dx, 15 - t], [19 + dx, 18 - t]]);
    blob(c, fin, 'sky', { from: 0, to: 3 });
    eye(c, 5 + dx, 17 - t, p.e ?? 'w', { size: 1 });
    dots(c, [[3 + dx, 18 - t, 'ink.1'], [2 + dx, 16 - t, 'snow.3']]);
    return;
  }
  // rising from the mist pool: an S-curve neck, head biting toward the front-left
  pool(8);
  const h = [6, 10, 14, 17][Math.min(3, Math.round(k))];
  const body = new Mask(c.w, c.h);
  curve(body, [cx + 2, gy], [cx + 5, gy - h * 0.55], [cx - 2, gy - h], 2.8, 2.1);
  const headX = cx - 4, headY = gy - h - 0.5;
  const head = E(c, headX, headY, 3.4, 2.4);
  blob(c, body, 'mist', { from: 0, to: 3, ambient: 0.3 });
  // dorsal fin along the back of the curve
  const fin = new Mask(c.w, c.h);
  curve(fin, [cx + 5, gy - 1], [cx + 8, gy - h * 0.55], [cx + 1, gy - h - 1.5], 1.2, 0.6);
  blob(c, fin.subtract(body), 'sky', { from: 0, to: 3 });
  blob(c, head, 'mist', { from: 0, to: 4 });
  // jaw: open when biting
  if (p.v === 'bite') {
    const jaw = P(c, [[headX - 3.5, headY + 0.5], [headX + 1, headY + 1.5], [headX - 2, headY + 3]]);
    c.paintMask(jaw, 'ink.1');
    dots(c, [[Math.round(headX - 3), Math.round(headY + 1), 'snow.3'], [Math.round(headX - 1), Math.round(headY + 2), 'snow.3']]);
  } else c.hline(Math.round(headX - 3), Math.round(headX), Math.round(headY + 1), 'mist.0');
  eye(c, Math.round(headX - 1), Math.round(headY - 1.5), p.e ?? 'o', { size: 1, dark: g ? 'spirit.3' : 'ink.0' });
  // belly highlight
  for (let i = 0; i < 4; i++) c.set(Math.round(cx + 3 - i * 0.6), Math.round(gy - 3 - i * h * 0.12), 'snow.2');
}
function eelAlpha(c: PixelCanvas): void {
  const pool = rampMask(c, ['mist', 'snow']);
  pool.each((x, y) => { if (y >= 19) c.setAlpha(x, y, 170); });
}

const eelSrc = monster<Pose>({
  id: 'monster.seam_eel', w: 32, h: 24, meta: { shadowW: 0, burrows: 'mist' }, draw: seamEel, after: eelAlpha,
  anims: {
    under: { fps: 6, poses: [{ v: 'under', k: 0 }, { v: 'under', k: 1 }] },
    windup: { fps: 8, loop: false, poses: hold([{ v: 'under', k: 1, g: 1 }], { v: 'under', k: 2, g: 1 }, { v: 'under', k: 2, g: 1, x: 1 }) },
    emerge: { fps: 12, loop: false, poses: [{ k: 0 }, { k: 1 }, { k: 2 }] },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ k: 2, e: 'w' }, { k: 3, v: 'bite', e: 'w' }, { k: 3, v: 'bite' }, { k: 2 }] },
    idle: { fps: 3, poses: [{ k: 2 }, { k: 2, x: 1 }] },
    move: { fps: 8, poses: [{ v: 'flop', t: 0 }, { v: 'flop', t: 1 }, { v: 'flop', t: 2 }, { v: 'flop', t: 1 }] },
    burrow: { fps: 10, loop: false, poses: [{ k: 1 }, { k: 0 }, { v: 'under', k: 2 }, { v: 'under', k: 0 }] },
    hurt: { fps: 8, loop: false, poses: [{ k: 1, e: 'x', x: 1 }, { k: 2, e: 'x' }] },
  },
  die: { pose: { k: 1, e: 'x' }, poof: 'dust', inks: ['snow.3', 'mist.3', 'mist.1'] },
});

export default [lurcherSrc, miteSrc, miteSmallSrc, glasswingSrc, eelSrc];
