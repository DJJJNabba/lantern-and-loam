/**
 * Ember Roots creatures (floors 41–50): dark bodies (ink, stone, slate) with `ember` glow as the accent — the glow
 * is the telegraph. ember_beetle (charge) · ash_puff (wander, flying fluff) · slag_spitter (ranged lob) ·
 * kindling_wyrm (burrow, breaches in an arc).
 */
import type { PixelCanvas } from '@/art/kit';
import { Mask } from '@/art/kit';
import { C, E, blob, curve, dots, eye, hold, monster, type Pose } from './lib';

const CHAR = ['ink.0', 'ink.1', 'ink.2', 'stone.1', 'stone.2'];

// ---------------------------------------------------------------------------------------------- ember beetle 24x16
/** g shell glow (0..2) · v 'charge' (head down, legs back) / 'flip' (stunned on its back) · t legs · x shift · e */
function emberBeetle(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, g = p.g ?? 0, t = p.t ?? 0, charge = p.v === 'charge';
  const by = 14.5, cx = 13 + dx;
  // legs
  for (let i = 0; i < 3; i++) {
    const lx = cx - 4 + i * 4, kick = (t + i) % 2;
    const fx = charge ? lx + 2 : lx - 1 + kick;
    c.line(Math.round(lx), Math.round(by - 2), Math.round(fx), Math.round(by + 0.5), 'ink.1');
  }
  // glowing abdomen underside
  const belly = E(c, cx + 1, by - 2.2, 6.4, 1.8);
  blob(c, belly, 'ember', { from: 0, to: g ? 3 : 1 });
  // lacquered shell
  const shell = E(c, cx + 0.5, by - 6, 7.4, 5.4).subtract(E(c, cx + 1, by + 1.5, 9, 3));
  blob(c, shell, CHAR, { ambient: 0.25, contrast: 1.2 });
  // shell seam and ember cracks
  c.line(Math.round(cx - 1), Math.round(by - 11), Math.round(cx + 2), Math.round(by - 3), 'ink.0');
  const cracks: Array<[number, number]> = [[-4, -7], [-3, -6], [4, -8], [5, -7], [5, -6], [-1, -4], [3, -4]];
  cracks.forEach(([x, y], i) => c.set(Math.round(cx + x), Math.round(by + y), g >= 2 ? (i % 2 ? 'ember.3' : 'ember.2') : g ? 'ember.2' : i < 3 ? 'ember.1' : 'ember.0'));
  if (g >= 2) dots(c, [[Math.round(cx - 2), Math.round(by - 9), 'ember.2'], [Math.round(cx + 3), Math.round(by - 10), 'ember.1'], [Math.round(cx + 1), Math.round(by - 7), 'ember.3']]);
  // gloss highlight on the lacquer
  dots(c, [[Math.round(cx - 3), Math.round(by - 9), 'stone.3'], [Math.round(cx - 2), Math.round(by - 10), 'stone.4']]);
  // head with a short horn, front-left
  const hx = cx - 7.5 + (charge ? -1 : 0), hy = by - 3.5 + (charge ? 1 : 0);
  const head = E(c, hx, hy, 2.6, 2.2).union(C(c, hx - 1.5, hy - 1, hx - 3.5, hy - 2.5 + (charge ? 2 : 0), 1, 0.5));
  blob(c, head, CHAR, { ambient: 0.3 });
  eye(c, Math.round(hx - 1), Math.round(hy - 0.5), p.e ?? 'o', { size: 1, dark: g ? 'ember.3' : 'ember.1' });
}

const beetleSrc = monster<Pose>({
  id: 'monster.ember_beetle', w: 24, h: 16, outlineInk: 'ink.0', outline: { color: 'ink.0' },
  meta: { shadowW: 16, light: { radius: 24, color: [1.0, 0.45, 0.2], intensity: 0.4 }, backVulnerable: true },
  draw: emberBeetle,
  anims: {
    idle: { fps: 3, poses: [{}, { t: 1 }] },
    move: { fps: 12, poses: [{ t: 0 }, { t: 1, x: -1 }, { t: 0, x: -1 }, { t: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ g: 1 }], { g: 2, e: 'w', x: 1 }, { g: 2, e: 'w', t: 1, x: 2 }) },
    attack: { fps: 14, loop: false, events: { 0: 'impact' }, poses: [{ v: 'charge', g: 1, t: 0 }, { v: 'charge', g: 1, t: 1, x: -1 }, { v: 'charge', t: 0 }, { v: 'charge', t: 1, x: -1 }] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1 }, { e: 'x' }] },
  },
  die: { pose: { e: 'x', g: 1 }, poof: 'spark', inks: ['ember.3', 'ember.2', 'ember.0'] },
});

