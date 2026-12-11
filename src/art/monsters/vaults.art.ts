/**
 * Lantern Vaults creatures (floors 21–30): lantern motifs on deep-blue dark — wax, bronze bells, carved stone
 * lantern-boxes, and the dark itself. gloom_wisp (haunt, translucent) · tallow_crawler (chase, lit wick) ·
 * cairn_sentinel (charge/roll, dormant lantern window) · bell_hermit (ranged sound rings).
 */
import { PixelCanvas } from '@/art/kit';
import { C, E, P, R, blob, dots, eye, hold, isEmissive, monster, type Pose } from './lib';

// ---------------------------------------------------------------------------------------------- gloom wisp 16x24
/** t tail sway (0..3) · g dark tell (0..2: darker, larger, eyes blaze) · k fade (0 solid .. 4 gone) · y lift · x shift · e */
function gloomWisp(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, lift = p.y ?? 0, g = p.g ?? 0, k = p.k ?? 0;
  if (k >= 4) { c.set(8 + dx, 16 - lift, 'spirit.1'); return; }
  const sway = [0, 1.5, 0, -1.5][p.t ?? 0];
  const grow = g * 0.7 - k * 0.6;
  const by = 21 - lift;
  const body = E(c, 8 + dx, by - 4.5, 5 + grow, 4.8 + grow * 0.6);
  const tail = C(c, 8 + dx, by - 7, 8 + dx + sway, by - 17 - g, 4 + grow * 0.5, 0.6);
  let m = body.union(tail);
  // tattered hem: three soft points along the bottom
  for (const hx of [-3, 0, 3]) m = m.union(C(c, 8 + dx + hx, by - 2, 8 + dx + hx * 1.2, by + 0.6, 1.3, 0.5));
  blob(c, m, 'indigo', { from: 0, to: g ? 2 : 3, ambient: 0.3, bias: g ? -0.15 : 0 });
  // emissive core (the bit of a lantern it swallowed) and eyes
  const cy = Math.round(by - 4), cx = 8 + dx;
  if (g < 2) dots(c, [[cx - 1, cy, 'spirit.1'], [cx, cy, 'spirit.2'], [cx - 1, cy + 1, 'spirit.0'], [cx, cy + 1, 'spirit.1']]);
  else c.set(cx, cy, 'spirit.0');
  const ey = Math.round(by - 8 - g * 0.5);
  if (p.e === 'x') dots(c, [[cx - 3, ey, 'mist.2'], [cx - 2, ey + 1, 'mist.2'], [cx + 1, ey, 'mist.2'], [cx + 2, ey + 1, 'mist.2']]);
  else if (g) dots(c, [[cx - 3, ey, 'spirit.3'], [cx - 2, ey, 'spirit.3'], [cx + 1, ey, 'spirit.3'], [cx + 2, ey, 'spirit.3'], [cx - 3, ey - 1, 'spirit.1'], [cx + 2, ey - 1, 'spirit.1']]);
  else dots(c, [[cx - 3, ey, 'mist.4'], [cx - 3, ey + 1, 'mist.3'], [cx + 1, ey, 'mist.4'], [cx + 1, ey + 1, 'mist.3']]);
}
/** Translucency: body 200 (tell 240) minus fade, edges thinner; emissive core and eyes stay solid. */
function wispAlpha(c: PixelCanvas, p: Pose): void {
  const k = p.k ?? 0, g = p.g ?? 0;
  const base = (g ? 235 : 190) * (1 - k * 0.22);
  const m = c.mask(), edge = m.edge();
  m.each((x, y) => {
    const v = c.get(x, y);
    if (isEmissive(v)) { c.setAlpha(x, y, Math.round(255 * (1 - k * 0.2))); return; }
    c.setAlpha(x, y, Math.round(base * (edge.has(x, y) ? 0.55 : 1)));
  });
}

