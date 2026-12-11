import { describe, expect, it } from 'vitest';
import { buildUnder, dualLayers, gridFrame, interiorWallFrame, type TerrainGrid, type TerrainLike } from './autotile';
import { edgeSpriteId, resolveTerrainArt, singleFrame, type ArtQuery } from './terrain-art';
import { bodyIndex, deriveEdgeSprite } from './water-edges';

const T: Record<string, TerrainLike & { id: string }> = {
  void: { id: 'void', kind: 'void', priority: 0, autotile: 'single' },
  deep: { id: 'deep', kind: 'water', priority: 1, autotile: 'water' },
  water: { id: 'water', kind: 'water', priority: 2, autotile: 'water' },
  grass: { id: 'grass', kind: 'ground', priority: 20, autotile: 'dual' },
  stairs: { id: 'stairs', kind: 'ground', priority: 40, autotile: 'single' },
  bridge: { id: 'bridge', kind: 'ground', priority: 40, autotile: 'single' },
  floor: { id: 'floor', kind: 'floor', priority: 34, autotile: 'single' },
  wall: { id: 'wall', kind: 'wall', priority: 54, autotile: 'wall' },
};
const ids = Object.keys(T);
const def = (t: number): TerrainLike => T[ids[t]];
const I = (id: string): number => ids.indexOf(id);
function grid(rows: string[], legend: Record<string, string>): TerrainGrid {
  return { w: rows[0].length, h: rows.length, at: (x, y) => I(legend[rows[y][x]]), def };
}

describe('water shore + deep/shallow', () => {
  it('dualLayers reports the water corner mask (TL1 TR2 BL4 BR8)', () => {
    const w = { t: -1, m: 0 };
    dualLayers([I('water'), I('grass'), I('water'), I('grass')], def, [], [], w);
    expect(w).toEqual({ t: I('water'), m: 1 | 4 });
    dualLayers([I('deep'), I('water'), I('grass'), I('grass')], def, [], [], w);
    expect(w).toEqual({ t: I('water'), m: 3 }); // shallow (higher priority) is the underlay, both corners are water
  });
  it('a bridge over mixed water takes the shallowest neighbouring water, never a deep hole', () => {
    const g = grid(['~~~', 'DBD', '~~~'], { '~': 'water', D: 'deep', B: 'bridge' });
    const u = buildUnder(g);
    expect(ids[u[4]]).toBe('water');
    const g2 = grid(['GGG', 'DBG', 'GGG'], { G: 'grass', D: 'deep', B: 'bridge' });
    expect(ids[buildUnder(g2)[4]]).toBe('deep'); // only deep water around -> deep
  });
  it('water sets resolve their shore sprite: the derived edge-only copy when present, else the set itself', () => {
    const water = { id: 'water', kind: 'water', priority: 2, autotile: 'water' } as const;
    const set = { n: 64, meta: { water: true, autotile: 'dual', variants: 4 } };
    const q = (s: Record<string, { n: number; meta?: Record<string, unknown> }>): ArtQuery => ({ has: (id) => id in s, count: (id) => s[id]?.n ?? 0, meta: (id) => s[id]?.meta });
    const a = resolveTerrainArt(water, q({ 'terrain.water': set }));
    expect(a).toMatchObject({ kind: 'single', dualFull: true, variants: 4, edge: 'terrain.water', edgeBody: true });
    if (a.kind === 'single') expect(singleFrame(a, 3)).toBe(3 * 16 + 15); // interior = variant*16+15
    const b = resolveTerrainArt(water, q({ 'terrain.water': set, [edgeSpriteId('terrain.water')]: { n: 64 } }));
    expect(b).toMatchObject({ edge: 'wv.edge.terrain.water', edgeBody: false });
  });
  it('the edge-only copy clears exactly the body colour of each variant', () => {
    const img = (fill: number, fleck: number): { w: number; h: number; idx: Uint8Array } => {
      const idx = new Uint8Array(16).fill(fill); idx[0] = fleck; idx[5] = 0; return { w: 4, h: 4, idx };
    };
    const frames = Array.from({ length: 32 }, (_, i) => img(i < 16 ? 7 : 9, 3));
    expect(bodyIndex(frames[15])).toBe(7);
    const e = deriveEdgeSprite('terrain.x', frames)!;
    expect(e.id).toBe('wv.edge.terrain.x');
    expect(e.frames).toHaveLength(32);
    expect(Array.from(e.frames[3].idx.slice(0, 3))).toEqual([3, 0, 0]); // fleck kept, body (7) cleared
    expect(e.frames[20].idx[1]).toBe(0); // variant 1 body (9) cleared
    expect(e.frames[20].idx[0]).toBe(3);
  });
});

