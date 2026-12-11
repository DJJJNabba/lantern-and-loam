/**
 * Builder for `farm` (Ninth Step Farm). Owner: map-farm. See src/content/maps/README_farm.md for the annotated plan.
 * Layout constants live in `F` so systems agents can read the same numbers the README quotes.
 */
import type { MapBuilder, MapBuildCtx } from '@/core/world';
import type { Json } from '@/core/types';
import { R, contour, drift, flatten, grove, obj, slump, span, stairs, strew, tree, treeLine, wallBand, wallFoot } from './kit';

export const F = {
  W: 96, H: 84,
  /** Wall B (upper ↔ middle) and wall A (middle ↔ lower) base rows; bands are 3 rows tall. */
  wallB: 18, wallA: 38, wallH: 3,
  /** Farmhouse footprint top-left (7×5; tier-4 loft is 8 wide, so x..x+7 stays clear). */
  house: { x: 32, y: 42 },
  /** Gate path rows (main track) and the east exit rows. */
  trackY: 47, exitE: 60,
  /** Stairs columns (2 wide). */
  stairsA: 57, stairsB: 69, laneStairs: 2,
  /** Shrine nook columns in wall A and the cascade columns of the rill. */
  nook: 25, cascade: 21,
  glasshouse: { x: 14, y: 5 },
} as const;

const GROUND = ['grass', 'grass_lush'];
const LOWER_DEBRIS: [string, number][] = [['node.weeds', 40], ['node.twig', 14], ['node.rock_small', 14], ['node.rock_large', 3], ['node.brush', 7], ['node.stump', 1]];
const MIDDLE_DEBRIS: [string, number][] = [['node.bramble', 18], ['node.brush', 14], ['node.weeds', 20], ['node.boulder', 4], ['node.log', 4], ['node.rock_mossy', 8], ['node.stump', 3], ['node.twig', 6]];
const UPPER_DEBRIS: [string, number][] = [['node.bramble', 22], ['node.brush', 10], ['node.weeds', 10], ['node.boulder', 6], ['node.log', 3], ['node.rock_mossy', 10], ['node.stump', 2]];
const BORDER_TREES: [string, number][] = [['cedar', 5], ['maple', 3], ['pine', 1], ['birch', 1]];