const gloomWispSrc = monster<Pose>({
  id: 'monster.gloom_wisp', w: 16, h: 24, outlineInk: 'ink.0', after: wispAlpha,
  meta: { shadowW: 8, flying: true, hover: 8, translucent: true, light: { radius: 18, color: [0.4, 0.8, 0.9], intensity: 0.35 } },
  draw: gloomWisp, outline: { color: 'ink.0' },
  anims: {
    idle: { fps: 5, poses: [{ t: 0 }, { t: 1, y: 1 }, { t: 2, y: 1 }, { t: 3 }] },
    move: { fps: 8, poses: [{ t: 1 }, { t: 2, y: 1 }, { t: 3, y: 1 }, { t: 0 }] },
    windup: { fps: 10, loop: false, poses: hold([{ g: 1, t: 0 }], { g: 2, t: 1, y: 1 }, { g: 2, t: 3, y: 1, x: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ g: 2, t: 2, x: -1 }, { g: 1, t: 1, x: -3, y: 1 }, { t: 0, x: -2 }, { t: 3 }] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', x: 1, k: 1 }, { e: 'x', k: 0.5 }] },
    fade: { fps: 8, loop: false, poses: [{ k: 1 }, { k: 2 }, { k: 3 }, { k: 4 }] },
    appear: { fps: 8, loop: false, poses: [{ k: 4 }, { k: 3 }, { k: 2 }, { k: 1 }, {}] },
  },
  die: { pose: { e: 'x', k: 1 }, poof: 'mote', inks: ['spirit.3', 'spirit.1', 'indigo.3'] },
});

// ---------------------------------------------------------------------------------------------- tallow crawler 24x16
/** g wick flare (0..2) · v 'melt' (softened in light) · t crawl phase · x shift · e eyes · s squash */
function tallowCrawler(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, g = p.g ?? 0, melt = p.v === 'melt', t = p.t ?? 0, sq = (p.s ?? 0) + (melt ? -0.35 : 0);
  const cx = 12 + dx, by = 22.5;
  const pool = E(c, cx + 1, by - 1, 9 + (melt ? 1.5 : 0) + (t % 2) * 0.5, 2);
  const ry = 4.6 * (1 + sq * 0.35), rx = 6 * (1 - sq * 0.15);
  const mound = E(c, cx, by - 1.5 - ry, rx, ry).union(E(c, cx + 3.5, by - 1 - ry * 0.7, 3.2, ry * 0.7));
  blob(c, pool.union(mound), 'paper', { from: 1, to: 4, ambient: 0.35 });
  // drips running down the front
  for (const [x0, len] of [[-3, 3], [0, 2], [2, 3]] as const) {
    const x = Math.round(cx + x0), y0 = Math.round(by - 2 - ry * 1.2);
    c.vline(x, y0, y0 + len, 'paper.4');
    c.set(x, y0 + len + 1, 'straw.4');
  }
  // the candle stub on its back
  const top = Math.round(by - 1.5 - 2 * ry);
  const stub = R(c, Math.round(cx + 2), top - 3, 3, 4);
  blob(c, stub, 'paper', { from: 2, to: 4, flat: 1 });
  c.set(Math.round(cx + 3), top - 4, 'ink.1');
  const fx = Math.round(cx + 3), fy = top - 5;
  if (g >= 1) {
    const h = g >= 2 ? 6 : 4;
    const flame = C(c, fx, fy, fx - (t % 2), fy - h, 1.6, 0.5);
    blob(c, flame, 'amber', { from: 1, to: 4 });
    dots(c, [[fx, fy, 'amber.4'], [fx, fy - 1, 'amber.4']]);
    if (g >= 2) dots(c, [[fx - 3, fy - 3, 'amber.3'], [fx + 3, fy - 5, 'amber.2']]);
  } else if (!melt) dots(c, [[fx, fy, 'amber.3'], [fx, fy - 1, 'amber.4'], [fx, fy - 2, 'amber.2']]);
  else c.set(fx, fy, 'amber.2');
  // face: sleepy wax eyes; glare when lit
  const ex = Math.round(cx - 4), ey = Math.round(by - 1.5 - ry - 0.5);
  if (melt) dots(c, [[ex, ey + 1, 'earth.3'], [ex + 1, ey + 1, 'earth.3'], [ex + 3, ey + 1, 'earth.3'], [ex + 4, ey + 1, 'earth.3']]);
  else { eye(c, ex, ey, p.e ?? 'o', { dark: 'earth.1', glint: 'amber.4' }); eye(c, ex + 3, ey, p.e ?? 'o', { dark: 'earth.1', glint: 'amber.4' }); }
  if (g) dots(c, [[ex - 1, ey - 1, 'earth.2'], [ex + 4, ey - 1, 'earth.2']]);
}

const tallowSrc = monster<Pose>({
  id: 'monster.tallow_crawler', w: 24, h: 24,
  meta: { shadowW: 16, light: { radius: 30, color: [1.0, 0.7, 0.35], intensity: 0.45, flicker: 0.3 } },
  draw: tallowCrawler,
  anims: {
    idle: { fps: 3, poses: [{}, { s: -0.06 }] },
    move: { fps: 6, poses: [{ t: 0 }, { t: 1, s: -0.1 }, { t: 0, x: -1 }, { t: 1, s: 0.08, x: -1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ g: 1, s: 0.1 }], { g: 2, s: 0.18, e: 'w' }, { g: 2, s: 0.14, t: 1, x: 1, e: 'w' }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ g: 1, s: -0.2, x: 1 }, { g: 1, s: 0.1, x: -4, e: 'w' }, { s: -0.15, x: -3 }, { x: -1 }] },
    hurt: { fps: 8, loop: false, poses: [{ e: 'x', s: -0.2, x: 1 }, { e: 'x' }] },
    melt: { fps: 3, poses: [{ v: 'melt' }, { v: 'melt', t: 1 }] },
  },
  die: { pose: { v: 'melt' }, poof: 'wax', inks: ['paper.4', 'paper.2', 'straw.2'] },
});

