/**
 * Drip Galleries creatures (floors 11–20): wet and pale — mist, slate and water ramps with one accent each.
 * drip_bat (swoop, roosts) · glowsnail (wander, spirit shell) · stone_crab (charge, front armour) · drip_eft (ranged).
 */
import type { PixelCanvas } from '@/art/kit';
import { C, E, P, blob, dots, eye, hold, monster, type Pose } from './lib';

// ---------------------------------------------------------------------------------------------- drip-bat 24x16
/** t wing (0 raised, 1 spread, 2 lowered, 3 swept back) · v 'roost' (hanging, wrapped like dripstone) · g tell
 * (wings hoisted, eyes glint) · y lift · x shift · e eyes */
function dripBat(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, lift = p.y ?? 0, cx = 12 + dx;
  if (p.v === 'roost' || p.v === 'unfurl') {
    // upside down: feet at the top, a tapered wrapped body ending in a point, a drop hanging from the tip
    const open = p.v === 'unfurl' ? 1 : 0;
    const wrap = P(c, [[cx - 3 - open * 3, 1], [cx + 3 + open * 3, 1], [cx + 2.5 + open * 2, 8], [cx, 13.5], [cx - 2.5 - open * 2, 8]]);
    blob(c, wrap, 'slate', { from: 1, to: 4, ambient: 0.3 });
    c.line(cx - 1, 3, cx - 1, 9, 'slate.1');
    c.line(cx + 1, 2, cx + 1, 8, 'slate.2');
    const head = E(c, cx, 11.5, 2.2, 2);
    blob(c, head, 'mist', { from: 0, to: 3 });
    dots(c, [[cx - 1, 1, 'mist.1'], [cx + 1, 1, 'mist.1'], [cx - 2, 13, 'mist.0'], [cx + 2, 13, 'mist.0']]);
    // open eyes glint ember-red (emissive, QD-12): the bat reads in the gallery dark; closed lids stay ink
    eye(c, cx - 1, 11, p.e ?? 'c', { size: 1, dark: 'ember.2', lid: 'ink.0' }); eye(c, cx + 1, 11, p.e ?? 'c', { size: 1, dark: 'ember.2', lid: 'ink.0' });
    dots(c, [[cx, 15, 'water.4'], [cx, 14, 'water.5']]);
    return;
  }
  const by = 11 - lift;
  const t = p.g ? 4 : p.t ?? 1;
  // wings: membrane polygons with finger bones, mirrored
  const tips: Array<Array<[number, number]>> = [
    [[10.5, by - 2], [5, by - 9], [2, by - 7], [1, by - 3], [4, by - 3.5], [6, by - 1], [10.5, by + 1]], // raised
    [[10.5, by - 2], [3, by - 5], [0.5, by - 1], [2, by + 1.5], [4.5, by + 0.5], [7, by + 2.5], [10.5, by + 1]], // spread
    [[10.5, by - 1], [4, by + 0], [1.5, by + 4], [4, by + 4], [6, by + 5], [8, by + 4], [10.5, by + 2]], // lowered
    [[10.5, by - 2], [8, by - 3], [5.5, by - 1], [6.5, by + 1], [8, by + 1.5], [10.5, by + 1]], // swept
    [[10.5, by - 2], [8, by - 11], [6, by - 11], [5.5, by - 6], [7, by - 5], [8, by - 2], [10.5, by + 1]], // hoisted (tell)
  ];
  const lw = P(c, tips[t].map(([x, y]) => [x + dx, y] as [number, number]));
  const wings = lw.union(lw.flipX().shift(2 * dx, 0));
  blob(c, wings, 'slate', { from: 1, to: 4, ambient: 0.32 });
  const bone = (q: Array<[number, number]>, k: number): void => { c.line(Math.round(10 + dx), Math.round(by - 1), Math.round(q[k][0] + dx), Math.round(q[k][1]), 'slate.1'); };
  if (t !== 3 && t !== 4) {
    bone(tips[t], 1); bone(tips[t], 3);
    const mir = tips[t].map(([x, y]) => [23 - x, y] as [number, number]);
    c.line(Math.round(13 + dx), Math.round(by - 1), Math.round(mir[1][0] + dx), Math.round(mir[1][1]), 'slate.1');
    c.line(Math.round(13 + dx), Math.round(by - 1), Math.round(mir[3][0] + dx), Math.round(mir[3][1]), 'slate.1');
  }
  // body + head + ears
  const body = E(c, cx, by + 0.5, 2.8, 3.2);
  const head = E(c, cx, by - 3, 2.6, 2.2);
  const ears = P(c, [[cx - 2.6, by - 4], [cx - 2.2, by - 7.5], [cx - 0.5, by - 4.5]]).union(P(c, [[cx + 2.6, by - 4], [cx + 2.2, by - 7.5], [cx + 0.5, by - 4.5]]));
  blob(c, body, 'mist', { from: 0, to: 3, ambient: 0.3 });
  blob(c, head.union(ears), 'slate', { from: 2, to: 4, ambient: 0.32 });
  dots(c, [[cx - 2, by - 6, 'blossom.3'], [cx + 2, by - 6, 'blossom.2']]);
  const ey = Math.round(by - 3.5);
  if (p.g) {
    dots(c, [[cx - 2, ey, 'white'], [cx - 1, ey, 'sky.3'], [cx + 1, ey, 'white'], [cx + 2, ey, 'sky.3'], [cx - 2, ey + 1, 'sky.2'], [cx + 1, ey + 1, 'sky.2']]);
    // drops falling UP above its head: the gallery delvers' warning sign
    dots(c, [[cx - 1, Math.round(by - 9), 'water.5'], [cx - 1, Math.round(by - 8), 'water.4'], [cx - 2, Math.round(by - 8), 'water.3'], [cx + 1, Math.round(by - 11), 'water.5'], [cx + 1, Math.round(by - 10), 'water.4']]);
  } else if (p.e === 'x' || p.e === 'c') { dots(c, [[cx - 2, ey, 'slate.0'], [cx - 1, ey, 'slate.0'], [cx + 1, ey, 'slate.0'], [cx + 2, ey, 'slate.0']]); }
  else { dots(c, [[cx - 2, ey, 'ink.0'], [cx - 2, ey + 1, 'ink.0'], [cx + 1, ey, 'ink.0'], [cx + 1, ey + 1, 'ink.0'], [cx - 1, ey, 'mist.4'], [cx + 2, ey, 'mist.3']]); }
  c.set(cx, Math.round(by - 2), 'slate.1');
  // the drip: a bead of water on the chin (falls "up" in the lore — drawn hanging)
  dots(c, [[cx, Math.round(by + 4), 'water.4'], [cx, Math.round(by + 5), 'water.3']]);
}

