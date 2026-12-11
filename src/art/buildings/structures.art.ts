/**
 * Village & valley structures (`obj.struct.<id>`), plus `build.ropeway_station` and `build.mine_mouth`.
 * Frame 0 = unlit/day, frame 1 = lit unless noted (README catalogue). Each has an `@winter` variant.
 */
import { Mask, box3q, hash3, shadeCylinder, stoneWall, type PixelCanvas } from '@/art/kit';
import { connects } from '@/art/kit';
import {
  T, awning, barrel, bell, counter, crest, hangLantern, jar, lacquerPost, shrineRope, signBoard, steam, structure,
  timberPost, LANTERN_LIGHT, building, type LanternColor, lightGlass,
} from './kit';

const AMBER = LANTERN_LIGHT.amber;

// ------------------------------------------------------------------------------------------------- shrine & village furniture

const shrineGate = structure({
  id: 'obj.struct.shrine_gate', w: 56, h: 62, meta: { light: { radius: 56, color: LANTERN_LIGHT.red, dx: 0, dy: -34 } },
  draw: (c, o) => {
    const b = c.h - 2;
    // two lacquered posts on round river-stone shoes, braced by short struts
    for (const x of [9, 43]) {
      lacquerPost(c, x, b - 44, b - 4);
      c.ellipse(x + 1.5, b - 2, 5, 2.5, (px, py) => (py < b - 2 ? 'stone.4' : 'stone.2'));
      c.line(x + (x < 20 ? -4 : 6), b - 4, x + (x < 20 ? 0 : 2), b - 14, 'wood.1');
    }
    // tie beam with a carved nine-dot plaque hanging below it
    c.rect(6, b - 40, 44, 3, (x, y) => (y === b - 40 ? 'vermilion.3' : 'vermilion.1'));
    signBoard(c, 23, b - 37, 10, 9, 'nine', 'wood', 'straw.3');
    // capping roof: a little slate roof over the head beam, eaves flaring at the ends
    c.rect(4, b - 47, 48, 3, (x, y) => (y === b - 47 ? 'vermilion.3' : 'vermilion.2'));
    for (let y = b - 56; y < b - 47; y++) {
      const t = (b - 47 - y) / 9;
      for (let x = Math.round(1 + t * 8); x < Math.round(55 - t * 8); x++) {
        const iy = (b - 47 - y) % 3, ib = (x - 1) % 4;
        c.set(x, y, iy === 2 ? 'slate.1' : ib === 0 ? 'slate.4' : ib < 3 ? 'slate.3' : 'slate.2');
      }
    }
    for (const [x, dir] of [[1, -1], [54, 1]] as const) { c.set(x, b - 49, 'slate.3'); c.set(x + dir, b - 50, 'slate.4'); }
    c.hline(1, 54, b - 48, 'wood.1');
    c.rect(10, b - 59, 36, 3, (x, y) => (y === b - 59 ? 'slate.4' : x < 28 ? 'slate.2' : 'slate.1'));
    c.set(9, b - 60, 'slate.3'); c.set(46, b - 60, 'slate.1');
    shrineRope(c, 12, 43, b - 30, 3);
    for (const x of [15, 41]) hangLantern(c, x, b - 37, 'red', o.lit, 3);
  },
});

const bellFrame = structure({
  id: 'obj.struct.bell_frame', w: 36, h: 44, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    timberPost(c, 4, b - 32, b - 1); timberPost(c, 29, b - 32, b - 1);
    c.hline(2, 33, b - 30, 'wood.3'); c.hline(2, 33, b - 29, 'wood.1');
    for (let y = b - 40; y < b - 32; y++) for (let x = 1 + (b - 32 - y); x < 35 - (b - 32 - y); x++) c.set(x, y, x < 18 ? ((x + y) % 4 ? 'slate.3' : 'slate.2') : (x + y) % 4 ? 'slate.2' : 'slate.1');
    c.hline(0, 35, b - 32, 'wood.1');
    c.vline(18, b - 29, b - 27, 'vermilion.1');
    c.rect(13, b - 26, 11, 12, (x, y) => (x < 16 ? 'straw.3' : x < 20 ? 'straw.2' : 'straw.1'));
    c.hline(14, 22, b - 27, 'straw.2'); c.hline(12, 24, b - 14, 'straw.0'); c.hline(13, 23, b - 20, 'straw.0');
    crest(c, 16, b - 25, 'nine', 'straw.0');
    // striker log on ropes
    c.vline(6, b - 28, b - 22, 'straw.1'); c.hline(2, 12, b - 21, 'wood.3'); c.hline(2, 12, b - 20, 'wood.1');
  },
});

const ribbonTree = structure({
  id: 'obj.struct.ribbon_tree', w: 44, h: 60, frames: 1, litFrames: [], meta: { seasonal: true, sway: 1 },
  draw: (c, o) => {
    const b = c.h - 2;
    c.rect(19, b - 20, 6, 20, (x) => (x < 21 ? 'wood.3' : x < 23 ? 'wood.2' : 'wood.1'));
    c.line(21, b - 20, 12, b - 30, 'wood.2'); c.line(23, b - 20, 32, b - 32, 'wood.1');
    if (!o.winter) for (const [x, y, r] of [[22, b - 38, 15], [11, b - 32, 9], [32, b - 33, 9]] as const)
      c.ellipse(x, y, r, r * 0.75, (px, py) => { const l = -(px - x) * 0.6 - (py - y) * 0.7; return l > r * 0.4 ? 'leaf.4' : l > -r * 0.2 ? 'leaf.3' : 'leaf.2'; });
    // ribbons
    const cols = ['vermilion.2', 'paper.4', 'indigo.3', 'straw.3', 'blossom.3'];
    for (let k = 0; k < 14; k++) {
      const x = 6 + Math.floor(hash3(k, 1, 5) * 32), y = b - 44 + Math.floor(hash3(k, 2, 5) * 22);
      const col = cols[k % cols.length];
      c.vline(x, y, y + 3 + (k % 3), col); c.set(x + 1, y + 1, col);
    }
    c.ellipse(22, b - 1, 8, 1.5, 'moss.2');
  },
});

