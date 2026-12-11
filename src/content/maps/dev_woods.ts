/**
 * `dev.woods` - the resources system's test map (owner: resources). `?map=dev.woods`
 * - North strip: every outdoor resource node (spot `nodes`).
 * - West gallery: every wild tree species at every growth stage, one species per row (spot `gallery`).
 * - Middle gallery: every fruit tree at stages 0-4, then bearing 1, 2 and 3 fruit (spot `fruit`).
 * - A pond with reed beds, clay banks and cattails (spot `pond`).
 * - East: a forest clearing ringed by trees with a `forage` zone (daily forage lands there; spot `clearing`), a tapped
 *   maple whose bucket is full (spot `tap`), a lone maple to fell (spot `chop`, facing it) and a terrace boulder
 *   (spot `boulder`, facing it).
 */
import type { MapDef } from '@/core/schema/world';
import type { MapBuilder } from '@/core/world';

const WILD: [string, number][] = [['cedar', 4], ['pine', 4], ['maple', 4], ['birch', 4], ['chestnut', 4], ['mistblossom', 4], ['goldfan', 4], ['bamboo', 3]];
const FRUIT = ['plum', 'mulberry', 'hill_pear', 'persimmon', 'sweet_chestnut', 'sunfruit'];
const NODES = [
  'node.rock_small', 'node.rock_large', 'node.rock_mossy', 'node.clay_deposit', 'node.twig', 'node.stump', 'node.charred_stump',
  'node.bamboo_stand', 'node.weeds', 'node.brush', 'node.bramble', 'node.reed_bed', 'node.log', 'node.boulder',
];

function tree(m: MapBuilder, id: string, x: number, y: number, state: Record<string, number | string | boolean> = {}): void {
  m.object('tree', x, y, { tree: id, ...state });
}

export default {
  id: 'dev.woods',
  name: 'Test Woods',
  kind: 'outdoor',
  region: 'forest',
  width: 112,
  height: 60,
  build(m) {
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: 112, h: 60 }, { scale: 7, threshold: 0.55 });
    m.patches('dirt', { x: 0, y: 0, w: 112, h: 60 }, { scale: 4, threshold: 0.8, on: ['grass'] });

    // paths linking the areas
    m.path('path_stone', [[2, 7], [31, 7], [31, 55], [78, 55], [78, 30], [110, 30]], 1, 0);
    m.path('path_stone', [[31, 44], [44, 44]], 1, 0);

    // ---- node strip
    NODES.forEach((id, i) => { m.object(id, 4 + i * 4, 3); });
    m.spot('nodes', 3, 5, 'up');

    // ---- wild gallery: rows of species, columns = stage 0..mature
    WILD.forEach(([id, mature], r) => {
      for (let s = 0; s <= mature; s++) tree(m, id, 4 + s * 5, 12 + r * 6, { stage: s });
    });
    m.spot('gallery', 2, 13, 'right');

    // ---- fruit gallery: stages 0..4 then 1..3 fruit
    FRUIT.forEach((id, r) => {
      for (let s = 0; s <= 4; s++) tree(m, id, 35 + s * 5, 12 + r * 6, { stage: s });
      for (let f = 1; f <= 3; f++) tree(m, id, 35 + (4 + f) * 5, 12 + r * 6, { stage: 4, fruit: f, age: f * 60 });
    });
    m.spot('fruit', 33, 13, 'right');

    // ---- pond
    m.ellipse('sand', 52, 50, 8, 5);
    m.ellipse('water_pond', 52, 50, 7, 4);
    for (const [x, y] of [[45, 47], [46, 53], [58, 47], [59, 52]] as const) m.object('node.reed_bed', x, y);
    for (const [x, y] of [[44, 50], [60, 50]] as const) m.object('node.clay_deposit', x, y);
    for (const [x, y] of [[47, 46], [57, 54], [50, 54]] as const) m.decor('decor.cattails', x, y);
    m.decor('decor.lily_pads', 51, 50); m.decor('decor.lily_pads.flower', 54, 49);
    m.spot('pond', 52, 56, 'up');

    // ---- the clearing (east)
    const ring: [number, number][] = [];
    for (let a = 0; a < 26; a++) {
      const t = (a / 26) * Math.PI * 2;
      ring.push([Math.round(95 + Math.cos(t) * 12), Math.round(19 + Math.sin(t) * 9)]);
    }
    const ringSpecies = ['cedar', 'maple', 'birch', 'pine', 'chestnut', 'maple', 'goldfan', 'birch', 'mistblossom'];
    ring.forEach(([x, y], i) => { if (x !== 95 || y < 25) tree(m, ringSpecies[i % ringSpecies.length], x, y, { stage: 4 }); });
    m.rect('grass_lush', 86, 13, 19, 12);
    m.path('dirt', [[95, 29], [95, 24], [92, 20]], 1, 0.6);
    m.zone('forage', { x: 86, y: 13, w: 19, h: 12 }, { forage: true });
    m.scatterDecor(['decor.dandelions', 'decor.clover', 'decor.tuft.a', 'decor.tuft.b', 'decor.tall_grass'], { x: 85, y: 12, w: 21, h: 14 }, { density: 0.12, on: ['grass_lush'], sway: 1 });
    m.decor('decor.mushroom_ring', 99, 22); m.decor('decor.fern', 87, 22); m.decor('decor.fern', 103, 15);
    m.object('node.log', 100, 24); m.object('node.stump', 89, 16); m.object('node.bramble', 104, 22);
    m.spot('clearing', 95, 22, 'down');

    // tapped maple, bucket brimming
    tree(m, 'maple', 82, 36, { stage: 4, tapped: 'tapper.wood', tapReady: true, tapDays: 0 });
    m.spot('tap', 82, 37, 'up');
    // a lone maple to fell (stand left of it, facing right)
    tree(m, 'maple', 96, 42, { stage: 4 });
    m.spot('chop', 95, 42, 'right');
    // terrace boulder (stand left, facing right)
    m.object('node.boulder', 104, 47);
    m.spot('boulder', 103, 48, 'right');
    m.scatter([['node.weeds', 4], ['node.twig', 1], ['node.rock_small', 1]], { x: 80, y: 33, w: 30, h: 22 }, {
      density: 0.035, on: ['grass', 'grass_lush'], spacing: 1, avoid: [{ x: 93, y: 39, w: 6, h: 6 }, { x: 101, y: 45, w: 6, h: 6 }],
    });

    m.spot('default', 31, 30, 'down');
  },
} satisfies MapDef;