const dripBatSrc = monster<Pose>({
  id: 'monster.drip_bat', w: 24, h: 16, meta: { shadowW: 10, flying: true, hover: 10 }, draw: dripBat,
  anims: {
    roost: { fps: 2, poses: [{ v: 'roost' }, { v: 'roost', e: 'c' }] },
    drop: { fps: 10, loop: false, poses: [{ v: 'roost', e: 'o' }, { v: 'unfurl', e: 'o' }, { t: 2, y: 1 }, { t: 0, y: 2 }] },
    idle: { fps: 8, poses: [{ t: 0, y: 1 }, { t: 1, y: 2 }, { t: 2, y: 1 }, { t: 1 }] },
    move: { fps: 12, poses: [{ t: 0, y: 1 }, { t: 1, y: 2 }, { t: 2, y: 1 }, { t: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ t: 0, y: 2 }], { g: 1, y: 1 }, { g: 1, y: 0, x: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ t: 3, y: 1, x: -1 }, { t: 3, x: -2 }, { t: 2, x: -1 }, { t: 1, y: 1 }] },
    hurt: { fps: 8, loop: false, poses: [{ t: 2, x: 1, e: 'x' }, { t: 1, x: 1, e: 'x' }] },
  },
  die: { pose: { t: 2, e: 'x' }, poof: 'drop', inks: ['water.5', 'mist.2', 'slate.3'] },
});