const cranePole = structure({
  id: 'obj.struct.crane_pole', w: 40, h: 88, meta: { light: { radius: 72, color: AMBER, dx: 9, dy: -56 } },
  draw: (c, o) => {
    const b = c.h - 2, cx = 20;
    // long stone bench round the base (the Long Bench) + plinth
    box3q(c, 2, b - 7, 36, 2, 5, { ramp: 'stone' });
    box3q(c, 12, b - 13, 16, 2, 6, { ramp: 'stone', steps: [5, 4, 3, 2, 1] });
    c.hline(16, 23, b - 9, 'straw.2'); // plaque
    // column
    const col = Mask.rect(c.w, c.h, cx - 4, b - 58, 8, 45);
    stoneWall(c, { mask: col, size: 5, aspect: 0.8, gap: 1, seed: 3, steps: [2, 3, 3, 4, 4], wrap: false });
    c.vline(cx + 3, b - 58, b - 14, 'stone.1'); c.vline(cx - 4, b - 58, b - 14, 'stone.4');
    box3q(c, cx - 6, b - 61, 12, 2, 2, { ramp: 'stone', steps: [5, 4, 3, 2, 1] });
    // bronze crane on a pivot, beak to the right
    const R: [string, number, number][] = [];
    const rows = [
      '.........ab.',
      '........abb.',
      '........b...',
      '.......bb...',
      '......bb....',
      '..bbbbbbb...',
      'bbccbbbbbccc',
      '..bcccccc...',
      '....c.......',
      '....c.......',
      '...ccc......',
    ];
    void R;
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') c.set(cx - 6 + i, b - 74 + j, r[i] === 'a' ? 'vermilion.2' : r[i] === 'b' ? 'copper.2' : 'copper.1'); });
    c.set(cx + 4, b - 73, 'ink.0'); c.hline(cx - 3, cx + 1, b - 69, 'copper.3');
    // beak tip + lantern hanging from it
    c.set(cx + 6, b - 72, 'copper.2'); c.set(cx + 7, b - 71, 'copper.1');
    hangLantern(c, cx + 8, b - 70, 'amber', o.lit, 3);
  },
});

const noticeBoard = structure({
  id: 'obj.struct.notice_board', w: 38, h: 40, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    timberPost(c, 4, b - 30, b - 1); timberPost(c, 31, b - 30, b - 1);
    c.rect(6, b - 26, 26, 16, (x, y) => (y === b - 26 ? 'wood.4' : x % 5 === 0 ? 'wood.1' : 'wood.2'));
    for (const [x, y, w, h] of [[8, b - 24, 6, 7], [16, b - 23, 7, 5], [25, b - 25, 5, 8], [16, b - 17, 6, 5]] as const) {
      c.rect(x, y, w, h, (px, py) => (py === y ? 'paper.4' : px === x + w - 1 ? 'paper.2' : 'paper.3'));
      for (let k = 1; k < h - 1; k += 2) c.hline(x + 1, x + w - 2, y + k + 1, 'paper.1');
      c.set(x + Math.floor(w / 2), y, 'vermilion.2');
    }
    for (let y = b - 34; y < b - 29; y++) for (let x = 1 + (b - 29 - y); x < 37 - (b - 29 - y); x++) c.set(x, y, x < 19 ? 'slate.3' : 'slate.2');
    c.hline(0, 37, b - 29, 'wood.1'); c.hline(4, 33, b - 35, 'slate.4');
  },
});

const villageWell = structure({
  id: 'obj.struct.well', w: 36, h: 44, frames: 1, litFrames: [],
  draw: (c, o) => {
    const b = c.h - 2, cx = 18;
    const body = Mask.rect(c.w, c.h, 5, b - 12, 26, 12);
    stoneWall(c, { mask: body, size: 5, aspect: 0.7, gap: 1, seed: 9, steps: [1, 2, 3, 3, 4], wrap: false, moss: 0.3 });
    c.ellipse(cx, b - 12, 13, 4.5, (x, y) => (y < b - 13 ? 'stone.4' : 'stone.3'));
    c.ellipse(cx, b - 12, 9, 2.5, o.winter ? 'mist.2' : 'water.0');
    c.vline(7, b - 34, b - 12, 'wood.3'); c.vline(8, b - 34, b - 12, 'wood.1'); c.vline(28, b - 34, b - 12, 'wood.2'); c.vline(29, b - 34, b - 12, 'wood.0');
    c.hline(5, 31, b - 34, 'wood.3'); c.hline(5, 31, b - 33, 'wood.1');
    c.ellipse(cx, b - 31, 3, 3, 'wood.2'); c.set(cx, b - 31, 'iron.2'); // pulley
    c.vline(cx, b - 28, b - 18, 'straw.1');
    shadeCylinder(c, cx - 3, b - 18, 6, 5, { ramp: 'wood', from: 1, to: 4 });
  },
});


// ------------------------------------------------------------------------------------------------- bridge-end posts