// ---------------------------------------------------------------------------------------------- ash puff 16x16
/** k swell (0..2) · y lift · x shift · e eyes · t fluff phase */
function ashPuff(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, lift = p.y ?? 0, k = p.k ?? 0, t = p.t ?? 0;
  const r = 4.6 + k * 1.1, cx = 8 + dx, cy = 14.6 - lift - r;
  let m = E(c, cx, cy, r, r * 0.95);
  // scalloped fluff edge
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + t * 0.35;
    m = m.union(E(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, 1.3, 1.3));
  }
  blob(c, m, ['stone.1', 'stone.2', 'stone.3', 'mist.0', 'mist.2'], { ambient: 0.32 });
  // embers inside the fluff
  const sp: Array<[number, number]> = [[-2, 1], [2, 2], [1, -2], [-1, 3]];
  sp.forEach(([x, y], i) => c.set(Math.round(cx + x * (1 + k * 0.2)), Math.round(cy + y * (1 + k * 0.2)), k >= 2 ? 'ember.3' : k ? 'ember.2' : i % 2 ? 'ember.1' : 'ember.2'));
  if (k >= 2) {
    dots(c, [[Math.round(cx - 1), Math.round(cy + 1), 'ember.1'], [Math.round(cx), Math.round(cy + 2), 'ember.2']]);
  }
  // sleepy face
  const ey = Math.round(cy - 0.5);
  if (k >= 2) { dots(c, [[cx - 3, ey, 'ink.0'], [cx - 2, ey + 1, 'ink.0'], [cx + 1, ey + 1, 'ink.0'], [cx + 2, ey, 'ink.0']]); dots(c, [[cx - 4, ey + 2, 'ember.1'], [cx + 3, ey + 2, 'ember.1']]); }
  else { eye(c, cx - 3, ey, p.e ?? 'o', { size: 2 }); eye(c, cx + 1, ey, p.e ?? 'o', { size: 2 }); }
  c.set(cx - 1, ey + 3, 'stone.1');
}

const ashSrc = monster<Pose>({
  id: 'monster.ash_puff', w: 16, h: 16, meta: { shadowW: 10, flying: true, hover: 6 }, draw: ashPuff,
  anims: {
    idle: { fps: 3, poses: [{ t: 0 }, { t: 1, y: 1 }, { t: 2, y: 1 }, { t: 1 }] },
    move: { fps: 6, poses: [{ t: 0 }, { t: 1, y: 1 }, { t: 2, y: 2 }, { t: 1, y: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ k: 1 }], { k: 2, y: 0 }, { k: 2, t: 1, x: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ k: 1, x: 1 }, { k: 0, x: -3, e: 'c' }, { x: -2 }, {}] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1, y: 1 }, { e: 'x', y: 2 }] },
  },
  die: { pose: { k: 2 }, poof: 'dust', inks: ['mist.1', 'stone.3', 'stone.1'], r: 8 },
});

