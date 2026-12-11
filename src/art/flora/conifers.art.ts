/**
 * Evergreens: Mountain Cedar (tall, tiered spire) and Crag Pine (windswept, flat needle pads on a bent red trunk).
 * Frames 0..4 = seed, seedling, sapling, young, mature. `@winter` = snow on every tier/pad.
 */
import { Mask, PixelCanvas, leafCluster, outline, rng } from '@/art/kit';
import { BARK, type Bark, limb, paintTiers, rampMask, snowOnTops, stageFrame, treeSprites, trunk, type Variant } from './parts';

// ---------------------------------------------------------------------------------------------- cedar

/** Tall tiered cedar: a narrow spire of drooping frond skirts with dark gaps between tiers. */
function cedar(c: PixelCanvas, winter: boolean): void {
  const W = c.w, H = c.h, cx = W / 2, sy = H / 96;
  const R = rng('cedar-tiers-2');
  trunk(c, cx, H - Math.round(18 * sy), H, Math.max(4, Math.round(6 * sy)), 4, BARK.cedar, 0, 4);
  const tiers = Math.max(4, Math.round(8 * sy));
  const top = Math.round(7 * sy), bot = H - Math.round(17 * sy);
  // spire leans a touch to the left (wind), tiers alternate a little so it isn't a perfect cone
  for (let t = tiers - 1; t >= 0; t--) {
    const k = t / (tiers - 1);
    const ty = top + (bot - top) * Math.pow(k, 1.15);
    const hw = 2.5 + Math.pow(k, 0.85) * (W / 2 - 12) + (t % 2 ? 1 : -1) * R.range(0, 1.4);
    const ax = cx - (1 - k) * 1.5;
    const skirt = Math.max(5, (6 + k * 6) * sy);
    // the tier's dark underside, so each tier reads as a separate drooping skirt
    const band = new Mask(W, H).addPolygon([[ax, ty - skirt * 0.9], [ax + hw + 1, ty + skirt * 0.55], [ax - hw - 1, ty + skirt * 0.55]]);
    c.paintMask(band.shrink(1), 'cedar.0');
    const r = 2.5 + k * 1.7 * Math.max(0.7, sy);
    const pts: [number, number, number][] = [];
    for (let x = -hw; x <= hw + 0.01; x += r * 1.35) {
      const f = Math.abs(x) / Math.max(1, hw);
      pts.push([ax + x + R.range(-0.6, 0.6), ty + f * f * skirt * 0.55 + R.range(-0.5, 0.5), r * (1.1 - f * 0.25)]);
    }
    // a second, higher, narrower row fills the tier's crown
    for (let x = -hw * 0.55; x <= hw * 0.55 + 0.01; x += r * 1.5) pts.push([ax + x + R.range(-0.5, 0.5), ty - skirt * 0.45, r * 0.95]);
    pts.sort((a, b) => a[1] - b[1] || Math.abs(b[0] - ax) - Math.abs(a[0] - ax));
    let tierMask = new Mask(W, H);
    const layer = new PixelCanvas(W, H);
    for (const [x, y, rr] of pts) {
      const u = (x - cx) / (W / 2);
      const level = 0.62 - u * 0.42 - k * 0.12 + (y < ty - 1 ? 0.08 : 0) + R.range(-0.05, 0.05);
      tierMask = tierMask.union(leafCluster(layer, x, y, rr, { ramp: 'cedar', level, stretch: 1.55, seed: R.int(0, 1e6), lit: 0.24 }));
    }
    // this tier hangs over the one below: cast a 1-2 px contact shade onto it, then lay the tier on top
    tierMask.shift(1, 1).union(tierMask.shift(0, 2)).subtract(tierMask).each((x, y) => { if (c.get(x, y)) c.set(x, y, 'cedar.0'); });
    c.blit(layer, 0, 0);
  }
  // leader shoot
  const sx = Math.floor(cx - 1.5);
  for (let y = top - 7; y <= top; y++) c.set(sx, y, y < top - 4 ? 'cedar.3' : 'cedar.2');
  c.set(sx + 1, top - 2, 'cedar.1'); c.set(sx + 1, top - 1, 'cedar.1'); c.set(sx - 1, top - 1, 'cedar.3'); c.set(sx - 1, top - 4, 'cedar.3');
  outline(c, {});
  if (winter) snowOnTops(c, rampMask(c, ['cedar']), { density: 0.8, minDepth: 2, seed: 3 });
}

// ---------------------------------------------------------------------------------------------- pine