/** Stone bridge-end post with a lantern-box cap (Oldbridge / Mill Bridge). */
const bridgePost = structure({
  id: 'obj.struct.bridge_post', w: 16, h: 38, meta: { light: { radius: 56, color: AMBER, dx: 0, dy: -26 } },
  draw: (c, o) => {
    const b = c.h - 2;
    box3q(c, 3, b - 20, 10, 2, 18, { ramp: 'stone' });
    for (let y = b - 14; y < b; y += 6) c.hline(3, 12, y, 'stone.1');
    box3q(c, 1, b - 23, 14, 1, 2, { ramp: 'stone', steps: [5, 4, 3, 2, 1] });
    // open lantern head: four corner pillars around the light
    c.rect(3, b - 31, 10, 8, o.lit ? 'amber.2' : 'ink.1');
    if (o.lit) { c.rect(5, b - 30, 6, 5, 'amber.3'); c.set(6, b - 29, 'amber.4'); c.set(7, b - 29, 'amber.4'); }
    for (const x of [3, 12]) c.vline(x, b - 31, b - 24, x === 3 ? 'stone.4' : 'stone.2');
    c.vline(8, b - 31, b - 24, 'stone.2');
    // hat with upturned tips + finial
    c.polygon([[0, b - 31], [4, b - 35], [11, b - 35], [15, b - 31]], (x) => (x < 7 ? 'stone.4' : 'stone.3'));
    c.hline(0, 15, b - 31, 'stone.2'); c.set(0, b - 32, 'stone.4'); c.set(15, b - 32, 'stone.3');
    c.set(7, b - 36, 'stone.4'); c.set(8, b - 36, 'stone.3'); c.set(7, b - 37, 'stone.4');
    c.set(4, b - 21, 'moss.3'); c.set(5, b - 21, 'moss.4');
  },
});
/** Timber post with a hanging paper lantern (Lantern Bridge: "lantern posts on every post"). */
const bridgePostWood = structure({
  id: 'obj.struct.bridge_post_wood', w: 16, h: 40, meta: { light: { radius: 52, color: AMBER, dx: 2, dy: -24 } },
  draw: (c, o) => {
    const b = c.h - 2;
    c.rect(3, b - 34, 4, 34, (x) => (x === 3 ? 'wood.3' : x === 4 ? 'wood.2' : 'wood.1'));
    c.rect(2, b - 36, 6, 2, (x, y) => (y === b - 36 ? 'wood.4' : 'wood.2'));
    c.hline(5, 12, b - 33, 'wood.3'); c.hline(5, 12, b - 32, 'wood.1');
    hangLantern(c, 10, b - 31, 'amber', o.lit, 2);
    box3q(c, 1, b - 3, 8, 1, 2, { ramp: 'stone' });
  },
});

// ------------------------------------------------------------------------------------------------- market stalls

function stall(c: PixelCanvas, cloth: string, goods: 'jars' | 'greens' | 'fish' | 'tea' | 'lanterns', lit: boolean): void {
  const b = c.h - 2, W = c.w;
  timberPost(c, 3, b - 34, b - 1); timberPost(c, W - 6, b - 34, b - 1);
  // canopy top (seen from above) + striped front valance
  for (let y = b - 44; y < b - 36; y++) for (let x = 1 + Math.max(0, (b - 40 - y)); x < W - 1 - Math.max(0, (b - 40 - y)); x++)
    c.set(x, y, Math.floor((x - 1) / 6) % 2 ? `${cloth}.3` : 'paper.4');
  awning(c, 1, W - 2, b - 36, cloth, 'paper', 6);
  if (goods === 'lanterns') {
    counter(c, 4, b, W - 8, 'none');
    for (let k = 0; k < 4; k++) hangLantern(c, 9 + k * 11, b - 30, (['amber', 'red', 'blue', 'green'] as LanternColor[])[k], lit, 2);
    for (let k = 0; k < 3; k++) { c.rect(9 + k * 12, b - 13, 5, 4, k % 2 ? 'vermilion.2' : 'paper.3'); c.set(11 + k * 12, b - 14, 'wood.1'); }
  } else {
    counter(c, 4, b, W - 8, goods);
    hangLantern(c, W / 2, b - 30, 'amber', lit, 2);
  }
  if (goods === 'greens') { barrel(c, W - 12, b); jar(c, 6, b - 9, 'clay', 5, 4); }
  if (goods === 'tea') { for (let k = 0; k < 3; k++) { c.rect(8 + k * 6, b - 16, 4, 4, 'clay.2'); c.set(8 + k * 6, b - 16, 'clay.3'); } }
}

const STALLS: [string, string, 'jars' | 'greens' | 'fish' | 'tea' | 'lanterns'][] = [
  ['stall_produce', 'vermilion', 'greens'], ['stall_pottery', 'indigo', 'jars'], ['stall_lanterns', 'plum', 'lanterns'], ['stall_tea', 'moss', 'tea'],
];
const stalls = STALLS.flatMap(([id, cloth, goods]) => structure({
  id: `obj.struct.${id}`, w: 52, h: 50, meta: { light: { radius: 48, color: AMBER, dx: 0, dy: -24 } },
  draw: (c, o) => stall(c, cloth, goods, o.lit),
}));

// festival stall: red-and-white curtains, garland of lanterns
const festivalStall = structure({
  id: 'obj.struct.stall_festival', w: 52, h: 54, meta: { light: { radius: 56, color: AMBER, dx: 0, dy: -30 } },
  draw: (c, o) => {
    stall(c, 'vermilion', 'tea', o.lit);
    const b = c.h - 2;
    for (let x = 4; x < 48; x++) { const y = b - 48 + Math.round(Math.sin(((x - 4) / 44) * Math.PI) * 3); c.set(x, y, 'ink.1'); }
    for (let k = 0; k < 5; k++) { const x = 8 + k * 9; const y = b - 48 + Math.round(Math.sin(((x - 4) / 44) * Math.PI) * 3) + 1; c.rect(x - 1, y, 3, 3, o.lit ? (k % 2 ? 'ember.2' : 'amber.3') : (k % 2 ? 'vermilion.2' : 'paper.3')); }
  },
});

