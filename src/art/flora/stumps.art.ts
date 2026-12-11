/**
 * What a felled tree leaves behind, per bark type, and the tappers that hang on a mature tappable trunk.
 *   tree.<id>.stump   16x16  cut stump in the tree's own bark (bamboo: a ring of cut cane stubs)
 *   tree.<id>.log     32x14  the felled trunk lying on the ground (shown during/after the fall)
 *   obj.tapper.wood / obj.tapper.brass   16x24, anims idle [0] (collecting) / done [1] (full, ready).
 *     Bottom-centre anchor at the tree's tile: the spile and bucket sit 6-16 px above the ground on the trunk face.
 */
import type { SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, outline, sheet, sprite } from '@/art/kit';
import { BARK, barkInks, limb, trunk, type Bark } from './parts';

const TREE_BARK: Record<string, Bark> = {
  cedar: BARK.cedar, pine: BARK.pine, maple: BARK.brown, birch: BARK.birch, chestnut: BARK.chestnut,
  mistblossom: BARK.silver, goldfan: BARK.goldfan,
  plum: BARK.fruit, mulberry: BARK.fruit, hill_pear: BARK.fruit, persimmon: BARK.fruit, sweet_chestnut: BARK.fruit, sunfruit: BARK.fruit,
};
const WIDTH: Record<string, number> = { chestnut: 12, cedar: 9, maple: 9, goldfan: 9, pine: 8, mistblossom: 9, birch: 7, sweet_chestnut: 10 };

/** Cut face in ¾ view: an ellipse of pale heartwood with growth rings and a saw-mark highlight. */
function cutFace(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, rim: string): void {
  const m = Mask.ellipse(c.w, c.h, cx, cy, rx, ry);
  m.each((x, y) => {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    let col = d > 0.82 ? rim : d > 0.62 ? 'wood.4' : d > 0.48 ? 'wood.3' : d > 0.22 ? 'wood.4' : 'wood.3';
    if (d < 0.82 && x < cx - 1 && y < cy && d > 0.25 && d < 0.6) col = 'wood.5';
    c.set(x, y, col);
  });
}

function stump(c: PixelCanvas, bark: Bark, w: number): void {
  const cx = c.w / 2, H = c.h;
  const top = H - 9;
  trunk(c, cx, top, H, w, w - 1, bark, 0, w);
  cutFace(c, cx, top, w / 2, 2.2, barkInks(bark)[1]);
  outline(c, {});
}

function bambooStubs(c: PixelCanvas): void {
  const H = c.h;
  for (const [x, h] of [[3, 7], [9, 9], [6, 5], [12, 6]] as const) {
    for (let y = H - h; y < H; y++) { c.set(x, y, 'bamboo.3'); c.set(x + 1, y, 'bamboo.2'); c.set(x + 2, y, 'bamboo.1'); }
    c.set(x, H - h, 'bamboo.4'); c.set(x + 1, H - h, 'straw.4'); c.set(x + 2, H - h, 'bamboo.2'); // angled cut
    c.set(x, H - 3, 'bamboo.1'); c.set(x + 1, H - 3, 'bamboo.1');
  }
  outline(c, {});
}

/** A felled trunk lying left-right: lit top, shaded underside, cut end (left) showing rings, a snapped branch. */
function log(c: PixelCanvas, bark: Bark): void {
  const W = c.w, H = c.h;
  const inks = barkInks(bark), n = inks.length;
  const r = (H - 4) / 2, cy = H - 2 - r;
  for (let x = 4; x < W - 2; x++)
    for (let y = Math.ceil(cy - r); y <= Math.floor(cy + r); y++) {
      const v = (y + 0.5 - cy) / r; // -1 top .. 1 bottom
      let s = Math.round((0.75 - v * 0.6) * (n - 1));
      if (bark.style === 'birch' && (x * 7 + y * 3) % 11 === 0) { c.set(x, y, 'ink.2'); continue; }
      if (bark.style !== 'birch' && (x + Math.floor(y * 1.5)) % 7 === 0 && v > -0.6) s = Math.max(0, s - 1);
      c.set(x, y, inks[Math.max(0, Math.min(n - 1, s))]);
    }
  limb(c, W - 12, cy - r + 1, W - 8, cy - r - 3, 1.2, 0.8, bark);
  cutFace(c, 4.5, cy, 2.6, r, inks[1]);
  outline(c, {});
}

