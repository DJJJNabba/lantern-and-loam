/**
 * Root Cellars creatures (floors 1–10): earthy, warm browns and moss, one accent each.
 * mossling (hop) · wick_moth (swoop, flying) · jar_mimic (charge, disguised as a storage jar) · rootnose (burrow).
 * Canonical facing left / down-left. See README.md for anims and events.
 */
import type { PixelCanvas } from '@/art/kit';
import { C, E, P, blob, dots, eye, hold, monster, type Pose } from './lib';
import { drawStorageJar } from './jar';

// ---------------------------------------------------------------------------------------------- mossling 16x16
/** s squash · y lift · x shift · e eyes · g brows (glare) */
function mossling(c: PixelCanvas, p: Pose): void {
  const sq = p.s ?? 0, lift = p.y ?? 0, dx = p.x ?? 0;
  const rx = 5.6 * (1 - sq * 0.24), ry = 4.4 * (1 + sq * 0.32);
  const cx = 8.2 + dx, by = 14.6 - lift, cy = by - ry;
  const body = E(c, cx, cy, rx, ry)
    .union(E(c, cx - 2.6, cy - ry * 0.62, 2.4, 2.0 * (1 + sq * 0.2)))
    .union(E(c, cx + 1.3, cy - ry * 0.86, 2.7, 2.1 * (1 + sq * 0.2)))
    .union(E(c, cx + 4.0, cy - ry * 0.2, 2.0, 2.0));
  blob(c, body, 'moss', { from: 1, to: 5, ambient: 0.3, rim: 0 });
  // moss tufts: small darker clusters
  const t = Math.round(cx), u = Math.round(cy);
  dots(c, [[t + 2, u + 1, 'moss.2'], [t + 3, u + 2, 'moss.2'], [t + 4, u + 1, 'moss.2'], [t - 1, u - 3, 'moss.3'], [t, u - 3, 'moss.4'],
    [t + 3, u - 3, 'moss.3'], [t - 4, u + 2, 'moss.2'], [t - 3, u + 3, 'moss.2']]);
  // sprout accent
  const sx = Math.round(cx + 1), sy = Math.round(cy - ry * 0.86 - 2.2);
  dots(c, [[sx, sy, 'tea.3'], [sx, sy - 1, 'tea.4'], [sx - 1, sy - 2, 'tea.5'], [sx + 1, sy - 1, 'tea.4']]);
  // face (front-left)
  const ex = Math.round(cx - 3.6), ey = Math.round(cy - 0.5 + sq * 0.6);
  eye(c, ex, ey, p.e); eye(c, ex + 3, ey, p.e);
  if (p.g) { c.set(ex - 1, ey - 1, 'moss.0'); c.set(ex, ey - 1, 'moss.0'); c.set(ex + 4, ey - 1, 'moss.0'); c.set(ex + 3, ey - 1, 'moss.0'); }
  if (p.e === 'c' || p.e === 'x') c.set(ex + 2, ey + 2, 'moss.1');
  // squash tell: dust kicked out at both sides of its base
  if (p.g && sq < -0.4) dots(c, [[1, 14, 'paper.3'], [2, 13, 'paper.2'], [0, 13, 'earth.4'], [14, 14, 'paper.3'], [15, 13, 'earth.4'], [13, 13, 'paper.2']]);
}

const mosslingSrc = monster<Pose>({
  id: 'monster.mossling', w: 16, h: 16, meta: { shadowW: 12 }, draw: mossling,
  anims: {
    idle: { fps: 3, poses: [{ s: 0 }, { s: -0.12 }, { s: 0 }, { s: 0.08 }] },
    move: { fps: 8, poses: [{ s: -0.35 }, { s: 0.35, y: 3 }, { s: 0.15, y: 5 }, { s: -0.1, y: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ s: -0.3, e: 'w', g: 1 }], { s: -0.6, e: 'w', g: 1 }, { s: -0.6, x: 1, e: 'w', g: 1 }) },
    attack: { fps: 10, loop: false, events: { 2: 'impact' }, poses: [{ s: 0.5, y: 3, e: 'w', g: 1 }, { s: 0.3, y: 6, x: -2, e: 'w', g: 1 }, { s: -0.4, x: -3, e: 'c' }, { s: 0, x: -2 }] },
    hurt: { fps: 8, loop: false, poses: [{ s: -0.25, x: 1, e: 'x' }, { s: 0.1, x: 1, e: 'x' }] },
  },
  die: { pose: { s: -0.3, e: 'x' }, poof: 'leaf', inks: ['moss.5', 'moss.3', 'moss.2'] },
});