// ------------------------------------------------------------------------------------------------- Fen's cart + Butter the pack-yak

function yak(c: PixelCanvas, x: number, b: number, f: number): void {
  const bob = f === 1 ? 1 : 0;
  // shaggy body
  c.ellipse(x + 12, b - 11 + bob, 12, 8, (px, py) => { const l = -(px - x - 12) * 0.5 - (py - b + 11) * 0.8; return l > 3 ? 'wood.4' : l > -2 ? 'wood.3' : l > -6 ? 'wood.2' : 'wood.1'; });
  for (let i = 0; i < 22; i += 2) c.vline(x + 1 + i, b - 5 + bob, b - 3 + bob + (i % 4 ? 0 : 1), i % 4 ? 'wood.2' : 'wood.1'); // fringe
  for (const lx of [x + 4, x + 8, x + 16, x + 20]) c.rect(lx, b - 3, 2, 3, 'wood.1');
  // head (low, facing left) with horns and a bell
  const hy = b - 12 + bob + (f === 1 ? 1 : 0);
  c.ellipse(x - 1, hy, 5, 4, (px, py) => (px < x - 2 && py < hy ? 'wood.3' : 'wood.2'));
  c.set(x - 4, hy - 1, 'ink.0'); c.set(x - 5, hy + 2, 'ink.1');
  c.line(x - 2, hy - 4, x - 5, hy - 7, 'paper.3'); c.line(x + 1, hy - 4, x + 3, hy - 7, 'paper.2');
  bell(c, x + 2, hy + 3);
  // saddle-pack: bundles
  box3q(c, x + 7, b - 22 + bob, 10, 2, 5, { ramp: 'cloth', steps: [4, 3, 3, 2, 1] });
  c.rect(x + 9, b - 26 + bob, 6, 4, (px) => (px < x + 12 ? 'vermilion.3' : 'vermilion.2'));
  // tail swish
  c.set(x + 24, b - 12 + bob, 'wood.2'); c.set(x + 25, b - 10 + bob + f, 'wood.1');
}

const fenCart = structure({
  id: 'obj.struct.fen_cart', w: 80, h: 50, frames: 4, litFrames: [2, 3],
  anims: { idle: { frames: [0, 1], fps: 2 }, idle_lit: { frames: [2, 3], fps: 2 } },
  meta: { light: { radius: 56, color: AMBER, dx: 14, dy: -36 } },
  draw: (c, o) => {
    const b = c.h - 2, x0 = 32;
    // cart bed + wheels
    box3q(c, x0, b - 18, 42, 3, 6, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
    for (const wx of [x0 + 8, x0 + 32]) {
      c.ellipse(wx, b - 6, 6, 6, (px, py) => (Math.abs(px - wx) < 1 || Math.abs(py - (b - 6)) < 1 ? 'wood.2' : Math.hypot(px + 0.5 - wx, py + 0.5 - (b - 6)) > 4.5 ? 'wood.1' : 0));
      c.set(wx, b - 6, 'iron.2');
    }
    // canopy: patched cloth on hoops
    for (let y = b - 40; y < b - 18; y++) for (let x = x0 + 2; x < x0 + 40; x++) {
      const t = (b - 18 - y) / 22, half = 19 * Math.sqrt(Math.max(0, 1 - Math.pow(t * 1.05, 2)));
      if (Math.abs(x - (x0 + 21)) > half || y > b - 21) continue;
      const patch = hash3((x - x0) >> 3, y >> 3, 3) < 0.25;
      c.set(x, y, patch ? 'indigo.3' : x < x0 + 18 ? 'cloth.4' : x < x0 + 30 ? 'cloth.3' : 'cloth.2');
    }
    for (const hx of [x0 + 8, x0 + 21, x0 + 34]) for (let y = b - 39; y < b - 20; y++) if (c.get(hx, y)) c.set(hx, y, 'wood.2');
    // goods spilling out the open front
    jar(c, x0 + 3, b - 17, 'clay', 5, 5); c.rect(x0 + 10, b - 22, 6, 4, 'straw.2'); c.set(x0 + 11, b - 23, 'straw.3');
    signBoard(c, x0 + 22, b - 31, 11, 8, 'star', 'wood', 'straw.3');
    hangLantern(c, x0 + 40, b - 34, 'amber', o.lit, 2);
    // shafts to the yak
    c.line(x0, b - 14, x0 - 8, b - 12, 'wood.2');
    yak(c, 4, b, o.frame % 2);
  },
});

// ------------------------------------------------------------------------------------------------- benches, signposts, markers

const benchStone = structure({
  id: 'obj.struct.bench_stone', w: 34, h: 14, frames: 1, litFrames: [],
  draw: (c) => { const b = c.h - 2; box3q(c, 3, b - 5, 6, 1, 5, { ramp: 'stone' }); box3q(c, 25, b - 5, 6, 1, 5, { ramp: 'stone' }); box3q(c, 1, b - 9, 32, 2, 3, { ramp: 'stone', steps: [5, 4, 3, 2, 1] }); c.set(29, b - 9, 'stone.5'); c.set(30, b - 8, 'stone.5'); c.set(31, b - 9, 'stone.5'); /* bent-line mark */ },
});
const benchWood = structure({
  id: 'obj.struct.bench_wood', w: 34, h: 18, frames: 1, litFrames: [],
  draw: (c) => { const b = c.h - 2; c.rect(4, b - 4, 3, 4, 'wood.1'); c.rect(27, b - 4, 3, 4, 'wood.0'); box3q(c, 1, b - 8, 32, 2, 3, { ramp: 'wood', steps: [4, 3, 2, 1, 0] }); c.rect(2, b - 14, 30, 3, (x, y) => (y === b - 14 ? 'wood.4' : 'wood.2')); c.vline(5, b - 11, b - 9, 'wood.1'); c.vline(28, b - 11, b - 9, 'wood.0'); },
});
const signpost = structure({
  id: 'obj.struct.signpost', w: 26, h: 34, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    c.rect(11, b - 28, 3, 28, (x) => (x === 11 ? 'wood.3' : x === 12 ? 'wood.2' : 'wood.1'));
    for (const [y, dir] of [[b - 27, 1], [b - 20, -1]] as const) {
      const x0 = dir > 0 ? 12 : 2, x1 = dir > 0 ? 23 : 13;
      c.rect(x0, y, x1 - x0, 5, (x, yy) => (yy === y ? 'wood.4' : yy === y + 4 ? 'wood.1' : 'wood.3'));
      const tip = dir > 0 ? x1 : x0 - 1;
      c.vline(tip, y + 1, y + 3, 'wood.3'); c.set(tip + dir, y + 2, 'wood.3');
      c.hline(x0 + 2, x1 - 3, y + 2, 'wood.1');
    }
  },
});
const markerNine = structure({
  id: 'obj.struct.marker_nine', w: 16, h: 26, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    const m = new Mask(c.w, c.h).addPolygon([[2, b], [3, b - 18], [7, b - 22], [12, b - 20], [14, b]]);
    m.each((x, y) => c.set(x, y, x < 6 ? 'stone.4' : x < 11 ? 'stone.3' : 'stone.2'));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.set(5 + i * 2, b - 15 + j * 3, 'stone.1');
    c.set(4, b - 2, 'moss.3'); c.set(5, b - 2, 'moss.4'); c.set(12, b - 1, 'moss.2');
  },
});
// waystones of the Switchback: frame n = n+1 dots (1..9)
const waystone = structure({
  id: 'obj.struct.waystone', w: 16, h: 22, frames: 9, litFrames: [], winter: true,
  draw: (c, o) => {
    const b = c.h - 2;
    c.ellipse(8, b - 8, 6, 9, (x, y) => (y < b - 12 ? (x < 8 ? 'stone.4' : 'stone.3') : x < 9 ? 'stone.3' : 'stone.2'));
    c.rect(2, b - 7, 13, 7, (x) => (x < 8 ? 'stone.3' : 'stone.2'));
    for (let k = 0; k <= o.frame; k++) c.set(5 + (k % 3) * 3, b - 13 + Math.floor(k / 3) * 3, 'stone.0');
    c.set(3, b - 1, 'moss.3'); c.set(4, b - 1, 'moss.4');
  },
});

