/**
 * Orchard fruit trees (src/content/trees/fruit.ts): plum, mulberry, hill_pear, persimmon, sweet_chestnut, sunfruit.
 * FRAME LAYOUT (every sheet and every @season variant):
 *   0 seed · 1 seedling · 2 sapling · 3 young · 4 mature · 5/6/7 mature bearing 1/2/3 fruit (TreeDef stores up to 3).
 * meta.fruitSpots = the 3 fruit positions (px from the sprite's top-left), in case a system wants to draw the item.
 * Variants: plum/hill_pear `@spring` (blossom), persimmon `@autumn` (sparse crimson leaves so the fruit glows),
 * deciduous `@winter` bare + snow; sunfruit is evergreen (`tea` ramp), `@winter` = snow-dusted and bearing.
 */
import { Mask, PixelCanvas, outline } from '@/art/kit';
import { BARK, bareCrown, layeredCanopy, lobes, rampMask, smallStage, snowOnTops, sprinkle, treeSprites, trunk, young, type Variant } from './parts';

type L = [number, number, number, number];
interface FruitTree {
  id: string;
  w: number;
  h: number;
  /** Trunk: height above ground of the crown base, base width, top width, lean. */
  trunk: [number, number, number, number];
  lobes: L[];
  /** Front tier (drawn over the main crown). */
  front?: L[];
  clump: number;
  ramp: string;
  fruit: (c: PixelCanvas, x: number, y: number) => void;
  spots: [number, number][];
  variants: Variant[];
  blossom?: [string, string, string];
  evergreen?: boolean;
  /** Own autumn colouring (an `@autumn` sheet) instead of the season row's orange. */
  autumn?: { ramp: string; steps: number[] };
}

// ---------------------------------------------------------------------------------------------- fruit painters

/** Draw a small fruit on its own canvas, outline it with its own darkest step, then place it. */
function placeFruit(c: PixelCanvas, x: number, y: number, rows: string[], ink: Record<string, string>): void {
  const w = rows[0].length, h = rows.length;
  const k = new PixelCanvas(w + 2, h + 2);
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') k.set(i + 1, j + 1, ink[ch]); }));
  outline(k, {});
  c.blit(k, Math.round(x - (w + 2) / 2), Math.round(y - (h + 2) / 2));
}
const FRUIT: Record<string, (c: PixelCanvas, x: number, y: number) => void> = {
  plum: (c, x, y) => placeFruit(c, x, y, ['..s.', '.aa.', 'abbc', 'abcc', '.cc.'], { s: 'wood.1', a: 'straw.4', b: 'straw.3', c: 'straw.2' }),
  mulberry: (c, x, y) => placeFruit(c, x, y, ['.s.', 'ab.', 'abc', 'bbc', '.cc', '.c.'], { s: 'tea.2', a: 'plum.4', b: 'plum.3', c: 'plum.2' }),
  hill_pear: (c, x, y) => placeFruit(c, x, y, ['..s.', '.ab.', '.ab.', 'aadb', 'abbc', '.cc.'], { s: 'wood.1', a: 'straw.4', b: 'straw.3', c: 'straw.2', d: 'earth.4' }),
  persimmon: (c, x, y) => placeFruit(c, x, y, ['.gg.', 'aaab', 'aabb', 'abbc', '.cc.'], { g: 'tea.1', a: 'autumn.5', b: 'autumn.4', c: 'autumn.3' }),
  sweet_chestnut: (c, x, y) => placeFruit(c, x, y, ['s.s.s', '.aab.', 'sannb', '.bbb.', 's.s.s'], { s: 'straw.1', a: 'straw.4', b: 'straw.3', n: 'wood.2' }),
  sunfruit: (c, x, y) => placeFruit(c, x, y, ['.g..', 'aab.', 'aaab', 'abbc', 'bbcc', '.cc.'], { g: 'tea.3', a: 'straw.4', b: 'straw.3', c: 'straw.2' }),
};
/** One "fruit" of the TreeDef shows as a little hanging pair, so a bearing tree reads at a glance. */
const pair = (f: (c: PixelCanvas, x: number, y: number) => void) => (c: PixelCanvas, x: number, y: number): void => { f(c, x + 4, y + 2); f(c, x, y); };