// ---------------------------------------------------------------------------------------------- slag spitter 24x16
/** g cheek glow (0..2) · v 'spit' (mouth open, glob) · t legs · x shift · e eyes · s squash */
function slagSpitter(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, g = p.g ?? 0, t = p.t ?? 0, sq = p.s ?? 0, spit = p.v === 'spit';
  const by = 14.5, cx = 14 + dx;
  // stubby legs
  for (const [lx, ph] of [[cx - 4, 0], [cx + 3, 1]] as const) {
    const up = (t + ph) % 2;
    dots(c, [[lx, by, 'slate.1'], [lx - 1, by + 1 - up, 'slate.1'], [lx + 1, by + 1, 'slate.0']]);
  }
  const ry = 3.6 * (1 + sq * 0.3);
  const body = E(c, cx, by - ry, 6.2, ry).union(C(c, cx + 5, by - 2, cx + 9, by - 0.5, 1.8, 0.8));
  blob(c, body, 'slate', { from: 0, to: 3, ambient: 0.28 });
  // bumpy back plates
  for (let i = 0; i < 4; i++) dots(c, [[Math.round(cx - 3 + i * 2.2), Math.round(by - 2 * ry + 0.5), 'stone.3'], [Math.round(cx - 3 + i * 2.2), Math.round(by - 2 * ry + 1.5), 'slate.1']]);
  // big head with cheeks
  const hx = cx - 7, hy = by - 4 - sq;
  const head = E(c, hx, hy, 3.6, 3);
  blob(c, head, 'slate', { from: 0, to: 4, ambient: 0.3 });
  const cheek = E(c, hx + 0.8, hy + 1.4, 1.8 + g * 0.6, 1.3 + g * 0.4);
  blob(c, cheek, g ? 'ember' : 'clay', { from: g ? Math.max(0, g - 1) : 0, to: g ? 3 : 1 });
  if (spit) {
    dots(c, [[Math.round(hx - 3), Math.round(hy + 0.5), 'ink.0'], [Math.round(hx - 4), Math.round(hy + 1), 'ink.0'], [Math.round(hx - 3), Math.round(hy + 1.5), 'ember.1']]);
    dots(c, [[Math.round(hx - 6), Math.round(hy - 1), 'ember.3'], [Math.round(hx - 5), Math.round(hy - 1), 'ember.2'], [Math.round(hx - 6), Math.round(hy), 'ember.2'], [Math.round(hx - 5), Math.round(hy), 'ember.1']]);
  } else c.hline(Math.round(hx - 3), Math.round(hx - 1), Math.round(hy + 1), 'slate.0');
  eye(c, Math.round(hx - 1.5), Math.round(hy - 1.5), p.e ?? 'o', { dark: 'ink.0', glint: g ? 'ember.3' : 'white' });
}

const slagSrc = monster<Pose>({
  id: 'monster.slag_spitter', w: 24, h: 16, meta: { shadowW: 16, muzzle: [-10, -11], projectile: 'fx.proj.slag_glob' }, draw: slagSpitter,
  anims: {
    idle: { fps: 3, poses: [{}, { s: -0.08 }] },
    move: { fps: 8, poses: [{ t: 0 }, { t: 1, x: -1 }, { t: 0, x: -1 }, { t: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ g: 1, s: 0.1 }], { g: 2, s: 0.2, e: 'w' }, { g: 2, s: 0.15, e: 'w', x: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'fire' }, poses: [{ g: 2, s: -0.15 }, { v: 'spit', g: 1, s: 0.2 }, { g: 0, x: 1 }, {}] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1, s: -0.15 }, { e: 'x' }] },
  },
  die: { pose: { e: 'x', g: 1 }, poof: 'spark', inks: ['ember.3', 'ember.1', 'slate.2'] },
});

// ---------------------------------------------------------------------------------------------- kindling wyrm 32x24
/** v 'under' (glowing crack line, k length 0..2, g bright) / 'arc' (breach, k 0..3) / 'up' (surfaced coil, t sway)
 * / 'flop' · e eyes · x shift */