// ------------------------------------------------------------------------------------------------- ruins

const ruinColumn = structure({
  id: 'obj.struct.ruin_column', w: 18, h: 40, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    box3q(c, 1, b - 5, 16, 2, 3, { ramp: 'stone' });
    shadeCylinder(c, 4, b - 32, 10, 27, { ramp: 'stone', from: 1, to: 5 });
    for (let y = b - 30; y < b - 6; y += 6) c.set(8, y, 'stone.1');
    crest(c, 6, b - 22, 'spiral', 'stone.1');
    box3q(c, 2, b - 36, 14, 2, 3, { ramp: 'stone', steps: [5, 4, 3, 2, 1] });
    for (const [x, y] of [[3, b - 36], [4, b - 36], [5, b - 35], [12, b - 5], [13, b - 5], [5, b - 10], [5, b - 11]] as const) c.set(x, y, 'moss.3');
  },
});
const ruinColumnBroken = structure({
  id: 'obj.struct.ruin_column_broken', w: 18, h: 26, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    box3q(c, 1, b - 5, 16, 2, 3, { ramp: 'stone' });
    shadeCylinder(c, 4, b - 18, 10, 13, { ramp: 'stone', from: 1, to: 5 });
    for (let x = 4; x < 14; x++) { const top = b - 18 - Math.round(3 * hash3(x, 1, 7)); for (let y = top; y < b - 17; y++) c.set(x, y, x < 8 ? 'stone.4' : 'stone.3'); }
    for (const [x, y] of [[5, b - 19], [6, b - 20], [12, b - 5], [13, b - 5], [7, b - 18]] as const) c.set(x, y, 'moss.3');
  },
});
const ruinLantern = structure({
  id: 'obj.struct.ruin_lantern', w: 38, h: 20, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    // a fallen stone lantern lying on its side: shaft, cracked box, roof cap
    c.rect(2, b - 7, 14, 6, (x, y) => (y < b - 5 ? 'stone.4' : y < b - 2 ? 'stone.3' : 'stone.1'));
    box3q(c, 15, b - 10, 10, 2, 8, { ramp: 'stone' }); c.rect(17, b - 7, 5, 4, 'ink.1'); c.set(19, b - 7, 'stone.2');
    c.polygon([[25, b - 13], [33, b - 9], [33, b], [25, b]], (x, y) => (y < b - 6 ? 'stone.4' : 'stone.2'));
    c.set(35, b - 1, 'stone.3'); c.set(34, b - 2, 'stone.2'); // chip
    for (const [x, y] of [[3, b - 7], [4, b - 7], [5, b - 7], [16, b - 10], [26, b - 12], [27, b - 12]] as const) c.set(x, y, 'moss.4');
  },
});
const ruinStairs = structure({
  id: 'obj.struct.ruin_stairs', w: 36, h: 34, frames: 1, litFrames: [], meta: { shadow: 'none' },
  draw: (c) => {
    const b = c.h - 2;
    for (let k = 0; k < 4; k++) {
      const y = b - 6 - k * 7, w = 32 - k * 2;
      box3q(c, 2 + k, y, w, 3, 4, { ramp: 'stone' });
      for (let i = 0; i < w; i += 3) if (hash3(i, k, 4) < 0.45) { c.set(2 + k + i, y, 'moss.4'); c.set(3 + k + i, y, 'moss.3'); c.set(2 + k + i, y + 1, 'moss.2'); }
    }
  },
});
const ruinWall = structure({
  id: 'obj.struct.ruin_wall', w: 36, h: 32, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    const m = new Mask(c.w, c.h).addPolygon([[1, b + 1], [1, b - 24], [10, b - 27], [22, b - 25], [28, b - 18], [35, b - 16], [35, b + 1]]);
    stoneWall(c, { mask: m, size: 9, aspect: 0.6, gap: 1, seed: 17, steps: [1, 2, 3, 3, 4], wrap: false, moss: 0.5 });
    // carved panel: spiral + nine-dot row
    c.rect(6, b - 19, 14, 12, (x, y) => (y === b - 19 ? 'stone.4' : x === 19 ? 'stone.1' : 'stone.3'));
    crest(c, 8, b - 17, 'spiral', 'stone.1');
    for (let i = 0; i < 3; i++) c.set(15, b - 17 + i * 3, 'stone.1');
  },
});