// ---------------------------------------------------------------------------------------------- cairn sentinel 24x24
/** v 'dormant' (window dark) / 'roll' (tucked ball, t = rotation 0..3) / 'stun' · k shuffle (0..2) · g window
 * blaze · e eyes (window glow pattern) */
function cairnSentinel(c: PixelCanvas, p: Pose): void {
  const v = p.v ?? 'awake', g = p.g ?? 0, k = p.k ?? 0, dx = p.x ?? 0;
  if (v === 'roll') {
    const t = p.t ?? 0, cx = 12 + dx, cy = 15.5;
    const ball = E(c, cx, cy, 7.5, 7.5);
    blob(c, ball, 'stone', { from: 1, to: 4, ambient: 0.3 });
    // seams between the tucked stones, rotating
    for (let i = 0; i < 3; i++) {
      const a = (t * Math.PI) / 6 + (i * Math.PI * 2) / 3;
      c.line(Math.round(cx), Math.round(cy), Math.round(cx + Math.cos(a) * 7), Math.round(cy + Math.sin(a) * 7), 'stone.1');
    }
    const a = (t * Math.PI) / 6 + Math.PI / 3;
    const wx = Math.round(cx + Math.cos(a) * 3.5), wy = Math.round(cy + Math.sin(a) * 3.5);
    dots(c, [[wx, wy, 'amber.3'], [wx + 1, wy, 'amber.2']]);
    dots(c, [[Math.round(cx - 3), Math.round(cy - 4), 'moss.4'], [Math.round(cx - 2), Math.round(cy - 4), 'moss.3']]);
    return;
  }
  const stun = v === 'stun';
  const off = (i: number): number => (k === 0 ? 0 : (i % 2 ? 1 : -1) * (k === 1 ? 1 : -1)) + (stun ? (i - 1) * 1.2 : 0);
  const stone = (i: number, cy: number, rx: number, ry: number): ReturnType<typeof E> => {
    const m = E(c, 12 + dx + off(i), cy, rx, ry);
    blob(c, m, 'stone', { from: 1, to: 5, ambient: 0.3, flat: 0.4 });
    // lit top rim, dark south rim (¾ view cue)
    return m;
  };
  stone(0, 19.8, 7.6, 3.6);
  dots(c, [[5 + dx, 20, 'moss.3'], [6 + dx, 21, 'moss.2'], [18 + dx, 21, 'moss.3']]);
  stone(1, 14.6, 6, 3);
  // shrine rope with paper tassels around the middle stone
  const ry = 15 + 0;
  for (let x = 7; x <= 17; x++) c.set(x + dx + off(1), ry + (x % 3 === 0 ? 1 : 0), x % 2 ? 'straw.2' : 'straw.3');
  dots(c, [[9 + dx + off(1), ry + 2, 'paper.4'], [9 + dx + off(1), ry + 3, 'paper.3'], [15 + dx + off(1), ry + 2, 'paper.4'], [15 + dx + off(1), ry + 3, 'paper.3']]);
  // top stone = a lantern firebox with a carved window
  const top = R(c, 8 + dx + off(2), 6, 9, 6);
  blob(c, top.union(E(c, 12.5 + dx + off(2), 6.5, 4.5, 1.5)), 'stone', { from: 1, to: 5, flat: 1, ambient: 0.3 });
  const wx = 10 + dx + off(2), wy = 8;
  const lit = v !== 'dormant';
  c.rect(wx, wy, 5, 3, lit ? (g ? 'amber.3' : 'amber.1') : 'ink.0');
  if (lit) {
    // two "eyes" in the window glow
    const eyeInk = p.e === 'x' ? 'amber.0' : g ? 'amber.4' : 'amber.3';
    c.set(wx + 1, wy + 1, eyeInk); c.set(wx + 3, wy + 1, eyeInk);
    if (g) { c.set(wx + 2, wy + 2, 'amber.4'); c.hline(wx, wx + 4, wy, 'amber.2'); }
  } else c.set(wx + 1, wy + 1, 'stone.1');
  // cap stone (roof of the lantern)
  const cap = E(c, 12.5 + dx + off(3), 4.2, 5, 1.8);
  blob(c, cap, 'stone', { from: 2, to: 5, flat: 1 });
  c.set(12 + dx + off(3), 2, 'stone.4');
  if (stun) dots(c, [[6, 1, 'straw.4'], [7, 2, 'straw.3'], [18, 0, 'straw.4'], [19, 1, 'straw.3'], [13, 0, 'paper.4']]);
}

