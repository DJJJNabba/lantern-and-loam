/**
 * Item icons `item.<itemId>` for every furniture item, generated from the object sprites: crop to the opaque bounds,
 * strip the outer outline, fit into 14x14 (block-majority downscale when larger), re-outline. Lit light sources use
 * their first lit frame. Items without an object sprite are skipped (the store shows its placeholder).
 */
import { PixelCanvas, outline } from '@/art/kit';
import type { IndexedImage, SpriteSource } from '@/core/art';
import { FURNITURE_SPECS } from '@/content/items/furniture';
import { itemIdOf } from '@/content/objects/furn_lib';
import stations from './stations.art';
import home from './home.art';
import decor from './decor.art';
import light from './light.art';
import shops from './shops.art';
import work from './work.art';
import arch from './arch.art';

const SOURCES = new Map<string, SpriteSource>();
for (const s of [...stations, ...home, ...decor, ...light, ...shops, ...work, ...arch]) SOURCES.set(s.id, s);

const opaque = (f: IndexedImage, x: number, y: number): boolean => x >= 0 && y >= 0 && x < f.w && y < f.h && f.idx[y * f.w + x] !== 0;

/** Fit an object frame into a 16x16 icon canvas. */
function fitIcon(f: IndexedImage, c: PixelCanvas): void {
  // strip the outer outline ring (pixels touching transparency) unless the sprite is tiny
  let minX = f.w, minY = f.h, maxX = -1, maxY = -1;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (opaque(f, x, y)) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  if (maxX < 0) return;
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  if (bw <= 16 && bh <= 16) {
    // fits with its own outline: centre it
    const ox = Math.floor((16 - bw) / 2) - minX, oy = Math.floor((16 - bh) / 2) - minY;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) if (opaque(f, x, y)) c.set(x + ox, y + oy, f.idx[y * f.w + x]);
    return;
  }
  const inner = (x: number, y: number): boolean => opaque(f, x, y) && opaque(f, x - 1, y) && opaque(f, x + 1, y) && opaque(f, x, y - 1) && opaque(f, x, y + 1);
  const sx0 = minX + 1, sy0 = minY + 1, sw = bw - 2, sh = bh - 2;
  const scale = Math.min(14 / sw, 14 / sh, 1);
  const dw = Math.max(1, Math.round(sw * scale)), dh = Math.max(1, Math.round(sh * scale));
  const ox = 1 + Math.floor((14 - dw) / 2), oy = 1 + Math.floor((14 - dh) / 2);
  const counts = new Map<number, number>();
  for (let dy = 0; dy < dh; dy++)
    for (let dx = 0; dx < dw; dx++) {
      const x0 = sx0 + Math.floor((dx * sw) / dw), x1 = sx0 + Math.max(Math.floor(((dx + 1) * sw) / dw), Math.floor((dx * sw) / dw) + 1);
      const y0 = sy0 + Math.floor((dy * sh) / dh), y1 = sy0 + Math.max(Math.floor(((dy + 1) * sh) / dh), Math.floor((dy * sh) / dh) + 1);
      counts.clear();
      let clear = 0, total = 0;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          total++;
          if (!inner(x, y) && !opaque(f, x, y)) { clear++; continue; }
          const v = f.idx[y * f.w + x];
          counts.set(v, (counts.get(v) ?? 0) + 1);
        }
      if (clear * 2 > total) continue;
      let best = 0, bn = -1;
      for (const [v, n] of counts) if (n > bn) { bn = n; best = v; }
      if (best) c.set(ox + dx, oy + dy, best);
    }
  outline(c, {});
}

const LIT_FIRST = new Set(['light']);