// ------------------------------------------------------------------------------------------------- water & mountain

const ferryBoat = structure({
  id: 'obj.struct.ferry_boat', w: 60, h: 30, meta: { shadow: 'none', light: { radius: 48, color: AMBER, dx: 18, dy: -20 } }, snow: 1,
  draw: (c, o) => {
    const b = c.h - 2;
    // hull: flat-bottomed ferry, lit gunwale, dark waterline
    const hull = new Mask(c.w, c.h).addPolygon([[2, b - 10], [57, b - 10], [53, b - 2], [6, b - 2]]);
    hull.each((x, y) => c.set(x, y, y === b - 10 ? 'wood.4' : y < b - 7 ? 'wood.3' : y < b - 4 ? 'wood.2' : 'wood.1'));
    c.hline(6, 53, b - 1, o.winter ? 'mist.2' : 'water.4');
    c.rect(5, b - 13, 50, 3, (x, y) => (y === b - 13 ? 'wood.4' : x % 6 === 0 ? 'wood.1' : 'wood.3')); // deck seen from above
    // little cabin roof + mooring post + pole
    box3q(c, 14, b - 20, 16, 2, 6, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
    c.rect(12, b - 23, 20, 3, (x) => (x < 22 ? 'slate.3' : 'slate.2'));
    c.vline(46, b - 26, b - 10, 'wood.3'); c.vline(47, b - 26, b - 10, 'wood.1');
    hangLantern(c, 46, b - 26, 'amber', o.lit, 2);
    c.line(3, b - 27, 9, b - 11, 'wood.2');
  },
});

const ropewayPylon = structure({
  id: 'obj.struct.ropeway_pylon', w: 28, h: 76, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    box3q(c, 4, b - 6, 20, 2, 4, { ramp: 'stone' });
    // A-frame timber legs with cross bracing
    c.line(6, b - 5, 12, b - 62, 'wood.3'); c.line(7, b - 5, 13, b - 62, 'wood.2');
    c.line(21, b - 5, 15, b - 62, 'wood.1'); c.line(22, b - 5, 16, b - 62, 'wood.0');
    for (let k = 0; k < 4; k++) { const y = b - 15 - k * 13; c.line(8 + k, y, 20 - k, y - 10, 'wood.1'); c.line(8 + k, y - 10, 20 - k, y, 'wood.2'); }
    // cross-arm with iron sheaves and a snapped cable hanging down
    c.rect(2, b - 66, 24, 3, (x, y) => (y === b - 66 ? 'wood.4' : 'wood.2'));
    for (const sx of [5, 22]) { c.ellipse(sx, b - 68, 2, 2, 'iron.2'); c.set(sx, b - 68, 'iron.0'); }
    for (let y = b - 67; y < b - 40; y++) c.set(22 + Math.round(Math.sin((y - b) * 0.3)), y, 'iron.1');
    c.line(0, b - 70, 5, b - 69, 'iron.1');
  },
});

const springRocks = structure({
  id: 'obj.struct.spring_rocks', w: 36, h: 20, frames: 1, litFrames: [],
  draw: (c) => {
    const b = c.h - 2;
    for (const [x, y, rx, ry, stain] of [[9, b - 6, 8, 6, 'vermilion.2'], [24, b - 5, 9, 5, 'straw.2'], [17, b - 10, 6, 5, 'indigo.3']] as const) {
      c.ellipse(x, y, rx, ry, (px, py) => { const l = -(px - x) * 0.6 - (py - y) * 0.8; return l > 2 ? 'ink.2' : l > -2 ? 'stone.1' : 'ink.1'; });
      c.set(x - 2, y + 1, stain); c.set(x - 1, y + 1, stain); c.set(x - 1, y + 2, stain);
    }
    c.set(6, b - 11, 'stone.2'); c.set(21, b - 14, 'stone.3');
  },
});

const bambooSpout = structure({
  id: 'obj.struct.bamboo_spout', w: 24, h: 34, frames: 4, litFrames: [], anims: { idle: { frames: [0, 1, 2, 3], fps: 6 } },
  draw: (c, o) => {
    const b = c.h - 2;
    c.ellipse(15, b - 3, 8, 3, (x, y) => (y < b - 3 ? 'stone.3' : 'stone.1'));
    c.ellipse(15, b - 3, 5.5, 1.5, o.winter ? 'mist.3' : 'water.2');
    c.rect(2, b - 18, 3, 18, (x) => (x === 2 ? 'bamboo.3' : x === 3 ? 'bamboo.2' : 'bamboo.1')); c.hline(2, 4, b - 10, 'bamboo.0');
    for (let i = 0; i < 12; i++) { c.set(4 + i, b - 16 + Math.floor(i / 4), 'bamboo.3'); c.set(4 + i, b - 15 + Math.floor(i / 4), 'bamboo.1'); }
    if (!o.winter) { for (let y = b - 12; y < b - 3; y++) c.set(16 + ((y + o.frame) % 3 === 0 ? 1 : 0), y, (y + o.frame) % 2 ? 'water.5' : 'water.4'); c.set(14 + (o.frame % 2) * 3, b - 4, 'water.5'); }
    steam(c, 15, b - 8, 16, o.frame / 4);
  },
});

