/**
 * The highland's named trees and bamboo.
 * - Mistblossom: low, wide, silver-banded trunk, weeping curtains of foliage. `@spring` = full pink blossom (the
 *   festival tree), `@winter` = bare weeping twigs with snow. Frames 0..4 (seed..mature).
 * - Goldfan: tall tree of tiered sprays of fan-shaped leaf clusters. `@autumn` = pure gold. Frames 0..4.
 * - Whisperstalk bamboo: a clump of jointed canes with feathery drooping leaf sprays (`bamboo` ramp, seasonal row).
 *   Frames 0..3 (shoot, two culms, young clump, mature clump). `@winter` = snow on the sprays.
 */
import { Mask, PixelCanvas, outline, rng } from '@/art/kit';
import { bambooClump } from './bamboo';
import { BARK, bareCrown, fanCluster, layeredCanopy, limb, rampMask, snowOnTops, sprinkle, stageFrame, treeSprites, trunk, type Variant } from './parts';

// ---------------------------------------------------------------------------------------------- mistblossom

type Pt = [number, number];
const bez = (p0: Pt, p1: Pt, p2: Pt, t: number): Pt => [
  (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
  (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
];

/** The mistblossom's boughs: from the fork they rise, arch over and droop. [start, control, end]. */
function mbArches(W: number, H: number): [Pt, Pt, Pt][] {
  const sx = W / 64, sy = H / 64, cx = W / 2, fy = H - 20 * sy;
  const P = (x: number, y: number): Pt => [x * sx, y * sy];
  return [
    [[cx - 1, fy], P(14, 12), P(4, 34)],
    [[cx - 1, fy], P(22, 6), P(16, 26)],
    [[cx + 1, fy], P(42, 6), P(48, 25)],
    [[cx + 1, fy], P(52, 10), P(60, 33)],
    [[cx, fy], P(30, 4), P(34, 14)],
  ];
}

function drawArches(c: PixelCanvas, arches: [Pt, Pt, Pt][], r0: number, into?: Mask): Mask {
  const m = into ?? new Mask(c.w, c.h);
  for (const [p0, p1, p2] of arches) {
    const N = 6;
    for (let i = 0; i < N; i++) {
      const [ax, ay] = bez(p0, p1, p2, i / N), [bx, by] = bez(p0, p1, p2, (i + 1) / N);
      limb(c, ax, ay, bx, by, Math.max(0.5, r0 * (1 - i / N)), Math.max(0.5, r0 * (1 - (i + 1) / N)), BARK.silver, m);
    }
  }
  return m;
}

const mistblossom = (c: PixelCanvas, v: Variant): void => {
  const W = c.w, H = c.h, cx = W / 2, sx = W / 64, sy = H / 64;
  const R = rng('mistblossom');
  trunk(c, cx, H - 21 * sy, H, Math.max(3, 6 * sx), Math.max(3, 4 * sx), BARK.silver, -1.5, 2);
  const arches = mbArches(W, H);
  if (v === 'winter') {
    const thick = drawArches(c, arches, 1.7 * sx);
    // fine weeping twigs hang from the outer half of every bough
    for (const [p0, p1, p2] of arches) for (let t = 0.45; t <= 1.001; t += 0.11) {
      const [x, y] = bez(p0, p1, p2, t);
      const len = Math.round((5 + t * 9) * sy * R.range(0.7, 1.1));
      const dx = x < cx ? -1 : 1;
      for (let j = 1; j <= len; j++) c.set(Math.round(x + (j > len * 0.6 ? dx : 0)), Math.round(y) + j, j % 4 === 0 ? 'plum.2' : 'wood.1');
    }
    outline(c, { mask: thick.grow(1) });
    snowOnTops(c, thick, { above: true, density: 0.95 });
    return;
  }
  drawArches(c, arches, 1.8 * sx);
  const spring = v === 'spring';
  const ramp = spring ? 'blossom' : 'leaf';
  // foliage: a crown along the arch tops, and weeping strands from the outer half of each bough
  const crown = new Mask(W, H), back = new Mask(W, H), front = new Mask(W, H);
  // the festival tree in full bloom is GRAND: a fuller, taller cloud of blossom (bigger clumps reaching higher up the
  // boughs, a crown dome over the fork) and longer, denser weeping curtains, within the same 64x64 frame
  const big = spring ? 1.14 : 1;
  arches.forEach(([p0, p1, p2], ai) => {
    for (let t = spring ? 0.18 : 0.3; t <= 1.001; t += spring ? 0.06 : 0.08) {
      const [x, y] = bez(p0, p1, p2, t);
      crown.addEllipse(x, y - 1 - (spring ? 1 : 0), 5.5 * sx * big, 4 * sy * big);
      if (t > (spring ? 0.42 : 0.5)) {
        const len = (7 + (t - 0.5) * 30) * sy * R.range(0.8, 1.15) * (spring ? 1.2 : 1);
        (ai % 2 ? front : back).addRect(Math.round(x - 1.5 * sx), Math.round(y), Math.max(3, Math.round(3.5 * sx * (spring ? 1.15 : 1))), Math.min(Math.round(len), H - 6 - Math.round(y)));
      }
    }
  });
  if (spring) crown.addEllipse(W / 2, 12 * sy, 15 * sx, 8 * sy).addEllipse(W / 2 - 9 * sx, 15 * sy, 9 * sx, 6 * sy).addEllipse(W / 2 + 9 * sx, 15 * sy, 9 * sx, 6 * sy);
  // keep a 1 px margin for the outline
  const inner = Mask.rect(W, H, 1, 1, W - 2, H - 2);
  for (const m of [crown, back, front]) m.each((x, y) => { if (!inner.has(x, y)) m.set(x, y, false); });
  const steps = spring ? [0, 1, 2, 3, 4, 5] : undefined;
  const all = layeredCanopy(c, [
    { shape: back, clump: 2.4 * sx, seed: 81, ramp, steps, bias: -0.06, spacing: 1.0 },
    { shape: crown, clump: 4.4 * sx, seed: 77, ramp, steps, bias: spring ? 0.06 : 0.02 },
    { shape: front, clump: 2.4 * sx, seed: 83, ramp, steps, spacing: 1.0 },
  ], { ramp: 'leaf', clump: 4 });
  if (spring) {
    // white-hot sprigs on the lit crown, deep rose in the hollows: the cloud gets depth
    sprinkle(c, all, Math.round(18 * sx), ['blossom.5', 'blossom.5', 'blossom.4'], { seed: 'mb-hi', region: (x, y) => x < W * 0.62 && y < 24 * sy });
    sprinkle(c, all, Math.round(10 * sx), ['blossom.5', 'blossom.4', 'blossom.3'], { seed: 'mb-tip', region: (x, y) => y > 28 * sy, size: 1 });
  }
  outline(c, {});
  if (spring) {
    // loose petals drifting below the boughs (after the outline: too small to outline)
    for (let i = 0; i < 10 * sx; i++) {
      const x = R.int(Math.round(3 * sx), Math.round(60 * sx)), y = R.int(Math.round(30 * sy), H - Math.round(4 * sy));
      if (c.get(x, y) || c.get(x + 1, y) || c.get(x, y + 1) || c.get(x, y - 1) || c.get(x + 2, y) || c.get(x - 1, y)) continue;
      c.set(x, y, 'blossom.4'); c.set(x + 1, y, R.chance(0.5) ? 'blossom.2' : 'blossom.5');
    }
  }
};

// ---------------------------------------------------------------------------------------------- goldfan

/**
 * Young goldfan (34x54 frame, fix-polish): a sapling is sparse and lopsided — a slim leader and four ascending limbs at
 * uneven heights and lengths, fans bunched at the limb tips (the scaled-down mature routine read as stiff stacked
 * tiers). Winter: the same bare limbs with spur stubs and snow, the leader tapering to a twig.
 */
const youngGoldfan = (c: PixelCanvas, v: Variant): void => {
  const W = c.w, H = c.h, cx = W / 2;
  const R = rng('goldfan-young');
  const winter = v === 'winter';
  const stem = trunk(c, cx, winter ? 12 : 14, H, 3, 1, BARK.goldfan, 0.4, 43);
  // [root y (from the bottom), end dx, end y (from the bottom), thickness]
  const limbs: [number, number, number, number][] = [[20, -12, 31, 1.2], [26, 11, 37, 1.1], [33, -8, 44, 0.9], [38, 6, 47, 0.8]];
  const thick = stem.clone();
  for (const [ry, dx, ey, w] of limbs) limb(c, cx, H - ry, cx + dx, H - ey, w, 0.5, BARK.goldfan, thick);
  if (winter) {
    thick.each((x, y) => { if (!thick.has(x, y - 1) && !thick.has(x, y - 2) && R.chance(0.2)) { c.set(x, y - 1, 'earth.3'); c.set(x, y - 2, 'earth.2'); } });
    outline(c, { mask: thick.grow(1) });
    snowOnTops(c, thick, { above: true, density: 0.75 });
    return;
  }
  const autumn = v === 'autumn';
  const ramp = autumn ? 'straw' : 'leaf';
  const steps = autumn ? [0, 1, 2, 3, 4] : undefined;
  // fans: back ones first (higher), a cluster at each limb tip plus one part-way along, then the leader's crown
  const fans: [number, number, number, number][] = [];
  for (const [ry, dx, ey] of limbs) {
    const side = Math.sign(dx);
    fans.push([cx + dx, H - ey - 1, 3.6, side * 0.8], [cx + dx * 0.55, H - (ry + ey) / 2 - 2, 2.8, side * 0.4]);
  }
  fans.push([cx + 1, 12, 3.4, -0.2], [cx - 2, 16, 2.8, -0.5], [cx + 3, 18, 2.6, 0.6]);
  fans.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r, dir] of fans) fanCluster(c, x + R.range(-0.5, 0.5), y, r, { ramp, steps, level: 0.62 - (y / H) * 0.25 + R.range(-0.05, 0.05), dir, seed: R.int(0, 99) });
  outline(c, {});
};

