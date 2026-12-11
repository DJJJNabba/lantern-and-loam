/**
 * Deciduous wild trees: Ember Maple (broad, layered tiers), Paper Birch (slender twin white stems, airy crown),
 * Wild Chestnut (massive round dome on a thick trunk).
 * Frames 0..4 = seed, seedling, sapling, young, mature. Base sprite uses the `leaf` ramp, so the season rows
 * recolour it; `@spring` / `@autumn` / `@winter` sheets have the same 5-frame layout.
 */
import { Mask, PixelCanvas, nameOf, outline, ramp as paletteRamp, rng, valueNoise } from '@/art/kit';
import { BARK, bareCrown, type Bark, layeredCanopy, limb, lobes, snowOnTops, sprinkle, stageFrame, treeSprites, trunk, type Tier, type Variant } from './parts';

type Draw = (c: PixelCanvas, v: Variant) => void;

/**
 * Autumn turning: in soft noise patches, move canopy pixels of ramp `from` onto ramp `to` at the matching relative
 * step (+ `shift`), so a crown turns unevenly — a red maple with gold-tipped and crimson clumps, a gold chestnut with
 * russet patches — instead of one flat hue. `where` limits the patches (e.g. lit upper side only).
 */
function turn(c: PixelCanvas, from: string, to: string, o: { seed: number; scale?: number; at?: number; shift?: number; where?: (x: number, y: number) => boolean }): void {
  const fromN = paletteRamp(from).length, toN = paletteRamp(to).length;
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const k = c.get(x, y);
    if (!k) continue;
    const name = nameOf(k), [r, s] = name.split('.');
    if (r !== from) continue;
    if (o.where && !o.where(x, y)) continue;
    if (valueNoise(x, y, { seed: o.seed, scale: o.scale ?? 7 }) < (o.at ?? 0.62)) continue;
    const step = Math.max(0, Math.min(toN - 1, Math.round((+s / Math.max(1, fromN - 1)) * (toN - 1)) + (o.shift ?? 0)));
    c.set(x, y, `${to}.${step}`);
  }
}

// ---------------------------------------------------------------------------------------------- maple

/** Ember maple: a short trunk forking into spreading leaders under three broad, stacked canopy tiers. */
const maple: Draw = (c, v) => {
  const W = c.w, H = c.h, cx = W / 2, sx = W / 64, sy = H / 76;
  const X = (x: number): number => x * sx, Y = (y: number): number => y * sy;
  trunk(c, cx, H - Y(26), H, Math.max(4, 7 * sx), Math.max(3, 5 * sx), BARK.brown, 0, 11);
  if (v === 'winter') {
    const thick = bareCrown(c, {
      bark: BARK.brown, seed: 'maple-w', depth: 4, spread: 0.75, shrink: 0.68,
      roots: [[cx - 1, H - Y(25), -Math.PI / 2 - 0.85, Y(15), 2.2 * sx], [cx + 1, H - Y(25), -Math.PI / 2 + 0.8, Y(15), 2.2 * sx], [cx, H - Y(26), -Math.PI / 2 - 0.1, Y(16), 2 * sx]],
      bounds: mapleShape(W, H).shrink(2),
    });
    outline(c, { mask: thick.grow(1) });
    snowOnTops(c, thick, { above: true, density: 0.75 });
    return;
  }
  limb(c, cx - 1, H - Y(24), X(20), H - Y(40), 2.2 * sx, 1.2, BARK.brown);
  limb(c, cx + 1, H - Y(24), X(45), H - Y(42), 2.2 * sx, 1.2, BARK.brown);
  limb(c, cx, H - Y(25), X(33), H - Y(50), 2 * sx, 1, BARK.brown);
  const autumn = v === 'autumn';
  const t = mapleTiers(W, H);
  const tiers: Tier[] = [
    { shape: t[0], clump: 5.2 * sx, seed: 5, ...(autumn ? { ramp: 'autumn', steps: [0, 0, 0, 1, 2, 3] } : {}) },
    { shape: t[1], clump: 5.4 * sx, seed: 9, ...(autumn ? { ramp: 'autumn', steps: [0, 0, 1, 2, 3, 4] } : {}) },
    { shape: t[2], clump: 5.6 * sx, seed: 13, bias: 0.04, ...(autumn ? { ramp: 'autumn', steps: [0, 1, 2, 3, 4, 5] } : {}) },
  ];
  const all = layeredCanopy(c, tiers, { ramp: 'leaf', clump: 5 });
  if (v === 'spring') {
    // spring maple: pale lime flower tassels and a few red-tinged new leaves on the lit tops
    sprinkle(c, all, Math.round(18 * sx), ['tea.5', 'tea.4', 'tea.3'], { seed: 'maple-flowers', region: (x, y) => y < H - Y(34) });
  }
  if (autumn) {
    // the crown turns unevenly: gold-orange clumps on the lit upper side, deep crimson in the shaded lower tiers
    turn(c, 'autumn', 'straw', { seed: 17, scale: 5, at: 0.66, shift: 0, where: (x, y) => y < H - Y(40) && x < X(46) });
    turn(c, 'autumn', 'vermilion', { seed: 23, scale: 6, at: 0.6, where: (_x, y) => y > H - Y(50) });
  }
  outline(c, {});
};