// ------------------------------------------------------------------------------------------------- festival connectables

/** Bunting: posts connect E/W with a swag of pennants. frame = connect mask (N1 E2 S4 W8). */
const bunting = connects({
  id: 'obj.struct.bunting', w: 16, h: 40, anchor: [8, 39],
  draw: (c, m) => {
    const b = 38;
    c.vline(7, b - 30, b, 'wood.3'); c.vline(8, b - 30, b, 'wood.1'); c.set(7, b - 31, 'straw.3');
    const cols = ['vermilion.3', 'straw.3', 'indigo.3', 'paper.4'];
    const swag = (x0: number, x1: number): void => {
      for (let x = x0; x <= x1; x++) { const t = Math.abs(x - (x0 + x1) / 2) / 8; c.set(x, b - 28 + Math.round((1 - t * t) * 3), 'ink.1'); }
      for (let x = x0 + 1; x < x1; x += 3) { const y = b - 27 + Math.round((1 - Math.pow(Math.abs(x - (x0 + x1) / 2) / 8, 2)) * 3); const col = cols[(x >> 2) % 4]; c.set(x, y, col); c.set(x + 1, y, col); c.set(x, y + 1, col); }
    };
    if (m.e) swag(9, 15);
    if (m.w) swag(0, 6);
  },
});

/** Lantern string: frames 0-15 unlit by connect mask, 16-31 the same lit. */
function stringFrame(c: PixelCanvas, mask: number, lit: boolean): void {
  const b = 38, e = (mask & 2) !== 0, w = (mask & 8) !== 0;
  c.vline(7, b - 30, b, 'wood.3'); c.vline(8, b - 30, b, 'wood.1');
  c.hline(5, 10, b - 31, 'wood.2');
  hangLantern(c, 8, b - 30, 'amber', lit, 2);
  const run = (x0: number, x1: number, col: LanternColor): void => {
    for (let x = x0; x <= x1; x++) c.set(x, b - 29 + Math.round(Math.sin(((x - x0) / Math.max(1, x1 - x0)) * Math.PI) * 2), 'ink.1');
    const mx = Math.round((x0 + x1) / 2);
    c.rect(mx - 1, b - 26, 3, 3, lit ? (col === 'red' ? 'ember.2' : 'amber.3') : col === 'red' ? 'vermilion.2' : 'paper.3');
  };
  if (e) run(10, 15, 'red');
  if (w) run(0, 5, 'amber');
}
const lanternStringSrc = structure({
  id: 'obj.struct.lantern_string', w: 16, h: 40, frames: 32, litFrames: Array.from({ length: 16 }, (_, i) => i + 16), winter: false, anchor: [8, 39],
  meta: { connects: true, shadow: 'none', light: { radius: 40, color: AMBER, dx: 0, dy: -24 } },
  draw: (c, o) => stringFrame(c, o.frame % 16, o.lit),
});

// ------------------------------------------------------------------------------------------------- big custom buildings

/** Broken ropeway station (6x4): stone platform, timber wheel-house, the great bull-wheel, a snapped cable. */
const ropewayStation = structure({
  id: 'build.ropeway_station', w: 6 * T + 12, h: 100, meta: { footprint: [6, 4], door: [1, 3] },
  draw: (c, o) => {
    const b = c.h - 2, x0 = 6, W = 6 * T;
    const plat = Mask.rect(c.w, c.h, x0, b - 12, W, 13);
    stoneWall(c, { mask: plat, size: 8, aspect: 0.6, gap: 1.2, seed: 77, steps: [1, 2, 3, 3, 4], wrap: false, moss: 0.4 });
    c.hline(x0, x0 + W - 1, b - 12, 'stone.4');
    // wheel-house: plank walls on the left, open bay on the right
    const wt = b - 52;
    c.rect(x0 + 2, wt, 40, 40, (x, y) => (x % 4 === 3 ? 'wood.0' : y < wt + 4 ? 'wood.1' : 'wood.2'));
    c.rect(x0 + 13, b - 36, 14, 24, (x, y) => (x === x0 + 13 || x === x0 + 26 || y === b - 36 ? 'wood.1' : o.lit ? 'amber.0' : 'ink.1'));
    // the notice inside the door
    c.rect(x0 + 17, b - 31, 6, 5, 'paper.3');
    timberPost(c, x0 + 42, wt - 4, b - 13); timberPost(c, x0 + W - 4, wt - 4, b - 13);
    c.rect(x0 + 45, wt, W - 49, 40, (x, y) => (y < wt + 3 ? 'ink.0' : 'ink.1'));
    // bull-wheel
    const wx = x0 + 68, wy = b - 34, r = 15;
    c.ellipse(wx, wy, r, r, (px, py) => { const d = Math.hypot(px + 0.5 - wx, py + 0.5 - wy); return d > r - 2.5 ? (px < wx ? 'iron.3' : 'iron.1') : 0; });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; c.line(Math.round(wx - Math.cos(a) * (r - 2)), Math.round(wy - Math.sin(a) * (r - 2)), Math.round(wx + Math.cos(a) * (r - 2)), Math.round(wy + Math.sin(a) * (r - 2)), 'iron.2'); }
    c.ellipse(wx, wy, 2.5, 2.5, 'iron.0');
    // roof: slate gable over the whole, with a broken corner
    const rt = wt - 18;
    for (let y = rt; y < wt; y++) for (let x = x0 - 3 + Math.round((y - rt) * -0.2); x < x0 + W + 3; x++) {
      if (x > x0 + W - 18 && y < rt + 10 && hash3(x >> 2, y >> 2, 3) < 0.6) continue; // missing tiles
      const iy = (wt - y) % 4, ib = (x - x0) % 4;
      c.set(x, y, iy === 3 ? 'slate.1' : ib === 0 ? 'slate.4' : ib < 3 ? 'slate.3' : 'slate.2');
    }
    c.hline(x0 - 3, x0 + W + 2, wt, 'wood.1'); c.hline(x0 - 3, x0 + W + 2, wt + 1, 'ink.0');
    c.hline(x0 + 2, x0 + W - 20, rt - 1, 'slate.4');
    // snapped cable drooping out over the edge + rusted car hook
    for (let x = wx; x < c.w - 1; x++) c.set(x, wy - r + Math.round(((x - wx) * (x - wx)) / 60), 'iron.1');
    signBoard(c, x0 + 2, wt + 6, 10, 8, 'bell', 'wood', 'paper.4');
    hangLantern(c, x0 + 7, wt + 2, 'amber', o.lit, 2);
  },
});