const cairnSrc = monster<Pose>({
  id: 'monster.cairn_sentinel', w: 24, h: 24,
  meta: { shadowW: 16, light: { radius: 22, color: [1.0, 0.7, 0.35], intensity: 0.35 } },
  draw: cairnSentinel,
  anims: {
    dormant: { fps: 1, poses: [{ v: 'dormant' }] },
    wake: { fps: 8, loop: false, poses: [{ v: 'dormant' }, { k: 1 }, { k: 2, g: 1 }, {}] },
    idle: { fps: 2, poses: [{}, { k: 1 }] },
    move: { fps: 8, poses: [{ k: 1 }, {}, { k: 2 }, {}] },
    windup: { fps: 12, loop: false, poses: hold([{ k: 1, g: 1 }], { k: 2, g: 1 }, { k: 1, g: 1 }, 14) },
    attack: { fps: 14, loop: false, events: { 0: 'impact' }, poses: [{ v: 'roll', t: 0 }, { v: 'roll', t: 1 }, { v: 'roll', t: 2 }, { v: 'roll', t: 3 }] },
    roll: { fps: 14, poses: [{ v: 'roll', t: 0 }, { v: 'roll', t: 1 }, { v: 'roll', t: 2 }, { v: 'roll', t: 3 }] },
    stun: { fps: 4, poses: [{ v: 'stun' }, { v: 'stun', k: 1 }] },
    hurt: { fps: 8, loop: false, poses: [{ k: 2, e: 'x' }, { k: 1, e: 'x' }] },
  },
  die: { pose: { v: 'stun', e: 'x' }, poof: 'dust', inks: ['stone.4', 'stone.3', 'stone.1'] },
});

// ---------------------------------------------------------------------------------------------- bell hermit 24x24
/** k bell tilt (-2..2, sway tell) · v 'shell' (hidden under the bell) / 'ring' (rings: sound arcs) · t leg phase ·
 * g ring strength · x shift · e eyes */
