import { describe, expect, it } from 'vitest';
import { buildUnder, cellCorners, connectMask, dualLayers, hash2, modeOf, TileMode, wallFrame, wallRow, type TerrainGrid, type TerrainLike } from './autotile';
import { resolveTerrainArt, type ArtQuery } from './terrain-art';

const T: Record<string, TerrainLike & { id: string }> = {
  void: { id: 'void', kind: 'void', priority: 0, autotile: 'single' },
  water: { id: 'water', kind: 'water', priority: 2, autotile: 'water' },
  deep: { id: 'deep', kind: 'water', priority: 1, autotile: 'water' },
  dirt: { id: 'dirt', kind: 'ground', priority: 10, autotile: 'dual' },
  grass: { id: 'grass', kind: 'ground', priority: 20, autotile: 'dual' },
  path: { id: 'path', kind: 'ground', priority: 30, autotile: 'dual' },
  bridge: { id: 'bridge', kind: 'ground', priority: 40, autotile: 'single' },
  wall: { id: 'wall', kind: 'wall', priority: 50, autotile: 'wall' },
};
const ids = Object.keys(T);
const def = (t: number): TerrainLike => T[ids[t]];
const I = (id: string): number => ids.indexOf(id);

function grid(rows: string[], legend: Record<string, string>): TerrainGrid {
  const h = rows.length, w = rows[0].length;
  return { w, h, at: (x, y) => I(legend[rows[y][x]]), def };
}
function layers(c: number[]): { layers: [string, number][]; water: string | null } {
  const t: number[] = [], m: number[] = [], wt = { t: -1 };
  const n = dualLayers(c, def, t, m, wt);
  return { layers: Array.from({ length: n }, (_, i) => [ids[t[i]], m[i]] as [string, number]), water: wt.t >= 0 ? ids[wt.t] : null };
}

describe('dual-grid resolver', () => {
  it('a uniform cell is one full layer', () => {
    expect(layers([I('grass'), I('grass'), I('grass'), I('grass')])).toEqual({ layers: [['grass', 15]], water: null });
  });
  it('lower terrains are drawn full under higher ones (no holes)', () => {
    // TL grass, rest dirt -> dirt full, grass TL corner
    expect(layers([I('grass'), I('dirt'), I('dirt'), I('dirt')]).layers).toEqual([['dirt', 15], ['grass', 1]]);
    // three terrains: dirt TL, grass TR+BL, path BR
    expect(layers([I('dirt'), I('grass'), I('grass'), I('path')]).layers).toEqual([['dirt', 15], ['grass', 2 | 4 | 8], ['path', 8]]);
  });
  it('order does not depend on corner order', () => {
    const a = layers([I('path'), I('dirt'), I('grass'), I('dirt')]).layers.map((l) => l[0]);
    expect(a).toEqual(['dirt', 'grass', 'path']);
  });
  it('water goes under the land and land masks only cover land corners', () => {
    expect(layers([I('water'), I('grass'), I('water'), I('grass')])).toEqual({ layers: [['grass', 2 | 8]], water: 'water' });
    expect(layers([I('water'), I('deep'), I('water'), I('water')])).toEqual({ layers: [], water: 'water' });
  });
  it('void corners are left empty', () => {
    expect(layers([-1, I('grass'), -1, I('grass')]).layers).toEqual([['grass', 10]]);
  });
});

describe('under grid', () => {
  it('walls and single tiles take the lowest-priority neighbouring ground / water', () => {
    const g = grid(['GGGG', 'WWSW', 'DDDD', '~B~~'], { G: 'grass', W: 'wall', S: 'bridge', D: 'dirt', '~': 'water', B: 'bridge' });
    const u = buildUnder(g);
    const at = (x: number, y: number): string => (u[y * 4 + x] >= 0 ? ids[u[y * 4 + x]] : '-');
    expect(at(0, 1)).toBe('dirt'); // wall between grass (above) and dirt (below): the lower priority runs under it
    expect(at(1, 3)).toBe('water'); // bridge over water
    expect(at(0, 0)).toBe('grass');
  });
  it('corner lookup clamps at the map edge', () => {
    const u = Int32Array.from([1, 2, 3, 4]);
    const c = [0, 0, 0, 0];
    cellCorners(u, 2, 2, 0, 0, c);
    expect(c).toEqual([1, 1, 1, 1]);
    cellCorners(u, 2, 2, 1, 1, c);
    expect(c).toEqual([1, 2, 3, 4]);
    cellCorners(u, 2, 2, 2, 2, c);
    expect(c).toEqual([4, 4, 4, 4]);
  });
  it('modeOf', () => {
    expect(modeOf(T.water)).toBe(TileMode.Water);
    expect(modeOf(T.wall)).toBe(TileMode.Wall);
    expect(modeOf(T.bridge)).toBe(TileMode.Single);
    expect(modeOf(T.void)).toBe(TileMode.None);
    expect(modeOf(T.grass)).toBe(TileMode.Dual);
  });
});

