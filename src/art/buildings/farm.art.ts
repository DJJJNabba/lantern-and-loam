/**
 * Farm building exteriors for every BuildingDef in src/content/buildings/farm.ts (`build.<buildingId>`), plus
 * `build.glasshouse_ruined`. Frames: 0 = day, 1 = lit night; each has an `@winter` variant.
 * Footprints come from the BuildingDefs: keep in sync (README catalogue).
 */
import { Mask, box3q, hash3, shadeCylinder, stoneWall, type PixelCanvas } from '@/art/kit';
import {
  T, barrel, bench, building, compositeBuilding, crates, dryingRack, firewood, hangLantern, jar, pottedPlant, structure,
  timberPost, type BuildingSpec, type CompositeSpec, type Geo, type DrawOpts,
} from './kit';

// ------------------------------------------------------------------------------------------------- farmhouse tiers

/** Ottilie's stone toad by the door (the tea-chest key hides inside). Baseline y. */
function stoneToad(c: PixelCanvas, x: number, y: number): void {
  c.ellipse(x + 4, y - 3, 4.5, 3.2, (px, py) => (py < y - 4 ? (px < x + 4 ? 'stone.4' : 'stone.3') : px < x + 5 ? 'stone.3' : 'stone.2'));
  c.set(x + 1, y - 6, 'stone.4'); c.set(x + 6, y - 6, 'stone.3'); c.set(x + 1, y - 5, 'ink.1'); c.set(x + 6, y - 5, 'ink.1');
  c.hline(x + 2, x + 5, y - 3, 'stone.1'); c.set(x + 3, y - 6, 'moss.3'); c.set(x + 4, y - 6, 'moss.4');
}

function porchLife(c: PixelCanvas, g: Geo, o: DrawOpts, doorTile: number): void {
  bench(c, g.tx(doorTile + 1.15), g.base - 1, 18);
  stoneToad(c, g.tx(doorTile) - 9, g.base);
  pottedPlant(c, g.tx(0.15), g.base, 'shrub', o.winter);
  firewood(c, g.fx0 + g.fw - 16, g.base, 14, 3, o.winter);
}

const FH_MAIN: Omit<BuildingSpec, 'id'> = {
  size: [7, 5], wall: 'plaster', roof: { style: 'hip', mat: 'slate' },
  door: { tile: 3, kind: 'screen' }, veranda: [1, 5],
  windows: [{ x: 1.1 }, { x: 5.6, w: 17 }],
  lanterns: [{ x: 2.6 }], chimneys: [{ x: 1.6 }], seed: 101, moss: 0.7,
  front: (c, g, o) => porchLife(c, g, o, 3),
};

const FARMHOUSE: BuildingSpec = { id: 'build.farmhouse', ...FH_MAIN };

const kitchenWing = (seed: number, at: number, h = 5): { spec: Omit<BuildingSpec, 'id'>; at: number } => ({
  at, spec: {
    size: [2, h], wall: 'plank', roof: { style: 'gable', mat: 'shingle', overhang: 4, height: 24 }, groundH: 28,
    windows: [{ x: 1, kind: 'lattice', w: 11, box: true }], chimneys: [{ x: 1, mat: 'clay', h: 13 }], seed, moss: 0.3,
    lanterns: [], posts: [],
  },
});

const FARMHOUSE_KITCHEN: CompositeSpec = {
  id: 'build.farmhouse_kitchen', size: [7, 5],
  parts: [
    { at: 0, spec: { ...FH_MAIN, size: [5, 5], door: { tile: 2, kind: 'screen' }, veranda: [1, 3], windows: [{ x: 0.9 }, { x: 4 }], moss: 0.45, front: (c, g, o) => { bench(c, g.tx(3.1), g.base - 1, 14); stoneToad(c, g.tx(2) - 9, g.base); pottedPlant(c, g.tx(0.15), g.base, 'shrub', o.winter); } } },
    kitchenWing(103, 5),
  ],
  front: (c, g, o) => { firewood(c, g.fx0 + 5 * T + 6, g.base, 14, 2, o.winter); },
};