/** The Hollow Stair entrance (5x4): a tall carved arch in the cliff, nine steps up, a spiral over the keystone and the nine-dot. */
const mineMouth = structure({
  id: 'build.mine_mouth', w: 5 * T + 16, h: 104, meta: { footprint: [5, 4], door: [2, 3], light: { radius: 64, color: AMBER, dx: -22, dy: -40 } },
  draw: (c, o) => {
    const b = c.h - 2, W = c.w, cx = Math.floor(W / 2);
    // cliff face
    const cliff = new Mask(c.w, c.h).addPolygon([[1, b + 1], [1, 18], [12, 8], [30, 3], [52, 5], [74, 2], [W - 2, 12], [W - 2, b + 1]]);
    stoneWall(c, { mask: cliff, size: 11, aspect: 0.6, gap: 1.3, seed: 91, steps: [0, 1, 1, 2, 3], wrap: false, moss: 0.25 });
    // tufts on the cliff top
    for (let x = 4; x < W - 4; x += 5) if (cliff.has(x, 10) && !cliff.has(x, 4)) { /* top edge varies */ }
    // dressed-stone arch surround
    const ax = cx - 16, aw = 32, ay = b - 66;
    c.rect(ax - 5, ay - 4, aw + 10, b - ay - 10, (x, y) => (x < ax - 2 ? 'stone.4' : x > ax + aw + 1 ? 'stone.2' : 'stone.3'));
    for (let y = ay; y < b - 14; y += 7) { c.hline(ax - 5, ax - 1, y, 'stone.1'); c.hline(ax + aw + 1, ax + aw + 4, y, 'stone.1'); }
    // dark arched opening
    c.rect(ax, ay + 10, aw, b - ay - 24, (x, y) => (y < ay + 16 ? 'ink.0' : x < ax + 3 ? 'stone.0' : 'ink.1'));
    c.ellipse(cx, ay + 11, aw / 2, 11, (x, y) => (y < ay + 11 ? 'ink.0' : 'ink.0'));
    for (let x = ax - 2; x < ax + aw + 2; x++) { const d = (x + 0.5 - cx) / (aw / 2 + 2); const y = Math.round(ay + 11 - Math.sqrt(Math.max(0, 1 - d * d)) * 13); c.set(x, y, 'stone.5'); c.set(x, y - 1, 'stone.4'); }
    // keystone with the inward spiral, nine-dot on the left jamb
    c.rect(cx - 4, ay - 5, 9, 8, (x) => (x < cx ? 'stone.4' : 'stone.3'));
    crest(c, cx - 2, ay - 4, 'spiral', 'stone.1');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.set(ax - 4 + i * 1 + (i), ay + 18 + j * 3, 'stone.5');
    // nine steps up to the mouth (5 visible treads)
    for (let k = 0; k < 5; k++) box3q(c, ax - 6 + k * 2, b - 13 + k * 2 - 0, aw + 12 - k * 4, 1, 2, { ramp: 'stone', steps: [5, 4, 3, 2, 1] });
    for (let k = 0; k < 5; k++) box3q(c, ax - 10 + k, b - 5 - k * 2 + 4 - 4, aw + 20 - k * 2, 1, 2, { ramp: 'stone' });
    // delvers' lantern on an iron ring
    c.ellipse(ax - 11, ay + 20, 2, 2, 'iron.2'); c.set(ax - 11, ay + 20, 0);
    hangLantern(c, ax - 11, ay + 22, 'amber', o.lit, 1);
    // timber pit props inside the mouth
    c.vline(ax + 3, ay + 14, b - 14, 'wood.2'); c.vline(ax + aw - 4, ay + 14, b - 14, 'wood.1'); c.hline(ax + 3, ax + aw - 4, ay + 14, 'wood.2');
  },
});

void barrel; void lightGlass; void building;

export default [
  ...shrineGate, ...bellFrame, ...bridgePost, ...bridgePostWood, ...ribbonTree, ...cranePole, ...noticeBoard, ...villageWell,
  ...stalls, ...festivalStall, ...fenCart,
  ...benchStone, ...benchWood, ...signpost, ...markerNine, ...waystone,
  ...ruinColumn, ...ruinColumnBroken, ...ruinLantern, ...ruinStairs, ...ruinWall,
  ...ferryBoat, ...ropewayPylon, ...springRocks, ...bambooSpout,
  bunting, ...lanternStringSrc,
  ...ropewayStation, ...mineMouth,
];
