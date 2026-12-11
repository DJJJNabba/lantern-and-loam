/**
 * Interior terrain: floors (autotile 'single': frames = random variants), walls (autotile 'wall': a 2-row face set
 * plus 16 cap frames), and the void. No outlines on terrain.
 *
 * Wall sheet layout (`terrain.wall_*`), meta.wall = { rows: 2, mids: 4, cols, cap: 12 }:
 *   frames 0..11  face: row * 6 + col, cols = [left, mid0..mid3, right, single]  (row 0 = upper face, row 1 = lower)
 *   frames 12..27 cap:  12 + mask, mask bit set where that neighbour is NOT wall (N=1, E=2, S=4, W=8)
 * View rule (see README): a wall tile whose south neighbour is not wall → face row 1; a wall tile whose south
 * neighbour is a face-row-1 tile → face row 0; every other wall tile → cap. Face cols: left/right where the face run
 * ends (the neighbour west/east is not a face tile), else mid (tx % 4).
 */
import { PixelCanvas, hash3, soil, stoneWall, wallSet } from '@/art/kit';
import type { BakedSprite, SpriteSource } from '@/core/art';
import { sheet } from '@/art/kit';
import { fill } from './lib';

// ---------------------------------------------------------------------------------------------- floors

/** Warm planks running left-right. Board tone is fixed per board row (so tiles join in any variant order). */
function floorWood(c: PixelCanvas, v: number): void {
  for (let y = 0; y < 16; y++) {
    const b = y >> 2, inb = y & 3;
    for (let x = 0; x < 16; x++) {
      let s = 3;
      if (inb === 3) s = 2; // seam (soft)
      // grain: a few long streaks along the board (clusters of 3-5 px)
      if (inb === 2) {
        const g = hash3(Math.floor((x + b * 5) / 5) + v * 7, b, 17);
        if (g < 0.22) s = 2;
      }
      c.set(x, y, `wood.${s}`);
    }
    if (inb === 0) for (let x = 0; x < 16; x++) if (hash3(x >> 2, b, 40 + v) < 0.3) c.set(x, y, 'wood.4');
  }
  // butt joints: one or two short dark ends per tile, staggered by variant
  const joints = [[[4, 0], [11, 2]], [[9, 1], [2, 3]], [[13, 0], [6, 2]], [[1, 1], [12, 3]]][v % 4];
  for (const [jx, b] of joints) for (let j = 0; j < 3; j++) c.set(jx, b * 4 + j, 'wood.1');
  // a knot now and then
  if (v === 1) { c.set(5, 5, 'wood.1'); c.set(6, 5, 'wood.2'); }
  if (v === 3) { c.set(12, 9, 'wood.1'); c.set(11, 9, 'wood.2'); }
}

/** Woven reed mat: fine weave, cloth borders top and bottom (mats run in horizontal strips). */
function floorMat(c: PixelCanvas, v: number): void {
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      // weave: fine horizontal reed rows; every other row is a touch darker, stitches offset per row pair
      const row = y >> 1;
      const st = ((x + (row & 1) * 2) % 4) === 0;
      let col = (y & 1) === 1 ? 'bamboo.3' : 'paper.2';
      if (st && (y & 1) === 0) col = 'bamboo.3';
      if ((y & 1) === 1 && hash3(x >> 2, y, 30 + v) < 0.1) col = 'paper.1';
      c.set(x, y, col);
    }
  // cloth edging along the top of each mat: dark indigo band; seam shadow along the bottom
  fill(c, 0, 0, 16, 2, (_i, j) => (j === 0 ? 'indigo.2' : 'indigo.1'));
  if (v === 1) for (let x = 3; x < 16; x += 8) c.set(x, 0, 'indigo.3'); // stitch dots on some mats
  c.hline(0, 15, 15, 'bamboo.2');
}

