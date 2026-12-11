/**
 * Specs for the Kettlewick exteriors (and the other village-type buildings around the valley).
 * Pure data + small custom painters; imported by village.art.ts. Keep size/door in sync with
 * src/content/objects/build_village.ts (README catalogue lists both).
 */
import { Mask, box3q, hash3, shadeCylinder, stoneWall, type PixelCanvas } from '@/art/kit';
import {
  T, awning, barrel, bell, bench, counter, crates, crest, dryingRack, firewood, flowerBox, hangLantern, herbBundle, jar,
  lacquerPost, pottedPlant, railing, shrineRope, signBoard, steam, timberPost, windowAt,
  type BuildingSpec, type CompositeSpec, type DrawOpts, type Geo,
} from './kit';

// ------------------------------------------------------------------------------------------------- shared painters

/** Lumber stack (planks seen end-on and from the side). Baseline y. */
function lumber(c: PixelCanvas, x: number, y: number, w = 20, winter = false): void {
  for (let r = 0; r < 3; r++) box3q(c, x + r, y - 4 - r * 3, w - r * 2, 1, 2, { ramp: 'wood', steps: [5, 4, 3, 2, 1] });
  c.rect(x + w - 2, y - 10, 2, 9, (px, py) => ((py - y) % 3 === 0 ? 'wood.1' : 'wood.4'));
  if (winter) c.hline(x + 2, x + w - 3, y - 11, 'snow.3');
}

/** Wooden tub / water bucket. Baseline y. */
function tub(c: PixelCanvas, x: number, y: number): void {
  shadeCylinder(c, x, y - 5, 8, 5, { ramp: 'wood', from: 1, to: 4 });
  c.hline(x, x + 7, y - 6, 'wood.4'); c.hline(x + 1, x + 6, y - 6, 'water.2'); c.hline(x, x + 7, y - 3, 'iron.1');
}

// ------------------------------------------------------------------------------------------------- forge

function forgeBay(c: PixelCanvas, g: Geo, o: DrawOpts): void {
  const x0 = g.tx(0) + 3, x1 = g.tx(3.5), y0 = g.groundTop + 2, y1 = g.footTop - 1;
  // open bay: dark back wall of planks
  c.rect(x0, y0, x1 - x0, y1 - y0 + 1, (x, y) => (y < y0 + 4 ? 'ink.0' : x % 5 === 0 ? 'ink.0' : 'ink.1'));
  // earthen floor
  c.rect(x0, y1 - 2, x1 - x0, 3, (x) => (x % 3 ? 'earth.1' : 'earth.0'));
  // hearth: clay-brick box with a glowing mouth and a hood rising to the roof
  const hx = x0 + 3, hy = y1 - 13;
  box3q(c, hx, hy, 16, 2, 11, { ramp: 'clay', steps: [3, 3, 2, 1, 0] });
  for (let j = hy + 4; j < y1; j += 3) c.hline(hx, hx + 15, j, 'clay.0');
  c.rect(hx + 4, y0 + 1, 8, hy - y0 - 1, (x) => (x < hx + 6 ? 'stone.2' : x < hx + 10 ? 'stone.1' : 'stone.0'));
  c.hline(hx + 3, hx + 12, hy - 1, 'stone.3');
  // coals: embers glow even by day (emissive), brighter at night
  c.rect(hx + 4, hy + 4, 8, 4, (x, y) => (o.lit ? (y === hy + 4 ? 'ember.3' : (x + y) % 3 ? 'ember.2' : 'amber.4') : y === hy + 4 ? 'ember.1' : (x + y) % 3 ? 'ember.0' : 'ember.2'));
  c.hline(hx + 4, hx + 11, hy + 3, 'ink.0');
  g.lights.push({ x: hx + 8, y: hy + 5, color: [1, 0.45, 0.2], radius: 72 });
  // anvil on a stump
  const ax = x1 - 18, ay = y1 - 1;
  c.rect(ax + 3, ay - 5, 5, 5, (x) => (x < ax + 5 ? 'wood.3' : 'wood.1'));
  c.rect(ax, ay - 9, 11, 3, (x, y) => (y === ay - 9 ? 'iron.3' : x < ax + 6 ? 'iron.2' : 'iron.1'));
  c.rect(ax + 3, ay - 6, 5, 1, 'iron.0'); c.hline(ax - 2, ax, ay - 8, 'iron.2');
  // tools on the back wall
  for (const [tx, len] of [[x1 - 6, 8], [x1 - 3, 6]] as const) { c.vline(tx, y0 + 4, y0 + 4 + len, 'wood.2'); c.rect(tx - 1, y0 + 3, 3, 2, 'iron.2'); }
  // posts and lintel
  timberPost(c, x0 - 3, g.groundTop, y1); timberPost(c, x1, g.groundTop, y1);
  c.hline(x0, x1, g.groundTop + 1, 'wood.3'); c.hline(x0, x1, g.groundTop + 2, 'wood.1');
  // quench tub + bar stock outside
  tub(c, x1 + 4, g.base);
}