describe('walls', () => {
  const meta = { rows: 2, mids: 4, cols: ['left', 'mid0', 'mid1', 'mid2', 'mid3', 'right', 'single'] };
  it('picks ends, mids by tx and rows by depth', () => {
    const g = grid(['GGGGGG', 'GWWWWG', 'GWWWWG', 'GGGGGG'], { G: 'grass', W: 'wall' });
    expect(wallFrame(g, 1, 1, meta)).toBe(0); // left end, cap row
    expect(wallFrame(g, 2, 1, meta)).toBe(1 + 2); // mid (2 % 4) -> col 3
    expect(wallFrame(g, 4, 1, meta)).toBe(5); // right end
    expect(wallFrame(g, 1, 2, meta)).toBe(7 + 0); // second row
    expect(wallFrame(g, 4, 2, meta)).toBe(7 + 5);
  });
  it('runs that reach the map edge continue past it (no end caps at the border)', () => {
    const g = grid(['GGG', 'WWW', 'WWW'], { G: 'grass', W: 'wall' });
    expect(wallFrame(g, 0, 1, meta)).toBe(1 + 0);
    expect(wallFrame(g, 2, 1, meta)).toBe(1 + 2);
    expect(wallFrame(g, 0, 2, meta)).toBe(7 + 1); // bottom of the band (map edge below does not extend it)
  });
  it('a 1-wide column uses the single piece', () => {
    const g = grid(['GWG', 'GWG'], { G: 'grass', W: 'wall' });
    expect(wallFrame(g, 1, 0, meta)).toBe(6);
    expect(wallFrame(g, 1, 1, meta)).toBe(7 + 6);
  });
  it('rows for deep bands repeat the middle rows', () => {
    expect([0, 1, 2, 3].map((d) => wallRow(d, 4, 2))).toEqual([0, 1, 1, 1]);
    expect([0, 1, 2, 3, 4].map((d) => wallRow(d, 5, 3))).toEqual([0, 1, 1, 1, 2]);
    expect(wallRow(0, 1, 2)).toBe(0);
  });
});

describe('misc', () => {
  it('connect masks', () => {
    expect(connectMask((dx, dy) => dx === 0 && dy === -1)).toBe(1);
    expect(connectMask(() => true)).toBe(15);
    expect(connectMask((dx) => dx !== 0)).toBe(2 | 8);
  });
  it('hash is deterministic and spread', () => {
    expect(hash2(3, 4)).toBe(hash2(3, 4));
    const seen = new Set<number>();
    for (let i = 0; i < 64; i++) seen.add(hash2(i, 7) % 4);
    expect(seen.size).toBe(4);
  });
});

describe('terrain art resolution', () => {
  const q = (sprites: Record<string, { n: number; meta?: Record<string, unknown> }>): ArtQuery => ({
    has: (id) => id in sprites, count: (id) => sprites[id]?.n ?? 0, meta: (id) => sprites[id]?.meta,
  });
  const grass = { id: 'grass', kind: 'ground', priority: 20, autotile: 'dual' } as const;
  it('uses terrain.<id> when it fits', () => {
    const a = resolveTerrainArt(grass, q({ 'terrain.grass': { n: 48, meta: { autotile: 'dual', variants: 3 } } }));
    expect(a).toMatchObject({ kind: 'dual', sprite: 'terrain.grass', variants: 3 });
  });
  it('falls back to a reference stand-in, then a flat colour (never the placeholder)', () => {
    expect(resolveTerrainArt(grass, q({ 'ref.terrain.grass': { n: 64, meta: { autotile: 'dual', variants: 4 } } }))).toMatchObject({ kind: 'dual', sprite: 'ref.terrain.grass' });
    const f = resolveTerrainArt({ id: 'path_cobble', kind: 'ground', priority: 31, autotile: 'dual' }, q({}));
    expect(f.kind).toBe('flat');
  });
  it('rejects art with the wrong layout', () => {
    const wall = { id: 'terrace_wall', kind: 'wall', priority: 50, autotile: 'wall' } as const;
    expect(resolveTerrainArt(wall, q({ 'terrain.terrace_wall': { n: 16, meta: { autotile: 'dual' } } })).kind).toBe('flat');
    expect(resolveTerrainArt(wall, q({ 'terrain.terrace_wall': { n: 14, meta: { wall: { rows: 2, mids: 4, cols: ['l', 'a', 'b', 'c', 'd', 'r', 's'] } } } }))).toMatchObject({ kind: 'wall' });
  });
  it('single terrains accept dual sets (full frame) and plain sheets', () => {
    const st = { id: 'stairs_stone', kind: 'ground', priority: 40, autotile: 'single' } as const;
    expect(resolveTerrainArt(st, q({ 'terrain.stairs_stone': { n: 3 } }))).toMatchObject({ kind: 'single', variants: 3, dualFull: false });
    expect(resolveTerrainArt(st, q({ 'terrain.stairs_stone': { n: 32, meta: { autotile: 'dual', variants: 2 } } }))).toMatchObject({ kind: 'single', variants: 2, dualFull: true });
  });
});
