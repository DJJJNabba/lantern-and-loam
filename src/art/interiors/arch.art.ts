/**
 * Architecture as objects: interior doors (hinged + sliding paper door: frame 0 closed, 1 open), sliding paper screen
 * partition (closed/open), windows with a soft daylight panel (wall pieces), stairs up/down, pillar, ceiling beam
 * (overhead, connects E/W), entry mats (floor, mark exit warps), doorway curtain (overhead).
 */
import { sheet, sprite, outline, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { dots, fill, fw, h3, obj, objSheet, paperLattice } from './lib';

// ---------------------------------------------------------------------------------------------- doors

/** Hinged plank door filling a 1-tile wall opening (32 px tall). */
function doorWood(c: PixelCanvas, open: boolean): void {
  const x = 1, W = 16, by = c.h - 2, top = by - 31;
  // frame (lintel + jambs)
  fill(c, x, top, W, 32, (i, j) => (j < 3 ? (j === 0 ? 'wood.3' : 'wood.1') : i < 2 ? (i === 0 ? 'wood.3' : 'wood.2') : i > W - 3 ? 'wood.0' : 0));
  if (!open) {
    fill(c, x + 2, top + 3, W - 4, 29, (i, j) => (i % 4 === 3 ? 'wood.1' : j === 28 ? 'wood.0' : i < 2 ? 'wood.4' : 'wood.3'));
    for (const by2 of [top + 8, top + 24]) c.hline(x + 2, x + W - 3, by2, 'wood.1');
    dots(c, [[x + W - 6, top + 16], [x + W - 6, top + 17]], 'iron.3'); c.set(x + W - 5, top + 17, 'iron.0');
  } else {
    // dark doorway + the door swung inward (edge-on along the left jamb)
    fill(c, x + 2, top + 3, W - 4, 29, (_i, j) => (j < 4 ? 'ink.0' : 'ink.1'));
    fill(c, x + 2, top + 3, 3, 29, (i) => (i === 0 ? 'wood.4' : i === 1 ? 'wood.3' : 'wood.1'));
    c.hline(x + 5, x + W - 3, by, 'wood.2'); // threshold
  }
}

/** Sliding paper door in a wooden frame. open: the leaf slides behind the right half. */
function doorSliding(c: PixelCanvas, open: boolean): void {
  const x = 1, W = 16, by = c.h - 2, top = by - 31;
  fill(c, x, top, W, 32, (i, j) => (j < 3 ? (j === 0 ? 'wood.3' : 'wood.1') : i < 2 ? (i === 0 ? 'wood.3' : 'wood.2') : i > W - 3 ? 'wood.0' : 0));
  if (!open) {
    paperLattice(c, x + 2, top + 3, W - 4, 26, { gx: 4, gy: 5, bar: 'wood.2' });
    fill(c, x + 2, top + 29, W - 4, 3, (_i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
    c.vline(x + 3, top + 15, top + 16, 'wood.0');
  } else {
    fill(c, x + 2, top + 3, 6, 29, (_i, j) => (j < 4 ? 'ink.0' : 'ink.1'));
    paperLattice(c, x + 8, top + 3, W - 10, 26, { gx: 3, gy: 5, bar: 'wood.1', paper: ['paper.3', 'paper.2'] });
    fill(c, x + 8, top + 29, W - 10, 3, (_i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
    c.hline(x + 2, x + 7, by, 'wood.2');
  }
}

/** 2-wide sliding paper partition. frame 0 closed (two leaves), 1 open (both leaves stacked on the right). */
function paperScreen(c: PixelCanvas, open: boolean): void {
  const x = 1, W = 32, by = c.h - 2, top = by - 27;
  // top rail + floor track
  fill(c, x, top, W, 2, (_i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
  fill(c, x, by - 1, W, 2, (_i, j) => (j === 0 ? 'wood.2' : 'wood.0'));
  const leaf = (lx: number, shade: boolean): void => {
    fill(c, lx, top + 2, 16, 24, (i, j) => (i === 0 ? 'wood.3' : i === 15 ? 'wood.0' : j === 0 || j === 23 || j === 16 ? 'wood.1' : 0));
    paperLattice(c, lx + 1, top + 3, 14, 13, { gx: 5, gy: 4, bar: 'wood.1', paper: shade ? ['paper.3', 'paper.2'] : ['paper.4', 'paper.3'] });
    fill(c, lx + 1, top + 19, 14, 6, (i, j) => (j === 5 ? 'wood.1' : i % 5 === 4 ? 'wood.1' : 'wood.2'));
    c.vline(lx + (shade ? 2 : 13), top + 17, top + 18, 'wood.0');
  };
  if (!open) { leaf(x, false); leaf(x + 16, true); }
  else { leaf(x + 16, true); c.vline(x + 15, top + 2, by - 2, 'wood.0'); leaf(x + 14, false); }
}

// ---------------------------------------------------------------------------------------------- windows

/** Lattice window on a 32 px wall canvas, glowing with soft daylight (pale paper + a sky tint). */
function windowLattice(c: PixelCanvas, tw: number): void {
  const x = 2, W = tw * 16 - 2, top = 4, H = 12;
  fill(c, x - 1, top - 1, W + 2, H + 2, (i, j) => (i === 0 || j === 0 ? 'wood.3' : i === W + 1 || j === H + 1 ? 'wood.0' : 0));
  fill(c, x, top, W, H, (i, j) => {
    if (i % 4 === 3 || j % 4 === 3) return 'wood.1';
    // daylight: bright paper, with a pale-sky blush toward the upper left
    return i + j < 7 ? 'sky.3' : j < 2 ? 'snow.2' : 'paper.4';
  });
  // sill
  fill(c, x - 2, top + H + 1, W + 4, 2, (i, j) => (j === 0 ? (i < W * 0.6 ? 'wood.4' : 'wood.3') : 'wood.1'));
}

function windowRound(c: PixelCanvas): void {
  const cx = 9, cy = 10, r = 6.5;
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d > r + 1) continue;
      if (d > r - 0.6) { c.set(x, y, x + y < cx + cy ? 'wood.3' : 'wood.1'); continue; }
      const bar = x === cx || y === cy + 2;
      c.set(x, y, bar ? 'wood.1' : x + y < cx + cy - 3 ? 'sky.3' : 'paper.4');
    }
  // a bamboo shoot silhouette seen through the paper
  dots(c, [[cx + 3, cy - 3], [cx + 3, cy - 2], [cx + 3, cy - 1], [cx + 3, cy + 1], [cx + 2, cy - 2], [cx + 4, cy - 4]], 'mist.1');
}

// ---------------------------------------------------------------------------------------------- stairs

/** Wooden stairs rising north into the wall (2 wide). Treads lit, risers shaded, darker as they recede. */
function stairsUp(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  // stringers
  fill(c, x, by - 33, 2, 34, (i) => (i === 0 ? 'wood.3' : 'wood.2'));
  fill(c, x + W - 2, by - 33, 2, 34, (i) => (i === 0 ? 'wood.1' : 'wood.0'));
  for (let k = 0; k < 6; k++) {
    const ty = by - 4 - k * 5; // tread top
    const dim = Math.min(3, Math.floor(k / 2));
    fill(c, x + 2, ty, W - 4, 2, (i) => (i < 4 ? `wood.${Math.max(1, 5 - dim)}` : `wood.${Math.max(1, 4 - dim)}`));
    fill(c, x + 2, ty + 2, W - 4, 3, (_i, j) => `wood.${Math.max(0, (j === 2 ? 1 : 2) - Math.floor(dim / 2))}`);
  }
  // darkness at the top where the stairs pass through the ceiling
  fill(c, x + 2, by - 33, W - 4, 3, (_i, j) => (j < 2 ? 'ink.0' : 'ink.1'));
}

/** Stair opening in the floor going down (floor layer). */
function stairsDown(c: PixelCanvas): void {
  const x = 1, W = 32, y0 = 1, H = 16;
  // rim
  fill(c, x, y0, W, H, (i, j) => (j === 0 || i === 0 ? 'wood.4' : j === H - 1 || i === W - 1 ? 'wood.1' : i < 2 || i > W - 3 || j < 2 ? 'wood.3' : 0));
  // steps descending into the dark (each lower = darker)
  for (let k = 0; k < 4; k++) {
    const ty = y0 + 2 + k * 3;
    const s = Math.max(0, 3 - k);
    fill(c, x + 2, ty, W - 4, 3, (_i, j) => (k === 3 ? 'ink.0' : j === 0 ? `wood.${s}` : j === 2 ? 'ink.1' : `wood.${Math.max(0, s - 1)}`));
  }
  fill(c, x + 2, y0 + 2, W - 4, 1, () => 'ink.1'); // shadow under the north rim
}

// ---------------------------------------------------------------------------------------------- structure

function pillar(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  // stone footing
  fill(c, cx - 5, by - 4, 11, 5, (i, j) => (j === 0 ? 'stone.4' : i < 2 ? 'stone.3' : i > 8 ? 'stone.1' : j === 4 ? 'stone.1' : 'stone.2'));
  // timber post, 6 px, rising to the top of the canvas (passes in front of the wall)
  for (let y = 0; y < by - 4; y++) {
    c.set(cx - 3, y, 'wood.4'); c.set(cx - 2, y, 'wood.3'); c.set(cx - 1, y, 'wood.3'); c.set(cx, y, 'wood.2'); c.set(cx + 1, y, 'wood.2'); c.set(cx + 2, y, 'wood.1');
    if (h3(cx, y >> 2, 5) < 0.15) c.set(cx, y, 'wood.1');
  }
  // a paper charm pinned to it
  fill(c, cx - 2, 14, 3, 6, (i, j) => (j === 5 ? 'paper.1' : i === 2 ? 'paper.2' : 'paper.4'));
  dots(c, [[cx - 1, 16], [cx - 1, 17]], 'vermilion.2');
}

/** Ceiling beam crossing the room high overhead (connects E/W). Canvas 16x40: the beam sits ~30 px above the floor. */
function ceilingBeam(c: PixelCanvas, e: boolean, w: boolean): void {
  for (let x = 0; x < 16; x++) {
    c.set(x, 0, 'wood.0');
    c.set(x, 1, 'wood.3'); c.set(x, 2, 'wood.2'); c.set(x, 3, 'wood.2'); c.set(x, 4, 'wood.1'); c.set(x, 5, 'wood.1');
    c.set(x, 6, 'ink.0');
    if (h3(x >> 2, 1, 9) < 0.2) c.set(x, 3, 'wood.1');
  }
  if (!w) { for (let y = 0; y < 7; y++) c.set(0, y, 'ink.0'); c.vline(1, 1, 5, 'wood.4'); }
  if (!e) { for (let y = 0; y < 7; y++) c.set(15, y, 'ink.0'); c.vline(14, 1, 5, 'wood.0'); }
}

/** Soft shadow band a ceiling beam throws on the floor (floor layer, semi-transparent ink; connects E/W). */
function beamShadow(c: PixelCanvas): void {
  const alpha = [40, 70, 80, 80, 70, 40];
  for (let j = 0; j < 6; j++) for (let x = 0; x < 16; x++) { c.set(x, 5 + j, 'ink.0'); c.setAlpha(x, 5 + j, alpha[j]); }
}

/** Woven straw entry mat (floor layer) — marks an exit warp. */
function entryMat(c: PixelCanvas, tw: number): void {
  const x = 2, W = tw * 16 - 2, y = 4, H = 11;
  fill(c, x, y, W, H, (i, j) => {
    if (i === 0 || j === 0 || i === W - 1 || j === H - 1) return 'earth.2';
    if (i === 1 || j === 1 || i === W - 2 || j === H - 2) return 'straw.1';
    return ((i >> 1) + (j >> 1)) % 2 ? 'straw.2' : 'straw.3';
  });
  // two woven bands across the mat
  for (const j of [3, H - 4]) for (let i = 2; i < W - 2; i++) c.set(x + i, y + j, i % 2 ? 'earth.3' : 'earth.2');
  outline(c, {});
}

/** Split doorway curtain hanging in a doorway (overhead). */
function doorCurtain(c: PixelCanvas, ramp: string): void {
  const x = 1, W = 16;
  fill(c, x - 1, 0, W + 2, 2, (_i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
  for (let p = 0; p < 3; p++) {
    const px = x + p * 5 + (p > 0 ? 1 : 0), pw = 5;
    fill(c, px, 2, pw, 12, (i, j) => (j === 11 ? `${ramp}.0` : i === 0 ? `${ramp}.3` : i === pw - 1 ? `${ramp}.1` : `${ramp}.2`));
  }
  // crest across the middle panel: a ring with a leaf
  // crest across the panels: a white band with a hollow diamond
  for (let i = 0; i < W; i++) if (c.get(x + i, 10)) c.set(x + i, 10, 'paper.3');
  dots(c, [[x + 7, 4], [x + 6, 5], [x + 8, 5], [x + 5, 6], [x + 9, 6], [x + 6, 7], [x + 8, 7], [x + 7, 8]], 'paper.4');
}

const floorSprite = (id: string, tw: number, th: number, draw: (c: PixelCanvas) => void): SpriteSource => {
  const W = tw * 16 + 2, H = th * 16 + 2;
  return sprite({ id: `obj.${id}`, w: W, h: H, anchor: [W / 2, H - 1], meta: { shadow: 'none', layer: 'floor' }, draw });
};

export default [
  objSheet('furn.door_wood', fw(1), 34, 2, (c, f) => doorWood(c, f === 1), { anims: { closed: { frames: [0], fps: 1 }, open: { frames: [1], fps: 1 } } }),
  objSheet('furn.door_sliding', fw(1), 34, 2, (c, f) => doorSliding(c, f === 1), { anims: { closed: { frames: [0], fps: 1 }, open: { frames: [1], fps: 1 } } }),
  objSheet('furn.paper_screen', fw(2), 30, 2, (c, f) => paperScreen(c, f === 1), { anims: { closed: { frames: [0], fps: 1 }, open: { frames: [1], fps: 1 } } }),
  obj('furn.window', fw(1), 32, (c) => windowLattice(c, 1), { meta: { wall: true } }),
  obj('furn.window_wide', fw(2), 32, (c) => windowLattice(c, 2), { meta: { wall: true } }),
  obj('furn.window_round', fw(1), 32, windowRound, { meta: { wall: true } }),
  obj('furn.stairs_up', fw(2), 36, stairsUp),
  floorSprite('furn.stairs_down', 2, 1, (c) => { stairsDown(c); outline(c, {}); }),
  obj('furn.pillar', fw(1), 48, pillar),
  sheet({ id: 'obj.furn.ceiling_beam', w: 16, h: 40, frames: 16, meta: { connects: true, shadow: 'none', layer: 'overhead' }, draw: (c, m) => ceilingBeam(c, !!(m & 2), !!(m & 8)) }),
  sheet({ id: 'obj.furn.beam_shadow', w: 16, h: 16, frames: 1, anchor: [8, 16], meta: { shadow: 'none', layer: 'floor' }, draw: beamShadow }),
  floorSprite('furn.entry_mat', 2, 1, (c) => entryMat(c, 2)),
  floorSprite('furn.entry_mat_small', 1, 1, (c) => entryMat(c, 1)),
  obj('furn.door_curtain', fw(1), 34, (c) => doorCurtain(c, 'indigo'), { meta: { layer: 'overhead' } }),
  obj('furn.door_curtain_red', fw(1), 34, (c) => doorCurtain(c, 'vermilion'), { meta: { layer: 'overhead' } }),
] satisfies SpriteSource[];
