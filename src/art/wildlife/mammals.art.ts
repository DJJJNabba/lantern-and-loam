/**
 * Village & wild mammals on the quadruped rig (src/art/animals/_quad.ts), standard 38-frame layout + extras.
 *   wild.cat   16x16  coats: base ginger tabby (Hob), .v2 silver tabby, .v3 ink (dark)   extras: sit.<r|l|down>, stretch.<r|l>
 *   wild.dog   24x24  coats: base tan with cream, .v2 black-and-tan, .v3 cream            extras: sit.<r|l|down>; happy = wag
 *   wild.fox   24x24  extras: stand.* (= idle), trot.* (= walk, 10 fps), curl (= sleep), bound.<r|l>
 *   wild.serow 24x24  cliff goat-antelope, dark: stand.* (= idle), bound.<r|l>
 */
import type { Ink } from '@/art/kit';
import { Rig, creature, type Pose } from '../animals/_lib';
import { capsule, drawQuad, type Geo, type QuadSpec } from '../animals/_quad';
import { alias, withExtras } from './_extra';
import { mammalHead } from './_head';

/** A thick strand (tail) through points, radius per point, shaded with a ramp; optional tip ink on the last point. */
function strand(r: Rig, pts: Array<[number, number]>, rad: number[], ramp: string, from: number, to: number, tip?: Ink, tipN = 1): void {
  let m = r.empty();
  for (let i = 0; i < pts.length - 1; i++) m = m.union(capsule(r, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], Math.max(0.5, (rad[i] + rad[i + 1]) / 2)));
  r.blob(m, ramp, { from, to });
  if (tip) {
    const [x, y] = pts[pts.length - 1];
    const tm = r.ell(x, y, rad[rad.length - 1] + 0.3, rad[rad.length - 1] + 0.3).intersect(m);
    tm.each((px, py) => { if (tipN > 0) r.c.set(px, py, tip); });
  }
}

const rearOf = (g: Geo): [number, number] => [g.bx - g.brx + 0.8, g.by - g.bry * 0.45];

// ---------------------------------------------------------------------------------------------- cat

const CAT = 'autumn';
function catTail(r: Rig, g: Geo): void {
  const a = g.p.act, t = g.tick;
  if (g.view === 'side') {
    if (a === 'sit') { const x = g.bx - 2.4, y = g.ground - 0.8; strand(r, [[x, y - 1], [x - 1.6, y], [x - 0.6, y + 0.2], [x + 3.4, y + 0.2]], [0.7, 0.7, 0.7, 0.6], CAT, 2, 4); return; }
    if (g.sleep) { const y = g.ground - 0.6; strand(r, [[g.bx - g.brx + 1, y - 1], [g.bx, y + 0.2], [g.bx + g.brx - 0.5, y - 0.6]], [0.7, 0.7, 0.6], CAT, 2, 4); return; }
    const [x, y] = rearOf(g);
    const sway = a === 'idle' ? t : a === 'walk' ? g.p.f % 2 : 0;
    strand(r, [[x, y], [x - 1.6, y - 1.6], [x - 1.8 + sway * 0.6, y - 4], [x - 0.8 + sway, y - 5.2]], [0.7, 0.7, 0.7, 0.7], CAT, 2, 4);
  } else {
    const sw = g.tick ? 1 : -1;
    if (g.view === 'back') strand(r, [[g.bx, g.by - 0.5], [g.bx + sw * 0.6, g.by - 4], [g.bx + sw * 1.6, g.by - 5.6]], [0.7, 0.7, 0.7], CAT, 2, 4);
    else if (!g.sleep) strand(r, [[g.bx + 2, g.by - 1], [g.bx + 3.4, g.by - 3.4 - sw * 0.3], [g.bx + 3 + sw * 0.6, g.by - 5]], [0.6, 0.6, 0.6], CAT, 2, 4);
  }
}
function catStripes(r: Rig, g: Geo): void {
  if (g.view === 'front') return;
  const xs = g.view === 'side' ? [g.bx - 2, g.bx, g.bx + 2] : [g.bx - 2, g.bx + 1];
  for (const x of xs) {
    let top = -1;
    for (let y = 0; y < r.h; y++) if (g.body.has(r.PX(Math.round(x)), y)) { top = y; break; }
    if (top >= 0) r.vl(Math.round(x), top, top + 1, `${CAT}.2`);
  }
}
const catSpec: QuadSpec = {
  coat: CAT, coatFrom: 2, coatTo: 5, len: 3.9, depth: 2.2, width: 2.6, bodyX: 7, legLen: 3, legW: 1,
  legInk: [`${CAT}.3`, `${CAT}.2`], hoof: `${CAT}.3`, headDX: 4.4, headDY: -2.2, neckR: 1.1, frontHeadDY: -2.4, hop: 3, curl: true,
  head: (r, g) => mammalHead(r, g, {
    coat: CAT, from: 2, to: 5, rx: 2.5, ry: 2.1, snout: 0.6, snoutH: 1, ear: 'point', earH: 1.6, earInner: 'blossom.3',
    cream: 'paper', creamFrom: 3, eye: 'tea.4', nose: 'blossom.2',
  }),
  tail: catTail, deco: catStripes,
};