// ---------------------------------------------------------------------------------------------- hand-drawn icons
// Wide / flat / wall pieces lose their form in the block downscale (thin slivers, noisy lattices). These are drawn
// by hand at 16x16 in the inventory language: chunky ¾ view, lit top face, darker front, 1 px coloured outline.
type C = PixelCanvas;
type Ink = string;
const R = (c: C, x: number, y: number, w: number, h: number, i: Ink | ((x: number, y: number) => Ink)): void => {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { const k = typeof i === 'string' ? i : i(xx - x, yy - y); if (k) c.set(xx, yy, k); }
};
const D = (c: C, pts: Array<[number, number]>, i: Ink): void => { for (const [x, y] of pts) c.set(x, y, i); };
/** ¾ slab: lit top face (rows `top`) over a front face (rows `front`), ramp steps hi → lo. */
function slab(c: C, x: number, y: number, w: number, top: number, front: number, ramp: string, s = [4, 3, 2, 1]): void {
  R(c, x, y, w, top, (i, j) => (j === 0 ? `${ramp}.${s[0]}` : i === w - 1 ? `${ramp}.${s[2]}` : `${ramp}.${s[1]}`));
  R(c, x, y + top, w, front, (i, j) => (j === front - 1 ? `${ramp}.${s[3] - 1 < 0 ? 0 : s[3] - 1}` : i === 0 ? `${ramp}.${s[1]}` : i >= w - 2 ? `${ramp}.${s[3]}` : `${ramp}.${s[2]}`));
}
function cup(c: C, x: number, y: number): void { R(c, x, y, 2, 2, 'paper.4'); c.set(x + 1, y + 1, 'paper.2'); c.set(x, y, 'tea.3'); }

function bedIcon(c: C, two: boolean): void {
  const x = two ? 1 : 3, w = two ? 14 : 10;
  R(c, x, 1, w, 3, (i, j) => (i === 0 || i === w - 1 ? 'wood.2' : j === 0 ? 'wood.4' : j === 1 ? 'paper.3' : 'wood.1')); // headboard
  for (let i = 3; i < w - 1; i += 3) c.set(x + i, 2, 'wood.2');
  R(c, x, 4, w, 10, (i) => (i === 0 ? 'paper.4' : i === w - 1 ? 'paper.1' : 'paper.3'));               // futon
  for (const px of two ? [x + 1, x + 8] : [x + 2]) { R(c, px, 4, two ? 5 : 6, 3, (i, j) => (j === 2 ? 'paper.2' : i === 0 || j === 0 ? 'paper.4' : 'paper.3')); c.set(px + 2, 5, 'indigo.3'); }
  R(c, x, 7, w, 6, (i, j) => (j === 0 ? 'paper.4' : i === 0 ? 'indigo.3' : i === w - 1 ? 'indigo.1' : j === 5 ? 'indigo.1' : 'indigo.2')); // quilt
  D(c, two ? [[x + 3, 9], [x + 4, 10], [x + 9, 10], [x + 10, 11]] : [[x + 3, 9], [x + 4, 10], [x + 7, 11]], 'straw.2');
  R(c, x, 13, w, 2, (i, j) => (j === 0 ? 'wood.3' : 'wood.1'));                                           // platform front
}

function rugIcon(c: C, main: string, edge: string, motif: (c: C) => void): void {
  // a rug lying flat, seen at an angle: a wide parallelogram-ish block with a thick lower edge
  R(c, 1, 4, 14, 8, (i, j) => (i < 1 || i > 12 || j < 1 || j > 6 ? `${edge}` : main));
  R(c, 1, 12, 14, 1, `${edge.split('.')[0]}.0`);
  motif(c);
  for (const x of [1, 14]) for (let y = 5; y < 12; y += 2) c.set(x === 1 ? 0 : 15, y, 'paper.3'); // fringe
}

