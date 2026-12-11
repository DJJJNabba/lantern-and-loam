/**
 * The Sleeping Deep creatures (floors 51–60): dreamlike and luminous — pale bodies (paper, mist, snow), plum and
 * indigo night colours, faint `moonsteel`, warm lantern light inside. hollow_stag (charge, sleeps) · lullmoth (haunt,
 * drowsy dust) · vein_knot (rooted ranged turret) · pale_leveret (hop + blink).
 */
import type { PixelCanvas } from '@/art/kit';
import { Mask } from '@/art/kit';
import { C, E, P, blob, curve, dots, eye, hold, isEmissive, monster, type Pose } from './lib';

// ---------------------------------------------------------------------------------------------- hollow stag 32x32
/** v 'sleep' / 'lower' (antlers lowered, tell) / 'charge' · t gait 0..3 · k inner light phase · g light strength ·
 * x shift · e eyes */
function hollowStag(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, t = p.t ?? 0, v = p.v ?? 'stand', g = p.g ?? 1, k = p.k ?? 0;
  const by = 30.5, low = v === 'lower' || v === 'charge' ? 1 : 0, sleep = v === 'sleep';
  const bx = 19 + dx, bodyY = by - 13;
  // legs: slender, pale; scrape lifts the front leg on the lower pose
  const legs: Array<[number, number, string]> = [[bx - 5, 0, 'mist.1'], [bx + 5, 2, 'mist.1'], [bx - 3, 1, 'mist.2'], [bx + 7, 3, 'mist.2']];
  legs.forEach(([lx, ph, col], i) => {
    const sw = v === 'charge' ? (i % 2 ? 3 : -3) : sleep ? 0 : Math.round(Math.sin(((t + ph) / 4) * Math.PI * 2) * 1.5);
    const lift = v === 'lower' && i === 2 && (p.k ?? 0) % 2 ? 3 : 0;
    c.line(Math.round(lx), bodyY + 3, Math.round(lx + sw), by - lift, col);
    c.line(Math.round(lx) + 1, bodyY + 3, Math.round(lx + sw) + 1, by - 1 - lift, col);
    c.set(Math.round(lx + sw), by - lift, 'wood.1'); c.set(Math.round(lx + sw) + 1, by - lift, 'wood.1');
  });
  // barrel body: hollow like a lantern
  const body = E(c, bx, bodyY, 8.4, 4.8);
  blob(c, body, 'mist', { from: 0, to: 4, ambient: 0.3 });
  // lantern window: lattice slats with warm light moving inside
  const win = E(c, bx + 0.5, bodyY + 0.5, 5.2, 2.8);
  const glowR = sleep ? ['earth.2', 'earth.3', 'clay.1'] : g >= 2 ? ['amber.2', 'amber.3', 'amber.4'] : ['amber.0', 'amber.1', 'amber.2'];
  const lx0 = bx - 3 + ((k % 4) * 2);
  win.each((x, y) => {
    const d = Math.abs(x - lx0) + Math.abs(y - bodyY) * 1.5;
    c.set(x, y, d < 2 ? glowR[2] : d < 4.5 ? glowR[1] : glowR[0]);
  });
  for (let x = Math.round(bx - 4); x <= bx + 5; x += 3) c.vline(x, Math.round(bodyY - 2), Math.round(bodyY + 3), 'paper.1');
  c.hline(Math.round(bx - 5), Math.round(bx + 5), Math.round(bodyY), 'paper.1');
  // neck + head (lowered when telegraphing)
  const hx = bx - 10 - (v === 'charge' ? 1 : 0), hy = sleep ? bodyY + 3 : low ? bodyY + 1 : bodyY - 6;
  const neck = C(c, bx - 6, bodyY - 1, hx + 2, hy + 1, 2.8, 2);
  const head = E(c, hx, hy, 2.8, 2.3).union(C(c, hx - 1, hy + 0.5, hx - 4.5, hy + (low ? 2.5 : 1.5), 1.7, 1.1));
  blob(c, neck, 'mist', { from: 0, to: 3, ambient: 0.3 });
  blob(c, head, 'mist', { from: 0, to: 4, ambient: 0.32 });
  c.set(Math.round(hx - 5), Math.round(hy + (low ? 2.5 : 1.5)), 'ink.1');
  // root antlers with lichen; swung forward when lowered
  const ant = new Mask(c.w, c.h);
  const ax = hx + 1, ay = hy - 1.5;
  const fw = low ? -1 : sleep ? 0.4 : 0; // forward lean
  curve(ant, [ax, ay], [ax + 3 + fw * 6, ay - 6 - fw * -3], [ax + 1 + fw * 12, ay - 11 - fw * -7], 0.9, 0.6);
  curve(ant, [ax + 2 + fw * 4, ay - 5 + fw * 2], [ax + 6 + fw * 5, ay - 6 - fw * -2], [ax + 8 + fw * 8, ay - 9 - fw * -5], 0.8, 0.5);
  curve(ant, [ax - 1, ay], [ax - 3 + fw * 6, ay - 5 - fw * -3], [ax - 2 + fw * 11, ay - 9 - fw * -7], 0.8, 0.5);
  blob(c, ant, 'wood', { from: 1, to: 4 });
  const ab = ant.bounds();
  if (ab) dots(c, [[ab.x + 1, ab.y + 2, 'moss.4'], [ab.x + ab.w - 2, ab.y + 1, 'moss.5'], [ab.x + Math.round(ab.w / 2), ab.y + 4, 'moss.4']]);
  // eye
  if (sleep) c.hline(Math.round(hx - 1), Math.round(hx), Math.round(hy - 0.5), 'mist.0');
  else eye(c, Math.round(hx - 1), Math.round(hy - 1), p.e ?? 'o', { size: 1, dark: g >= 2 ? 'amber.3' : 'ink.0' });
  // short tail
  dots(c, [[Math.round(bx + 8), Math.round(bodyY - 3), 'mist.3'], [Math.round(bx + 9), Math.round(bodyY - 3), 'mist.4']]);
  if (sleep) dots(c, [[Math.round(hx - 2), Math.round(hy - 6 - (k % 2)), 'mist.3'], [Math.round(hx - 4), Math.round(hy - 8 - (k % 2)), 'mist.2']]);
}