// ---------------------------------------------------------------------------------------------- wick moth 16x16
/** Seen from above-front, wings spread both sides. t wing beat (0 raised, 1 spread, 2 lowered) · g flare (eyespots
 * lit amber, wings thrown wide) · v 'dive' (wings swept back) · y lift · x shift */
const MOTH_FORE: Record<string, Array<[number, number]>> = {
  raised: [[7.5, 6.5], [3.5, 0.5], [2, 1], [3.5, 6], [7.5, 9]],
  spread: [[7.5, 6], [1, 2.5], [0, 4], [2.5, 8.5], [7.5, 9]],
  lowered: [[7.5, 7], [0.5, 7], [0.5, 9], [3, 11], [7.5, 9.5]],
  flare: [[7.5, 6], [0.5, 0.5], [0, 3], [1.5, 8.5], [7.5, 9]],
  dive: [[7.5, 5.5], [5, 2], [4.5, 7], [6, 11], [7.5, 10]],
};
const MOTH_HIND: Record<string, Array<[number, number]>> = {
  raised: [[7.5, 8.5], [4, 8.5], [3.5, 11], [5, 12.5], [7.5, 11.5]],
  spread: [[7.5, 8.5], [3, 9], [2.5, 11.5], [4.5, 13], [7.5, 12]],
  lowered: [[7.5, 9], [3, 10.5], [3, 13], [5, 14.5], [7.5, 12.5]],
  flare: [[7.5, 8.5], [2.5, 9], [2, 12], [4.5, 13.5], [7.5, 12]],
  dive: [[7.5, 9], [6, 9], [5.5, 12], [6.5, 14], [7.5, 13]],
};
function wickMoth(c: PixelCanvas, p: Pose): void {
  const lift = p.y ?? 0, dx = p.x ?? 0, flare = (p.g ?? 0) > 0, dive = p.v === 'dive';
  const key = flare ? 'flare' : dive ? 'dive' : ['raised', 'spread', 'lowered'][p.t ?? 1];
  const fore = P(c, MOTH_FORE[key]), hind = P(c, MOTH_HIND[key]);
  const sides = (m: ReturnType<typeof P>): ReturnType<typeof P> => m.union(m.flipX()).shift(dx, -lift);
  const wingsF = sides(fore), wingsH = sides(hind);
  blob(c, wingsH, 'earth', { from: 1, to: 3, ambient: 0.3 });
  blob(c, wingsF, flare ? 'straw' : 'earth', { from: flare ? 1 : 2, to: flare ? 4 : 4, ambient: 0.4 });
  // leading-edge vein (darker) and a pale dust fleck at each tip
  const fb = fore.bounds();
  if (fb && !dive) {
    const tipX = fb.x, tipY = MOTH_FORE[key][1][1];
    for (const sx of [1, -1]) {
      const X = (x: number): number => (sx > 0 ? x : 15 - x) + dx;
      c.line(X(Math.round(tipX + 1)), Math.round(tipY + 1 - lift), X(6), Math.round(6.5 - lift), flare ? 'straw.1' : 'earth.1');
      c.set(X(Math.round(tipX + 0.5)), Math.round(tipY + 0.5 - lift), flare ? 'amber.4' : 'paper.3');
      if (flare) {
        const ex = X(Math.round(fb.x + fb.w * 0.45)), ey = Math.round(fb.y + fb.h * 0.62 - lift);
        dots(c, [[ex, ey, 'amber.4'], [ex + 1, ey, 'amber.3'], [ex, ey + 1, 'amber.2'], [ex + 1, ey + 1, 'amber.1']]);
      }
    }
  }
  // slim fuzzy body, pale ruff, small head
  const body = C(c, 8 + dx, 7 - lift, 8 + dx, 13 - lift, 1.5, 1.0);
  blob(c, body, 'wood', { from: 1, to: 4 });
  c.set(7 + dx, Math.round(10 - lift), 'wood.1'); c.set(8 + dx, Math.round(11.5 - lift), 'wood.1');
  c.hline(7 + dx, 8 + dx, Math.round(7 - lift), 'paper.2');
  const head = E(c, 8 + dx, 5.6 - lift, 1.3, 1.2);
  blob(c, head, 'wood', { from: 2, to: 4 });
  const hy = Math.round(5 - lift), hx = 7 + dx;
  c.set(hx, hy + 1, flare ? 'amber.4' : 'ink.0'); c.set(hx + 1, hy + 1, flare ? 'amber.4' : 'ink.0');
  dots(c, [[hx - 1, hy - 1, 'straw.3'], [hx - 2, hy - 2, 'straw.4'], [hx - 3, hy - 3, 'straw.3'], [hx + 2, hy - 1, 'straw.2'], [hx + 3, hy - 2, 'straw.3'], [hx + 4, hy - 3, 'straw.2']]);
}