function bellHermit(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, t = p.t ?? 0, hide = p.v === 'shell', tilt = p.k ?? 0, g = p.g ?? 0;
  const cx = 12 + dx, base = hide ? 21 : 19;
  if (!hide) {
    // crab legs + big claw + eye stalks peeking from under the rim (front-left)
    for (let i = 0; i < 3; i++) {
      const lx = cx - 6 + i * 2.5, up = (t + i) % 2;
      c.line(Math.round(lx + 1), base - 1, Math.round(lx - 1), 22 - up, 'vermilion.1');
      c.set(Math.round(lx - 1), 22 - up, 'vermilion.2');
    }
    c.line(cx + 5, base - 1, cx + 7, 22 - (t % 2), 'vermilion.1');
    const claw = E(c, cx - 7.5, base + 1, 2.8, 2);
    blob(c, claw, 'vermilion', { from: 1, to: 4 });
    dots(c, [[cx - 10, base, 'vermilion.0'], [cx - 9, base + 1, 'ink.1'], [cx - 10, base + 1, 'ink.1'], [cx - 8, base - 1, 'vermilion.4']]);
  }
  // the bell, drawn upright then sheared for sway
  const b = new PixelCanvas(c.w, c.h);
  const by = base, top = by - 13;
  const shape = P(b, [[cx - 7, by], [cx - 6, by - 3], [cx - 4.5, top + 4], [cx - 3.5, top + 1.5], [cx, top], [cx + 3.5, top + 1.5], [cx + 4.5, top + 4], [cx + 6, by - 3], [cx + 7, by]]);
  blob(b, shape, 'straw', { from: 0, to: 4, ambient: 0.3 });
  // dark mouth of the bell + lip
  b.hline(cx - 6, cx + 6, by - 1, 'straw.1'); b.hline(cx - 5, cx + 5, by - 1, 'ink.0');
  b.hline(cx - 7, cx + 7, by - 2, 'straw.3');
  // band with the ring-and-dot crest (lantern makers' mark)
  b.hline(cx - 5, cx + 5, by - 7, 'copper.1');
  dots(b, [[cx - 1, by - 5, 'vermilion.2'], [cx, by - 5, 'vermilion.2'], [cx - 1, by - 4, 'vermilion.1'], [cx, by - 4, 'vermilion.1'], [cx - 2, by - 5, 'straw.1'], [cx + 1, by - 4, 'straw.1']]);
  // hanging loop
  dots(b, [[cx - 1, top - 1, 'copper.2'], [cx, top - 2, 'copper.3'], [cx + 1, top - 1, 'copper.1']]);
  // verdigris patches
  dots(b, [[cx + 3, by - 9, 'moss.4'], [cx + 4, by - 8, 'moss.3'], [cx - 4, by - 3, 'moss.3']]);
  for (let y = 0; y < b.h; y++) {
    const sh = Math.round(((by - y) / 13) * tilt);
    for (let x = 0; x < b.w; x++) { const v = b.get(x, y); if (v) c.set(x - sh, y, v); }
  }
  if (!hide) {
    // eye stalks peeking out from under the rim, front-left
    const look = p.e === 'x' ? 0 : 1, ex = cx - 8 - Math.max(0, -tilt);
    dots(c, [[ex + 1, base - 1, 'vermilion.3'], [ex + 1, base - 2, 'vermilion.3'], [ex + 3, base, 'vermilion.2'], [ex + 3, base - 1, 'vermilion.2']]);
    eye(c, ex, base - 4 - look, p.e ?? 'o'); eye(c, ex + 3, base - 3 - look, p.e ?? 'o', { size: 1 });
  }
  if (Math.abs(tilt) >= 2) {
    // sway ticks: a little dong-dong mark either side of the crown
    const sx = tilt > 0 ? -1 : 1;
    dots(c, [[cx + sx * 7 - tilt, top + 1, 'straw.4'], [cx + sx * 8 - tilt, top, 'straw.4'], [cx + sx * 8 - tilt, top + 3, 'straw.3'], [cx + sx * 9 - tilt, top + 3, 'straw.3']]);
  }
  if (p.v === 'ring') {
    const ring = g >= 2 ? 'snow.3' : 'straw.4';
    for (const [r, col] of [[9, ring], [11, 'straw.3']] as const)
      for (let a = -2.6; a <= -0.5; a += 0.12) c.set(Math.round(cx + Math.cos(a) * r), Math.round(by - 7 + Math.sin(a) * r * 0.9), col);
  }
}

const bellSrc = monster<Pose>({
  id: 'monster.bell_hermit', w: 24, h: 24, meta: { shadowW: 16, muzzle: [0, -8], projectile: 'fx.proj.sound_ring' }, draw: bellHermit,
  anims: {
    idle: { fps: 3, poses: [{}, { t: 1 }] },
    move: { fps: 8, poses: [{ t: 0 }, { t: 1, x: -1 }, { t: 0, x: -1 }, { t: 1 }] },
    windup: { fps: 8, loop: false, poses: hold([{ k: -1 }], { k: 3, e: 'w' }, { k: -3, e: 'w' }, 12) },
    attack: { fps: 10, loop: false, events: { 1: 'fire' }, poses: [{ k: 1 }, { v: 'ring', g: 2 }, { v: 'ring', g: 1, k: -1 }, {}] },
    shell: { fps: 1, poses: [{ v: 'shell' }] },
    hurt: { fps: 8, loop: false, poses: [{ v: 'shell', x: 1 }, { e: 'x' }] },
  },
  die: { pose: { v: 'shell' }, poof: 'spark', inks: ['straw.4', 'straw.3', 'copper.2'] },
});

export default [gloomWispSrc, tallowSrc, cairnSrc, bellSrc];