const stagSrc = monster<Pose>({
  id: 'monster.hollow_stag', w: 32, h: 32,
  meta: { shadowW: 22, light: { radius: 36, color: [1.0, 0.75, 0.45], intensity: 0.45, flicker: 0.1 } },
  draw: hollowStag,
  anims: {
    sleep: { fps: 2, poses: [{ v: 'sleep', k: 0 }, { v: 'sleep', k: 1 }] },
    wake: { fps: 6, loop: false, poses: [{ v: 'sleep' }, { v: 'stand', g: 1, e: 'w' }, { v: 'stand', g: 2 }] },
    idle: { fps: 3, poses: [{ k: 0 }, { k: 1 }, { k: 2 }, { k: 3 }] },
    move: { fps: 8, poses: [{ t: 0, k: 1 }, { t: 1, k: 1 }, { t: 2, k: 2 }, { t: 3, k: 2 }] },
    windup: { fps: 8, loop: false, poses: hold([{ v: 'lower', g: 1, k: 0 }], { v: 'lower', g: 2, k: 1 }, { v: 'lower', g: 2, k: 2, x: 1 }) },
    attack: { fps: 12, loop: false, events: { 0: 'impact' }, poses: [{ v: 'charge', g: 2, t: 0 }, { v: 'charge', g: 2, t: 1 }, { v: 'charge', g: 2, t: 2 }, { v: 'charge', g: 2, t: 3 }] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1, g: 2 }, { e: 'x' }] },
  },
  die: { pose: { v: 'sleep' }, poof: 'leaf', inks: ['amber.3', 'moss.4', 'wood.2'], r: 10 },
});

// ---------------------------------------------------------------------------------------------- lullmoth 32x24
/** t beat (0 raised, 1 spread, 2 lowered) · v 'hush' (wings folded upright, the tell) / 'burst' (wings flung, dust)
 * · k fade (0..4) · y lift · x shift · e eyes */