// ---------------------------------------------------------------------------------------------- glowsnail 16x16
/** k stretch (0..2 crawl cycle) · g shell pulse (0..2) · v 'shell' (withdrawn) · x shift · e eyes */
function glowsnail(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, k = p.k ?? 0, g = p.g ?? 0, hidden = p.v === 'shell';
  const head = 2.5 + dx - k * 0.8;
  if (!hidden) {
    const foot = C(c, head + 1, 13.4, 13.5 + dx, 14, 1.8, 1.2);
    const neck = C(c, head + 0.5, 13, head + 0.5, 10.5 - k * 0.3, 1.7, 1.5);
    blob(c, foot.union(neck), 'mist', { from: 0, to: 3, ambient: 0.3 });
    // eye stalks
    const sx = Math.round(head), sy = Math.round(9.5 - k * 0.3);
    if (p.e === 'x') dots(c, [[sx - 1, sy, 'mist.1'], [sx + 1, sy, 'mist.1']]);
    else {
      dots(c, [[sx - 1, sy, 'mist.2'], [sx - 1, sy - 1, 'mist.3'], [sx - 2, sy - 2, 'ink.1'], [sx + 1, sy - 1, 'mist.2'], [sx + 1, sy - 2, 'mist.3'], [sx + 1, sy - 3, 'ink.1']]);
      if (p.e === 'w') dots(c, [[sx - 2, sy - 2, 'spirit.3'], [sx + 1, sy - 3, 'spirit.3']]);
    }
    c.set(Math.round(head) - 1, 12, 'mist.0');
    // slime sheen on the foot
    dots(c, [[Math.round(head + 3), 15, 'spirit.0'], [Math.round(head + 6), 15, 'spirit.0']]);
  }
  // shell: whorl of soft light
  const scx = 9.5 + dx + (hidden ? -1 : 0), scy = 9.2;
  const shell = E(c, scx, scy, 4.6, 4.4);
  blob(c, shell, g >= 2 ? 'spirit' : 'water', { from: g >= 2 ? 0 : 2, to: g >= 2 ? 3 : 5, ambient: 0.35 });
  const whorl: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -2], [1, -2], [2, -1], [2, 0], [2, 1], [2, 2], [1, 3]];
  const lit = g >= 1 ? 'spirit.3' : 'spirit.1';
  whorl.forEach(([wx, wy], i) => c.set(Math.round(scx + wx - 0.5), Math.round(scy + wy - 0.5), i < 4 ? (g ? 'spirit.3' : 'spirit.2') : lit));
  if (g >= 2) dots(c, [[Math.round(scx - 3), Math.round(scy - 3), 'white'], [Math.round(scx + 3), Math.round(scy - 3), 'spirit.3']]);
  if (hidden) c.set(Math.round(scx - 4), Math.round(scy + 3), 'mist.1');
}

const glowsnailSrc = monster<Pose>({
  id: 'monster.glowsnail', w: 16, h: 16, meta: { shadowW: 12, light: { radius: 28, color: [0.5, 0.9, 1.0], intensity: 0.5 } }, draw: glowsnail,
  anims: {
    idle: { fps: 2, poses: [{}, { e: 'o', k: 0.5 }] },
    move: { fps: 6, poses: [{ k: 0 }, { k: 1 }, { k: 2 }, { k: 1, x: -1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ g: 1, e: 'w' }], { g: 2, e: 'w', k: 1.5 }, { g: 1, e: 'w', k: 1.5, x: 1 }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ g: 1, k: 2, x: 1 }, { g: 2, k: 0, x: -3, e: 'w' }, { g: 1, x: -2 }, { x: -1 }] },
    hurt: { fps: 8, loop: false, poses: [{ v: 'shell', x: 1 }, { v: 'shell' }] },
    shell: { fps: 2, poses: [{ v: 'shell' }] },
  },
  die: { pose: { v: 'shell' }, poof: 'mote', inks: ['spirit.3', 'spirit.2', 'spirit.1'] },
});

// ---------------------------------------------------------------------------------------------- stone crab 24x16
/** Front view (symmetric, readable when flipped). k claw pose: 0 rest, 1 raised (tell), 2 thrust · t leg phase ·
 * s squash · x shift · e eyes */