const HAND_DRAWN: Record<string, (c: C) => void> = {
  furn_bed: (c) => bedIcon(c, false),
  furn_bed_double: (c) => bedIcon(c, true),
  furn_rug_small: (c) => rugIcon(c, 'vermilion.2', 'vermilion.1', (c) => {
    R(c, 3, 6, 10, 4, (i, j) => ((i + j) % 4 === 0 ? 'paper.4' : 'vermilion.2')); R(c, 6, 7, 4, 2, 'straw.3');
  }),
  furn_rug_large: (c) => rugIcon(c, 'indigo.2', 'indigo.0', (c) => {
    R(c, 2, 5, 12, 6, (i, j) => (i === 0 || j === 0 || i === 11 || j === 5 ? 'straw.2' : 'indigo.2')); R(c, 6, 7, 4, 2, 'indigo.3'); D(c, [[7, 6], [8, 9]], 'straw.3');
  }),
  furn_rug_runner: (c) => rugIcon(c, 'moss.3', 'moss.1', (c) => { R(c, 2, 7, 12, 2, (i) => (i % 3 === 0 ? 'paper.4' : 'moss.2')); }),
  furn_rug_round: (c) => {
    for (let y = 3; y <= 13; y++) for (let x = 1; x <= 14; x++) {
      const u = (x + 0.5 - 8) / 7, v = (y + 0.5 - 8.5) / 5.4, d = Math.hypot(u, v);
      if (d > 1) continue;
      c.set(x, y, d > 0.86 ? (v > 0.2 ? 'straw.0' : 'straw.1') : d > 0.62 ? 'autumn.2' : d > 0.4 ? 'straw.3' : d > 0.2 ? 'indigo.2' : 'straw.4');
    }
  },
  furn_rug_woven: (c) => rugIcon(c, 'paper.3', 'plum.1', (c) => {
    R(c, 2, 5, 12, 6, (_i, j) => ['plum.2', 'straw.3', 'paper.3', 'indigo.2', 'autumn.3', 'paper.3'][j]);
  }),
  furn_low_table: (c) => {
    slab(c, 1, 6, 14, 4, 2, 'wood'); R(c, 2, 12, 2, 2, 'wood.1'); R(c, 12, 12, 2, 2, 'wood.0'); cup(c, 5, 6); cup(c, 9, 7);
  },
  furn_bench: (c) => {
    slab(c, 1, 6, 14, 3, 2, 'wood'); c.hline(2, 13, 7, 'wood.2');
    R(c, 2, 11, 2, 3, 'wood.1'); R(c, 12, 11, 2, 3, 'wood.0');
  },
  tea_table: (c) => {
    slab(c, 1, 7, 14, 4, 2, 'wood', [3, 2, 1, 1]); R(c, 2, 13, 2, 2, 'wood.0'); R(c, 12, 13, 2, 2, 'wood.0');
    // teapot + two cups on the dark lacquer
    R(c, 4, 4, 5, 4, (i, j) => (j === 0 ? 'slate.4' : i === 0 ? 'slate.3' : i === 4 ? 'slate.1' : 'slate.2')); c.set(6, 3, 'slate.3');
    D(c, [[9, 5], [10, 4]], 'slate.2'); D(c, [[3, 5]], 'slate.1'); cup(c, 10, 8); cup(c, 12, 7);
  },
  furn_shop_counter: (c) => {
    slab(c, 1, 4, 14, 3, 8, 'wood'); for (const x of [5, 10]) c.vline(x, 8, 13, 'wood.1');
    R(c, 3, 2, 4, 3, (i, j) => (j === 0 ? 'paper.4' : i === 3 ? 'paper.2' : 'paper.3')); c.hline(3, 6, 3, 'vermilion.2'); // ledger
    R(c, 10, 3, 3, 2, (_i, j) => (j === 0 ? 'straw.4' : 'straw.2'));  // coin dish
  },
  furn_tasting_counter: (c) => {
    slab(c, 1, 5, 14, 3, 7, 'wood', [2, 1, 1, 1]); R(c, 1, 6, 14, 1, 'paper.3');       // dark lacquer + paper runner
    for (const x of [4, 9]) c.vline(x, 9, 13, 'wood.0');
    cup(c, 3, 4); cup(c, 7, 4); cup(c, 11, 4);
  },
  furn_wall_shelf_long: (c) => {
    R(c, 1, 9, 14, 2, (_i, j) => (j === 0 ? 'wood.4' : 'wood.2')); R(c, 1, 11, 14, 1, 'wood.0');
    D(c, [[3, 12], [3, 13], [4, 12], [12, 12], [12, 13], [11, 12]], 'wood.1');                    // brackets
    R(c, 2, 4, 3, 5, (i) => (i === 0 ? 'clay.3' : i === 2 ? 'clay.1' : 'clay.2')); c.hline(2, 4, 4, 'clay.3'); // jar
    R(c, 6, 3, 2, 6, (i) => (i ? 'indigo.1' : 'indigo.3')); R(c, 8, 4, 2, 5, (i) => (i ? 'vermilion.1' : 'vermilion.3')); // books
    R(c, 11, 6, 4, 3, (i, j) => (j === 0 ? 'paper.4' : i === 3 ? 'paper.2' : 'paper.3')); D(c, [[12, 5], [13, 4], [13, 5]], 'leaf.3'); // bowl + sprig
  },
  furn_hanging_herbs: (c) => {
    R(c, 0, 2, 16, 2, (_i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
    for (const [x, ramp] of [[2, 'leaf'], [6, 'tea'], [10, 'moss'], [13, 'leaf']] as const) {
      c.set(x, 4, 'straw.2'); c.set(x, 5, 'straw.3');
      R(c, x - 1, 6, 3, 5, (i, j) => (j === 4 && i !== 1 ? '' : i === 0 ? `${ramp}.4` : i === 2 ? `${ramp}.2` : `${ramp}.3`));
      c.set(x, 11, `${ramp}.2`); c.set(x - 1, 7, `${ramp}.5`);
    }
  },
  furn_quench_trough: (c) => {
    slab(c, 1, 5, 14, 4, 5, 'stone', [4, 3, 2, 1]);
    R(c, 3, 6, 10, 2, (i, j) => (j === 0 ? 'deep.2' : i % 4 === 1 ? 'water.3' : 'deep.1'));         // dark water
    D(c, [[2, 4], [3, 4], [4, 4], [5, 4], [6, 5], [11, 3], [12, 3], [13, 3], [10, 4], [9, 5]], 'iron.3'); // tongs across
    R(c, 3, 11, 2, 2, 'stone.2'); R(c, 11, 11, 2, 2, 'stone.1');
  },
  furn_window_wide: (c) => {
    R(c, 1, 3, 14, 10, (i, j) => (i === 0 || j === 0 ? 'wood.3' : i === 13 || j === 9 ? 'wood.0' : 'wood.1'));
    R(c, 2, 4, 12, 8, (i, j) => (i % 4 === 3 || j === 3 ? 'wood.2' : j < 2 ? 'paper.4' : 'paper.3'));
    c.vline(7, 4, 11, 'wood.0'); R(c, 0, 13, 16, 1, 'wood.3'); R(c, 1, 14, 14, 1, 'wood.1');        // sill
  },
  furn_lumber_stack: (c) => {
    // planks stacked on two sleepers, strapped; ends face the viewer
    for (let row = 0; row < 3; row++) {
      const y = 4 + row * 3;
      R(c, 1, y, 14, 3, (i, j) => (j === 0 ? 'wood.4' : i < 3 ? (j === 1 ? 'wood.3' : 'wood.2') : j === 1 ? 'wood.3' : 'wood.2'));
      c.vline(4, y, y + 2, 'wood.1'); c.vline(9, y + 1, y + 2, 'wood.1');
    }
    for (const x of [6, 11]) c.vline(x, 4, 12, 'iron.2');
    R(c, 2, 13, 3, 2, 'wood.1'); R(c, 11, 13, 3, 2, 'wood.0');
  },
};

export default FURNITURE_SPECS.flatMap((spec): SpriteSource[] => {
  const itemId = itemIdOf(spec);
  const src = SOURCES.get(spec.sprite ?? `obj.${spec.id}`);
  if (!itemId || !src) return [];
  const id = `item.${itemId}`;
  const hand = HAND_DRAWN[itemId];
  if (hand) return [{
    id,
    bake: () => {
      const c = new PixelCanvas(16, 16);
      hand(c);
      outline(c, {});
      return { id, w: 16, h: 16, anchor: [0, 0], frames: [c.toImage()] };
    },
  }];
  return [{
    id,
    bake: () => {
      const b = src.bake();
      const frameIdx = LIT_FIRST.has(spec.behavior ?? '') && b.frames.length > 1 ? 1 : 0;
      const c = new PixelCanvas(16, 16);
      fitIcon(b.frames[frameIdx], c);
      return { id, w: 16, h: 16, anchor: [0, 0], frames: [c.toImage()] };
    },
  }];
});