/** Flagstones: two staggered courses of squared stones per tile, mortar on the joints. */
function floorStone(c: PixelCanvas, v: number): void {
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const course = y >> 3;
      const off = course ? 4 : 0;
      const sx = (x + off) % 16, sxi = (x + off) >> 3; // stone index along
      const stoneId = course * 4 + sxi + v * 9;
      const t = hash3(stoneId, 1, 77);
      let s = t < 0.35 ? 2 : 3;
      const lx = sx & 7, ly = y & 7;
      if (lx === 7 || ly === 7) { c.set(x, y, 'stone.1'); continue; } // mortar
      if (lx === 0 || ly === 0) s = Math.min(3, s + 1); // lit top-left bevel
      else if (lx === 6 || ly === 6) s = Math.max(1, s - 1); // shaded bottom-right bevel
      c.set(x, y, `stone.${s}`);
    }
}

/** Packed earth: calm base with small clod / pebble clusters (soil texture). */
function floorEarth(c: PixelCanvas, v: number): void {
  soil(c, { seed: 61 + v * 13, pebbles: v === 1 ? 0.8 : 0.3, wrap: true });
}

function floor(id: string, variants: number, draw: (c: PixelCanvas, v: number) => void): SpriteSource {
  return sheet({ id: `terrain.${id}`, w: 16, h: 16, frames: variants, anchor: 'tl', meta: { variants }, draw });
}

// ---------------------------------------------------------------------------------------------- walls

type WallStyle = 'plaster' | 'wood' | 'stone';

/** Face strip (2 rows, 32 px). Posts every 32 px; ends get a corner post. */
function wallFace(style: WallStyle, c: PixelCanvas, ends: { left: boolean; right: boolean; period: number }): void {
  const W = c.w, H = c.h, P = ends.period;
  const pxm = (x: number): number => ((x % P) + P) % P;
  if (style === 'stone') {
    stoneWall(c, { size: 9, aspect: 0.6, gap: 1.2, period: P, seed: 31, steps: [1, 1, 2, 2, 3], mortar: 'stone.0', wrap: true });
    // ceiling shadow at the top, timber lintel
    for (let x = 0; x < W; x++) {
      c.set(x, 0, 'wood.2'); c.set(x, 1, 'wood.1'); c.set(x, 2, 'wood.1'); c.set(x, 3, 'ink.0');
      if (c.get(x, 4) !== undefined && hash3(pxm(x), 4, 1) < 0.7) c.set(x, 4, 'stone.0');
      c.set(x, H - 1, 'stone.0');
    }
    if (ends.left) for (let y = 0; y < H; y++) { c.set(0, y, 'stone.3'); c.set(1, y, y < 4 ? 'wood.2' : 'stone.2'); }
    if (ends.right) for (let y = 0; y < H; y++) { c.set(W - 1, y, 'ink.0'); c.set(W - 2, y, y < 4 ? 'wood.0' : 'stone.1'); }
    return;
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const lx = pxm(x);
      let col: string;
      if (style === 'plaster') {
        if (y < 18) {
          // cream plaster, darker under the ceiling beam
          col = y < 5 ? 'paper.1' : y < 7 ? 'paper.2' : 'paper.3';
          if (y >= 8 && hash3(lx >> 1, y >> 1, 9) < 0.05) col = 'paper.2';
        } else {
          // wainscot: vertical boards
          const b = lx % 8;
          col = b === 7 ? 'wood.1' : b === 0 ? 'wood.3' : hash3(lx >> 3, 2, 5) < 0.5 ? 'wood.2' : 'wood.3';
          if (b !== 7 && b !== 0 && hash3(lx, y >> 2, 6) < 0.12) col = 'wood.2';
        }
      } else {
        // timber wall: wide vertical boards
        const b = lx % 6;
        const t = hash3(lx / 6 | 0, 3, 8);
        col = b === 5 ? 'wood.1' : b === 0 ? (t < 0.5 ? 'wood.3' : 'wood.4') : t < 0.5 ? 'wood.2' : 'wood.3';
        if (b > 0 && b < 5 && hash3(lx, y >> 2, 12) < 0.1) col = 'wood.2';
        if (y < 6) col = y < 4 ? 'wood.1' : (b === 5 ? 'wood.0' : 'wood.2');
      }
      c.set(x, y, col);
    }
  // ceiling beam (front face) + shadow line
  for (let x = 0; x < W; x++) {
    c.set(x, 0, 'wood.2'); c.set(x, 1, 'wood.1'); c.set(x, 2, 'wood.1'); c.set(x, 3, 'wood.0');
  }
  if (style === 'plaster') {
    // tie rail between plaster and wainscot
    for (let x = 0; x < W; x++) { c.set(x, 16, 'wood.3'); c.set(x, 17, 'wood.1'); }
  }
  // baseboard + floor contact
  for (let x = 0; x < W; x++) {
    c.set(x, H - 4, 'wood.3'); c.set(x, H - 3, 'wood.2'); c.set(x, H - 2, 'wood.1'); c.set(x, H - 1, 'wood.0');
  }
  // posts every 32 px (lit left side), soft shadow on the plaster to their right
  const postAt = (x0: number): void => {
    for (let y = 0; y < H; y++) {
      c.set(x0, y, y < 4 ? 'wood.2' : 'wood.3'); c.set(x0 + 1, y, 'wood.2'); c.set(x0 + 2, y, 'wood.1');
      if (style === 'plaster' && y > 3 && y < 16 && x0 + 3 < W) c.set(x0 + 3, y, 'paper.2');
    }
  };
  for (let x = 0; x < W; x++) if ((pxm(x) === 0 || pxm(x) === 32) && x + 2 < W && !(ends.right && x >= W - 16)) postAt(x);
  if (ends.left) postAt(0);
  if (ends.right) {
    for (let y = 0; y < H; y++) { c.set(W - 3, y, 'wood.3'); c.set(W - 2, y, 'wood.1'); c.set(W - 1, y, 'wood.0'); }
  }
}