/** Slanted cellar hatch (two plank leaves in a stone frame). Baseline y. */
function cellarHatch(c: PixelCanvas, x: number, y: number, w = 20): void {
  const m = Mask.rect(c.w, c.h, x - 2, y - 9, w + 4, 9);
  stoneWall(c, { mask: m, size: 4, aspect: 0.8, gap: 1, seed: x, steps: [2, 3, 3, 4, 4], wrap: false });
  for (let j = 0; j < 7; j++) for (let i = 0; i < w; i++) c.set(x + i, y - 8 + j, i === Math.floor(w / 2) ? 'wood.0' : i % 4 === 3 ? 'wood.1' : j < 2 ? 'wood.4' : 'wood.3');
  c.hline(x, x + w - 1, y - 5, 'iron.1'); c.set(x + w / 2 - 2, y - 3, 'iron.3'); c.set(x + w / 2 + 1, y - 3, 'iron.3');
}

const FARMHOUSE_CELLAR: CompositeSpec = {
  id: 'build.farmhouse_cellar', size: [7, 5],
  parts: [
    { at: 0, spec: { ...FH_MAIN, size: [5, 5], wall: 'whitestone', footH: 7, door: { tile: 2, kind: 'screen' }, veranda: [1, 3], windows: [{ x: 0.9, box: true }, { x: 4, box: true }], moss: 0.3, front: (c, g, o) => { bench(c, g.tx(3.1), g.base - 1, 14); stoneToad(c, g.tx(2) - 9, g.base); pottedPlant(c, g.tx(0.15), g.base, 'flower', o.winter); } } },
    kitchenWing(105, 5),
  ],
  front: (c, g) => { cellarHatch(c, g.fx0 + 5 * T + 6, g.base); },
};

const FARMHOUSE_LOFT: CompositeSpec = {
  id: 'build.farmhouse_loft', size: [8, 5],
  parts: [
    {
      at: 0, spec: {
        ...FH_MAIN, size: [6, 5], storeys: 2, wall: 'whitestone', upper: 'plaster', footH: 7,
        roof: { style: 'hip', mat: 'slate', ornament: 'finial' },
        door: { tile: 2, kind: 'screen' }, veranda: [1, 4],
        windows: [{ x: 0.9, box: true }, { x: 4.6, box: true }, { x: 1.4, storey: 1 }, { x: 3, storey: 1, kind: 'round' }, { x: 4.6, storey: 1 }],
        lanterns: [{ x: 1.6 }, { x: 3.9, storey: 1 }], moss: 0.2,
        front: (c, g, o) => { bench(c, g.tx(3.1), g.base - 1, 16); stoneToad(c, g.tx(2) - 9, g.base); pottedPlant(c, g.tx(0.15), g.base, 'flower', o.winter); pottedPlant(c, g.tx(4.4), g.base, 'pine', o.winter); },
      },
    },
    kitchenWing(107, 6),
  ],
  front: (c, g) => { cellarHatch(c, g.fx0 + 6 * T + 6, g.base); },
};

// ------------------------------------------------------------------------------------------------- animal & work buildings

/** Hen ramp to a little round door. */
function coopRamp(c: PixelCanvas, g: Geo, tile: number): void {
  const x = g.tx(tile) + 2, y0 = g.footTop - 10;
  for (let i = 0; i < 12; i++) { const y = y0 + Math.round(i * 0.9); c.set(x - 10 + i, y, 'wood.3'); c.set(x - 10 + i, y + 1, 'wood.1'); if (i % 3 === 0) c.set(x - 10 + i, y - 1, 'wood.4'); }
}

