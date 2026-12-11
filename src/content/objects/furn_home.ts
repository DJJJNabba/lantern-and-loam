/**
 * Home furniture and decor (owner: art-interiors). Sprites: src/art/interiors/home.art.ts + decor.art.ts.
 * Seats use behaviour 'seat' (props.dir = facing while seated). Wall pieces (tag 'wall') go on the LOWER row of a
 * wall face. Rugs are layer 'floor' and walkable.
 */
import type { ObjectDef } from '@/core/schema';
import { furnObject, type FurnSpec } from './furn_lib';

const seat = (dir: 'down' | 'up' | 'left' | 'right' = 'down') => ({ behavior: 'seat', prompt: 'Sit', props: { dir } });

const CUSHIONS: Array<[string, string, string]> = [
  ['red', 'Vermilion Cushion', 'A plump square cushion in lacquer red.'],
  ['indigo', 'Indigo Cushion', 'A floor cushion dyed deep indigo.'],
  ['green', 'Tea-Green Cushion', 'A floor cushion the colour of first-flush leaves.'],
  ['gold', 'Gold Cushion', 'A bright straw-gold cushion with tassels.'],
  ['plum', 'Plum Cushion', 'A soft plum cushion, good for long evenings.'],
];

export const HOME: FurnSpec[] = [
  // tables & seats
  { id: 'furn.low_table', name: 'Low Table', size: [2, 1], desc: 'A long low table of pale wood, for meals on the floor.', price: 120, tags: ['table'] },
  { id: 'furn.side_table', name: 'Side Table', desc: 'A small square table with a dish of sweets.', price: 60, tags: ['table'] },
  ...CUSHIONS.map(([k, name, desc]): FurnSpec => ({ id: `furn.cushion_${k}`, name, solid: false, ...seat(), desc, price: 30, tags: ['seat'] })),
  { id: 'furn.stool', name: 'Stool', ...seat(), desc: 'A round three-legged stool.', price: 30, tags: ['seat'] },
  { id: 'furn.chair', name: 'Chair', ...seat(), desc: 'A slat-backed wooden chair.', price: 60, tags: ['seat'] },
  { id: 'furn.bench', name: 'Bench', size: [2, 1], ...seat(), desc: 'A plain plank bench that seats two.', price: 70, tags: ['seat'] },
  // storage
  { id: 'furn.dresser', name: 'Dresser', size: [2, 1], desc: 'A chest of drawers with brass pulls and a tiny vase on top.', price: 250, tags: ['storage'] },
  { id: 'furn.wardrobe', name: 'Wardrobe', size: [2, 1], desc: 'A tall double-doored wardrobe with paper lattice panels.', price: 400, tags: ['storage'] },
  { id: 'furn.step_chest', name: 'Step Chest', size: [2, 1], desc: 'A highland chest built like a little staircase, a drawer in every step.', price: 380, tags: ['storage'] },
  { id: 'furn.folding_screen', name: 'Folding Screen', size: [2, 1], desc: 'Four paper panels painted with misty peaks and a pale moon.', price: 300 },
  { id: 'furn.desk', name: 'Writing Desk', size: [2, 1], desc: 'A desk with an inkstone, a brush and a red-bound notebook.', price: 220, tags: ['table'] },
  { id: 'furn.toy_chest', name: 'Toy Chest', desc: 'A painted box spilling a spinning top, a ball and a wooden horse.', price: 90, tags: ['storage', 'child'] },
  { id: 'furn.cradle', name: 'Cradle', size: [2, 1], desc: 'A woven rocking cradle with a blossom-pink quilt.', price: 250, tags: ['child'] },
  { id: 'furn.basket', name: 'Produce Basket', desc: 'A woven basket heaped with fruit and greens.', price: 40 },
  { id: 'furn.umbrella_stand', name: 'Umbrella Stand', desc: 'A glazed pot holding three paper umbrellas.', price: 70 },
  { id: 'furn.hat_stand', name: 'Hat Stand', desc: 'A peg stand with a straw hat and an indigo coat.', price: 60 },
  // rugs (floor layer)
  { id: 'furn.rug_small', name: 'Small Lantern Rug', size: [2, 1], layer: 'floor', desc: 'A red rug woven with three lantern crests.', price: 80, tags: ['rug'] },
  { id: 'furn.rug_round', name: 'Braided Round Rug', size: [2, 2], layer: 'floor', desc: 'A coiled rug of braided straw and dyed cloth.', price: 120, tags: ['rug'] },
  { id: 'furn.rug_large', name: 'Nine-Dot Rug', size: [3, 2], layer: 'floor', desc: 'An indigo rug with the old terrace-builders\' nine-dot medallion.', price: 260, tags: ['rug'] },
  { id: 'furn.rug_runner', name: 'Hall Runner', size: [1, 3], layer: 'floor', desc: 'A long green runner with a diamond pattern.', price: 110, tags: ['rug'] },
  { id: 'furn.rug_woven', name: 'Striped Rug', size: [3, 2], layer: 'floor', desc: 'A fringed rug in plum, gold, indigo and clay stripes.', price: 200, tags: ['rug'] },
  // plants & vases
  { id: 'furn.plant_fern', name: 'Potted Fern', desc: 'A fern in a terracotta pot.', price: 50, tags: ['plant'] },
  { id: 'furn.plant_bamboo', name: 'Potted Bamboo', desc: 'Three bamboo canes in a slate pot.', price: 90, tags: ['plant'] },
  { id: 'furn.plant_camellia', name: 'Camellia', desc: 'A glossy little shrub with red winter flowers.', price: 110, tags: ['plant'] },
  { id: 'furn.bonsai_pine', name: 'Bonsai Pine', desc: 'A windswept miniature pine in an indigo tray.', price: 300, tags: ['plant'] },
  { id: 'furn.bonsai_maple', name: 'Bonsai Maple', desc: 'A tiny maple forever in its autumn colour.', price: 300, tags: ['plant'] },
  { id: 'furn.vase_branches', name: 'Seasonal Branches', seasonal: true, desc: 'A slate vase of branches, changed with the season: blossom, leaf, maple and berry.', price: 120, tags: ['vase'] },
  { id: 'furn.vase_tall', name: 'Celadon Vase', desc: 'A tall vase in a soft green glaze.', price: 90, tags: ['vase'] },
  { id: 'furn.vase_round', name: 'Wave Vase', desc: 'A round white vase painted with a blue wave.', price: 90, tags: ['vase'] },
  // wall pieces
  { id: 'furn.scroll_mountain', name: 'Mountain Scroll', tags: ['wall', 'scroll'], desc: 'A hanging scroll of two misty peaks.', price: 140 },
  { id: 'furn.scroll_crane', name: 'Crane Scroll', tags: ['wall', 'scroll'], desc: 'A hanging scroll of a crane wading at dusk.', price: 140 },
  { id: 'furn.scroll_brush', name: 'Brushwork Scroll', tags: ['wall', 'scroll'], desc: 'Three bold brushstrokes and a red seal. Nobody agrees what it says.', price: 140 },
  { id: 'furn.scroll_lantern', name: 'Lantern Scroll', tags: ['wall', 'scroll'], desc: 'A scroll of a single red lantern.', price: 140 },
  { id: 'furn.wall_shelf', name: 'Wall Shelf', tags: ['wall'], desc: 'A small shelf with a jar and some books.', price: 60 },
  { id: 'furn.wall_shelf_long', name: 'Long Wall Shelf', size: [2, 1], tags: ['wall'], desc: 'A long shelf with a plate, a bowl and a tiny plant.', price: 110 },
  { id: 'furn.clock_wall', name: 'Wall Clock', tags: ['wall', 'clock'], desc: 'A pendulum clock in a wooden case. Tick, tock.', price: 180 },
  { id: 'furn.clock_tall', name: 'Tall Clock', tags: ['clock'], desc: 'A tall-case clock with a brass dial and a slow pendulum.', price: 420 },
  { id: 'furn.mirror_wall', name: 'Round Mirror', tags: ['wall'], desc: 'A round mirror in a wooden frame.', price: 120 },
  { id: 'furn.mirror_stand', name: 'Dressing Mirror', desc: 'An oval mirror on a small chest of drawers.', price: 200 },
];

export default HOME.map(furnObject) satisfies ObjectDef[];