const goldfan = (c: PixelCanvas, v: Variant): void => {
  if (c.w < 40) { youngGoldfan(c, v); return; }
  const W = c.w, H = c.h, cx = W / 2, sx = W / 56, sy = H / 88;
  const X = (x: number): number => x * sx, Y = (y: number): number => y * sy;
  // winter: the trunk stops inside the crown (the limbs carry on): no squared-off dark post above the bare branches
  trunk(c, cx, v === 'winter' ? Y(34) : Y(8), H, Math.max(4, 7 * sx), 2, BARK.goldfan, 0, 41);
  const levels = Math.max(4, Math.round(7 * sy));
  const top = Y(12), bot = H - Y(28);
  const R = rng('goldfan');
  const sprays: [number, number, number, number, number][] = []; // end x, end y, side, k, branch-root y
  for (let i = 0; i < levels; i++) {
    const k = i / (levels - 1);
    const y = top + (bot - top) * k;
    // crown outline: narrow top, widest two-thirds down, slightly pulled in at the bottom
    const half = X(6) + X(17) * Math.pow(Math.sin(Math.PI * (0.12 + k * 0.74)), 0.8);
    for (const side of i % 2 ? [-1, 1] : [1, -1]) sprays.push([cx + side * half * R.range(0.85, 1), y + R.range(-1, 1), side, k, y + Y(7)]);
  }
  if (v === 'winter') {
    // a few strong ascending limbs, studded with the goldfan's stubby spur shoots
    const thick = bareCrown(c, {
      bark: BARK.goldfan, seed: 'goldfan-w', depth: 3, spread: 0.5, shrink: 0.72, twig: 'earth.2',
      roots: [[cx, H - Y(30), -Math.PI / 2 - 0.55, Y(22), 1.8 * sx], [cx, H - Y(40), -Math.PI / 2 + 0.5, Y(22), 1.7 * sx],
        [cx, H - Y(54), -Math.PI / 2 - 0.35, Y(18), 1.5 * sx], [cx, H - Y(62), -Math.PI / 2 + 0.3, Y(16), 1.3 * sx], [cx, Y(36), -Math.PI / 2 + 0.06, Y(22), 1.4 * sx]],
    });
    thick.each((x, y) => { if (!thick.has(x, y - 1) && !thick.has(x, y - 2) && R.chance(0.18)) { c.set(x, y - 1, 'earth.3'); c.set(x, y - 2, 'earth.2'); } });
    outline(c, { mask: thick.grow(1) });
    snowOnTops(c, thick, { above: true, density: 0.8 });
    return;
  }
  for (const [x, y, side, , ry] of sprays) limb(c, cx + side, ry, x - side * 2, y, Math.max(0.7, 1 * sx), 0.5, BARK.goldfan);
  const autumn = v === 'autumn';
  const ramp = autumn ? 'straw' : 'leaf';
  const steps = autumn ? [0, 1, 2, 3, 4] : undefined;
  const rs = Math.min(sx, sy);
  // fans along every branch, top sprays first so lower ones overlap them
  for (const [x, y, side, k, ry] of sprays) {
    const u = (x - cx) / (W / 2);
    const lvl = 0.62 - u * 0.3 - k * 0.2;
    for (const [t, rr, d] of [[0.42, 3.6, 0.1], [0.72, 4.2, 0.5], [1.0, 4.6, 0.9]] as const) {
      const fx = cx + (x - cx) * t, fy = ry + (y - ry) * t - 1;
      fanCluster(c, fx, fy - rr * rs * 0.5, rr * rs, { ramp, steps, level: lvl + (1 - t) * 0.1 + R.range(-0.05, 0.05), dir: side * d, seed: R.int(0, 99) });
    }
  }
  // fans in front of the trunk so the crown reads as one mass
  for (let y = top + Y(4); y < bot - Y(2); y += Y(11)) fanCluster(c, cx + R.range(-1, 1), y, 4 * rs, { ramp, steps, level: 0.5 - (y / H) * 0.2, dir: R.range(-0.3, 0.3), seed: R.int(0, 99) });
  fanCluster(c, cx - 1, top - Y(4), 4 * rs, { ramp, steps, level: 0.78, dir: -0.2, seed: 3 });
  fanCluster(c, cx + 3, top - Y(1), 3.4 * rs, { ramp, steps, level: 0.52, dir: 0.5, seed: 5 });
  outline(c, {});
};