const FARM_SPECS: BuildingSpec[] = [
  FARMHOUSE,
  {
    id: 'build.coop', size: [6, 3], wall: 'plank', roof: { style: 'gable', mat: 'shingle' }, groundH: 28, footH: 6,
    door: { tile: 4, kind: 'plank', w: 14 },
    windows: [{ x: 1.2, kind: 'barred', w: 11 }, { x: 2.8, kind: 'round', w: 9, h: 9 }],
    lanterns: [{ x: 3.4 }],
    facade: (c, g) => { // little round hen door + ramp
      c.ellipse(g.tx(2) + 0.5, g.footTop - 6, 3.5, 4.5, 'ink.1'); c.hline(g.tx(2) - 3, g.tx(2) + 3, g.footTop - 2, 'wood.1');
      coopRamp(c, g, 2);
    },
    front: (c, g) => { c.rect(g.tx(0.2), g.base - 3, 10, 3, (x, y) => (y === g.base - 3 ? 'wood.4' : 'wood.2')); for (let i = 1; i < 9; i += 2) c.set(g.tx(0.2) + i, g.base - 4, 'straw.3'); },
    seed: 111, moss: 0.4,
  },
  {
    id: 'build.coop_large', size: [6, 3], storeys: 2, wall: 'plank', upper: 'plank', roof: { style: 'gable', mat: 'shingle' }, groundH: 28, upperH: 18, footH: 6,
    door: { tile: 4, kind: 'plank', w: 14 },
    windows: [{ x: 1.2, kind: 'barred', w: 11 }, { x: 2.8, kind: 'round', w: 9, h: 9 }, { x: 1.5, storey: 1, kind: 'lattice', w: 11, h: 8 }, { x: 4.5, storey: 1, kind: 'lattice', w: 11, h: 8 }],
    lanterns: [{ x: 3.4 }],
    facade: (c, g) => { c.ellipse(g.tx(2) + 0.5, g.footTop - 6, 3.5, 4.5, 'ink.1'); coopRamp(c, g, 2); },
    front: (c, g) => { c.rect(g.tx(0.2), g.base - 3, 10, 3, (x, y) => (y === g.base - 3 ? 'wood.4' : 'wood.2')); },
    seed: 113, moss: 0.3,
  },
  {
    id: 'build.barn', size: [7, 4], wall: 'plank', roof: { style: 'gablefront', mat: 'shingle' }, groundH: 34,
    door: { tile: 3, kind: 'barn', w: 30 },
    windows: [{ x: 0.9, kind: 'barred' }, { x: 6.1, kind: 'barred' }],
    lanterns: [{ x: 1.9 }],
    front: (c, g) => { // hay door high in the gable
      const x = g.tx(3.5) - 6, y = g.wallTop - 13;
      c.rect(g.tx(5.6), g.base - 6, 12, 6, (px, py) => (py === g.base - 6 ? 'straw.3' : (px + py) % 3 ? 'straw.2' : 'straw.1')); barrel(c, g.tx(0.1), g.base);
      c.rect(x, y, 12, 9, (px) => (px % 4 === 3 ? 'wood.0' : 'wood.2')); c.strokeRect(x - 1, y - 1, 14, 11, 'wood.1');
      for (let i = 0; i < 12; i += 2) c.set(x + i, y + 8, 'straw.3');
    },
    seed: 121, moss: 0.8,
  },
  {
    id: 'build.silkhouse', size: [5, 3], wall: 'screen', roof: { style: 'hip', mat: 'thatch', overhang: 8 }, groundH: 28,
    door: { tile: 2, kind: 'screen', w: 14 },
    windows: [],
    lanterns: [{ x: 1 }, { x: 4 }],
    front: (c, g, o) => { // mulberry leaf baskets
      for (const x of [g.tx(0.2), g.tx(3.7)]) { c.ellipse(x + 4, g.base - 3, 4, 3, (px, py) => (py < g.base - 4 ? 'leaf.3' : px < x + 4 ? 'bamboo.3' : 'bamboo.2')); }
      void o;
    },
    seed: 131, moss: 0.3,
  },
  {
    id: 'build.tea_shed', size: [6, 4], wall: 'slat', roof: { style: 'gable', mat: 'shingle' },
    door: { tile: 2, kind: 'double' },
    windows: [],
    lanterns: [{ x: 4.5 }],
    facade: (c, g) => { // drying shelves seen through the slats
      for (let y = g.groundTop + 8; y < g.footTop - 3; y += 6) for (let x = g.tx(4) + 2; x < g.tx(6) - 3; x++) { c.set(x, y, 'bamboo.3'); if (hash3(x, y, 2) < 0.6) c.set(x, y - 1, hash3(x, y, 3) < 0.5 ? 'tea.3' : 'tea.4'); }
      timberPost(c, g.tx(4) - 1, g.groundTop, g.footTop - 1);
    },
    front: (c, g, o) => { dryingRack(c, g.tx(0) - 3, g.base, 14, 'tea', o.winter); jar(c, g.tx(5.4), g.base, 'clay'); },
    seed: 141, moss: 0.4,
  },
  {
    id: 'build.storage_shed', size: [5, 3], wall: 'plank', roof: { style: 'gable', mat: 'shingle' }, groundH: 28,
    door: { tile: 2, kind: 'plank' },
    windows: [{ x: 0.8, kind: 'barred', w: 9 }],
    front: (c, g) => { crates(c, g.tx(3.6), g.base, 3); barrel(c, g.tx(0.2), g.base); },
    seed: 151, moss: 0.5,
  },
];