/** Wall top seen from above (side walls, south walls, the band above a face). mask: open (non-wall) neighbours. */
function wallCap(style: WallStyle, c: PixelCanvas, mask: number): void {
  const base = style === 'stone' ? ['stone.0', 'stone.1', 'stone.2'] : ['wood.0', 'wood.1', 'wood.2'];
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      let k = 0;
      if (style === 'stone') k = hash3(x >> 2, y >> 1, 3) < 0.35 ? 1 : 0;
      else k = (y % 8 === 3) ? 1 : hash3(x >> 3, y, 4) < 0.08 ? 1 : 0; // beam seams
      c.set(x, y, base[k]);
    }
  // edges facing the room: a lit rim (N/W) or a darker rim (S/E) plus a top-face sliver of the wall material
  const rim = style === 'stone' ? 'stone.3' : 'wood.3';
  if (mask & 1) c.hline(0, 15, 0, rim);
  if (mask & 8) c.vline(0, 0, 15, rim);
  if (mask & 2) { c.vline(15, 0, 15, base[2]); c.vline(14, 0, 15, 'ink.0'); }
  if (mask & 4) { c.hline(0, 15, 15, base[2]); }
}

function wallSheet(id: string, style: WallStyle): SpriteSource {
  const face = wallSet({ id: `terrain.${id}`, rows: 2, mids: 4, draw: (c, ends) => wallFace(style, c, ends) });
  const caps = sheet({ id: `terrain.${id}`, w: 16, h: 16, frames: 16, anchor: 'tl', draw: (c, m) => wallCap(style, c, m) });
  return {
    id: `terrain.${id}`,
    bake: (): BakedSprite => {
      const f = face.bake(), k = caps.bake();
      const wall = f.meta?.wall as { rows: number; mids: number; cols: string[] };
      return { ...f, frames: [...f.frames, ...k.frames], meta: { ...f.meta, wall: { ...wall, cap: f.frames.length } } };
    },
  };
}

export default [
  floor('floor_wood', 4, floorWood),
  floor('floor_mat', 2, floorMat),
  floor('floor_stone', 3, floorStone),
  floor('floor_earth', 2, floorEarth),
  wallSheet('wall_plaster', 'plaster'),
  wallSheet('wall_wood', 'wood'),
  wallSheet('wall_stone', 'stone'),
  sheet({ id: 'terrain.void', w: 16, h: 16, frames: 1, anchor: 'tl', meta: { variants: 1 }, draw: (c) => c.rect(0, 0, 16, 16, 'ink.0') }),
] satisfies SpriteSource[];
