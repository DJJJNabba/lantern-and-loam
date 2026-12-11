/**
 * `whisperstalk` — Whisperstalk Grove, the bamboo forest (owner: map-wilds-a). 64×64, region 'grove'.
 *
 * Layout (north up): from Cedarhush (N) the Cutters' Path runs dead straight down into the grove — the one cut the
 * Brandts keep open — to a little junction. From there the bamboo closes in: a maze of narrow winding ways (a jittered
 * cell grid joined by a spanning tree with a few loops) opening into small secret clearings — the Quince shoot beds
 * (NW), the Painted Stalks (NE), a tiny wind-chime shrine (W), the Hush Hole (E), Sorrel's clearing (SE), a hermit's
 * fallen hut (SW) — and, at the heart, the Moth's clearing where the Craft Lantern hangs from its stone arch, reached
 * by a path of old stone lanterns. Everything else is close bamboo.
 * README: src/content/maps/README_wilds_a.md
 */
import type { MapDef } from '@/core/schema/world';
import type { Dir, Json } from '@/core/types';
import { layoutBuilder, Mask, noiseField, trailMask, type Pt } from './_lib/wilds_a/grid';
import { nodes, thicket, tree, understory } from './_lib/wilds_a/flora';
import { exit, greatLantern, keptSpot, must, sign } from './_lib/wilds_a/poi';
import { bambooMaze } from './_lib/wilds_a/bamboo';

const ID = 'whisperstalk';
const W = 64, H = 64;