// ---------------------------------------------------------------------------------------------- bamboo

const bamboo = (c: PixelCanvas, f: number, v: Variant): void => {
  const W = c.w, H = c.h, cx = Math.floor(W / 2);
  if (f === 0) {
    // a fat pointed shoot pushing out of the soil
    const rows = ['..a..', '..ab.', '.aab.', '.abbc', 'aabbc', 'eaabc', 'eeffe'];
    const ink: Record<string, string> = { a: 'bamboo.2', b: 'straw.1', c: 'earth.1', e: 'earth.2', f: 'earth.1' };
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') c.set(cx - 2 + i, H - rows.length + j, ink[ch]); }));
    if (v === 'winter') { c.set(cx - 2, H - 2, 'snow.3'); c.set(cx + 2, H - 1, 'snow.2'); }
    outline(c, {});
    return;
  }
  const cfg: [number, number][] = [[0, 0], [2, 0.32], [4, 0.6], [7, 1]];
  const [n, s] = cfg[f];
  bambooClump(c, n, s, `bamboo-${f}`);
  outline(c, {});
  if (v === 'winter') snowOnTops(c, rampMask(c, ['bamboo']), { density: 0.6, minDepth: 1, seed: 9 });
};

// ---------------------------------------------------------------------------------------------- sheets