const wickMothSrc = monster<Pose>({
  id: 'monster.wick_moth', w: 16, h: 16, meta: { shadowW: 8, flying: true, hover: 8 }, draw: wickMoth,
  anims: {
    idle: { fps: 8, poses: [{ t: 0 }, { t: 1, y: 1 }, { t: 2, y: 1 }, { t: 1 }] },
    move: { fps: 12, poses: [{ t: 0 }, { t: 1, y: 1 }, { t: 2, y: 2 }, { t: 1, y: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ t: 0, y: 1, g: 1 }], { y: 2, g: 1 }, { y: 1, x: 1, g: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'dive', x: -1, y: 0 }, { v: 'dive', x: -2, y: 0 }, { t: 2, y: 1 }, { t: 0, y: 2 }] },
    hurt: { fps: 8, loop: false, poses: [{ t: 2, x: 1 }, { t: 1, x: 1 }] },
  },
  die: { pose: { t: 2 }, poof: 'dust', inks: ['paper.3', 'straw.2', 'earth.2'] },
});

// ---------------------------------------------------------------------------------------------- jar mimic 16x24
/**
 * v 'hide' = exactly the storage jar node look (lid down, no eyes) · k lid lift px · t foot phase · g rattle (eye glow)
 * · s squash · y lift · x shift · e eyes.
 */
function jarMimic(c: PixelCanvas, p: Pose): void {
  const hide = p.v === 'hide';
  drawStorageJar(c, {
    x: p.x ?? 0, lift: p.y ?? 0, squash: p.s ?? 0, lid: hide ? 0 : p.k ?? 1, tilt: p.v === 'tilt' ? 1 : 0,
    feet: hide ? -1 : p.t ?? 0, eyes: hide ? undefined : p.e ?? 'o', glow: p.g ?? 0,
  });
}

const jarMimicSrc = monster<Pose>({
  id: 'monster.jar_mimic', w: 16, h: 24, meta: { shadowW: 12, disguise: 'depths.storage_jar' }, draw: jarMimic,
  anims: {
    hide: { fps: 1, poses: [{ v: 'hide' }] },
    idle: { fps: 3, poses: [{ k: 1 }, { k: 2 }] },
    move: { fps: 10, poses: [{ k: 1, t: 1 }, { k: 2, t: 2, y: 1 }, { k: 1, t: 3 }, { k: 2, t: 4, y: 1 }] },
    windup: { fps: 12, loop: false, poses: hold([{ k: 3, e: 'w', g: 1 }], { k: 4, y: 1, e: 'w', g: 1 }, { k: 2, x: 1, e: 'w', g: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ k: 1, s: -0.2, x: -2, t: 1 }, { k: 5, x: -3, e: 'w', g: 1, t: 3 }, { k: 2, x: -2, t: 2 }, { k: 1 }] },
    hurt: { fps: 8, loop: false, poses: [{ k: 3, x: 1, e: 'x' }, { k: 1, x: 1, e: 'x' }] },
    wake: { fps: 8, loop: false, poses: [{ v: 'hide' }, { k: 1, e: 'c' }, { k: 3, e: 'w', g: 1 }, { k: 1 }] },
  },
  die: { pose: { k: 3, e: 'x' }, poof: 'shard', inks: ['clay.3', 'clay.2', 'clay.1'], cy: 14 },
});

// ---------------------------------------------------------------------------------------------- rootnose 16x16
/**
 * v: 'under' (only the soil mound), 'bulge' (tell: mound twitching, nose tip), 'up' (default, out of the ground),
 * 'half' (half emerged) · s squash · y lift · e eyes · k sniff (nose wiggle) · g sneeze.
 */