function mapleTiers(W: number, H: number): Mask[] {
  const sx = W / 64, sy = H / 76;
  const L = (list: [number, number, number, number][]): Mask => lobes(W, H, list.map(([x, y, rx, ry]) => [x * sx, y * sy, rx * sx, ry * sy] as const));
  return [
    // lowest, widest tier (drawn first, behind)
    L([[32, 44, 30, 8], [12, 41, 10, 7], [52, 41, 10, 7]]),
    L([[31, 31, 25, 9], [16, 28, 9, 7], [46, 28, 10, 7]]),
    L([[33, 17, 16, 9], [24, 19, 9, 7], [42, 19, 9, 6], [33, 11, 9, 6]]),
  ];
}
const mapleShape = (W: number, H: number): Mask => mapleTiers(W, H).reduce((a, b) => a.union(b));

// ---------------------------------------------------------------------------------------------- birch

/** Paper birch: two slender white stems, an airy crown of small separate leaf masses with gaps, drooping tips. */
const birch: Draw = (c, v) => {
  const W = c.w, H = c.h, sx = W / 48, sy = H / 84;
  const X = (x: number): number => x * sx, Y = (y: number): number => y * sy;
  // the main stem and a leaning second stem from the same root
  trunk(c, X(22), Y(14), H, Math.max(3, 4 * sx), 2, BARK.birch, -1, 21);
  trunk(c, X(27), Y(30), H - 1, Math.max(2, 3 * sx), 2, BARK.birch, 6 * sx, 22);
  const masses: [number, number, number, number][] = [
    [21, 14, 9, 9], [30, 22, 8, 7], [14, 27, 8, 7], [33, 35, 8, 7], [19, 40, 9, 7], [29, 48, 7, 5], [12, 50, 6, 4],
  ];
  if (v === 'winter') {
    const thick = bareCrown(c, {
      bark: BARK.birch, seed: 'birch-w', depth: 5, spread: 0.5, shrink: 0.74, twig: 'wood.1',
      roots: [[X(22), Y(22), -Math.PI / 2 - 0.35, Y(12), 1.3], [X(22), Y(22), -Math.PI / 2 + 0.3, Y(11), 1.2], [X(30), Y(36), -Math.PI / 2 + 0.45, Y(12), 1.2], [X(22), Y(40), -Math.PI / 2 - 0.8, Y(11), 1], [X(28), Y(44), -0.3, Y(8), 0.9]],
    });
    outline(c, { mask: thick.grow(1) });
    snowOnTops(c, thick, { above: true, density: 0.6 });
    return;
  }
  // fine branches to every mass
  for (const [x, y] of masses) limb(c, X(x < 24 ? 22 : 26), Y(y) + Y(8), X(x), Y(y) + 2, 0.9, 0.5, BARK.birch);
  const autumn = v === 'autumn';
  const R = rng('birch');
  const tiers: Tier[] = masses.map(([x, y, rx, ry], i) => ({
    shape: lobes(W, H, [[X(x), Y(y), X(rx), Y(ry)], [X(x) + R.range(-3, 3), Y(y) - Y(ry) * 0.4, X(rx) * 0.6, Y(ry) * 0.6]]),
    clump: 3.4 * sx, seed: 40 + i, spacing: autumn ? 1.35 : 1.05, bias: 0.06,
    ...(autumn ? { ramp: 'straw', steps: [0, 1, 2, 3, 3, 4] } : {}),
  }));
  layeredCanopy(c, tiers, { ramp: 'leaf', clump: 3.4 });
  // drooping twig tips under the masses
  for (const [x, y, , ry] of masses) for (const dx of [-3, 1, 4]) {
    const px = Math.round(X(x) + dx * sx), py = Math.round(Y(y) + Y(ry));
    if (!c.get(px, py + 1) && c.get(px, py - 1)) { c.set(px, py, autumn ? 'straw.1' : 'leaf.1'); c.set(px, py + 1, autumn ? 'straw.2' : 'leaf.2'); }
  }
  outline(c, {});
};