function lullmoth(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, lift = p.y ?? 0, v = p.v, k = p.k ?? 0;
  if (k >= 4) { dots(c, [[16 + dx, 14 - lift, 'moonsteel.3'], [14 + dx, 12 - lift, 'moonsteel.2']]); return; }
  const cx = 16 + dx, top = 6 - lift;
  const shapes: Record<string, { f: Array<[number, number]>; h: Array<[number, number]> }> = {
    raised: { f: [[15.5, top + 5], [8, top - 4], [3, top - 3], [4, top + 4], [15.5, top + 8]], h: [[15.5, top + 8], [7, top + 9], [7, top + 13], [11, top + 15], [15.5, top + 12]] },
    spread: { f: [[15.5, top + 4], [5, top - 1], [0.5, top + 3], [2, top + 9], [15.5, top + 9]], h: [[15.5, top + 8], [5, top + 10], [5, top + 14], [10, top + 16], [15.5, top + 12]] },
    lowered: { f: [[15.5, top + 5], [2, top + 5], [0.5, top + 10], [4, top + 12], [15.5, top + 10]], h: [[15.5, top + 9], [6, top + 12], [6, top + 16], [11, top + 17], [15.5, top + 13]] },
    hush: { f: [[15.5, top + 6], [12, top - 5], [10, top - 5], [10.5, top + 3], [15.5, top + 9]], h: [[15.5, top + 8], [12, top + 8], [12.5, top + 12], [15.5, top + 12]] },
    burst: { f: [[15.5, top + 4], [3, top - 5], [0, top + 1], [1, top + 8], [15.5, top + 9]], h: [[15.5, top + 8], [4, top + 10], [3, top + 15], [9, top + 17], [15.5, top + 12]] },
  };
  const key = v === 'hush' || v === 'burst' ? v : ['raised', 'spread', 'lowered'][p.t ?? 1];
  const sh = shapes[key];
  const fore = P(c, sh.f.map(([x, y]) => [x + dx, y] as [number, number]));
  const hind = P(c, sh.h.map(([x, y]) => [x + dx, y] as [number, number]));
  const mirror = (m: Mask): Mask => m.union(m.flipX().shift(2 * dx, 0));
  const F = mirror(fore), H = mirror(hind);
  blob(c, H, 'plum', { from: 0, to: 3, ambient: 0.35 });
  blob(c, F, 'plum', { from: 1, to: 4, ambient: 0.4 });
  // indigo band and moon spots on the forewings
  const fb = fore.bounds();
  if (fb) {
    for (const s of [1, -1]) {
      const X = (x: number): number => (s > 0 ? x : 31 - x + 2 * dx);
      const bxp = fb.x + Math.round(fb.w * 0.35), byp = fb.y + Math.round(fb.h * 0.5);
      if (key !== 'hush') {
        dots(c, [[X(bxp), byp, 'moonsteel.3'], [X(bxp + (s > 0 ? 1 : 1)), byp, 'moonsteel.2'], [X(bxp), byp + 1, 'moonsteel.1']]);
        c.line(X(fb.x + 2), fb.y + fb.h - 2, X(fb.x + fb.w - 2), fb.y + fb.h - 1, 'indigo.3');
      } else c.line(X(fb.x + 1), fb.y + 2, X(fb.x + 2), fb.y + fb.h - 2, 'indigo.3');
    }
  }
  // fluffy pale body, feathery antennae, dark eyes
  const body = C(c, cx, top + 5, cx, top + 14, 2.2, 1.4);
  blob(c, body, 'paper', { from: 0, to: 3 });
  c.hline(cx - 1, cx, top + 9, 'paper.0'); c.hline(cx - 1, cx, top + 11, 'paper.0');
  const head = E(c, cx, top + 3.5, 1.8, 1.6);
  blob(c, head, 'paper', { from: 1, to: 4 });
  if (p.e === 'x') dots(c, [[cx - 2, top + 4, 'plum.0'], [cx + 1, top + 4, 'plum.0']]);
  else dots(c, [[cx - 2, top + 3, 'ink.0'], [cx - 2, top + 4, 'ink.0'], [cx + 1, top + 3, 'ink.0'], [cx + 1, top + 4, 'ink.0']]);
  dots(c, [[cx - 2, top + 1, 'paper.3'], [cx - 3, top, 'paper.4'], [cx - 4, top - 1, 'paper.3'], [cx - 5, top - 1, 'paper.2'], [cx + 1, top + 1, 'paper.3'], [cx + 2, top, 'paper.4'], [cx + 3, top - 1, 'paper.3'], [cx + 4, top - 1, 'paper.2']]);
  // drowsy dust shed on the burst
  if (v === 'burst') dots(c, [[2 + dx, top + 12, 'moonsteel.3'], [5 + dx, top + 18, 'moonsteel.2'], [29 + dx, top + 13, 'moonsteel.3'], [26 + dx, top + 18, 'moonsteel.2'], [16 + dx, top + 19, 'moonsteel.3'], [9 + dx, top + 20, 'plum.4'], [23 + dx, top + 20, 'plum.4']]);
}
function lullAlpha(c: PixelCanvas, p: Pose): void {
  const k = p.k ?? 0;
  const m = c.mask(), edge = m.edge();
  m.each((x, y) => {
    const v = c.get(x, y);
    const a = (isEmissive(v) ? 255 : edge.has(x, y) ? 150 : 235) * (1 - k * 0.22);
    c.setAlpha(x, y, Math.round(a));
  });
}