function rootnose(c: PixelCanvas, p: Pose): void {
  const v = p.v ?? 'up', dx = p.x ?? 0, k = p.k ?? 0;
  const mound = (h: number, w: number): void => {
    const m = E(c, 8 + dx, 15, w, h);
    blob(c, m, 'earth', { from: 1, to: 4, ambient: 0.35 });
    dots(c, [[Math.round(5 + dx), 14, 'earth.1'], [Math.round(10 + dx), 13, 'earth.4'], [Math.round(11 + dx), 14, 'earth.2']]);
  };
  if (v === 'under') { mound(1.6 + (p.k ?? 0) * 0.5, 4.5); return; }
  if (v === 'bulge') {
    mound(3 + (p.s ?? 0), 5.5);
    dots(c, [[Math.round(6 + dx), 11, 'blossom.3'], [Math.round(5 + dx), 11, 'blossom.2'], [Math.round(6 + dx), 10 + (k ? 1 : 0), 'blossom.4']]);
    dots(c, [[Math.round(3 + dx), 13, 'earth.3'], [Math.round(12 + dx), 12, 'earth.3'], [Math.round(13 + dx), 13, 'earth.2']]);
    return;
  }
  const sq = p.s ?? 0, lift = p.y ?? 0;
  const half = v === 'half';
  const bx = 8.6 + dx, by = 14.6 - lift;
  const rx = 4.6 * (1 - sq * 0.2), ry = 3.6 * (1 + sq * 0.3);
  const body = E(c, bx + 0.6, by - ry, rx, ry).union(E(c, bx - 2.2, by - ry - 1.2, 3.0, 2.6));
  blob(c, body, 'earth', { from: 2, to: 5, ambient: 0.3 });
  // fur striations
  dots(c, [[Math.round(bx + 2), Math.round(by - ry), 'earth.2'], [Math.round(bx + 3), Math.round(by - ry + 1), 'earth.2'], [Math.round(bx + 1), Math.round(by - ry - 2), 'earth.3']]);
  // ears
  const hx = Math.round(bx - 2), hy = Math.round(by - ry - 3.6);
  dots(c, [[hx + 1, hy, 'earth.3'], [hx + 2, hy, 'blossom.2']]);
  // radish nose: pink root-like snout pointing down-left, with a tiny leaf on top when sneezing
  const nx = bx - 5.4 + (k ? -0.5 : 0), ny = by - ry - 0.4 + (k ? 0.5 : 0);
  const nose = C(c, bx - 3.4, by - ry - 1, nx, ny, 1.7, 1.0);
  blob(c, nose, 'blossom', { from: 1, to: 4 });
  c.set(Math.round(nx - 0.5), Math.round(ny), 'blossom.4');
  // whiskers
  dots(c, [[Math.round(bx - 4), Math.round(by - ry - 2.5), 'paper.4'], [Math.round(bx - 5), Math.round(by - ry - 3), 'paper.3'], [Math.round(bx - 3), Math.round(by - ry + 1), 'paper.3']]);
  // eye
  eye(c, Math.round(bx - 2.5), Math.round(by - ry - 2.4), p.e ?? 'o', { size: 1 });
  if (p.g) dots(c, [[Math.round(nx - 2), Math.round(ny - 1), 'mist.3'], [Math.round(nx - 3), Math.round(ny), 'mist.4'], [Math.round(nx - 2), Math.round(ny + 1), 'mist.2']]);
  // paws
  if (!half) dots(c, [[Math.round(bx - 1), 15, 'blossom.2'], [Math.round(bx + 3), 15, 'earth.1']]);
  if (half) {
    // ground clods cover the lower body
    blob(c, E(c, 8 + dx, 15.2, 6.6, 2.4), 'earth', { from: 1, to: 3, ambient: 0.3 });
  }
}

const rootnoseSrc = monster<Pose>({
  id: 'monster.rootnose', w: 16, h: 16, meta: { shadowW: 10 }, draw: rootnose,
  anims: {
    idle: { fps: 4, poses: [{}, { k: 1 }, {}, { s: -0.08 }] },
    move: { fps: 10, poses: [{ s: -0.1 }, { y: 1, s: 0.1 }, { s: -0.1, x: -1 }, { y: 1, x: -1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ v: 'bulge', s: -1 }], { v: 'bulge', s: 0, k: 1 }, { v: 'bulge', s: 0.6, x: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'half', s: 0.3, e: 'w' }, { s: 0.4, y: 3, e: 'c', g: 1 }, { s: -0.2, g: 1, e: 'c' }, { s: 0 }] },
    hurt: { fps: 8, loop: false, poses: [{ s: -0.2, x: 1, e: 'x' }, { x: 1, e: 'x' }] },
    burrow: { fps: 10, loop: false, poses: [{ s: -0.2 }, { v: 'half', s: -0.2 }, { v: 'bulge', s: -1 }, { v: 'under' }] },
    under: { fps: 6, poses: [{ v: 'under' }, { v: 'under', k: 1 }] },
    emerge: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'bulge', s: 0.5 }, { v: 'half', s: 0.3, e: 'w' }, { s: 0.3, y: 2 }, {}] },
  },
  die: { pose: { e: 'x' }, poof: 'dust', inks: ['earth.4', 'earth.3', 'earth.2'] },
});

export default [mosslingSrc, wickMothSrc, jarMimicSrc, rootnoseSrc];