function stoneCrab(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, k = p.k ?? 0, t = p.t ?? 0, sq = p.s ?? 0;
  const cx = 12 + dx, by = 13.5;
  // legs (behind)
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const lx = cx + side * (4 + i * 1.6), ly = by - 1;
      const kick = (t + i) % 2 ? 1 : 0;
      c.line(Math.round(lx), Math.round(ly), Math.round(lx + side * 1.5), Math.round(by + 1.5 - kick), i % 2 ? 'stone.1' : 'stone.2');
    }
  // shell: a dry-stone dome built of stones
  const ry = 4.6 * (1 + sq * 0.3);
  const shell = E(c, cx, by - ry, 7.2, ry);
  blob(c, shell, 'stone', { from: 1, to: 4, ambient: 0.3, flat: 0.3 });
  const stones: Array<[number, number]> = [[-4, -1], [0, -2], [4, -1], [-2, 1], [2, 1], [-6, 1], [6, 1]];
  for (const [sx, sy] of stones) {
    const x = Math.round(cx + sx), y = Math.round(by - ry + sy);
    c.set(x - 1, y + 1, 'stone.1'); c.set(x, y + 1, 'stone.1'); c.set(x + 1, y + 1, 'stone.1');
    c.set(x - 1, y, 'stone.4');
  }
  // moss tufts on top
  const top = Math.round(by - 2 * ry);
  dots(c, [[cx - 3, top + 1, 'moss.4'], [cx - 2, top + 1, 'moss.3'], [cx - 2, top, 'moss.5'], [cx + 3, top + 1, 'moss.3'], [cx + 4, top + 2, 'moss.2']]);
  // glow-lichen on the shell (QD-12, fix-polish): one small emissive cluster so the crab reads on the dark gallery floor
  dots(c, [[cx + 2, top + 2, 'spirit.2'], [cx + 3, top + 3, 'spirit.3'], [cx + 2, top + 3, 'spirit.1'], [cx - 4, Math.round(by - ry), 'spirit.2']]);
  // eye stalks
  const ey = Math.round(by - 2 * ry - 1 - (k === 1 ? 1 : 0));
  dots(c, [[cx - 2, ey + 1, 'stone.2'], [cx + 1, ey + 1, 'stone.2']]);
  eye(c, cx - 3, ey - 1, p.e ?? 'o'); eye(c, cx + 1, ey - 1, p.e ?? 'o');
  // claws
  const claw = (side: number): void => {
    const pos: Array<[number, number, number, number]> = [[8.5, by - 3, 3, 2.6], [9, by - 11, 3.2, 3], [6, by - 1, 3, 2.4]];
    const [ox, oy, rx, rr] = pos[k];
    const x = cx + side * ox, y = oy;
    const arm = C(c, cx + side * 5, by - 2, x, y + 1.5, 1.2);
    blob(c, arm, 'stone', { from: 1, to: 3 });
    const m = E(c, x, y, rx, rr);
    // pincer notch
    const notch = P(c, [[x + side * rx + side, y - 1.4], [x + side * 0.2, y - 0.2], [x + side * rx + side, y + 0.6]]);
    const cm = k === 1 ? m.subtract(notch) : m;
    blob(c, cm, 'stone', { from: 1, to: 5, ambient: 0.3 });
    if (k === 1) c.set(Math.round(x - side), Math.round(y - 2), 'stone.5');
  };
  claw(-1); claw(1);
  if (k === 1) dots(c, [[cx - 9, by - 14, 'water.5'], [cx + 9, by - 14, 'water.5']]);
}

const stoneCrabSrc = monster<Pose>({
  id: 'monster.stone_crab', w: 24, h: 16, meta: { shadowW: 16, armorFront: true }, draw: stoneCrab,
  anims: {
    idle: { fps: 3, poses: [{}, { s: -0.08 }] },
    move: { fps: 10, poses: [{ t: 0 }, { t: 1, x: -1 }, { t: 0, x: -1 }, { t: 1 }] },
    windup: { fps: 10, loop: false, poses: hold([{ k: 1, s: 0.1 }], { k: 1, s: 0.15, e: 'w' }, { k: 1, s: 0.1, x: 1, e: 'w' }) },
    attack: { fps: 12, loop: false, events: { 1: 'impact' }, poses: [{ k: 2, s: -0.1, x: -1 }, { k: 2, s: -0.2, x: -2 }, { k: 0, x: -1, t: 1 }, { k: 0 }] },
    hurt: { fps: 8, loop: false, poses: [{ k: 0, x: 1, e: 'x', s: -0.15 }, { k: 0, e: 'x' }] },
  },
  die: { pose: { e: 'x', s: -0.2 }, poof: 'dust', inks: ['stone.4', 'stone.3', 'stone.2'] },
});