const ids = Object.keys(TREE_BARK);
export default [
  ...ids.map((id) => sprite({ id: `tree.${id}.stump`, w: 16, h: 16, meta: { shadow: 'blob' }, draw: (c) => stump(c, TREE_BARK[id], WIDTH[id] ?? 8) })),
  ...ids.map((id) => sprite({ id: `tree.${id}.log`, w: 32, h: 14, meta: { shadow: 'blob' }, draw: (c) => log(c, TREE_BARK[id]) })),
  sprite({ id: 'tree.bamboo.stump', w: 16, h: 16, meta: { shadow: 'blob' }, draw: bambooStubs }),
  sprite({
    id: 'tree.bamboo.log', w: 32, h: 14, meta: { shadow: 'blob' },
    draw: (c) => {
      for (const [y, x0, x1] of [[6, 3, 28], [9, 5, 29], [11, 2, 26]] as const) {
        for (let x = x0; x <= x1; x++) { c.set(x, y - 1, 'bamboo.3'); c.set(x, y, 'bamboo.2'); c.set(x, y + 1, 'bamboo.1'); if ((x - x0) % 8 === 7) { c.set(x, y - 1, 'bamboo.1'); c.set(x, y, 'bamboo.0'); } }
        c.set(x0, y, 'straw.4');
      }
      outline(c, {});
    },
  }),
  ...(['wood', 'brass'] as const).map((kind) => tapper(kind)),
] satisfies SpriteSource[];

// ---------------------------------------------------------------------------------------------- tappers

function tapper(kind: 'wood' | 'brass'): SpriteSource {
  const body = kind === 'wood' ? 'wood' : 'straw';
  return sheet({
    id: `obj.tapper.${kind}`, w: 16, h: 24, frames: 2, anims: { idle: { frames: [0], fps: 1 }, done: { frames: [1], fps: 1 } },
    meta: { shadow: 'none', overlay: 'trunk' },
    draw: (c, f) => {
      // spile driven into the bark
      c.set(7, 6, `${body}.1`); c.set(8, 6, `${body}.3`); c.set(9, 6, `${body}.2`); c.set(9, 7, `${body}.1`);
      if (kind === 'brass') { c.set(8, 5, 'straw.4'); c.set(7, 7, 'straw.1'); }
      // bucket: tapered staves (lit left), hoops, a rim showing its inside
      const top = 9, bot = 17;
      for (let y = top; y <= bot; y++) {
        const inset = y === bot ? 1 : 0;
        for (let x = 4 + inset; x <= 11 - inset; x++) {
          let s = x < 6 ? 4 : x < 9 ? 3 : x < 11 ? 2 : 1;
          if (kind === 'wood' && (x === 6 || x === 9) && y > top) s -= 1;
          c.set(x, y, `${body}.${s}`);
        }
      }
      const hoop = kind === 'wood' ? 'iron' : 'straw';
      for (const y of [11, 15]) for (let x = 4; x <= 11; x++) c.set(x, y, `${hoop}.${x < 7 ? 3 : x < 10 ? 2 : 1}`);
      // rim + contents
      for (let x = 5; x <= 10; x++) c.set(x, top, `${body}.1`);
      if (f === 1) {
        for (let x = 5; x <= 10; x++) c.set(x, top, x < 8 ? 'autumn.4' : 'autumn.3');
        c.set(4, top - 1, 'autumn.5'); c.set(5, top - 1, 'autumn.4'); c.set(6, top - 1, 'autumn.4'); // brimming
        c.set(9, 8, 'autumn.4');
      } else c.set(9, 8, 'straw.3'); // a drop forming
      outline(c, {});
      if (f === 1) c.set(6, top, 'autumn.5'); // glossy glint
    },
  });
}