const BARN_LARGE: CompositeSpec = {
  id: 'build.barn_large', size: [7, 4],
  parts: [
    { at: 0, spec: { ...FARM_SPECS.find((s) => s.id === 'build.barn')!, size: [5, 4], door: { tile: 2, kind: 'barn', w: 30 }, windows: [{ x: 0.8, kind: 'barred' }], lanterns: [{ x: 0.9 }], facade: undefined, front: (c, g) => { const x = g.tx(2.5) - 6, y = g.wallTop - 13; c.rect(x, y, 12, 9, (px) => (px % 4 === 3 ? 'wood.0' : 'wood.2')); c.strokeRect(x - 1, y - 1, 14, 11, 'wood.1'); } } },
    { at: 5, spec: { size: [2, 4], wall: 'plank', roof: { style: 'shed', mat: 'shingle', overhang: 4 }, groundH: 30, windows: [{ x: 1, kind: 'barred', w: 11 }], seed: 123, moss: 0.6, posts: [] } },
  ],
  front: (c, g) => { c.rect(g.fx0 + 5 * T + 4, g.base - 6, 14, 6, (x, y) => (y === g.base - 6 ? 'straw.3' : (x + y) % 3 ? 'straw.2' : 'straw.1')); },
};

// ------------------------------------------------------------------------------------------------- custom: glasshouse, hives, pond, well