// ---------------------------------------------------------------------------------------------- drip-eft 16x16
/** g throat swell 0..2 · v 'spit' (mouth open) / 'tailless' (after dropping its tail) · t leg phase · x shift · e eyes */
function dripEft(c: PixelCanvas, p: Pose): void {
  const dx = p.x ?? 0, g = p.g ?? 0, t = p.t ?? 0, tailless = p.v === 'tailless';
  const by = 13.5, hx = 4 + dx;
  // legs
  for (const [lx, ph] of [[hx + 2.5, 0], [hx + 7.5, 1]] as const) {
    const up = (t + ph) % 2;
    dots(c, [[Math.round(lx), by + 1 - up, 'water.2'], [Math.round(lx) - 1, by + 1, 'water.2'], [Math.round(lx) + 2, by + 1 - (1 - up), 'water.1']]);
  }
  const body = C(c, hx + 2, by - 1.6, hx + 8.5, by - 1.4, 2.3, 1.7);
  const tail = tailless ? C(c, hx + 8.5, by - 1.4, hx + 9.8, by - 1.2, 1.4, 0.8)
    : C(c, hx + 8.5, by - 1.4, hx + 11.5, by - 0.5 + (t % 2) * 0.5, 1.6, 0.9).union(C(c, hx + 11.5, by - 0.5 + (t % 2) * 0.5, 15 + dx * 0.5, by - 3, 0.9, 0.5));
  const head = E(c, hx, by - 2.8, 3.0, 2.4);
  blob(c, body.union(tail).union(head), 'water', { from: 2, to: 5, ambient: 0.3 });
  // orange spots (accent)
  // (QD-12, fix-polish) the dorsal spots glow faintly (ember, emissive) so the eft reads on the dark slate floor
  for (const [sx, sy] of [[3, -3], [6, -2], [8, -3], [10, -2]]) if (!tailless || sx < 9) c.set(Math.round(hx + sx), Math.round(by + sy), sx === 6 ? 'ember.3' : 'ember.2');
  // throat sac
  if (g) {
    const sac = E(c, hx + 0.8, by - 0.6 + g * 0.2, 1.6 + g * 0.8, 1.2 + g * 0.6);
    blob(c, sac, 'blossom', { from: 2, to: 5 });
    if (g >= 2) c.set(Math.round(hx), Math.round(by - 1), 'white');
  }
  // eye + mouth
  eye(c, Math.round(hx - 1), Math.round(by - 5), p.e ?? 'o');
  if (p.v === 'spit') dots(c, [[Math.round(hx - 3), Math.round(by - 2), 'ink.0'], [Math.round(hx - 2), Math.round(by - 2), 'water.1'], [Math.round(hx - 4), Math.round(by - 3), 'water.5'], [Math.round(hx - 5), Math.round(by - 3), 'water.4']]);
  else c.set(Math.round(hx - 2), Math.round(by - 2), 'water.1');
  if (tailless) dots(c, [[Math.round(hx + 11), Math.round(by - 2), 'mist.4'], [Math.round(hx + 12), Math.round(by - 3), 'mist.3']]);
}

const eftAnims = (extra: Pose) => ({
  idle: { fps: 3, poses: [{ ...extra }, { ...extra, t: 1 }] },
  move: { fps: 10, poses: [{ ...extra, t: 0 }, { ...extra, t: 1, x: -1 }, { ...extra, t: 0, x: -1 }, { ...extra, t: 1 }] },
  windup: { fps: 10, loop: false, poses: hold([{ ...extra, g: 1 }], { ...extra, g: 2, e: 'w' as const }, { ...extra, g: 2, e: 'w' as const, x: 1 }) },
  attack: { fps: 12, loop: false, events: { 1: 'fire' }, poses: [{ ...extra, g: 1 }, { ...extra, v: extra.v === 'tailless' ? 'tailless' : 'spit' }, { ...extra, x: 1 }, { ...extra }] },
  hurt: { fps: 8, loop: false, poses: [{ ...extra, x: 1, e: 'x' as const }, { ...extra, e: 'x' as const }] },
});
const dripEftSrc = monster<Pose>({
  id: 'monster.drip_eft', w: 16, h: 16, meta: { shadowW: 12, muzzle: [-6, -11], projectile: 'fx.proj.water_bead' }, draw: dripEft,
  anims: {
    ...eftAnims({}),
    flee: { fps: 12, poses: [{ v: 'tailless', t: 0 }, { v: 'tailless', t: 1, x: 1 }, { v: 'tailless', t: 0, x: 1 }, { v: 'tailless', t: 1 }] },
    drop_tail: { fps: 10, loop: false, poses: [{ e: 'x' }, { v: 'tailless', e: 'w' }] },
  },
  die: { pose: { v: 'tailless', e: 'x' }, poof: 'drop', inks: ['water.5', 'water.4', 'water.3'] },
});

export default [dripBatSrc, glowsnailSrc, stoneCrabSrc, dripEftSrc];