// ---------------------------------------------------------------------------------------------- species table

const TREES: FruitTree[] = [
  {
    id: 'plum', w: 48, h: 60, trunk: [22, 5, 4, 3], clump: 4.4, ramp: 'leaf', fruit: pair(FRUIT.plum), variants: ['base', 'spring', 'winter'],
    lobes: [[24, 24, 19, 12], [11, 29, 9, 7], [37, 22, 9, 8], [21, 14, 11, 7]], front: [[24, 32, 15, 6]],
    spots: [[15, 32], [30, 34], [36, 26]], blossom: ['blossom.5', 'blossom.4', 'blossom.3'],
  },
  {
    id: 'mulberry', w: 56, h: 62, trunk: [20, 6, 4, 0], clump: 6, ramp: 'leaf', fruit: pair(FRUIT.mulberry), variants: ['base', 'autumn', 'winter'], autumn: { ramp: 'straw', steps: [0, 1, 2, 3, 3, 4] },
    lobes: [[28, 26, 25, 13], [12, 32, 11, 8], [44, 30, 11, 9], [26, 14, 14, 8]], front: [[28, 36, 20, 6]],
    spots: [[16, 36], [33, 38], [42, 30]],
  },
  {
    id: 'hill_pear', w: 44, h: 70, trunk: [24, 5, 3, 0], clump: 4.6, ramp: 'leaf', fruit: pair(FRUIT.hill_pear), variants: ['base', 'spring', 'autumn', 'winter'], autumn: { ramp: 'vermilion', steps: [0, 0, 1, 2, 3, 4] },
    lobes: [[22, 30, 15, 17], [22, 13, 9, 9], [14, 38, 8, 8], [30, 36, 8, 8]], front: [[22, 41, 12, 6]],
    spots: [[14, 40], [26, 44], [30, 30]], blossom: ['paper.4', 'paper.3', 'blossom.4'],
  },
  {
    id: 'persimmon', w: 52, h: 64, trunk: [22, 6, 4, -2], clump: 5, ramp: 'leaf', fruit: pair(FRUIT.persimmon), variants: ['base', 'autumn', 'winter'],
    lobes: [[26, 26, 22, 13], [12, 33, 10, 7], [40, 32, 10, 8], [26, 15, 13, 8]], front: [[26, 36, 17, 6]],
    spots: [[14, 36], [29, 38], [39, 28]],
  },
  {
    id: 'sweet_chestnut', w: 56, h: 68, trunk: [22, 8, 6, 0], clump: 5.8, ramp: 'leaf', fruit: pair(FRUIT.sweet_chestnut), variants: ['base', 'autumn', 'winter'], autumn: { ramp: 'straw', steps: [0, 0, 1, 2, 3, 4] },
    lobes: [[28, 28, 25, 18], [12, 36, 10, 9], [44, 35, 10, 9], [24, 14, 12, 8], [36, 15, 11, 8]], front: [[28, 42, 20, 6]],
    spots: [[15, 38], [31, 42], [42, 32]],
  },
  {
    id: 'sunfruit', w: 44, h: 56, trunk: [18, 5, 4, 0], clump: 3.6, ramp: 'tea', fruit: pair(FRUIT.sunfruit), variants: ['base', 'winter'], evergreen: true,
    lobes: [[22, 24, 19, 14], [22, 13, 12, 8], [10, 30, 8, 7], [34, 29, 8, 7]], front: [[22, 33, 14, 5]],
    spots: [[12, 30], [26, 34], [32, 22]],
  },
];

// ---------------------------------------------------------------------------------------------- drawing