export default {
  id: ID,
  name: 'Whisperstalk Grove',
  kind: 'outdoor',
  region: 'grove',
  width: W,
  height: H,
  ambience: ['bamboo', 'wind'],
  build(m) {
    const L = layoutBuilder(m, ID);
    m.spot('default', 30, 26, 'down');   // first spot (tools measure reachability from spots[0])
    const open = new Mask(W, H);
    const trees = new Mask(W, H);
    const S = (name: string, x: number, y: number, f?: Dir): void => keptSpot(m, open, name, x, y, f, 0);
    const fine = noiseField(L, 3);

    // ------------------------------------------------------------------ ground: shaded litter under the canes
    m.fill('grass_lush');   // under the canes: mossy and dark (gaps between clumps show moss, not bare earth)
    m.patches('grass', { x: 0, y: 0, w: W, h: H }, { scale: 6, threshold: 0.62, on: ['grass_lush'] });

    // ------------------------------------------------------------------ the maze and the clearings
    const maze = bambooMaze(L, { x0: 7, y0: 7, cols: 8, rows: 8, step: 7, jitter: 1, loops: 7, start: [3, 3] });
    const c = (i: number, j: number): Pt => maze.centre(i, j);
    const cutters = trailMask(L, [[30, 0], [30, 25]], 2, 0);
    const clear = new Mask(W, H)
      .ellipse(30, 26, 3, 2.5)                       // the junction at the end of the Cutters' Path
      .ellipse(...c(1, 1), 3.5, 3)                   // the Quince shoot beds
      .ellipse(...c(6, 1), 3, 2.5)                   // the Painted Stalks
      .ellipse(...c(1, 3), 3, 2.5)                   // the wind-chime shrine
      .ellipse(...c(7, 4), 3, 2.6)                   // the Hush Hole
      .ellipse(...c(4, 5), 6, 5)                     // the Moth's clearing
      .ellipse(...c(1, 6), 3.5, 3)                   // the hermit's hut
      .ellipse(...c(6, 6), 3, 2.5);                  // Sorrel's bamboo clearing
    maze.paths.forEach((x, y) => m.set(x, y, fine(x, y) > 0.35 ? 'dirt' : 'grass'));
    cutters.forEach((x, y) => m.set(x, y, 'dirt'));
    clear.forEach((x, y) => m.set(x, y, fine(x * 2, y * 2) > 0.55 ? 'grass' : 'grass_lush'));
    open.union(maze.paths).union(cutters).union(clear);
    const corr = maze.paths.clone().union(cutters).grow(0);
    /** Place an object near (x, y) without its footprint touching a corridor (clearing objects never cut the maze). */
    const off = (type: string, x: number, y: number, state?: Record<string, Json>): [number, number] | null => {
      const [w, h] = type === 'struct.bell_frame' || type === 'struct.offering_stone' ? [2, 1] : [1, 1];
      for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        let hit = false;
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (corr.grow(0).has(x + dx + xx, y + dy + yy)) hit = true;
        if (!hit && m.object(type, x + dx, y + dy, state)) return [x + dx, y + dy];
      }
      return null;
    };
    const offSign = (type: string, x: number, y: number, text: string): [number, number] | null => off(type, x, y, { text });

    // ------------------------------------------------------------------ the Moth's clearing and the Craft Lantern
    const [mx, my] = c(4, 5);
    m.ellipse('grass', mx, my, 4, 3);
    greatLantern(m, 'craft', mx - 1, my - 2, 3, '«Leave one stroke for her.»');   // arch (mx-1..mx+1, my-2); stone (mx, my); spot (mx, my+1)
    // the stone-lantern path from the junction to the clearing (old lanterns; nobody lights them)
    const route = maze.route([3, 3], [4, 5]);
    for (let i = 0; i < route.length; i++) {
      const [x, y] = route[i]!;
      for (const [dx, dy] of [[1, -1], [-1, 1], [1, 1], [-1, -1]] as Pt[]) {
        if (open.has(x + dx, y + dy)) continue;
        if (m.object('lantern.stone_small', x + dx, y + dy, { fixed: true, on: false })) { open.set(x + dx, y + dy); break; }
      }
    }
    for (const [dx, dy] of [[-4, 2], [4, 2]] as Pt[]) m.object('lantern.stone_tall', mx + dx, my + dy, { fixed: true, on: false });
    // the clearing glows at night: moss and moth-dust (soft amber and plum, no lamp)
    m.light(mx, my - 1, { radius: 64, color: [1, 0.7, 0.42], flicker: 0.12, intensity: 0.55, on: 'dark' });
    m.light(mx - 3, my + 2, { radius: 30, color: [0.78, 0.5, 0.9], flicker: 0.2, intensity: 0.6, on: 'dark' });
    m.light(mx + 3, my + 1, { radius: 30, color: [0.78, 0.5, 0.9], flicker: 0.2, intensity: 0.6, on: 'dark' });

    // ------------------------------------------------------------------ the entrance and the Cutters' Path
    sign(m, 'struct.signpost', 31, 4, 'WHISPERSTALK · Bamboo for Flumes Only · Brandt Carpentry Has Rights (Others: Ask)');   // beside the Cutters' Path
    S('whisperstalk_sign', 31, 5, 'up');
    S('grove.path', 30, 13, 'down');
    S('default', 30, 26, 'down');

    // ------------------------------------------------------------------ the Quince shoot beds (fenced, spring dig spots)
    const [sx, sy] = c(1, 1);
    const fence: Pt[] = [];
    for (let x = sx - 3; x <= sx + 3; x++) { fence.push([x, sy - 2]); fence.push([x, sy + 2]); }
    for (let y = sy - 1; y <= sy + 1; y++) { fence.push([sx - 3, y]); fence.push([sx + 3, y]); }
    m.rect('dirt', sx - 2, sy - 1, 5, 3);
    for (const [x, y] of fence) if (!(y === sy + 2 && x === sx) && !corr.has(x, y)) m.object('fence.bamboo', x, y);
    offSign('struct.signpost', sx + 1, sy + 3, 'QUINCE SHOOTS · The rest are yours');
    S('shoot_beds', sx, sy + 3, 'up');
    S('shoot.patch', sx - 1, sy, 'down');
    m.zone('forage.shoots', { x: sx - 2, y: sy - 1, w: 5, h: 3 }, { forage: 'bamboo_shoot', dig: true, owner: 'quince' });
    for (const [x, y] of [[sx + 1, sy - 1], [sx - 2, sy + 1]] as Pt[]) m.spot(`forage.shoot.${x}_${y}`, x, y);
    m.zone('forage.shoots.wild', { x: 4, y: 4, w: 56, h: 56 }, { forage: 'bamboo_shoot', dig: true });

    // ------------------------------------------------------------------ the Painted Stalks
    const [px, py] = c(6, 1);
    for (const [dx, dy] of [[-2, -1], [2, -1], [0, -2]] as Pt[]) if (!corr.has(px + dx, py + dy) && tree(m, 'bamboo', px + dx, py + dy)) trees.set(px + dx, py + dy);
    offSign('struct.signpost', px + 1, py - 1, 'A small tag tied to a cane: "practice — L.T. — do not cut, please"');
    S('painted_stalks', px - 1, py + 1, 'up');

    // ------------------------------------------------------------------ the wind-chime shrine
    const [hx, hy] = c(1, 3);
    off('struct.bell_frame', hx - 1, hy - 2);
    off('yard.wind_chime', hx + 2, hy - 1, { fixed: true });
    off('yard.wind_chime', hx - 2, hy + 1, { fixed: true });
    offSign('struct.marker_nine', hx + 2, hy + 1, '«Nine for the nine.» (a little Hollen shrine stone; someone keeps its moss trimmed)');
    off('lantern.stone_tall', hx - 2, hy - 1, { fixed: true });
    S('shrine', hx, hy + 1, 'up');
    m.zone('ambience.chimes', { x: hx - 5, y: hy - 4, w: 11, h: 9 }, { ambience: { chimes: 0.8 } });

    // ------------------------------------------------------------------ the Hush Hole (the bamboo stops whispering)
    const [ux, uy] = c(7, 4);
    S('hush_hole', ux, uy, 'left');
    m.decor('decor.moss_patch', ux, uy + 1, { layer: 'detail' });
    m.zone('hush_hole', { x: ux - 3, y: uy - 3, w: 7, h: 7 }, { silence: true, ambience: { 'night.hush': 0.6 } });

    // ------------------------------------------------------------------ Sorrel's clearing
    const [bx, by] = c(6, 6);
    S('bamboo.clearing', bx, by, 'down');
    off('node.rock_mossy', bx + 2, by - 1);

    // ------------------------------------------------------------------ the hermit's fallen hut
    const [ex, ey] = c(1, 6);
    const hut = (t: string, x: number, y: number, w: number, h: number): void => {
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (!corr.has(xx, yy)) m.set(xx, yy, t);   // gaps where paths run = fallen boards
    };
    hut('floor_earth', ex - 2, ey - 1, 4, 3);
    hut('wall_wood', ex - 2, ey - 3, 4, 2);                        // back wall still standing
    hut('wall_wood', ex - 3, ey - 3, 1, 3);                        // a corner post
    off('struct.ruin_column_broken', ex + 2, ey - 2);
    off('yard.crate_stack', ex - 2, ey);
    offSign('struct.signpost', ex + 2, ey + 1, 'Scratched on the door-board, half rotted: "GONE UP THE MOUNTAIN · KEEP THE KETTLE · —O."');
    S('hermit_hut', ex, ey, 'down');
    // the hut is going back to the grove: weeds and brush (never on a corridor: one solid tile could cut the maze)
    nodes(m, { x: ex - 4, y: ey - 3, w: 8, h: 7 }, corr.grow(0).union(new Mask(W, H).rect(ex - 1, ey - 1, 3, 3)), 6, ['grass', 'grass_lush', 'dirt'], [['node.weeds', 2], ['node.brush', 1]]);

    // ------------------------------------------------------------------ the bamboo itself
    exit(m, ID, 'cedarhush', 'N', 29, 3);
    open.rect(29, 0, 3, 3);
    const rest = new Mask(W, H).rect(0, 0, W, H).subtract(open);
    // canes thin to cuttable stands along the corridors' edges (the grove regrows them)
    const edge = open.grow(1).subtract(open);
    edge.forEach((x, y) => { if (m.rng.chance(0.07)) m.object('node.bamboo_stand', x, y); });
    // young canes right beside a path, full clumps further back, so the narrow ways stay readable from above
    const below = (x: number, y: number): number => { for (let k = 1; k <= 4; k++) if (open.has(x, y - k)) return k; return 9; };
    thicket(m, rest, () => 'bamboo', { extra: 0.7, placed: trees, stage: (x, y) => { const k = below(x, y); return k <= 2 ? 1 : k === 3 ? 2 : 3; } });

    // ------------------------------------------------------------------ dressing
    understory(m, { x: 0, y: 0, w: W, h: H }, { density: 0.6 });
    m.scatterDecor('decor.bamboo_shoots', { x: 0, y: 0, w: W, h: H }, { density: 0.03, on: ['grass_lush', 'grass', 'dirt'] });
    m.scatterDecor(['decor.fallen_leaves', 'decor.twigs'], { x: 0, y: 0, w: W, h: H }, { density: 0.05, on: ['dirt'], layer: 'detail' });
    m.scatter([['node.twig', 3], ['node.weeds', 2]], { x: 4, y: 4, w: 56, h: 56 }, { density: 0.02, on: ['grass', 'grass_lush'], spacing: 2 });   // never solid: corridors are 1 wide

    // ------------------------------------------------------------------ zones
    m.zone('mist.grove', { x: 0, y: 20, w: W, h: 44 }, { mist: 0.4 });
    m.zone('forage', { x: 4, y: 4, w: 56, h: 56 }, { forage: true });
    m.zone('moths_clearing', { x: mx - 6, y: my - 5, w: 13, h: 11 }, { glow: true, ambience: { chimes: 0.3 } });
  },
} satisfies MapDef;