/** Glasshouse 7x6 (112 px wide). Panes are pale sky glass by day; restored = warm condensation glow at night. */
function glasshouse(c: PixelCanvas, ruined: boolean, o: { lit: boolean; winter: boolean }): void {
  const W = 7 * T, x0 = 3, base = c.h - 2;
  const wallTop = base - 34, roofTop = wallTop - 40, cx = x0 + W / 2;
  // stone kerb
  const kerb = Mask.rect(c.w, c.h, x0, base - 5, W, 6);
  stoneWall(c, { mask: kerb, size: 6, aspect: 0.7, seed: 7, steps: [1, 2, 3, 3, 4], wrap: false });
  c.hline(x0, x0 + W - 1, base - 5, 'stone.4');
  const pane = (x: number, y: number, k: number): string => {
    if (o.lit && !ruined) return k < 0.2 ? 'amber.1' : (x + y) % 11 === 0 ? 'amber.2' : y < wallTop ? 'sky.0' : 'amber.0';
    return y < wallTop + 3 && y > wallTop - 1 ? 'sky.1' : k < 0.12 ? 'sky.3' : (x + y) % 9 < 2 ? 'sky.3' : k < 0.55 ? 'sky.2' : 'mist.2';
  };
  const broken = (x: number, y: number): boolean => ruined && hash3(Math.floor((x - x0) / 8), Math.floor(y / 9), 3) < 0.55;
  // front wall of panes
  for (let y = wallTop; y < base - 5; y++)
    for (let x = x0; x < x0 + W; x++) {
      const k = hash3(x >> 3, y >> 3, 1);
      if (broken(x, y)) { c.set(x, y, y > base - 12 ? (hash3(x, y, 4) < 0.5 ? 'leaf.3' : 'leaf.2') : 'ink.1'); continue; }
      c.set(x, y, pane(x, y, k));
    }
  // roof: gable-front glass roof (two slopes) on an iron frame
  for (let y = roofTop; y < wallTop; y++)
    for (let x = x0 - 2; x < x0 + W + 2; x++) {
      const t = (wallTop - y) / (wallTop - roofTop);
      const half = (W / 2 + 2) * (1 - t * 0.85);
      if (Math.abs(x + 0.5 - cx) > half + 6 - t * 6) continue;
      if (ruined && (y < roofTop + 18 || hash3(x >> 3, y >> 3, 9) < 0.5)) { if (hash3(x, y >> 2, 11) < 0.08) c.set(x, y, 'iron.1'); continue; }
      const k = hash3(x >> 3, y >> 2, 5);
      c.set(x, y, x < cx ? pane(x, y, k) : (o.lit && !ruined ? (k < 0.3 ? 'amber.0' : 'sky.0') : k < 0.5 ? 'sky.1' : 'sky.2'));
    }
  // iron frame: mullions, transoms, ridge
  const iron = (x: number, y: number, s = 1): void => { if (c.get(x, y) || !ruined) c.set(x, y, `iron.${s}`); };
  for (let x = x0; x <= x0 + W; x += 8) for (let y = wallTop; y < base - 5; y++) { iron(x, y, x < cx ? 2 : 1); }
  for (const y of [wallTop, wallTop + 14]) for (let x = x0; x < x0 + W; x++) iron(x, y, 2);
  for (let y = roofTop; y < wallTop; y += 6) for (let x = x0 - 2; x < x0 + W + 2; x++) if (c.get(x, y)) iron(x, y, 1);
  if (!ruined) { for (let y = roofTop; y < wallTop; y++) { c.set(Math.round(cx), y, 'iron.3'); c.set(Math.round(cx) + 1, y, 'iron.0'); } c.hline(x0 - 2, x0 + W + 1, wallTop - 1, 'iron.1'); }
  // door
  const dx = Math.round(cx) - 8;
  c.rect(dx, base - 30, 16, 25, (x, y) => (x === dx || x === dx + 15 || y === base - 30 ? 'iron.1' : x === dx + 8 ? 'iron.1' : ruined ? 'ink.1' : o.lit ? 'amber.1' : 'sky.2'));
  c.rect(dx - 1, base - 5, 18, 1, 'stone.4');
  if (ruined) {
    // bent frame + vines + fallen beam
    c.line(x0 + 20, roofTop + 14, x0 + 44, wallTop - 2, 'iron.1'); c.line(x0 + 21, roofTop + 14, x0 + 45, wallTop - 2, 'iron.0');
    for (let i = 0; i < 40; i++) { const x = x0 + Math.floor(hash3(i, 1, 4) * W), y = wallTop + Math.floor(hash3(i, 2, 4) * 26); c.set(x, y, i % 3 ? 'leaf.3' : 'leaf.4'); c.set(x, y + 1, 'leaf.2'); }
    for (const bx of [x0 + 6, x0 + 70, x0 + 94]) { c.ellipse(bx, base - 6, 5, 4, (px, py) => (py < base - 7 ? 'leaf.4' : 'leaf.2')); }
    // shards on the kerb
    for (const sx of [x0 + 30, x0 + 52, x0 + 80]) { c.set(sx, base - 6, 'sky.3'); c.set(sx + 1, base - 6, 'sky.2'); }
  } else {
    pottedPlant(c, x0 + 8, base, 'flower', o.winter); pottedPlant(c, x0 + W - 16, base, 'shrub', o.winter);
  }
}

/** Hive stand 3x2: a roofed bench with four hive boxes. */
function hiveStand(c: PixelCanvas, o: { lit: boolean; winter: boolean }): void {
  const x0 = 3, W = 48, base = c.h - 2;
  // bench
  c.rect(x0 + 2, base - 4, 3, 4, 'wood.1'); c.rect(x0 + W - 5, base - 4, 3, 4, 'wood.0');
  box3q(c, x0, base - 8, W, 2, 3, { ramp: 'wood', steps: [4, 3, 2, 1, 0] });
  for (let k = 0; k < 4; k++) {
    const hx = x0 + 2 + k * 11;
    box3q(c, hx, base - 22, 10, 2, 12, { ramp: 'straw', steps: [3, 2, 2, 1, 0] });
    for (const y of [base - 16, base - 12]) c.hline(hx, hx + 9, y, 'straw.0');
    c.hline(hx + 3, hx + 6, base - 11, 'ink.0');
    if (!o.winter) { c.set(hx + 8, base - 18, 'straw.4'); c.set(hx + 1, base - 14, 'ink.1'); }
  }
  // posts + little shingle roof
  timberPost(c, x0 - 1, base - 34, base - 1); timberPost(c, x0 + W - 2, base - 34, base - 1);
  for (let y = base - 40; y < base - 33; y++) for (let x = x0 - 3; x < x0 + W + 3; x++) c.set(x, y, (y - base) % 3 === 0 ? 'wood.1' : (x + (y % 2) * 2) % 5 === 0 ? 'wood.2' : 'wood.3');
  c.hline(x0 - 3, x0 + W + 2, base - 33, 'wood.0');
  c.hline(x0 - 2, x0 + W + 1, base - 41, 'wood.4');
}