// ---------------------------------------------------------------------------------------------- chestnut

/** Wild chestnut: a short, very thick trunk and a massive round crown of big clumps. */
const chestnut: Draw = (c, v) => {
  const W = c.w, H = c.h, cx = W / 2, sx = W / 64, sy = H / 80;
  const X = (x: number): number => x * sx, Y = (y: number): number => y * sy;
  trunk(c, cx, H - Y(24), H, Math.max(5, 11 * sx), Math.max(4, 8 * sx), BARK.chestnut, 0, 31);
  const crown = lobes(W, H, [[32, 33, 29, 24], [14, 40, 12, 11], [50, 40, 12, 11], [24, 16, 13, 10], [41, 17, 13, 10], [32, 50, 22, 8]].map(([x, y, rx, ry]) => [X(x), Y(y), X(rx), Y(ry)] as const));
  if (v === 'winter') {
    const thick = bareCrown(c, {
      bark: BARK.chestnut, seed: 'chestnut-w', depth: 4, spread: 0.7, shrink: 0.7,
      roots: [[cx - 2, H - Y(22), -Math.PI / 2 - 0.7, Y(17), 3 * sx], [cx + 2, H - Y(22), -Math.PI / 2 + 0.7, Y(17), 3 * sx], [cx, H - Y(23), -Math.PI / 2, Y(18), 2.6 * sx]],
      bounds: crown.shrink(2),
    });
    outline(c, { mask: thick.grow(1) });
    snowOnTops(c, thick, { above: true, density: 0.8 });
    return;
  }
  limb(c, cx - 2, H - Y(22), X(18), H - Y(40), 3 * sx, 1.5, BARK.chestnut);
  limb(c, cx + 2, H - Y(22), X(47), H - Y(42), 3 * sx, 1.5, BARK.chestnut);
  const autumn = v === 'autumn';
  const back = lobes(W, H, [[32, 30, 28, 22], [24, 16, 13, 10], [41, 17, 13, 10]].map(([x, y, rx, ry]) => [X(x), Y(y), X(rx), Y(ry)] as const));
  const front = lobes(W, H, [[14, 41, 12, 10], [50, 41, 12, 10], [32, 47, 22, 10]].map(([x, y, rx, ry]) => [X(x), Y(y), X(rx), Y(ry)] as const));
  const all = layeredCanopy(c, [
    { shape: back, clump: 7 * sx, seed: 61, ...(autumn ? { ramp: 'straw', steps: [0, 0, 1, 2, 3, 4] } : {}) },
    { shape: front, clump: 6.6 * sx, seed: 67, bias: -0.04, ...(autumn ? { ramp: 'straw', steps: [0, 0, 0, 1, 2, 3] } : {}) },
  ], { ramp: 'leaf', clump: 7 });
  if (autumn) {
    // spiky burrs among the leaves: a gold ball with darker spines
    const R = rng('burrs');
    const inner = all.shrink(3);
    for (let i = 0; i < 9 * sx; i++) {
      const x = R.int(X(8), X(56)), y = R.int(Y(18), Y(52));
      if (!inner.has(x, y)) continue;
      c.set(x, y, 'straw.3'); c.set(x + 1, y, 'straw.2'); c.set(x, y + 1, 'straw.2'); c.set(x + 1, y + 1, 'straw.1');
      c.set(x - 1, y - 1, 'straw.1'); c.set(x + 2, y - 1, 'straw.0'); c.set(x + 2, y + 2, 'straw.0');
    }
    // russet-orange patches through the gold
    turn(c, 'straw', 'autumn', { seed: 29, scale: 6, at: 0.64, shift: 1 });
  }
  outline(c, {});
};

// ---------------------------------------------------------------------------------------------- sheets

const deciduous = (id: string, w: number, h: number, yw: number, yh: number, draw: Draw, bark: Bark, sway: number, variants: Variant[]) =>
  treeSprites({
    id, w, h, frames: 5, sway, variants,
    meta: { stages: 5, mature: 4 },
    draw: (c, f, v) => stageFrame(c, f, { ramp: 'leaf', kind: 'broad', bark, winter: v === 'winter', youngSize: [yw, yh], mature: (k) => draw(k, v), seed: id.length }),
  });

export default [
  ...deciduous('maple', 64, 76, 38, 46, maple, BARK.brown, 1.5, ['base', 'spring', 'autumn', 'winter']),
  ...deciduous('birch', 48, 84, 30, 52, birch, BARK.birch, 1.8, ['base', 'autumn', 'winter']),
  ...deciduous('chestnut', 64, 80, 40, 50, chestnut, BARK.chestnut, 1.2, ['base', 'autumn', 'winter']),
];