export default [
  ...treeSprites({
    id: 'mistblossom', w: 64, h: 64, frames: 5, sway: 1.3, variants: ['base', 'spring', 'winter'],
    meta: { stages: 5, mature: 4, festival: true },
    draw: (c, f, v) => stageFrame(c, f, { ramp: v === 'spring' ? 'blossom' : 'leaf', kind: 'broad', bark: BARK.silver, winter: v === 'winter', youngSize: [40, 40], mature: (k) => mistblossom(k, v), seed: 5 }),
  }),
  ...treeSprites({
    id: 'goldfan', w: 56, h: 88, frames: 5, sway: 1.2, variants: ['base', 'autumn', 'winter'],
    meta: { stages: 5, mature: 4 },
    draw: (c, f, v) => stageFrame(c, f, { ramp: v === 'autumn' ? 'straw' : 'leaf', kind: 'fan', bark: BARK.goldfan, winter: v === 'winter', youngSize: [34, 54], mature: (k) => goldfan(k, v), seed: 7 }),
  }),
  ...treeSprites({
    id: 'bamboo', w: 48, h: 80, frames: 4, sway: 2, variants: ['base', 'winter'],
    meta: { stages: 4, mature: 3, evergreen: true },
    draw: (c, f, v) => bamboo(c, f, v),
  }),
];