/** Koi pond 5x4: stone rim, clear water, koi, bamboo spout and a small stone lantern (lit at night). */
function koiPond(c: PixelCanvas, o: { lit: boolean; winter: boolean }): void {
  const W = 80, H = 64, x0 = 3, base = c.h - 2, y0 = base - H + 1;
  const cx = x0 + W / 2, cy = y0 + H / 2 + 2;
  const rim = Mask.ellipse(c.w, c.h, cx, cy, W / 2, H / 2 - 4);
  const water = Mask.ellipse(c.w, c.h, cx, cy, W / 2 - 6, H / 2 - 10);
  stoneWall(c, { mask: rim, size: 7, aspect: 0.8, gap: 1.3, seed: 31, steps: [2, 3, 3, 4, 5], wrap: false, moss: 0.3 });
  water.each((x, y) => {
    const d = (y - (cy - H / 2 + 10)) / (H - 20);
    if (o.winter) { c.set(x, y, hash3(x >> 2, y, 3) < 0.15 ? 'snow.3' : d < 0.2 ? 'mist.2' : 'mist.3'); return; }
    c.set(x, y, d < 0.12 ? 'water.1' : d < 0.4 ? 'water.2' : (x + y * 3) % 23 === 0 ? 'water.4' : 'water.3');
  });
  // inner rim shadow on the far (north) edge
  water.each((x, y) => { if (!water.has(x, y - 2)) c.set(x, y, o.winter ? 'mist.1' : 'water.0'); });
  if (!o.winter) {
    // koi
    for (const [kx, ky, r] of [[cx - 12, cy + 2, 'autumn.4'], [cx + 8, cy - 4, 'paper.4'], [cx + 2, cy + 9, 'autumn.3']] as const) {
      c.hline(kx, kx + 4, ky, r); c.set(kx + 1, ky - 1, r); c.set(kx + 5, ky, 'vermilion.2'); c.set(kx + 2, ky, 'vermilion.3');
    }
    // lily pads
    for (const [lx, ly] of [[cx + 16, cy + 6], [cx - 20, cy - 6]] as const) { c.ellipse(lx, ly, 3, 2, (px) => (px < lx ? 'leaf.4' : 'leaf.3')); c.set(lx + 1, ly - 1, 'blossom.4'); }
  }
  // bamboo spout from the north-west rim
  const sx = x0 + 14, sy = y0 + 10;
  c.vline(sx, sy, sy + 10, 'bamboo.3'); c.vline(sx + 1, sy, sy + 10, 'bamboo.1');
  for (let i = 0; i < 10; i++) { c.set(sx + 1 + i, sy + 2 + Math.floor(i / 3), 'bamboo.3'); c.set(sx + 1 + i, sy + 3 + Math.floor(i / 3), 'bamboo.1'); }
  if (!o.winter) { c.vline(sx + 11, sy + 6, sy + 12, 'water.5'); c.set(sx + 12, sy + 9, 'water.4'); }
  // small stone lantern on the east rim
  const lx = x0 + W - 14, ly = y0 + 24;
  box3q(c, lx, ly, 8, 1, 3, { ramp: 'stone' });
  c.rect(lx + 2, ly - 9, 4, 9, (x) => (x < lx + 4 ? 'stone.4' : 'stone.2'));
  box3q(c, lx + 1, ly - 15, 6, 0, 6, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  c.rect(lx + 2, ly - 13, 4, 3, o.lit ? 'amber.3' : 'stone.0'); if (o.lit) c.set(lx + 2, ly - 13, 'amber.4');
  c.polygon([[lx - 1, ly - 15], [lx + 3, ly - 19], [lx + 5, ly - 19], [lx + 9, ly - 15]], 'stone.3'); c.hline(lx - 1, lx + 8, ly - 15, 'stone.2');
}

/** Stone well 3x3: round stone kerb, timber roof on posts, rope + cedar bucket, open-hand carving. */
function well(c: PixelCanvas, o: { lit: boolean; winter: boolean }): void {
  const x0 = 3, W = 48, base = c.h - 2, cx = x0 + W / 2;
  // kerb: cylinder seen ¾ — dark water disc on top, stone body
  const body = Mask.rect(c.w, c.h, x0 + 6, base - 16, W - 12, 15);
  stoneWall(c, { mask: body, size: 6, aspect: 0.7, gap: 1.1, seed: 5, steps: [1, 2, 3, 3, 4], wrap: false });
  c.ellipse(cx, base - 16, W / 2 - 6, 6, (x, y) => (y < base - 18 ? 'stone.4' : 'stone.3'));
  c.ellipse(cx, base - 16, W / 2 - 10, 3.5, o.winter ? 'mist.2' : 'water.0');
  if (!o.winter) c.hline(cx - 4, cx + 2, base - 16, 'water.1');
  // open-hand carving on the kerb front
  for (const [x, y] of [[0, 0], [1, 1], [2, 1], [3, 1], [4, 0], [1, -1], [2, -1], [3, -1]] as const) c.set(cx - 2 + x, base - 8 + y, 'stone.5');
  // posts + roof
  timberPost(c, x0 + 6, base - 46, base - 12); timberPost(c, x0 + W - 9, base - 46, base - 12);
  c.hline(x0 + 6, x0 + W - 7, base - 40, 'wood.3'); c.hline(x0 + 6, x0 + W - 7, base - 39, 'wood.1');
  const roof = new Mask(c.w, c.h).addPolygon([[x0, base - 44], [cx, base - 56], [x0 + W, base - 44], [x0 + W, base - 42], [x0, base - 42]]);
  roof.each((x, y) => c.set(x, y, x < cx ? ((x + y) % 4 ? 'wood.3' : 'wood.2') : (x + y) % 4 ? 'wood.2' : 'wood.1'));
  c.hline(x0, x0 + W, base - 42, 'wood.0');
  // rope + bucket
  c.vline(cx, base - 39, base - 24, 'straw.1');
  shadeCylinder(c, cx - 3, base - 24, 7, 6, { ramp: 'wood', from: 1, to: 4 }); c.hline(cx - 3, cx + 3, base - 22, 'iron.1');
  // lantern hook
  hangLantern(c, x0 + 8, base - 39, 'amber', o.lit, 2);
}

const HIVE = structure({ id: 'build.hive_stand', w: 54, h: 46, meta: { footprint: [3, 2] }, draw: (c, o) => hiveStand(c, o) });
const POND = structure({ id: 'build.koi_pond', w: 86, h: 66, meta: { footprint: [5, 4], shadow: 'none', light: { radius: 40, color: [1, 0.64, 0.3], dx: 22, dy: -50 } }, draw: (c, o) => koiPond(c, o), snow: 0 });
const WELL = structure({ id: 'build.well', w: 54, h: 60, meta: { footprint: [3, 3], light: { radius: 48, color: [1, 0.64, 0.3], dx: -16, dy: -33 } }, draw: (c, o) => well(c, o) });
const GLASS = structure({ id: 'build.glasshouse', w: 7 * T + 8, h: 90, meta: { footprint: [7, 6], door: [3, 5], light: { radius: 96, color: [1, 0.7, 0.4], dx: 0, dy: -30 } }, draw: (c, o) => glasshouse(c, false, o) });
const GLASS_RUIN = structure({ id: 'build.glasshouse_ruined', w: 7 * T + 8, h: 90, frames: 1, litFrames: [], meta: { footprint: [7, 6] }, draw: (c, o) => glasshouse(c, true, o) });

void jar; void barrel; void crates; void dryingRack;

export default [
  ...FARM_SPECS.flatMap(building),
  ...[FARMHOUSE_KITCHEN, FARMHOUSE_CELLAR, FARMHOUSE_LOFT, BARN_LARGE].flatMap(compositeBuilding),
  ...HIVE, ...POND, ...WELL, ...GLASS, ...GLASS_RUIN,
];