describe('crossings (meta.grid)', () => {
  const meta = { offset: 4, rows: 3, mids: 2, cols: ['left', 'mid0', 'mid1', 'right', 'single'] };
  it('stairs cutting a 3-row wall: top / middle / foot rows, left and right columns', () => {
    const g = grid(['GGGG', 'WSSW', 'WSSW', 'WSSW', 'GGGG'], { G: 'grass', W: 'wall', S: 'stairs' });
    expect(gridFrame(g, 1, 1, meta)).toBe(4 + 0 * 5 + 0);
    expect(gridFrame(g, 2, 1, meta)).toBe(4 + 0 * 5 + 3);
    expect(gridFrame(g, 1, 2, meta)).toBe(4 + 1 * 5 + 0);
    expect(gridFrame(g, 2, 3, meta)).toBe(4 + 2 * 5 + 3);
  });
  it('a 2-row cut uses top + foot; a 1-wide run uses the single column; mids alternate by tx', () => {
    const g = grid(['WSW', 'WSW'], { W: 'wall', S: 'stairs' });
    expect(gridFrame(g, 1, 0, meta)).toBe(4 + 4);
    expect(gridFrame(g, 1, 1, meta)).toBe(4 + 2 * 5 + 4);
    const b = grid(['~BBBB~'], { '~': 'water', B: 'bridge' });
    expect([1, 2, 3, 4].map((x) => gridFrame(b, x, 0, meta))).toEqual([4, 4 + 1 + (2 % 2), 4 + 1 + (3 % 2), 4 + 3]);
  });
  it('resolves meta.grid for single terrains', () => {
    const st = { id: 'stairs_stone', kind: 'ground', priority: 40, autotile: 'single' } as const;
    const q: ArtQuery = { has: () => true, count: () => 19, meta: () => ({ variants: 4, grid: meta }) };
    expect(resolveTerrainArt(st, q)).toMatchObject({ kind: 'single', grid: meta, variants: 4 });
  });
});

describe('interior walls (meta.wall.cap)', () => {
  const meta = { rows: 2, mids: 4, cols: ['left', 'mid0', 'mid1', 'mid2', 'mid3', 'right', 'single'], cap: 12 };
  // room: void ring, 3 wall rows north (cap + 2 faces), 1-wide sides, 1 row south, a 1-wide door opening at x=4
  const room = grid([
    '         ',
    ' ####### ',
    ' ###.### ',
    ' ###.### ',
    ' #.....# ',
    ' #.....# ',
    ' ####### ',
    '         ',
  ], { ' ': 'void', '#': 'wall', '.': 'floor' });
  const f = (x: number, y: number): number => interiorWallFrame(room, x, y, meta);
  it('face row 1 above the floor, face row 0 above that, caps elsewhere', () => {
    expect(f(3, 3)).toBe(7 + 5); // lower face, right end (door opening to the east)
    expect(f(2, 3)).toBe(7 + 0); // lower face, left end (the side column is a cap)
    expect(f(5, 3)).toBe(7 + 0); // lower face, left end after the opening
    expect(f(2, 2)).toBe(0); // upper face (ceiling beam), left end
    expect(f(3, 2)).toBe(5); // upper face, right end at the opening
    expect(f(1, 3)).toBe(12 + 8); // side column next to the void: cap with its W edge (south is wall)
  });
  it('cap masks: bit set where the neighbour is not wall (N1 E2 S4 W8)', () => {
    expect(f(1, 1)).toBe(12 + (1 | 8)); // top-left corner
    expect(f(7, 1)).toBe(12 + (1 | 2)); // top-right corner
    expect(f(4, 1)).toBe(12 + (1 | 4)); // cap above the door opening (floor below)
    expect(f(1, 6)).toBe(12 + (4 | 8)); // bottom-left
    expect(f(3, 6)).toBe(12 + (1 | 4)); // south wall: floor to the north, void to the south
    expect(f(1, 4)).toBe(12 + (2 | 8)); // west side column beside the floor
  });
  it('resolves interior sets (cap index) separately from outdoor walls', () => {
    const w = { id: 'wall_plaster', kind: 'wall', priority: 54, autotile: 'wall' } as const;
    const q: ArtQuery = { has: () => true, count: () => 28, meta: () => ({ wall: meta }) };
    expect(resolveTerrainArt(w, q)).toMatchObject({ kind: 'wall', cap: 12 });
  });
});