const lullSrc = monster<Pose>({
  id: 'monster.lullmoth', w: 32, h: 24, meta: { shadowW: 14, flying: true, hover: 12, translucent: true }, draw: lullmoth, after: lullAlpha,
  anims: {
    idle: { fps: 5, poses: [{ t: 0, y: 1 }, { t: 1, y: 2 }, { t: 2, y: 1 }, { t: 1 }] },
    move: { fps: 7, poses: [{ t: 0, y: 1 }, { t: 1, y: 2 }, { t: 2, y: 1 }, { t: 1 }] },
    windup: { fps: 8, loop: false, poses: hold([{ t: 0, y: 1 }], { v: 'hush', y: 2 }, { v: 'hush', y: 1 }) },
    attack: { fps: 10, loop: false, events: { 1: 'fire' }, poses: [{ v: 'hush', y: 1 }, { v: 'burst', y: 1 }, { v: 'burst' }, { t: 1 }] },
    hurt: { fps: 8, loop: false, poses: [{ t: 2, e: 'x', x: 1, k: 1 }, { t: 1, e: 'x' }] },
    fade: { fps: 8, loop: false, poses: [{ t: 1, k: 1 }, { t: 1, k: 2 }, { t: 1, k: 3 }, { k: 4 }] },
    appear: { fps: 8, loop: false, poses: [{ k: 4 }, { t: 1, k: 3 }, { t: 1, k: 2 }, { t: 1, k: 1 }, { t: 1 }] },
  },
  die: { pose: { t: 1, e: 'x' }, poof: 'mote', inks: ['moonsteel.3', 'plum.4', 'plum.2'], r: 10 },
});