// ---------------------------------------------------------------------------------------------- dog

const DOG = 'wood';
function dogTail(r: Rig, g: Geo): void {
  const happy = g.p.act === 'happy';
  const w = happy ? (g.p.f % 2 ? 1 : -1) : g.p.act === 'walk' ? (g.p.f % 2 ? 0.5 : -0.5) : 0;
  if (g.view === 'side') {
    if (g.p.act === 'sit') { strand(r, [[g.bx - 3.5, g.ground - 1], [g.bx - 6, g.ground - 0.6]], [1, 0.8], DOG, 2, 4, 'paper.4'); return; }
    if (g.sleep) { strand(r, [[g.bx - g.brx + 1, g.ground - 1], [g.bx + 1, g.ground - 0.4]], [0.9, 0.7], DOG, 2, 4, 'paper.4'); return; }
    const [x, y] = rearOf(g);
    strand(r, [[x, y], [x - 2, y - 2 + w], [x - 1.4 + w, y - 4]], [1, 1, 0.9], DOG, 2, 4, 'paper.4');
  } else if (g.view === 'back') strand(r, [[g.bx - 0.5, g.by - 1], [g.bx - 0.5 + w * 2, g.by - 4], [g.bx - 0.5 + w * 3, g.by - 5]], [1, 0.9, 0.8], DOG, 2, 4, 'paper.4');
  else if (!g.sleep) strand(r, [[g.bx + 1 + w, g.by - 2], [g.bx + 2 + w * 3, g.by - 5]], [0.8, 0.8], DOG, 2, 4, 'paper.4');
}
function dogChest(r: Rig, g: Geo): void {
  if (g.view === 'front') r.blob(r.ell(g.bx - 0.5, g.by - g.bry * 0.2, 1.8, g.bry * 0.55).intersect(g.body), 'paper', { from: 2, to: 4 });
  if (g.view === 'side' && !g.sleep) r.blob(r.ell(g.bx + g.brx * 0.7, g.by + g.bry * 0.2, 1.6, g.bry * 0.6).intersect(g.body), 'paper', { from: 2, to: 4 });
}
const dogSpec: QuadSpec = {
  coat: DOG, coatFrom: 2, coatTo: 5, len: 5.4, depth: 2.9, width: 3.6, bodyX: 10, legLen: 5, legW: 2,
  legInk: [`${DOG}.4`, `${DOG}.3`], hoof: 'paper.3', headDX: 6, headDY: -3.4, neckR: 1.7, frontHeadDY: -3.4, hop: 3, curl: true,
  head: (r, g) => mammalHead(r, g, {
    coat: DOG, from: 2, to: 5, rx: 2.6, ry: 2.3, snout: 1.8, snoutH: 1.3, ear: 'flop', earH: 1.8,
    cream: 'paper', creamFrom: 2, eye: 'ink.0', nose: 'ink.1',
  }),
  tail: dogTail, deco: dogChest,
};

// ---------------------------------------------------------------------------------------------- fox

const FOX = 'autumn';
function foxTail(r: Rig, g: Geo): void {
  if (g.view === 'side') {
    if (g.sleep) { const y = g.ground - 1.6; strand(r, [[g.bx - g.brx + 1, y - 1], [g.bx - 1, y + 0.4], [g.bx + g.brx, y - 0.4]], [1.4, 1.8, 1.6], FOX, 2, 5, 'paper.4'); return; }
    const [x, y] = rearOf(g);
    const lift = g.p.act === 'bound' ? -2 : g.p.act === 'walk' ? -1 : 0;
    strand(r, [[x, y], [x - 3, y + 1 + lift], [x - 6, y + 2 + lift]], [1, 1.8, 1.4], FOX, 2, 5, 'paper.4');
  } else if (g.view === 'back') strand(r, [[g.bx - 0.5, g.by], [g.bx - 1, g.by + 3], [g.bx - 0.5, g.by + 6]], [1.2, 1.8, 1.4], FOX, 2, 5, 'paper.4');
  else if (!g.sleep) strand(r, [[g.bx + 2, g.by - 1], [g.bx + 4.5, g.by + 1]], [1.2, 1.4], FOX, 2, 5, 'paper.4');
}
const foxSpec: QuadSpec = {
  coat: FOX, coatFrom: 2, coatTo: 5, len: 5, depth: 2.4, width: 3, bodyX: 11.5, legLen: 5, legW: 1,
  legInk: ['ink.2', 'ink.1'], hoof: 'ink.1', headDX: 5.6, headDY: -3, neckR: 1.4, frontHeadDY: -3.2, hop: 3, curl: true,
  head: (r, g) => mammalHead(r, g, {
    coat: FOX, from: 2, to: 5, rx: 2.3, ry: 2, snout: 2.2, snoutH: 0.9, ear: 'point', earH: 2.4, earInner: 'ink.1',
    cream: 'paper', creamFrom: 3, eye: 'ink.0', nose: 'ink.0',
  }),
  tail: foxTail,
  deco: (r, g) => { if (g.view === 'front') r.blob(r.ell(g.bx - 0.5, g.by - g.bry * 0.25, 1.5, g.bry * 0.5).intersect(g.body), 'paper', { from: 3, to: 4 }); },
};