function kindlingWyrm(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, v = p.v ?? 'up', k = p.k ?? 0, g = p.g ?? 0, t = p.t ?? 0;
  const gy = 21.5;
  if (v === 'under') {
    const len = 5 + k * 4;
    for (let x = -len; x <= len; x++) {
      const y = Math.round(gy + Math.sin(x * 0.9) * 0.8);
      const hot = g ? (Math.abs(x) < len - 2 ? 'ember.3' : 'ember.2') : Math.abs(x) % 3 ? 'ember.1' : 'ember.0';
      if (Math.abs(x) % 4 !== 3 || g) c.set(16 + dx + x, y, hot);
    }
    if (g) dots(c, [[16 + dx - 2, Math.round(gy - 2), 'ember.2'], [16 + dx + 3, Math.round(gy - 3), 'ember.1'], [16 + dx, Math.round(gy - 4), 'ember.3']]);
    // scorched lips of the crack
    for (const s of [-1, 1]) c.set(16 + dx + s * (len + 1), Math.round(gy), 'stone.0');
    return;
  }
  const body = new Mask(c.w, c.h);
  let head: [number, number];
  if (v === 'arc') {
    // breaching arc: out of the ground at the right, over, down toward the left
    const h = [5, 10, 14, 15][k];
    const span = [4, 8, 11, 12][k];
    curve(body, [16 + dx + span, gy + 1], [16 + dx, gy - h * 1.6], [16 + dx - span, gy - (k === 3 ? 0 : h * 0.3)], 2.6, 2.2);
    head = [16 + dx - span - 1, gy - (k === 3 ? 1 : h * 0.3) - 1];
  } else if (v === 'flop') {
    curve(body, [28 + dx, gy], [16 + dx, gy - 4 - t], [5 + dx, gy - 1], 2.4, 2.4);
    head = [4 + dx, gy - 2];
  } else {
    const sw = [0, 1, 0, -1][t];
    curve(body, [27 + dx, gy], [18 + dx, gy - 2], [13 + dx, gy - 3], 2.6, 2.6);
    curve(body, [13 + dx, gy - 3], [7 + dx + sw, gy - 5], [8 + dx + sw, gy - 11], 2.6, 2.4);
    head = [7 + dx + sw, gy - 12];
  }
  blob(c, body, CHAR, { ambient: 0.28, contrast: 1.15 });
  // ember seams between scales
  body.shrink(1).each((x, y) => { if ((x * 3 + y * 5) % 11 === 0) c.set(x, y, g ? 'ember.3' : 'ember.1'); });
  const hm = E(c, head[0], head[1], 3, 2.4).union(C(c, head[0], head[1] + 0.5, head[0] - 4, head[1] + 1, 1.6, 1));
  blob(c, hm, CHAR, { ambient: 0.3 });
  dots(c, [[Math.round(head[0] + 1), Math.round(head[1] - 2), 'stone.2'], [Math.round(head[0] + 2), Math.round(head[1] - 3), 'stone.3']]);
  eye(c, Math.round(head[0] - 1), Math.round(head[1] - 1), p.e ?? 'o', { size: 1, dark: g ? 'ember.3' : 'ember.2' });
  c.set(Math.round(head[0] - 4), Math.round(head[1] + 1), 'ember.1');
  if (v === 'arc' || v === 'up') {
    // broken ground where it left the floor
    const hole = E(c, v === 'arc' ? 16 + dx + [4, 8, 11, 12][k] : 27 + dx, gy + 1, 3, 1.2);
    blob(c, hole.subtract(body), 'stone', { from: 0, to: 2 });
    c.set(Math.round(v === 'arc' ? 16 + dx + [4, 8, 11, 12][k] : 27 + dx), Math.round(gy + 1), 'ember.2');
  }
}

const wyrmSrc = monster<Pose>({
  id: 'monster.kindling_wyrm', w: 32, h: 24, outlineInk: 'ink.0', outline: { color: 'ink.0' },
  meta: { shadowW: 20, burrows: 'soil', light: { radius: 26, color: [1.0, 0.45, 0.2], intensity: 0.35 } },
  draw: kindlingWyrm,
  anims: {
    under: { fps: 6, poses: [{ v: 'under', k: 0 }, { v: 'under', k: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ v: 'under', k: 1, g: 1 }], { v: 'under', k: 2, g: 1 }, { v: 'under', k: 2, g: 1, x: 1 }) },
    emerge: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'arc', k: 0, g: 1 }, { v: 'arc', k: 1, g: 1 }, { v: 'arc', k: 2 }, { v: 'arc', k: 3 }] },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'arc', k: 0, g: 1 }, { v: 'arc', k: 1, g: 1, e: 'w' }, { v: 'arc', k: 2 }, { v: 'arc', k: 3 }] },
    idle: { fps: 4, poses: [{ t: 0 }, { t: 1 }, { t: 2 }, { t: 3 }] },
    move: { fps: 8, poses: [{ v: 'flop', t: 0 }, { v: 'flop', t: 1, x: -1 }, { v: 'flop', t: 2, x: -1 }, { v: 'flop', t: 1 }] },
    burrow: { fps: 10, loop: false, poses: [{ v: 'arc', k: 2 }, { v: 'arc', k: 0 }, { v: 'under', k: 1, g: 1 }, { v: 'under', k: 0 }] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1 }, { e: 'x' }] },
  },
  die: { pose: { e: 'x' }, poof: 'spark', inks: ['ember.3', 'ember.1', 'stone.1'], r: 9 },
});

export default [beetleSrc, ashSrc, slagSrc, wyrmSrc];