// ---------------------------------------------------------------------------------------------- vein knot 24x24
/** g veins lit (0 none, 1 roots, 2 trunk, 3 crown + tips flare) · v 'fling' (crown burst) · k shimmer · e eyes */
function veinKnot(c: PixelCanvas, p: Pose): void {
  const g = p.g ?? 0, k = p.k ?? 0, dx = p.x ?? 0;
  const cx = 12 + dx, by = 22.5;
  // splayed roots on the floor
  const roots = new Mask(c.w, c.h);
  curve(roots, [cx - 2, by - 3], [cx - 6, by - 1], [cx - 10, by], 1.4, 0.7);
  curve(roots, [cx + 2, by - 3], [cx + 6, by - 1], [cx + 10, by - 0.5], 1.4, 0.7);
  curve(roots, [cx, by - 2], [cx - 1, by], [cx - 3, by + 1], 1.2, 0.7);
  blob(c, roots, 'iron', { from: 0, to: 2 });
  // braided strands of four metals, twisting
  const strands: Array<[string, number]> = [['iron', 0], ['copper', 1.6], ['straw', 3.2], ['silver', 4.7]];
  for (const [ramp, ph] of strands) {
    const m = new Mask(c.w, c.h);
    for (let y = 7; y <= by - 2; y++) {
      const u = (y - 7) / (by - 9);
      const x = cx + Math.sin(y * 0.45 + ph) * (2 + u * 2.6) + (ramp === 'copper' ? u : ramp === 'silver' ? -u : 0);
      m.addEllipse(x, y, 1.5 + u * 0.8, 0.9);
    }
    blob(c, m, ramp, { from: 0, to: ramp === 'straw' ? 3 : 3, ambient: 0.32 });
  }
  // knotted crown with ore points
  const crown = E(c, cx - 0.5, 7, 4.6, 3.4).union(E(c, cx + 2.5, 8, 2.6, 2.4)).union(E(c, cx - 3.5, 8.5, 2.2, 2));
  blob(c, crown, 'iron', { from: 0, to: 3, ambient: 0.3 });
  const tips: Array<[number, number, number]> = [[-5, 6, -2], [-2, 3, -1], [1, 2, 1], [4, 5, 2]];
  for (const [x, y, lean] of tips) {
    const tip = P(c, [[cx + x - 1, y + 2], [cx + x + lean, y - 3 - (p.v === 'fling' ? 1 : 0)], [cx + x + 1.5, y + 2]]);
    blob(c, tip, g >= 3 ? 'moonsteel' : 'silver', { from: 0, to: 3 });
  }
  // moonsteel veins, lit from the roots up in sequence
  const vein = (y0: number, y1: number, lit: boolean): void => {
    for (let y = y0; y <= y1; y++) {
      const x = Math.round(cx + Math.sin(y * 0.5 + 0.8) * 2.2);
      c.set(x, y, lit ? ((y + k) % 3 ? 'moonsteel.3' : 'spirit.3') : 'moonsteel.1');
    }
  };
  vein(15, by - 2, g >= 1); vein(9, 14, g >= 2); vein(4, 8, g >= 3);
  // two calm eyes in the knot
  eye(c, cx - 3, 8, p.e ?? 'o', { size: 1, dark: g >= 3 ? 'spirit.3' : 'ink.0' });
  eye(c, cx + 1, 8, p.e ?? 'o', { size: 1, dark: g >= 3 ? 'spirit.3' : 'ink.0' });
  if (p.v === 'fling') dots(c, [[cx - 8, 1, 'moonsteel.3'], [cx, 0, 'spirit.3'], [cx + 8, 1, 'moonsteel.3'], [cx - 6, 3, 'silver.3'], [cx + 6, 3, 'silver.3']]);
}

const knotSrc = monster<Pose>({
  id: 'monster.vein_knot', w: 24, h: 24, meta: { shadowW: 18, rooted: true, muzzle: [0, -20], projectile: 'fx.proj.ore_shard' }, draw: veinKnot,
  anims: {
    idle: { fps: 3, poses: [{ k: 0 }, { k: 1 }, { k: 2 }] },
    move: { fps: 3, poses: [{ k: 0 }, { k: 1 }, { k: 2 }, { k: 1 }] },
    windup: { fps: 6, loop: false, poses: hold([{ g: 1 }, { g: 2 }], { g: 3, k: 0 }, { g: 3, k: 1 }) },
    attack: { fps: 10, loop: false, events: { 1: 'fire' }, poses: [{ g: 3 }, { v: 'fling', g: 3 }, { g: 1 }, {}] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1 }, { e: 'x' }] },
  },
  die: { pose: { e: 'x' }, poof: 'shard', inks: ['silver.3', 'moonsteel.2', 'iron.1'], r: 9 },
});

// ---------------------------------------------------------------------------------------------- pale leveret 16x16
/** v 'flat' (ears flattened, the tell) / 'leap' (stretched) · k blink stage (0..3: shimmer, motes, gone) · s squash
 * · y lift · x shift · e eyes */