// ---------------------------------------------------------------------------------------------- serow

const SER = 'stone';
const serowSpec: QuadSpec = {
  coat: SER, coatFrom: 0, coatTo: 3, shaggy: true, shagSeed: 21, len: 5.6, depth: 3, width: 3.8, bodyX: 10, legLen: 6, legW: 2,
  legInk: [`${SER}.2`, `${SER}.1`], hoof: 'ink.0', headDX: 6.4, headDY: -4.6, neckR: 2, frontHeadDY: -3.8, hop: 4,
  head: (r, g) => mammalHead(r, g, {
    coat: SER, from: 0, to: 3, rx: 2.2, ry: 2, snout: 1.6, snoutH: 1.2, ear: 'point', earH: 2, cream: 'paper', creamFrom: 1,
    eye: 'ink.0', nose: 'ink.0',
    extra: (rr, gg) => {
      // short spiky horns
      if (gg.view === 'side') rr.dots([[Math.round(gg.hx), Math.round(gg.hy - 2.4)], [Math.round(gg.hx - 1), Math.round(gg.hy - 3.4)]], 'ink.1');
      else rr.dots([[Math.round(gg.hx - 2), Math.round(gg.hy - 2.6)], [Math.round(gg.hx + 1), Math.round(gg.hy - 2.6)], [Math.round(gg.hx - 2), Math.round(gg.hy - 3.4)], [Math.round(gg.hx + 1), Math.round(gg.hy - 3.4)]], 'ink.1');
    },
  }),
  tail: (r, g) => { if (g.view === 'side' && !g.sleep) { const [x, y] = rearOf(g); r.dots([[Math.round(x - 1), Math.round(y)]], `${SER}.1`); } },
  deco: (r, g) => { if (g.view !== 'back') r.blob(r.ell(g.view === 'side' ? g.bx + g.brx * 0.8 : g.bx - 0.5, g.by - g.bry * 0.5, 1.4, 1.2).intersect(g.body), 'paper', { from: 1, to: 2 }); },
};

// ---------------------------------------------------------------------------------------------- sheets

const q = (s: QuadSpec) => (r: Rig, p: Pose): void => { drawQuad(r, p, s); };

const cat = withExtras([
  { act: 'sit', dirs: ['right', 'left', 'down'], frames: 2, fps: 1 },
  { act: 'stretch', dirs: ['right', 'left'], frames: 3, fps: 3, loop: false },
], { walk: 9 });
const dog = withExtras([{ act: 'sit', dirs: ['right', 'left', 'down'], frames: 2, fps: 2 }], { walk: 9, happy: 10 });
dog.anims.wag = { ...dog.anims.happy, loop: true };
const fox = withExtras([{ act: 'bound', dirs: ['right', 'left'], frames: 4, fps: 10 }], { walk: 10 });
alias(fox.anims, 'stand', 'idle'); alias(fox.anims, 'trot', 'walk', 10); fox.anims.curl = fox.anims.sleep;
const serow = withExtras([{ act: 'bound', dirs: ['right', 'left'], frames: 4, fps: 9 }]);
alias(serow.anims, 'stand', 'idle');

export default [
  ...creature({ id: 'wild.cat', w: 16, h: 16, ...cat, draw: q(catSpec), coats: { v2: { autumn: 'stone' }, v3: { autumn: 'indigo' } } }),
  ...creature({ id: 'wild.dog', w: 24, h: 24, ...dog, draw: q(dogSpec), coats: { v2: { wood: 'ink' }, v3: { wood: 'paper' } } }),
  ...creature({ id: 'wild.fox', w: 24, h: 24, ...fox, draw: q(foxSpec) }),
  ...creature({ id: 'wild.serow', w: 24, h: 24, ...serow, draw: q(serowSpec) }),
];