// ------------------------------------------------------------------------------------------------- teahouse

function teahouseFront(c: PixelCanvas, g: Geo, o: DrawOpts): void {
  // upper balcony with railing across the front
  railing(c, g.fx0 + 2, g.fx0 + g.fw - 3, g.groundTop - 9);
  // standing menu board by the door
  const sx = g.tx(1.1);
  c.line(sx, g.base, sx + 3, g.base - 12, 'wood.1'); c.line(sx + 9, g.base, sx + 6, g.base - 12, 'wood.1');
  signBoard(c, sx, g.base - 13, 10, 9, 'kettle', 'wood', 'paper.4');
  pottedPlant(c, g.tx(6.6), g.base, 'bamboo', o.winter);
  pottedPlant(c, g.tx(0.15), g.base, 'pine', o.winter);
}

// ------------------------------------------------------------------------------------------------- shrine hall

function shrineFront(c: PixelCanvas, g: Geo, o: DrawOpts): void {
  for (const t of [0, 1.5, 5.5, 7]) lacquerPost(c, g.tx(t) - (t === 7 ? 3 : 0), g.wallTop, g.footTop - 2);
  shrineRope(c, g.tx(2) - 2, g.tx(5) + 2, g.wallTop + 4, 4);
  bell(c, g.tx(3.5), g.wallTop + 3);
  // offering box at the steps
  box3q(c, g.tx(3.5) - 7, g.base - 8, 14, 2, 6, { ramp: 'wood', steps: [4, 3, 2, 1, 0] });
  for (let i = 0; i < 12; i += 2) c.set(g.tx(3.5) - 6 + i, g.base - 6, 'ink.0');
  // chess board on the porch (cast notes)
  c.rect(g.tx(6.2), g.base - 6, 7, 3, (x, y) => ((x + y) % 2 ? 'paper.4' : 'wood.1'));
  void o;
}

// ------------------------------------------------------------------------------------------------- archive

function archiveFront(c: PixelCanvas, g: Geo, o: DrawOpts): void {
  // stone buttress-pilasters with carved spiral caps
  for (const t of [0, 2.5, 4.5, 7]) {
    const x = g.tx(t) - (t === 7 ? 6 : 0);
    const m = Mask.rect(c.w, c.h, x, g.wallTop + 2, 6, g.footTop - g.wallTop - 2);
    stoneWall(c, { mask: m, size: 5, aspect: 0.8, gap: 1, seed: x, steps: [2, 3, 3, 4, 4], wrap: false });
    c.vline(x + 5, g.wallTop + 2, g.footTop - 1, 'stone.1');
    c.hline(x, x + 5, g.wallTop + 2, 'stone.5');
  }
  crest(c, g.tx(3.5) - 2, g.wallTop + 5, 'spiral', 'stone.1');
  crates(c, g.tx(5.5), g.base, 3);
  void o;
}

// ------------------------------------------------------------------------------------------------- simple fronts

