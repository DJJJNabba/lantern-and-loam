/**
 * GOLDEN REFERENCE — dual-grid terrain: grass, dirt, water edge.
 * Frame = variant * 16 + corner mask (TL=1, TR=2, BL=4, BR=8). No outlines on terrain.
 */
import { Mask, ambientOcclusion, grass, hash3, soil, stoneWall, tileset, valueNoise, wallSet, waterSurface, type PixelCanvas } from '@/art/kit';

/**
 * Dry-stone terrace wall face with an overhanging grass lip. Strip is drawn as one piece; the kit slices it into
 * left / mid / mid2 / right / single columns (2 rows). Texture repeats every 32 px so mid pieces tile.
 */
function terraceWall(c: PixelCanvas, ends: { left: boolean; right: boolean; period: number }): void {
  const W = c.w, H = c.h, P = ends.period;
  const px = (x: number): number => ((x % P) + P) % P;
  // rounded top corners where the wall ends; straight at the foot
  const inset = (y: number): number => (y < 9 ? [4, 3, 2, 1, 1, 1, 0, 0, 0][y] : 0);
  const body = Mask.fromFn(W, H, (x, y) => !(ends.left && x < inset(y)) && !(ends.right && x >= W - inset(y)));
  // south-facing face sits darker than the lit ground above it: stone steps 0..4, deep gaps
  stoneWall(c, { mask: body, size: 11, aspect: 0.62, gap: 1.2, period: P, moss: 0.5, seed: 4, steps: [0, 1, 2, 2, 3], mortar: 'stone.0' });
  // contact shadow at the foot of the wall
  ambientOcclusion(c, body, 3, 1);
  ambientOcclusion(c, body, 1, 1);
  // grass lip: top surface continues the terrace grass, then a turf front (grass.2), ragged blades hanging over the
  // stones, and a deep shadow under the overhang.
  const lipDepth = (x: number): number => 5 + Math.floor(valueNoise(px(x), 0, { seed: 3, scale: 4, period: P }) * 3);
  const lip = Mask.fromFn(W, H, (x, y) => body.has(x, y) && y < lipDepth(x));
  grass(c, { mask: lip, seed: 8, tufts: 0, wrap: false });
  for (let x = 0; x < W; x++) {
    if (!body.has(x, 0)) continue;
    const d = lipDepth(x), h = hash3(px(x), 1, 9);
    c.set(x, d - 2, 'grass.4'); // lit edge where the terrace top turns down
    c.set(x, d - 1, 'grass.2');
    const dangle = h < 0.35 ? 1 + Math.floor(hash3(px(x), 2, 9) * 3) : 0;
    for (let k = 0; k < dangle; k++) c.set(x, d + k, k === dangle - 1 ? 'grass.1' : 'grass.2');
    const sy = d + dangle;
    if (body.has(x, sy)) c.set(x, sy, 'ink.0');
    if (body.has(x, sy + 1) && hash3(px(x), 3, 9) < 0.6) c.set(x, sy + 1, 'stone.0');
  }
  // weeds at the foot
  for (let x = 1; x < W - 1; x++) {
    const h = hash3(px(x), 5, 11);
    if (h < 0.12) { c.set(x, H - 1, 'grass.2'); c.set(x, H - 2, 'grass.3'); if (h < 0.05) c.set(x + 1, H - 3, 'grass.3'); }
  }
  // wall ends: coloured edge on the stone part only (lit left end, shaded right end)
  body.each((x, y) => {
    if (y < lipDepth(x)) return;
    if (ends.left && !body.has(x - 1, y)) c.set(x, y, 'stone.2');
    if (ends.right && !body.has(x + 1, y)) c.set(x, y, 'ink.0');
  });
}

export default [
  // Meadow grass: mottled base + blade tufts. North edges get a lit lip; south edges show 1 px of turf (earth) below.
  tileset({
    id: 'ref.terrain.grass',
    variants: 4,
    meta: { seasonal: true },
    fill: (c, v) => grass(c, { seed: 11 + v * 7, tufts: [2, 4, 1, 3][v], margin: 3 }),
    edge: { amp: 0.42, scale: 6, seed: 5, top: ['grass.4'], bottom: ['grass.2'], lip: ['grass.1', 'earth.1'] },
  }),
  // Packed dirt / path.
  tileset({
    id: 'ref.terrain.dirt',
    variants: 2,
    fill: (c, v) => soil(c, { seed: 21 + v * 5, pebbles: v ? 0.8 : 0 }),
    edge: { amp: 0.4, scale: 6, seed: 9, bottom: ['earth.2'] },
  }),
  // Water edge (fallback tiles; the renderer's water shader normally draws open water). The north shore shows the
  // land's south-facing bank (earth) dropping into a dark waterline; other shores get a pale shallow line.
  tileset({
    id: 'ref.terrain.water',
    variants: 1,
    fill: (c) => waterSurface(c, { seed: 3 }),
    edge: { amp: 0.3, scale: 6, seed: 13, top: ['earth.2', 'earth.1', 'water.0'], bottom: ['water.4'], side: ['water.4'] },
  }),
  wallSet({ id: 'ref.wall.terrace', rows: 2, meta: { seasonal: true }, draw: terraceWall }),
];