export function buildFarm(m: MapBuilder, ctx: MapBuildCtx): void {
  const { W, H, wallH } = F;

  // ------------------------------------------------------------------ plan: contours
  const river = contour(m.rng, 0, H - 1, 8, 1, 6, 12); // river centre per ROW (index = y)
  const bankE = (y: number) => river[y]! + 3;           // first east-bank column
  const bankW = (y: number) => river[y]! - 3;           // last west-bank column
  const gateX = Math.max(...[44, 45, 46, 47, 48, 49, 50].map(bankE));

  const wB = contour(m.rng, 0, W - 1, F.wallB, 1, 5, 11);
  const wA = contour(m.rng, 0, W - 1, F.wallA, 1, 5, 11);
  const wS = contour(m.rng, 0, W - 1, 81, 1, 6, 14);     // the farm's lowest wall, facing the Skirts
  flatten(wB, 0, 13, F.wallB); flatten(wA, 0, 15, F.wallA);
  flatten(wB, 12, 23, F.wallB);                           // spring head
  flatten(wB, F.stairsB - 2, F.stairsB + 3, wB[F.stairsB]!);
  flatten(wA, F.stairsA - 2, F.stairsA + 3, wA[F.stairsA]!);
  flatten(wA, 16, 24, F.wallA);                           // gate + cascade
  flatten(wA, F.house.x - 1, F.house.x + 15, F.wallA);    // farmhouse backs onto the wall; well beside it
  flatten(wA, F.nook, F.nook + 5, F.wallA - 2);           // Loam shrine nook: the wall steps back two rows

  // ------------------------------------------------------------------ terrain
  m.fill('grass');
  m.patches('grass_lush', R(0, 0, W, 40), { scale: 7, threshold: 0.42 });
  m.patches('grass_lush', R(0, 40, W, 44), { scale: 6, threshold: 0.66 });
  m.patches('dirt', R(50, 56, 40, 22), { scale: 2.5, threshold: 0.76, on: ['grass'] });       // bare worn ground
  m.rect('cliff', 0, 0, W, 3);                                                              // back of the step
  wallBand(m, 'terrace_wall', wB, 0, W - 1, wallH);
  wallBand(m, 'terrace_wall', wA, 0, W - 1, wallH);
  for (let x = 0; x < W; x++) m.rect('terrace_wall', x, wS[x]!, 1, H - wS[x]!);

  // west bank: the public lane climbs between cliff steps; the river cuts every band
  for (let y = 0; y < H; y++) {
    const bw = bankW(y);
    for (let x = 0; x <= bw; x++) {
      const t = m.get(x, y);
      if (y < 3) m.set(x, y, 'grass_lush');
      else if (t === 'terrace_wall' || t === 'cliff') m.set(x, y, 'cliff');
    }
  }
  m.rect('cliff', 0, F.wallB, bankW(F.wallB) + 1, wallH);
  m.rect('cliff', 0, F.wallA, bankW(F.wallA) + 1, wallH);
  // the lane (x 1..3) from the north edge down to the west exit
  m.path('dirt', [[2, 0], [2, 20], [2, 40], [2, 57]], 3, 0);
  m.path('dirt', [[2, 57], [0, 57]], 3, 0);
  m.patches('gravel', R(0, 0, 5, 60), { scale: 3, threshold: 0.6, on: ['dirt'] });
  for (const yy of [F.wallB, F.wallA]) { m.rect('cliff', 0, yy, 1, wallH); m.rect('stairs_stone', F.laneStairs, yy, 2, wallH); m.set(1, yy, 'cliff'); m.set(1, yy + 1, 'cliff'); m.set(1, yy + 2, 'cliff'); }
  for (let y = 59; y < wS[0]!; y++) for (let x = 0; x <= bankW(y); x++) if (m.get(x, y) === 'dirt') m.set(x, y, 'grass');

  // river (5 wide) with gravel shoals
  for (let y = 0; y < H; y++) {
    const c = river[y]!;
    m.rect('gravel', c - 3, y, 7, 1);
    m.rect('water', c - 2, y, 5, 1);
  }
  for (let y = 0; y < H; y++) { const c = river[y]!; for (const x of [c - 3, c + 3]) if (m.get(x, y) === 'gravel' && m.rng.chance(0.55)) m.set(x, y, y < 41 ? 'grass_lush' : 'grass'); }
  // re-cut the walls the gravel fill overwrote at the banks
  for (let y = 0; y < H; y++) {
    const c = river[y]!;
    for (const x of [c - 3, c + 3]) {
      const inB = y >= wB[x]! && y < wB[x]! + wallH, inA = y >= wA[x]! && y < wA[x]! + wallH;
      if (x < c && (y === F.wallB || y === F.wallB + 1 || y === F.wallB + 2 || y === F.wallA || y === F.wallA + 1 || y === F.wallA + 2 || y >= wS[x]!)) m.set(x, y, 'cliff');
      else if (x > c && (y < 3 || inB || inA || y >= wS[x]!)) m.set(x, y, y < 3 ? 'cliff' : 'terrace_wall');
    }
  }
  for (const yy of [F.wallB, F.wallA]) m.rect('stairs_stone', F.laneStairs, yy, 2, wallH);

  // stairs through the farm walls (blocked below by rubble until restored)
  stairs(m, F.stairsA, wA, wallH);
  stairs(m, F.stairsB, wB, wallH);

  // collapsed wall sections
  const slumpsA = [66, 80].map((x) => ({ x, w: 6, row: slump(m, wA, x, 6, wallH, 'gravel') }));
  const slumpsB = [29, 49, 83].map((x) => ({ x, w: 6, row: slump(m, wB, x, 6, wallH, 'gravel') }));

  // the Ninth Spring: basin at the foot of wall B, rill down the middle step, cascade through wall A, pond below
  const midTop = F.wallB + wallH;
  m.ellipse('gravel', 18, midTop + 1, 4, 3);
  m.ellipse('water_pond', 18, midTop + 1, 3, 2);
  m.path('water', [[18, midTop + 1], [19, midTop + 5], [17, midTop + 9], [20, midTop + 13], [F.cascade, F.wallA - 1]], 1, 0.4);
  m.rect('water', F.cascade, F.wallA, 2, wallH);                                      // the cascade
  m.path('water', [[F.cascade, F.wallA + wallH], [F.cascade, F.trackY + 3], [19, 50]], 1, 0.3);
  // the pond: a round Hollen cistern below the middle step
  m.ellipse('sand', 17, 54, 6, 4);
  m.patches('gravel', R(10, 49, 15, 11), { scale: 2.5, threshold: 0.6, on: ['sand'] });
  m.ellipse('water_pond', 17, 54, 5, 3);
  m.path('water', [[12, 55], [bankE(56) - 1, 56]], 1, 0);                               // overflow to the river

  // silted paddy beds on the middle step (mud with grass bunds) beside the rill
  for (const [x, y] of [[23, 24], [31, 24], [39, 24], [23, 30], [31, 30], [39, 30], [12, 26], [12, 31]] as const) {
    m.rect('mud', x, y, x === 12 ? 4 : 7, 4);
  }
  m.patches('grass', R(11, 23, 36, 13), { scale: 2, threshold: 0.72, on: ['mud'] });

  // upper step: misty lush ground, the step-house floor, worn tea-row strips
  m.patches('dirt', R(24, 3, 10, 7), { scale: 2, threshold: 0.45 });
  m.rect('path_stone', 26, 5, 6, 3);
  m.patches('grass_lush', R(25, 4, 8, 5), { scale: 1.5, threshold: 0.6, on: ['path_stone'] });
  for (const y of [5, 8, 11, 14]) m.path('dirt', [[38, y + 1], [66, y + 1]], 1, 0.3);

  // lower field: the main track (gate bridge → yard → east exit), flagstone yard, Ottilie's old plot
  const ty = F.trackY;
  const bx0 = Math.min(river[ty]!, river[ty + 1]!) - 2, bx1 = Math.max(river[ty]!, river[ty + 1]!) + 2;
  m.rect('dirt', 1, ty, bx0 - 1, 2);
  m.rect('bridge_wood', bx0, ty, bx1 - bx0 + 1, 2);
  m.rect('dirt', bx1 + 1, ty, F.house.x - bx1 - 1, 2);
  m.path('dirt', [[42, ty + 1], [60, ty + 2], [78, ty + 2], [86, ty + 5], [90, F.exitE + 1], [W - 1, F.exitE + 2]], 2, 0.5);
  m.rect('path_stone', F.house.x - 1, ty, 11, 2);
  m.rect('path_stone', F.house.x + 2, F.house.y + 5, 3, 1);
  m.path('path_stone', [[F.nook + 2, F.wallA + 1], [F.nook + 3, ty]], 1, 0);
  m.rect('path_stone', F.nook, F.wallA + 1, 6, 1);
  m.path('dirt', [[F.stairsA, F.wallA + wallH], [F.stairsA, ty]], 2, 0);
  m.rect('dirt', 42, 50, 9, 6);                                                         // the half-worked plot
  // plank bridge over the rill (the rill is painted before the track, so re-lay planks where it crosses)
  for (let x = 16; x < 26; x++) for (const y of [ty, ty + 1]) if (m.get(x, y) === 'water' || (x >= F.cascade - 1 && x <= F.cascade + 1)) m.set(x, y, 'bridge_wood');

  // ------------------------------------------------------------------ buildings and landmarks
  const hx = F.house.x, hy = F.house.y;
  obj(m, ctx, 'build.farmhouse', hx, hy);
  obj(m, ctx, 'yard.shipping_crate', hx + 9, hy + 4);
  obj(m, ctx, 'furn.mailbox', hx - 2, hy + 4);
  obj(m, ctx, 'build.well', hx + 12, hy - 1);
  obj(m, ctx, 'yard.barrel', hx + 8, hy + 1);
  obj(m, ctx, 'yard.wood_pile', hx - 1, hy + 1);
  obj(m, ctx, 'yard.tool_rack', hx - 1, hy + 3);
  obj(m, ctx, 'yard.compost_bin', hx + 8, hy + 3);
  obj(m, ctx, 'yard.bird_bath', hx + 16, hy + 1);

  // Lantern of Loam in its nook, offering stone in front, a ring of flat stones; Ottilie's moss and ferns
  const nx = F.nook + 2;
  obj(m, ctx, 'struct.lantern_loam', nx, F.wallA + 1);
  obj(m, ctx, 'struct.offering_stone', nx, F.wallA + 2, { lantern: 'loam' });
  obj(m, ctx, 'struct.ruin_column_broken', F.nook, F.wallA + 1);
  obj(m, ctx, 'struct.ruin_column', F.nook + 5, F.wallA + 1);

  // the gate: bridge, sign, two tall stone lanterns, the Footstone in the lowest wall
  obj(m, ctx, 'lantern.stone_tall', gateX, ty - 1);
  obj(m, ctx, 'lantern.stone_tall', gateX, ty + 2);
  obj(m, ctx, 'yard.sign', gateX + 1, ty - 2, { text: 'NINTH STEP FARM · Lark · Mind the Footstone' });
  m.decor('obj.node.boulder', gateX + 1, F.wallA + wallH - 1, { dx: 8, dy: 3 });

  // the spring basin + spout, the pond bench
  obj(m, ctx, 'struct.spring_rocks', 12, midTop + 1);
  obj(m, ctx, 'farm.spring', 22, midTop + 1);
  obj(m, ctx, 'yard.bench', 22, 58);

  // the lane: signpost at the bridge, lantern posts, waystone at the cedarhush turn
  obj(m, ctx, 'struct.signpost', 4, ty - 1, { text: 'N: The Switchback, Kettlewick · W: Cedarhush · E: Ninth Step Farm' });
  obj(m, ctx, 'lantern.post', 4, 30);
  obj(m, ctx, 'lantern.post', 4, 10);
  obj(m, ctx, 'lantern.post', 4, 54);

  // upper step: the ruined glasshouse, the step-house ruin, Lark's Bench
  const g = F.glasshouse;
  obj(m, ctx, 'build.glasshouse_ruined', g.x, g.y);
  obj(m, ctx, 'struct.ruin_wall', 25, 4, { text: '«Here the first hand held.»' });
  obj(m, ctx, 'struct.ruin_wall', 29, 4);
  obj(m, ctx, 'struct.ruin_column', 32, 4);
  obj(m, ctx, 'struct.ruin_column_broken', 25, 8);
  obj(m, ctx, 'struct.ruin_lantern', 30, 9);
  obj(m, ctx, 'struct.ruin_stairs', 27, 9);
  const benchX = 60, benchY = wB[60]! - 2;
  obj(m, ctx, 'struct.bench_stone', benchX, benchY, { text: 'T.L. sat here. Sit longer.' });

  // ------------------------------------------------------------------ rubble that locks the steps (story / Ilka)
  const rubble = (id: string, x: number, y: number, flag: string): void => { m.object(id, x, y, { rubble: flag }); };
  rubble('node.boulder', F.stairsA, wA[F.stairsA]! + wallH, 'farm.terrace.2');
  rubble('node.rock_mossy', F.stairsA, wA[F.stairsA]! - 1, 'farm.terrace.2');
  rubble('node.boulder', F.stairsB, wB[F.stairsB]! + wallH, 'farm.terrace.3');
  rubble('node.rock_mossy', F.stairsB + 1, wB[F.stairsB]! - 1, 'farm.terrace.3');
  for (const s of [...slumpsA.map((s) => ({ ...s, flag: 'farm.terrace.2' })), ...slumpsB.map((s) => ({ ...s, flag: 'farm.terrace.3' }))]) {
    rubble('node.boulder', s.x + 1, s.row, s.flag);
    rubble('node.rock_mossy', s.x + 3, s.row, s.flag);
    rubble('node.rock_large', s.x + 4, s.row + 1, s.flag);
    rubble('node.rock_mossy', s.x + 3, s.row + 1, s.flag);
  }

  // ------------------------------------------------------------------ old tea rows (decor until crop objects exist)
  const teaSpots: [number, number][] = [];
  for (const y of [5, 8, 11, 14]) {
    for (let x = 38; x <= 66; x++) {
      if (!m.isFree(x, y)) continue;
      const r = m.rng.next();
      if (r < 0.62) m.decor('crop.tea_broadleaf', x, y, { frame: 4, sway: 0.4, dx: m.rng.int(-1, 1) });
      else if (r < 0.8) rubbleFree(m, 'node.bramble', x, y);
      else if (r < 0.9 && teaSpots.length < 6 && x % 3 === 0) {
        teaSpots.push([x, y]);
        if (!obj(m, ctx, 'crop', x, y, { crop: 'tea_broadleaf', days: 28 })) m.decor('crop.tea_broadleaf', x, y, { frame: 4 });
      }
    }
  }
  // the Lark's Ribbon survives in the sheltered corner of the step-house
  m.decor('crop.tea_broadleaf', 26, 6, { frame: 4, dx: 2 });

  // ------------------------------------------------------------------ trees and borders
  // north: cedars under the cliff; east edge: maple and cedar; west bank woods below the lane
  treeLine(m, ctx, [['cedar', 4], ['pine', 1]], 12, W - 2, 3, 3, 1);
  for (const [y0, y1] of [[4, wB[W - 4]! - 1], [midTop + 1, wA[W - 4]! - 1], [F.wallA + 4, F.exitE - 3], [F.exitE + 4, wS[W - 4]! - 2]] as const) {
    grove(m, ctx, BORDER_TREES, R(W - 6, y0, 6, y1 - y0), Math.round((y1 - y0) / 2.2), GROUND);
  }
  grove(m, ctx, [['cedar', 3], ['maple', 2], ['birch', 1]], R(0, 60, 5, 19), 9, GROUND);
  for (let y = 4; y < 54; y += m.rng.int(3, 5)) if (m.get(0, y) !== 'cliff') tree(m, ctx, m.rng.chance(0.7) ? 'cedar' : 'pine', 0, y, true, -4);
  // middle and upper steps: wild saplings and a few big trees grown up through the neglect
  grove(m, ctx, [['maple', 2], ['birch', 2], ['chestnut', 1]], R(50, midTop + 2, 36, 12), 7, GROUND);
  grove(m, ctx, [['cedar', 2], ['mistblossom', 1], ['goldfan', 1]], R(68, 4, 18, 10), 5, GROUND);
  tree(m, ctx, 'mistblossom', 36, 12, true);
  tree(m, ctx, 'goldfan', 11, 12, true);
  // lower field: a handful of field trees (stumps until tree objects exist)
  for (const [k, x, y] of [['chestnut', 70, 70], ['maple', 28, 72], ['birch', 86, 52], ['maple', 47, 44]] as const) tree(m, ctx, k, x, y, false);
  // ornamental: plum beside the house, persimmon by the well
  tree(m, ctx, 'plum', 23, 44, true);

  // the lowest wall's crown: a hedgerow of shrubs and the odd tree, broken by gaps that frame the haze beyond
  for (let x = 12; x < W - 6; x += m.rng.int(2, 4)) {
    const y = wS[x]! - 1;
    if (m.rng.chance(0.22)) tree(m, ctx, m.rng.chance(0.5) ? 'maple' : 'birch', x, y, true, m.rng.int(-3, 3));
    else if (m.rng.chance(0.7)) m.decor(m.rng.pick(['decor.shrub.round', 'decor.shrub.berry', 'decor.shrub.flowering', 'decor.tall_grass']), x, y, { sway: 0.6, dx: m.rng.int(-4, 4) });
  }
  // an old field wall (dry-stone, mossy) that once split Ottilie's rows from the meadow: two broken runs
  for (let x = 26; x <= 37; x++) if (x !== 31 && x !== 32) obj(m, ctx, 'fence.stone', x, 60);
  for (let y = 61; y <= 66; y++) obj(m, ctx, 'fence.stone', 26, y);
  for (let x = 62; x <= 71; x++) if (x < 66 || x > 67) obj(m, ctx, 'fence.stone', x, 66);

  // ------------------------------------------------------------------ warps, spots, zones
  const doorX = hx + 3, front = hy + 5;
  m.spot('start', doorX, front + 1, 'down');
  m.spot('default', doorX, front + 1, 'down');
  m.spot('door.farmhouse', doorX, front, 'down');
  m.warp({ area: R(hx + 2, front, 2, 1), to: { map: 'int.farmhouse', spot: 'entry' }, kind: 'door' });
  m.spot('mailbox', hx - 1, hy + 5, 'left');
  m.spot('shipping_crate', hx + 9, front, 'up');
  m.spot('stone_toad', doorX - 2, front, 'up');
  m.spot('well', hx + 13, hy + 2, 'up');
  m.spot('gate.path', gateX + 2, ty, 'right');
  m.spot('farm_sign', gateX + 1, ty - 1, 'up');
  m.spot('footstone', gateX + 1, F.wallA + wallH, 'up');
  m.spot('lantern_loam', nx, F.wallA + 3, 'up');
  m.spot('pond', 22, 54, 'left');
  m.spot('spring_basin', 18, midTop + 2, 'up');
  m.spot('lark_bench', benchX, benchY, 'down');
  m.spot('larks_ribbon', 27, 6, 'left');
  m.spot('door.glasshouse', g.x + 3, g.y + 6, 'down');
  m.warp({ area: R(g.x + 3, g.y + 6, 1, 1), to: { map: 'int.glasshouse:farm', spot: 'entry' }, kind: 'door', requires: 'lantern.loam', lockedText: 'Roof beams and broken panes block the door. Brumble could mend this, if he woke.' });
  // the few bushes that still yield: real crop objects (farming system) where defined, spots either way
  teaSpots.forEach(([x, y], i) => { m.spot(`tea.old.${i + 1}`, x, y); });
  m.spot('stairs.terrace.2', F.stairsA, wA[F.stairsA]! + wallH + 2, 'up');
  m.spot('stairs.terrace.3', F.stairsB, wB[F.stairsB]! + wallH + 2, 'up');

  // exits (world graph: N terrace_road, W cedarhush, E paddies)
  m.warp({ area: R(1, 0, 3, 1), to: { map: 'terrace_road', spot: 'from.farm', facing: 'up' }, kind: 'walk' });
  m.spot('from.terrace_road', 2, 2, 'down');
  m.warp({ area: R(0, 56, 1, 3), to: { map: 'cedarhush', spot: 'from.farm', facing: 'left' }, kind: 'walk' });
  m.spot('from.cedarhush', 2, 57, 'right');
  m.warp({ area: R(W - 1, F.exitE, 1, 3), to: { map: 'paddies', spot: 'from.farm', facing: 'right' }, kind: 'walk' });
  m.spot('from.paddies', W - 3, F.exitE + 1, 'left');

  // zones
  const b2 = span(wB, 12, W - 1), a2 = span(wA, 12, W - 1);
  const t2 = R(12, b2.max + wallH, W - 12, a2.min - (b2.max + wallH));
  const t3 = R(12, 3, W - 12, b2.min - 3);
  m.zone('terrace.2', t2, { locked: true, flag: 'farm.terrace.2', name: 'Middle Step' });
  m.zone('terrace.3', t3, { locked: true, flag: 'farm.terrace.3', name: 'Upper Step' });
  m.zone('mist', R(0, 0, W, b2.max + 1), { mist: 0.7 });
  m.zone('mist', t2, { mist: 0.3 });
  m.zone('stream', R(0, 0, 14, H), { ambience: { stream: 1 } });
  m.zone('stream', R(14, midTop - 1, 10, F.wallA + 8 - midTop), { ambience: { stream: 0.7, waterfall: 0.5 } });
  m.zone('pond', R(11, 50, 13, 8), { fish: 'pond' });
  const plots: [string, number, number, number, number, Json][] = [
    ['plot.east_yard', 50, 41, 14, 6, 'barn or coop + apron'],
    ['plot.well_meadow', 64, 51, 12, 7, 'barn / big barn'],
    ['plot.south_west', 12, 62, 14, 8, 'coop, silkhouse or tea shed'],
    ['plot.orchard', 30, 62, 16, 12, 'fruit trees / hive stands'],
    ['plot.big_field', 48, 60, 30, 16, 'main crop field'],
    ['plot.house_side', 46, 50, 6, 5, 'storage shed'],
  ];
  for (const [id, x, y, w, h, use] of plots) m.zone(id, R(x, y, w, h), { plot: true, use });

  // ------------------------------------------------------------------ debris (after every fixed object)
  const keepClear = [
    R(hx - 4, hy - 1, 22, 10),               // house, yard, crate, well
    R(gateX - 1, ty - 3, 6, 7),              // gate
    R(F.nook - 1, F.wallA - 2, 8, 5),        // shrine nook
    R(F.stairsA - 2, F.wallA, 6, 10),        // stairs approach
    R(W - 6, F.exitE - 2, 6, 7),             // east exit
    R(19, 55, 6, 5),                         // pond bench
  ];
  const lower = R(12, F.wallA + wallH, W - 14, 80 - F.wallA - wallH);
  m.scatter(LOWER_DEBRIS, lower, { density: 0.09, on: GROUND, avoid: keepClear, spacing: 0 });
  m.scatter(LOWER_DEBRIS, R(62, 62, 30, 17), { density: 0.07, on: GROUND, avoid: keepClear, spacing: 0 });
  m.scatter(LOWER_DEBRIS, R(12, 64, 20, 15), { density: 0.06, on: GROUND, avoid: keepClear, spacing: 0 });
  m.scatter([['node.reed_bed', 1]], R(10, 49, 15, 11), { density: 0.08, on: ['sand', 'gravel'], spacing: 1 });
  const mid = R(12, midTop, W - 14, F.wallA - midTop);
  const midClear = [R(13, midTop - 1, 10, 5), R(F.stairsA - 1, F.wallA - 3, 4, 3), R(F.stairsB - 1, midTop, 4, 4)];
  m.scatter(MIDDLE_DEBRIS, mid, { density: 0.16, on: [...GROUND, 'mud'], avoid: midClear, spacing: 0 });
  const up = R(12, 4, W - 14, F.wallB - 4);
  const upClear = [R(g.x - 1, g.y, 9, 8), R(24, 3, 11, 8), R(benchX - 2, benchY - 2, 6, 4), R(F.stairsB - 1, F.wallB - 3, 4, 3)];
  m.scatter(UPPER_DEBRIS, up, { density: 0.13, on: [...GROUND, 'dirt'], avoid: upClear, spacing: 0 });

  // ------------------------------------------------------------------ decor
  const all = R(0, 0, W, H);
  strew(m, [['decor.tuft.a', 3], ['decor.tuft.b', 3], ['decor.tuft.c', 3], ['decor.clover', 1], ['decor.dandelions', 1]], R(0, 40, W, 44), 0.08, ['grass'], { sway: 1 });
  strew(m, [['decor.tall_grass', 3], ['decor.fern', 2], ['decor.tuft.a', 2], ['decor.wildflowers.white', 1], ['decor.wildflowers.violet', 1]], R(0, 0, W, 41), 0.1, ['grass_lush'], { sway: 1 });
  strew(m, [['decor.tall_grass', 2], ['decor.tuft.b', 2], ['decor.wildflowers.yellow', 1]], R(0, 41, W, 43), 0.07, ['grass_lush'], { sway: 1 });
  strew(m, [['decor.pebbles.a', 1], ['decor.pebbles.b', 1], ['decor.pebbles.c', 1]], all, 0.05, ['dirt', 'gravel', 'path_stone'], { layer: 'detail' });
  strew(m, [['decor.reeds', 2], ['decor.cattails', 1]], all, 0.25, ['sand'], { sway: 1.6 });
  strew(m, [['decor.reeds', 2], ['decor.tall_grass', 1]], R(0, 0, 16, H), 0.18, ['gravel'], { sway: 1.6 });
  strew(m, [['decor.moss_patch', 2], ['decor.fern', 1]], R(10, 3, 80, 36), 0.05, GROUND, { layer: 'detail' });
  strew(m, [['decor.twigs', 1], ['decor.fallen_leaves', 1]], R(0, 0, W, 40), 0.03, GROUND, { layer: 'detail' });
  // walls: moss and ferns at the foot
  wallFoot(m, wB, 10, W - 1, wallH, 0.35, ['decor.fern', 'decor.moss_patch', 'decor.tuft.c'], [...GROUND, 'gravel', 'mud']);
  wallFoot(m, wA, 10, W - 1, wallH, 0.3, ['decor.fern', 'decor.moss_patch', 'decor.tuft.a'], [...GROUND, 'gravel', 'path_stone']);
  // wildflower drifts: the lowest wall's crown, the pond meadow, the upper lookout
  const flowers = ['decor.wildflowers.pink', 'decor.wildflowers.yellow', 'decor.wildflowers.white', 'decor.wildflowers.violet', 'decor.wildflowers.blue', 'decor.dandelions'];
  for (const [cx, cy, rx, ry] of [[24, 77, 8, 2], [44, 78, 6, 2], [70, 77, 9, 2], [88, 75, 5, 3], [27, 58, 5, 3], [62, 13, 6, 2], [86, 30, 5, 4], [6, 66, 3, 6]] as const) {
    drift(m, flowers, cx, cy, rx, ry, 0.55, GROUND);
  }
  // Ottilie's nook: moss, ferns, flowering shrub
  for (const [x, y, s] of [[F.nook, F.wallA + 1, 'decor.fern'], [F.nook + 5, F.wallA + 1, 'decor.fern'], [F.nook + 1, F.wallA, 'decor.moss_patch'], [F.nook + 4, F.wallA, 'decor.moss_patch'], [F.nook - 1, F.wallA + 2, 'decor.shrub.flowering'], [F.nook + 6, F.wallA + 2, 'decor.shrub.flowering']] as const) {
    m.decor(s, x, y, { sway: 0.5, ...(s === 'decor.moss_patch' ? { layer: 'detail' as const } : {}) });
  }
  // pond: lily pads; house: shrubs and flower boxes; lane edges: shrubs
  for (const [x, y, s] of [[15, 53, 'decor.lily_pads'], [19, 55, 'decor.lily_pads.flower'], [14, 55, 'decor.lily_pads'], [20, 53, 'decor.lily_pads']] as const) m.decor(s, x, y, { layer: 'detail' });
  for (const [x, y, s] of [[hx - 3, hy + 4, 'decor.shrub.round'], [hx + 10, hy + 1, 'decor.shrub.flowering'], [hx + 15, hy + 4, 'decor.shrub.round'], [gateX + 3, ty - 2, 'decor.shrub.berry'], [gateX + 3, ty + 3, 'decor.shrub.round']] as const) m.decor(s, x, y, { sway: 0.6 });
  strew(m, [['decor.shrub.round', 1], ['decor.shrub.berry', 1], ['decor.fern', 2]], R(0, 3, 1, 55), 0.3, GROUND, { sway: 0.6 });
  strew(m, [['decor.shrub.round', 1], ['decor.shrub.flowering', 1], ['decor.fern', 2], ['decor.mushroom_ring', 1]], R(W - 7, 3, 7, 78), 0.12, GROUND, { sway: 0.6 });
  strew(m, [['decor.mushroom_ring', 1], ['decor.fern', 3]], R(12, 3, 80, 14), 0.02, GROUND, { sway: 0.5 });
}

/** Place a bramble node as plain (non-rubble) overgrowth. */
function rubbleFree(m: MapBuilder, id: string, x: number, y: number): void { m.object(id, x, y); }