const SPECS: BuildingSpec[] = [
  // Quince Pantry — general store
  {
    id: 'build.pantry', size: [6, 4], wall: 'plaster', roof: { style: 'hip', mat: 'slate' },
    door: { tile: 2, kind: 'curtain', cloth: 'indigo', crest: 'quince' },
    windows: [{ x: 1, kind: 'lattice', box: true }, { x: 4.6, kind: 'lattice', w: 17 }],
    lanterns: [{ x: 1.75 }, { x: 3.25 }],
    sign: { kind: 'board', x: 2.5, symbol: 'quince', ink: 'straw.3', w: 30 },
    chimneys: [{ x: 5 }],
    front: (c, g, o) => { jar(c, g.tx(3.6), g.base, 'clay'); jar(c, g.tx(4.1), g.base, 'clay', 6, 6); crates(c, g.tx(5.1), g.base, 2); pottedPlant(c, g.tx(0.2), g.base, 'flower', o.winter); },
    seed: 3,
  },
  // Kettle & Crane — the grandest: two storeys, crane crest, veranda, balcony, round window
  {
    id: 'build.teahouse', size: [8, 5], storeys: 2, wall: 'plaster', upper: 'plaster',
    roof: { style: 'hip', mat: 'slate', ornament: 'crane' }, headroom: 2,
    door: { tile: 3, kind: 'curtain', cloth: 'plum', crest: 'crane', w: 18 },
    windows: [{ x: 1.2, kind: 'lattice', w: 17 }, { x: 6, kind: 'lattice', w: 17 }, { x: 4, storey: 1, kind: 'round', w: 15, h: 15, y: undefined }, { x: 1.5, storey: 1, kind: 'lattice' }, { x: 6.5, storey: 1, kind: 'lattice' }],
    veranda: [0, 7],
    lanterns: [{ x: 2.4 }, { x: 4.6 }, { x: 0.5, storey: 1 }, { x: 7.5, storey: 1 }],
    sign: { kind: 'board', x: 3.5, symbol: 'crane', ink: 'straw.3', w: 38, board: 'wood' },
    chimneys: [{ x: 6.8 }],
    front: teahouseFront, seed: 9, moss: 0.15,
  },
  // Hask Forge — open-sided smithy
  {
    id: 'build.forge', size: [6, 4], wall: 'stone', roof: { style: 'gable', mat: 'slate' },
    windows: [{ x: 4.8, kind: 'barred' }],
    lanterns: [{ x: 4 }],
    sign: { kind: 'hang', x: 5.6, symbol: 'hammer', dir: 1 },
    chimneys: [{ x: 1.4, h: 15 }],
    facade: forgeBay, seed: 5, moss: 0.35, meta: { door: [2, 3] },
  },
  // Brandt Carpentry
  {
    id: 'build.carpentry', size: [6, 4], wall: 'plank', roof: { style: 'gable', mat: 'shingle' },
    door: { tile: 1, kind: 'double' },
    windows: [{ x: 4.3, kind: 'shutter' }],
    lanterns: [{ x: 3 }],
    sign: { kind: 'hang', x: 5.4, symbol: 'saw' },
    front: (c, g, o) => { lumber(c, g.tx(3.4), g.base, 22, o.winter); c.vline(g.tx(5.5), g.base - 10, g.base, 'wood.2'); c.rect(g.tx(5.5) - 3, g.base - 3, 7, 3, 'wood.3'); },
    seed: 13, moss: 0.4,
  },
  // Vey Apothecary
  {
    id: 'build.apothecary', size: [5, 4], wall: 'plaster', roof: { style: 'gablefront', mat: 'slate' },
    door: { tile: 2, kind: 'curtain', cloth: 'cloth', crest: 'herb' },
    windows: [{ x: 0.9, kind: 'lattice', box: true }, { x: 4.1, kind: 'lattice', box: true }],
    lanterns: [{ x: 1.6, color: 'green' }],
    sign: { kind: 'hang', x: 4.7, symbol: 'herb', board: 'wood', ink: 'moss.4' },
    facade: (c, g) => { for (const t of [3.2, 3.6, 4.0]) herbBundle(c, g.tx(t), g.wallTop + 2, t === 3.6 ? 'pepper' : 'herb'); },
    front: (c, g, o) => { jar(c, g.tx(0.15), g.base, 'stone', 6, 7); dryingRack(c, g.tx(3.3), g.base, 16, 'herb', o.winter); },
    seed: 17,
  },
  // The Archive — old stone-and-timber hall (a former granary)
  {
    id: 'build.archive', size: [7, 5], storeys: 2, wall: 'stone', upper: 'plank', pent: false,
    roof: { style: 'hip', mat: 'slate', ornament: 'nine' },
    door: { tile: 3, kind: 'double', h: 26 },
    windows: [{ x: 1.3, kind: 'slit', h: 14 }, { x: 5.7, kind: 'slit', h: 14 }, { x: 1.5, storey: 1, kind: 'barred' }, { x: 3.5, storey: 1, kind: 'barred' }, { x: 5.5, storey: 1, kind: 'barred' }],
    lanterns: [{ x: 2.6 }],
    sign: { kind: 'hang', x: 0.6, symbol: 'book', dir: -1 },
    facade: archiveFront, seed: 19, moss: 0.5,
  },
  // Kettlewick school (telescope bell-cote on the ridge)
  {
    id: 'build.school', size: [6, 4], wall: 'plaster', roof: { style: 'gable', mat: 'shingle', ornament: 'bell' },
    door: { tile: 3, kind: 'screen' },
    windows: [{ x: 1, kind: 'lattice' }, { x: 2.1, kind: 'lattice' }, { x: 5, kind: 'lattice' }],
    lanterns: [{ x: 4 }],
    sign: { kind: 'hang', x: 0.4, symbol: 'star', dir: -1 },
    front: (c, g) => { bench(c, g.tx(4.4), g.base, 18); c.rect(g.tx(0.3), g.base - 14, 12, 9, (x, y) => (y === g.base - 14 ? 'wood.3' : x === g.tx(0.3) || x === g.tx(0.3) + 11 ? 'wood.1' : 'moss.1')); c.vline(g.tx(0.3) + 2, g.base - 5, g.base, 'wood.1'); c.vline(g.tx(0.3) + 9, g.base - 5, g.base, 'wood.1'); c.set(g.tx(0.3) + 4, g.base - 11, 'paper.4'); c.set(g.tx(0.3) + 5, g.base - 11, 'paper.4'); c.set(g.tx(0.3) + 7, g.base - 9, 'paper.4'); },
    seed: 23,
  },
  // Orlo's Catch — fishmonger with an awning counter
  {
    id: 'build.fishmonger', size: [5, 4], wall: 'plank', roof: { style: 'gable', mat: 'slate' },
    door: { tile: 4, kind: 'plank', w: 13 },
    lanterns: [{ x: 3.6, color: 'blue' }],
    sign: { kind: 'board', x: 2, symbol: 'fish', w: 30, ink: 'water.4' },
    facade: (c, g, o) => {
      const x0 = g.tx(0) + 4, x1 = g.tx(3.4);
      c.rect(x0, g.groundTop + 10, x1 - x0, g.footTop - g.groundTop - 10, (x, y) => (y < g.groundTop + 13 ? 'ink.0' : 'ink.1'));
      counter(c, x0 - 1, g.footTop, x1 - x0 + 2, 'fish');
      awning(c, x0 - 3, x1 + 2, g.groundTop + 6, 'water', 'paper', 6);
      void o;
    },
    front: (c, g, o) => { barrel(c, g.tx(4.4), g.base); dryingRack(c, g.tx(0) - 2, g.base, 12, 'fish', o.winter); },
    seed: 29, moss: 0.3,
  },
  // Elder Hall — long meeting hall with a noon gong
  {
    id: 'build.elder_hall', size: [8, 5], wall: 'plaster', roof: { style: 'hip', mat: 'slate', ornament: 'nine' },
    door: { tile: 3, kind: 'screen', w: 24, offset: 8 },
    windows: [{ x: 1, kind: 'lattice' }, { x: 2.2, kind: 'lattice' }, { x: 5.8, kind: 'lattice' }, { x: 7, kind: 'lattice' }],
    veranda: [0, 7],
    lanterns: [{ x: 3.3 }, { x: 4.7 }],
    sign: { kind: 'board', x: 4, symbol: 'nine', w: 34 },
    front: (c, g) => {
      // gong on a frame
      const x = g.tx(7.3);
      c.vline(x - 6, g.base - 22, g.base, 'wood.2'); c.vline(x + 6, g.base - 22, g.base, 'wood.1'); c.hline(x - 7, x + 7, g.base - 22, 'wood.3');
      c.ellipse(x + 0.5, g.base - 13, 5, 5, (px, py) => (px + py < x + g.base - 15 ? 'straw.3' : 'straw.1'));
      c.ellipse(x + 0.5, g.base - 13, 2, 2, 'straw.2'); c.vline(x, g.base - 21, g.base - 18, 'ink.1');
    },
    seed: 31,
  },
  // Lantern Shrine hall — vermilion lacquer, rope and bells
  {
    id: 'build.shrine_hall', size: [7, 5], wall: 'plaster', roof: { style: 'hip', mat: 'slate', ornament: 'flame' },
    door: { tile: 3, kind: 'screen', w: 22 },
    windows: [{ x: 1, kind: 'barred' }, { x: 6, kind: 'barred' }],
    veranda: [0, 6], posts: [1.5, 5.5],
    lanterns: [{ x: 1.3, color: 'red' }, { x: 5.7, color: 'red' }],
    facade: shrineFront, seed: 37, moss: 0.3,
  },
  // Delvers' Lodge at the mine mouth
  {
    id: 'build.lodge', size: [6, 4], wall: 'stone', roof: { style: 'gable', mat: 'bark' },
    door: { tile: 2, kind: 'plank' },
    windows: [{ x: 0.9, kind: 'shutter' }, { x: 4.4, kind: 'lattice', w: 17 }],
    lanterns: [{ x: 1.7 }],
    sign: { kind: 'hang', x: 3.3, symbol: 'pick', dir: 1 },
    chimneys: [{ x: 5, h: 13 }],
    facade: (c, g) => { // crossed picks above the door
      const x = g.tx(2.5), y = g.groundTop + 4;
      c.line(x - 6, y, x + 4, y + 7, 'wood.3'); c.line(x + 6, y, x - 4, y + 7, 'wood.2');
      c.hline(x - 8, x - 4, y, 'iron.3'); c.hline(x + 4, x + 8, y, 'iron.2');
    },
    front: (c, g, o) => { firewood(c, g.tx(4.2), g.base, 20, 3, o.winter); barrel(c, g.tx(5.5), g.base); },
    seed: 41, moss: 0.6,
  },
  // Ranger's cabin in Cedarhush
  {
    id: 'build.ranger_cabin', size: [5, 4], wall: 'log', roof: { style: 'gablefront', mat: 'shingle' },
    door: { tile: 2, kind: 'plank' },
    windows: [{ x: 0.9, kind: 'shutter' }, { x: 4.1, kind: 'lattice' }],
    lanterns: [{ x: 1.6 }],
    chimneys: [{ x: 4.2 }],
    front: (c, g, o) => {
      // owlet hutch on a post
      const x = g.tx(4.5);
      c.vline(x, g.base - 16, g.base, 'wood.2'); c.vline(x + 1, g.base - 16, g.base, 'wood.1');
      box3q(c, x - 4, g.base - 26, 10, 2, 9, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
      c.ellipse(x + 1, g.base - 20, 2, 2, 'ink.0'); c.set(x, g.base - 21, 'straw.3'); c.set(x + 2, g.base - 21, 'straw.3');
      c.hline(x - 5, x + 6, g.base - 27, 'wood.1');
      dryingRack(c, g.tx(0) - 2, g.base, 14, 'herb', o.winter);
      firewood(c, g.tx(3.2), g.base, 8, 2, o.winter);
    },
    seed: 43, moss: 0.7,
  },
  // Kesh's ferry hut at Mirror Tarn (floats hang like wind chimes)
  {
    id: 'build.ferry_hut', size: [4, 3], wall: 'plank', roof: { style: 'shed', mat: 'bark' }, groundH: 30,
    door: { tile: 1, kind: 'plank' },
    windows: [{ x: 3, kind: 'barred', w: 9 }],
    lanterns: [{ x: 2.2, color: 'blue' }],
    facade: (c, g) => { for (let i = 0; i < 5; i++) { const x = g.tx(2.6) + i * 3, l = 3 + (i % 3) * 2; c.vline(x, g.wallTop + 2, g.wallTop + 2 + l, 'paper.1'); c.set(x, g.wallTop + 3 + l, i % 2 ? 'vermilion.2' : 'paper.4'); c.set(x, g.wallTop + 4 + l, 'vermilion.1'); } },
    front: (c, g) => { // rope coil + oar
      c.ellipse(g.tx(0.2) + 4, g.base - 2, 4, 2, (x, y) => ((x + y) % 2 ? 'straw.2' : 'straw.1')); c.set(g.tx(0.2) + 4, g.base - 2, 'straw.0');
      c.line(g.tx(3.6), g.base, g.tx(3.9), g.base - 20, 'wood.3'); c.rect(g.tx(3.9) - 1, g.base - 24, 3, 5, 'wood.2');
    },
    seed: 47, moss: 0.5,
  },
  // Bram's pasture hut (there is always a goat on the roof)
  {
    id: 'build.pasture_hut', size: [4, 3], wall: 'stone', roof: { style: 'gablefront', mat: 'thatch' }, groundH: 28,
    door: { tile: 1, kind: 'plank', w: 14 },
    windows: [{ x: 3, kind: 'barred', w: 9 }],
    lanterns: [{ x: 2.2 }],
    front: (c, g, o) => {
      // goat on the roof slope
      const x = g.tx(2.6), y = g.eave - 12;
      c.rect(x, y, 9, 5, (px, py) => (py === y ? 'paper.4' : px < x + 4 ? 'paper.3' : 'paper.2'));
      c.rect(x + 8, y - 3, 4, 4, (px) => (px < x + 10 ? 'paper.4' : 'paper.3')); c.set(x + 11, y - 1, 'ink.1');
      c.set(x + 8, y - 4, 'stone.2'); c.set(x + 9, y - 5, 'stone.2'); c.set(x + 11, y - 2, 'ink.1');
      for (const lx of [x + 1, x + 3, x + 6, x + 8]) c.vline(lx, y + 5, y + 7, 'stone.1');
      c.set(x - 1, y + 1, 'paper.3');
      bell(c, x + 10, y + 1);
      tub(c, g.tx(0.1), g.base);
      void o;
    },
    seed: 53, moss: 0.4,
  },
  // ---------------------------------------------------------------- family homes (each distinct)
  // a: Hask house (smith family) — whitewashed stone + timber upper, front gable
  {
    id: 'build.house_a', size: [5, 4], wall: 'whitestone', upper: 'plaster', storeys: 2, roof: { style: 'gablefront', mat: 'slate' },
    door: { tile: 2, kind: 'screen' },
    windows: [{ x: 0.9 }, { x: 4.1 }, { x: 1.3, storey: 1 }, { x: 3.7, storey: 1 }],
    lanterns: [{ x: 1.55 }],
    chimneys: [{ x: 4 }],
    front: (c, g, o) => { c.rect(g.tx(4.3), g.base - 6, 8, 6, (x) => (x < g.tx(4.3) + 3 ? 'iron.2' : 'iron.1')); c.hline(g.tx(4.3) - 1, g.tx(4.3) + 8, g.base - 7, 'iron.3'); firewood(c, g.tx(0.1), g.base, 12, 2, o.winter); },
    seed: 7,
  },
  // b: Quince house — orchard family, flower boxes, wide hip
  {
    id: 'build.house_b', size: [6, 4], storeys: 2, wall: 'plaster', roof: { style: 'hip', mat: 'slate' },
    door: { tile: 2, kind: 'screen' },
    windows: [{ x: 1, box: true }, { x: 4.5, box: true, w: 17 }, { x: 1.2, storey: 1 }, { x: 3, storey: 1 }, { x: 4.8, storey: 1 }],
    lanterns: [{ x: 3.2 }],
    chimneys: [{ x: 1.2 }],
    front: (c, g, o) => { pottedPlant(c, g.tx(0.2), g.base, 'flower', o.winter); pottedPlant(c, g.tx(5.4), g.base, 'shrub', o.winter); jar(c, g.tx(3.4), g.base, 'clay', 6, 7); },
    seed: 59,
  },
  // c: Brandt house — masons: all stone, spiral mark, sturdy gable
  {
    id: 'build.house_c', size: [5, 4], wall: 'stone', roof: { style: 'gable', mat: 'slate' },
    door: { tile: 1, kind: 'plank' },
    windows: [{ x: 3, kind: 'shutter' }],
    lanterns: [{ x: 0.6 }],
    chimneys: [{ x: 4.3, h: 13 }],
    facade: (c, g) => crest(c, g.tx(4.3) - 2, g.groundTop + 9, 'spiral', 'stone.5'),
    front: (c, g, o) => { firewood(c, g.tx(3.8), g.base, 16, 3, o.winter); },
    seed: 61, moss: 0.6,
  },
  // d: Thane house — the reeve's: formal, veranda, paired lanterns
  {
    id: 'build.house_d', size: [6, 4], storeys: 2, wall: 'whitestone', upper: 'plaster', roof: { style: 'hip', mat: 'slate', ornament: 'curl' },
    door: { tile: 2, kind: 'screen', w: 18, offset: 8 },
    windows: [{ x: 1 }, { x: 5 }, { x: 1.5, storey: 1, kind: 'tall', h: 13 }, { x: 4.5, storey: 1, kind: 'tall', h: 13 }],
    veranda: [1, 4],
    lanterns: [{ x: 2.1 }, { x: 3.9 }],
    front: (c, g, o) => { pottedPlant(c, g.tx(0.3), g.base, 'pine', o.winter); pottedPlant(c, g.tx(5.3), g.base, 'pine', o.winter); },
    seed: 67,
  },
  // e: Wick cottage — Posy's crooked thatched cottage on the Switchback
  {
    id: 'build.house_e', size: [4, 3], wall: 'whitestone', roof: { style: 'hip', mat: 'thatch', height: 34 }, groundH: 30,
    door: { tile: 1, kind: 'plank', w: 14 },
    windows: [{ x: 3, kind: 'lattice', w: 11, box: true }],
    lanterns: [{ x: 2.1 }],
    chimneys: [{ x: 0.8, mat: 'clay' }],
    front: (c, g, o) => { dryingRack(c, g.tx(2.6), g.base, 14, 'tea', o.winter); pottedPlant(c, g.tx(0) - 1, g.base, 'flower', o.winter); },
    seed: 71, moss: 0.5,
  },
  // f: Lamp loft — Tarrow lamplighters: tall, narrow, lanterns of every colour
  {
    id: 'build.house_f', size: [4, 4], storeys: 2, wall: 'plank', upper: 'plaster', roof: { style: 'gablefront', mat: 'shingle' },
    door: { tile: 1, kind: 'screen', w: 14 },
    windows: [{ x: 3 }, { x: 2, storey: 1, kind: 'round', w: 13, h: 13 }],
    lanterns: [{ x: 0.4, color: 'red' }, { x: 2.2 }, { x: 3.6, color: 'blue', storey: 1 }, { x: 0.4, color: 'green', storey: 1 }],
    front: (c, g) => { // ladder + lantern frames
      c.vline(g.tx(3.5), g.base - 28, g.base, 'wood.3'); c.vline(g.tx(3.5) + 5, g.base - 28, g.base, 'wood.1');
      for (let y = g.base - 26; y < g.base; y += 4) c.hline(g.tx(3.5), g.tx(3.5) + 5, y, 'wood.2');
      for (const [x, col] of [[g.tx(0.1), 'paper.3'], [g.tx(0.6), 'vermilion.2']] as const) { c.rect(x, g.base - 7, 5, 6, col); c.strokeRect(x, g.base - 7, 5, 6, 'bamboo.1'); }
    },
    seed: 73,
  },
  // g: Maren's house — healer: shutters, herbs, a bench
  {
    id: 'build.house_g', size: [5, 4], wall: 'plaster', roof: { style: 'gable', mat: 'slate' },
    door: { tile: 3, kind: 'screen' },
    windows: [{ x: 1, kind: 'shutter' }, { x: 2.1, kind: 'shutter', w: 9 }],
    lanterns: [{ x: 4.2 }],
    chimneys: [{ x: 0.8 }],
    facade: (c, g) => { herbBundle(c, g.tx(4.4), g.wallTop + 2); herbBundle(c, g.tx(4.75), g.wallTop + 2, 'onion'); },
    front: (c, g) => bench(c, g.tx(0.3), g.base, 20),
    seed: 79,
  },
  // h: Reed farmstead — low thatch, plank walls, wide and rustic
  {
    id: 'build.house_h', size: [6, 4], wall: 'plank', roof: { style: 'gablefront', mat: 'thatch' },
    door: { tile: 3, kind: 'plank' },
    windows: [{ x: 1.2, kind: 'barred' }, { x: 5, kind: 'lattice' }],
    lanterns: [{ x: 2.4 }],
    front: (c, g, o) => { // ducks' water trough + rice sacks
      tub(c, g.tx(0.1), g.base); tub(c, g.tx(0.7), g.base);
      for (const x of [g.tx(4.2), g.tx(4.8)]) { c.ellipse(x + 3, g.base - 4, 3.5, 4, (px, py) => (px < x + 3 ? 'paper.3' : 'paper.2')); c.hline(x + 1, x + 5, g.base - 8, 'straw.1'); }
      void o;
    },
    seed: 83, moss: 0.4,
  },
];

// ------------------------------------------------------------------------------------------------- steamrest inn

const INN: CompositeSpec = {
  id: 'build.inn', size: [10, 5],
  parts: [
    {
      at: 0,
      spec: {
        size: [6, 5], storeys: 2, wall: 'whitestone', upper: 'plank', roof: { style: 'hip', mat: 'slate', ornament: 'finial' },
        door: { tile: 2, kind: 'curtain', cloth: 'vermilion', crest: 'steam', w: 18 },
        windows: [{ x: 0.9, kind: 'lattice' }, { x: 4.4, kind: 'lattice', w: 17 }, { x: 3, storey: 1, kind: 'round', w: 17, h: 17 }, { x: 0.9, storey: 1 }, { x: 5.1, storey: 1 }],
        lanterns: [{ x: 1.75 }, { x: 3.4 }, { x: 5.6, storey: 1 }],
        sign: { kind: 'hang', x: 0.3, symbol: 'steam', dir: -1 },
        chimneys: [{ x: 1 }],
        seed: 89,
      },
    },
    {
      at: 6,
      spec: {
        size: [4, 4], wall: 'bamboo', roof: { style: 'gable', mat: 'shingle' }, groundH: 28, headroom: 0,
        door: { tile: 1, kind: 'boarded', w: 14 },
        windows: [{ x: 3, kind: 'barred', w: 11 }],
        lanterns: [{ x: 2.3, color: 'red' }],
        seed: 97, moss: 0.5,
      },
    },
  ],
  front: (c, g, o) => {
    // steam drifting off the bathhouse wing roof (always — the springs; meta.steam for fx)
    for (const [dx, ph] of [[6.9, 0.1], [8.6, 0.55]] as const) steam(c, g.fx0 + Math.round(dx * T), g.base - 70, 14, ph);
    bench(c, g.fx0 + 4, g.base, 16);
    void o;
  },
  meta: { steam: [[24, -58], [50, -58]] },
};

export const VILLAGE: BuildingSpec[] = SPECS;
export const VILLAGE_COMPOSITE: CompositeSpec[] = [INN];
export { hangLantern, windowAt, flowerBox, hash3 };