/** One flat needle pad in ¾ view: lit top surface of frond clumps, dark underside with hanging needle tips. */
function pad(c: PixelCanvas, x: number, y: number, rx: number, ry: number, light: number, seed: number): void {
  const R = rng(seed);
  const m = new Mask(c.w, c.h).addEllipse(x, y, rx, ry);
  c.paintMask(m, 'cedar.1');
  // underside: darker lower band and drooping tips
  m.each((px, py) => { if (py > y + ry * 0.25) c.set(px, py, 'cedar.0'); });
  for (let px = Math.ceil(x - rx + 2); px < x + rx - 2; px += 2) if (R.chance(0.3)) c.set(px, Math.round(y + ry), 'cedar.0');
  // lumpy top made of stretched frond clumps
  const r = Math.max(2.2, ry * 0.95);
  const n = Math.max(2, Math.round((rx * 2) / (r * 1.7)));
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const px = x - rx + r * 1.1 + t * (rx * 2 - r * 2.2), py = y - ry * 0.35 + R.range(-0.6, 0.4) - Math.sin(t * Math.PI) * ry * 0.35;
    leafCluster(c, px, py, r, { ramp: 'cedar', level: light + 0.22 - t * 0.28 + R.range(-0.04, 0.04), stretch: 1.7, seed: R.int(0, 1e6), lit: 0.3 });
  }
}

/** Windswept crag pine: an S-bent trunk leaning downwind, flat pads swept to the right, a flat crown. */
function pine(c: PixelCanvas, winter: boolean): void {
  const W = c.w, H = c.h, sx = W / 60, sy = H / 80;
  const P = (x: number, y: number): [number, number] => [x * sx, y * sy];
  const r0 = Math.max(2, 3.4 * sx);
  // trunk as a bent chain of tapered limbs (bark plates in clay)
  const spine: [number, number][] = [P(26, 80), P(24, 66), P(27, 52), P(32, 38), P(35, 26), P(33, 15)];
  for (let i = 0; i < spine.length - 1; i++) {
    const [ax, ay] = spine[i], [bx, by] = spine[i + 1];
    limb(c, ax, ay, bx, by, r0 * (1 - i * 0.15), r0 * (1 - (i + 1) * 0.15), BARK.pine);
  }
  // root flare
  for (const [dx, col] of [[-5, 'clay.0'], [-4, 'clay.1'], [3, 'clay.0'], [4, 'clay.0']] as const) c.set(Math.round(26 * sx + dx), H - 1, col);
  // pads, back to front: [x, y, rx, ry, branch-from spine index]
  const pads: [number, number, number, number, number][] = [
    [35, 12, 14, 5, 5],
    [45, 24, 10, 4.5, 4],
    [19, 28, 9, 4, 3],
    [44, 39, 10, 4.5, 3],
    [16, 45, 8, 3.5, 2],
    [36, 52, 9, 3.5, 2],
  ];
  const R = rng('pine');
  pads.forEach(([x, y, rx, ry, si], i) => {
    const [px, py] = P(x, y);
    const [bx, by] = spine[si];
    limb(c, bx, by, px + (px > bx ? -rx * sx * 0.3 : rx * sx * 0.3), py + 1, Math.max(0.8, 1.4 * sx), 0.7, BARK.pine);
    const u = (px - W / 2) / (W / 2);
    pad(c, px, py, rx * sx, Math.max(2.2, ry * sy), 0.5 - u * 0.2 - (y / 80) * 0.15, i * 31 + R.int(0, 9));
  });
  // a few cones hanging under the pads
  for (const [x, y] of [[40, 29], [30, 57], [50, 44]] as const) {
    const [px, py] = P(x, y);
    c.set(px, py, 'wood.3'); c.set(px, py + 1, 'wood.2'); c.set(px + 1, py + 1, 'wood.1'); c.set(px, py + 2, 'wood.1');
  }
  outline(c, {});
  if (winter) snowOnTops(c, rampMask(c, ['cedar']), { density: 0.9, minDepth: 2, seed: 5, deep: 0.7 });
}

// ---------------------------------------------------------------------------------------------- sheets

const conifer = (id: string, w: number, h: number, yw: number, yh: number, draw: (c: PixelCanvas, winter: boolean) => void, sway: number, bark: Bark) =>
  treeSprites({
    id, w, h, frames: 5, sway, variants: ['base', 'winter'],
    meta: { stages: 5, mature: 4, evergreen: true },
    draw: (c, f, v: Variant) => stageFrame(c, f, { ramp: 'cedar', kind: 'conifer', bark, winter: v === 'winter', youngSize: [yw, yh], mature: (k) => draw(k, v === 'winter'), seed: id.length }),
  });

export default [
  ...conifer('cedar', 48, 96, 30, 58, cedar, 1.1, BARK.cedar),
  ...conifer('pine', 60, 80, 38, 50, pine, 1.4, BARK.pine),
];