function leveret(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, lift = p.y ?? 0, sq = p.s ?? 0, v = p.v, k = p.k ?? 0;
  if (k >= 3) { dots(c, [[7 + dx, 9, 'moonsteel.3'], [10 + dx, 7, 'snow.3'], [5 + dx, 12, 'moonsteel.2']]); return; }
  const by = 14.6 - lift, leap = v === 'leap';
  const ry = 3.2 * (1 + sq * 0.3), rx = (leap ? 5.2 : 4.4) * (1 - sq * 0.15);
  const cx = 9.5 + dx;
  const body = E(c, cx, by - ry, rx, ry).union(E(c, cx + 3, by - ry * 0.7, 2.4, ry * 0.7));
  const hx = cx - (leap ? 5 : 4), hy = by - ry * 2 + (leap ? 1.5 : 0.5);
  const head = E(c, hx, hy, 2.7, 2.3);
  // ears: upright, or flattened back along the body
  const flat = v === 'flat' || leap;
  const ears = flat ? C(c, hx + 0.5, hy - 1.5, hx + 6.5, hy - 2.5, 1.1, 0.7).union(C(c, hx + 0.5, hy - 1, hx + 5.5, hy - 1.3, 1, 0.6))
    : C(c, hx + 0.5, hy - 1.5, hx + 1.5, hy - 7, 1.1, 0.8).union(C(c, hx + 1.8, hy - 1.5, hx + 3.8, hy - 6.5, 1, 0.7));
  blob(c, ears, 'snow', { from: 0, to: 3 });
  if (!flat) dots(c, [[Math.round(hx + 1), Math.round(hy - 4), 'plum.4'], [Math.round(hx + 1), Math.round(hy - 5), 'plum.4']]);
  blob(c, body.union(head), 'snow', { from: 0, to: 3, ambient: 0.32 });
  // feet + tail puff
  dots(c, [[Math.round(cx - 2), Math.round(by), 'mist.1'], [Math.round(cx + 3), Math.round(by), 'mist.1'], [Math.round(cx + rx + 0.5), Math.round(by - ry * 1.3), 'white']]);
  // big ink-dark eye with a moon glint
  const ex = Math.round(hx - 1.5), ey = Math.round(hy - 1);
  if (p.e === 'x') dots(c, [[ex, ey + 1, 'indigo.1'], [ex + 1, ey, 'indigo.1']]);
  else { c.rect(ex, ey, 2, 2, 'indigo.0'); c.set(ex, ey, p.e === 'w' ? 'moonsteel.3' : 'snow.3'); }
  c.set(Math.round(hx - 3), Math.round(hy + 0.5), 'blossom.3');
}
function leveretAlpha(c: PixelCanvas, p: Pose): void {
  const k = p.k ?? 0;
  if (!k) return;
  const m = c.mask();
  m.each((x, y) => { if ((x + y + k) % (k === 1 ? 3 : 2) === 0 && !isEmissive(c.get(x, y))) c.setAlpha(x, y, k === 1 ? 140 : 60); });
  if (k === 2) dots(c, [[3, 4, 'moonsteel.3'], [13, 6, 'moonsteel.2'], [2, 12, 'snow.3'], [14, 12, 'moonsteel.3']]);
}

const leveretSrc = monster<Pose>({
  id: 'monster.pale_leveret', w: 16, h: 16, meta: { shadowW: 10 }, draw: leveret, after: leveretAlpha,
  anims: {
    idle: { fps: 3, poses: [{}, { s: -0.06 }, {}, { e: 'c' }] },
    move: { fps: 10, poses: [{ s: -0.3 }, { v: 'leap', y: 3, s: 0.1 }, { v: 'leap', y: 4 }, { s: -0.1, y: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ v: 'flat', s: -0.15 }], { v: 'flat', s: -0.3, e: 'w' }, { v: 'flat', s: -0.3, e: 'w', x: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ v: 'leap', y: 3, x: -1 }, { v: 'leap', y: 4, x: -3 }, { s: -0.3, x: -3 }, { x: -2 }] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1, s: -0.2 }, { e: 'x' }] },
    blink: { fps: 12, loop: false, events: { 3: 'blink' }, poses: [{ v: 'flat', k: 1 }, { k: 2 }, { k: 3 }, { k: 3 }, { k: 2 }, { k: 1 }, {}] },
  },
  die: { pose: { e: 'x', s: -0.2 }, poof: 'mote', inks: ['snow.3', 'moonsteel.3', 'moonsteel.1'] },
});

export default [stagSrc, lullSrc, knotSrc, leveretSrc];