function mature(c: PixelCanvas, t: FruitTree, v: Variant, fruits: number): void {
  const W = c.w, H = c.h, sx = W / t.w, sy = H / t.h, cx = W / 2;
  const S = (l: L[]): Mask => lobes(W, H, l.map(([x, y, rx, ry]) => [x * sx, y * sy, rx * sx, ry * sy] as const));
  const [th, wb, wt, lean] = t.trunk;
  trunk(c, cx, H - th * sy - 4 * sy, H, Math.max(3, wb * sx), Math.max(2, wt * sx), BARK.fruit, lean * sx, t.id.length);
  const crown = S([...t.lobes, ...(t.front ?? [])]);
  const bare = v === 'winter' && !t.evergreen;
  if (bare) {
    const by = H - th * sy - 2 * sy;
    const thick = bareCrown(c, {
      bark: BARK.fruit, seed: `${t.id}-w`, depth: 4, spread: 0.7, shrink: 0.7,
      roots: [[cx + lean * sx, by, -Math.PI / 2 - 0.7, 13 * sy, 1.8 * sx], [cx + lean * sx, by, -Math.PI / 2 + 0.65, 13 * sy, 1.8 * sx], [cx + lean * sx, by - 1, -Math.PI / 2 - 0.05, 14 * sy, 1.6 * sx]],
      bounds: crown.shrink(2),
    });
    outline(c, { mask: thick.grow(1) });
    snowOnTops(c, thick, { above: true, density: 0.8 });
    return;
  }
  const persimmonAutumn = t.id === 'persimmon' && v === 'autumn';
  const spring = v === 'spring' && !!t.blossom;
  const own = v === 'autumn' && t.autumn ? t.autumn : {};
  const tiers = [
    { shape: S(t.lobes), clump: t.clump * sx, seed: t.id.length * 7, ...own, ...(persimmonAutumn ? { ramp: 'autumn', steps: [0, 0, 1, 1, 2, 3], spacing: 1.5 } : {}) },
    ...(t.front ? [{ shape: S(t.front), clump: t.clump * 0.9 * sx, seed: t.id.length * 7 + 3, bias: -0.03, ...own, ...(persimmonAutumn ? { ramp: 'autumn', steps: [0, 0, 1, 1, 2, 3], spacing: 1.6 } : {}) }] : []),
  ];
  if (persimmonAutumn) {
    // most leaves already fallen: show the branch structure under a thin crimson crown
    bareCrown(c, { bark: BARK.fruit, seed: 'persimmon-a', depth: 3, spread: 0.75, roots: [[cx, H - th * sy - 2 * sy, -Math.PI / 2 - 0.6, 12 * sy, 1.6], [cx, H - th * sy - 2 * sy, -Math.PI / 2 + 0.6, 12 * sy, 1.6]], bounds: crown.shrink(2) });
  }
  const all = layeredCanopy(c, tiers, { ramp: t.ramp, clump: t.clump });
  if (spring) {
    const [a, b, d] = t.blossom!;
    const n = fruits ? 14 : 34;
    sprinkle(c, all, Math.round(n * sx), [a, b, d, a], { seed: `${t.id}-bloom` });
    sprinkle(c, all, Math.round(n * 0.5 * sx), [a, a, b], { seed: `${t.id}-bloom2`, size: 1 });
  }
  outline(c, {});
  if (v === 'winter' && t.evergreen) snowOnTops(c, rampMask(c, [t.ramp]), { density: 0.75, minDepth: 2 });
  for (let i = 0; i < fruits; i++) t.fruit(c, t.spots[i][0] * sx, t.spots[i][1] * sy);
}

function fruitTree(t: FruitTree) {
  return treeSprites({
    id: t.id, w: t.w, h: t.h, frames: 8, sway: 1.3, variants: t.variants,
    meta: { stages: 5, mature: 4, fruitFrames: [5, 6, 7], fruitSpots: t.spots, ...(t.evergreen ? { evergreen: true } : {}) },
    draw: (c, f, v) => {
      if (f <= 2) {
        smallStage(c, f as 0 | 1 | 2, { ramp: t.ramp, kind: t.evergreen ? 'broad' : 'broad', bark: BARK.fruit, winter: v === 'winter' && !t.evergreen, seed: t.id.length });
        if (v === 'winter' && t.evergreen) snowOnTops(c, rampMask(c, [t.ramp]), { density: 0.6 });
        return;
      }
      if (f === 3) { young(c, Math.round(t.w * 0.62), Math.round(t.h * 0.62), (k) => mature(k, t, v, 0)); return; }
      mature(c, t, v, f - 4);
    },
  });
}


export default TREES.flatMap(fruitTree);
