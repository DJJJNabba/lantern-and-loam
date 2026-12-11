/**
 * Terrain art resolution (shared by the world view and tools/map-preview.ts).
 *
 * For each TerrainDef: try `def.sprite ?? terrain.<id>`, then a reference stand-in (`ref.terrain.*`, `ref.wall.*`) for
 * the few terrains that have one, and finally a flat colour per terrain (never the magenta placeholder). A candidate
 * is only used if its frame layout fits the terrain's autotile mode.
 */
import type { SpriteMeta } from '@/core/art';
import type { TerrainDef } from '@/core/schema/world';
import type { RGB } from '@/core/types';
import { modeOf, TileMode, type GridMeta, type WallMeta } from './autotile';

/** What the resolver needs to know about the atlas. */
export interface ArtQuery {
  has(id: string): boolean;
  /** Frame count of a sprite (0 if missing). */
  count(id: string): number;
  meta(id: string): SpriteMeta | undefined;
}

export type TerrainArt =
  /** Dual-grid set: frame = variant * 16 + mask. `full` = single-tile terrains drawn with a dual set (mask 15). */
  | { kind: 'dual'; sprite: string; variants: number; mode: TileMode }
  /**
   * Plain tiles: frame = position-hashed variant (or variant * 16 + 15 when `dualFull`). `grid` = edge-aware layout
   * of crossings (stairs/bridges). Water sets (`meta.water`, dual layout) carry `edge`: the sprite whose frames
   * `variant * 16 + mask` (mask 1..14) are drawn over the shore (bank lip, foam line); `edgeBody` = true when that
   * sprite still contains the open-water body pixels (the set itself, not a derived edge-only copy).
   */
  | { kind: 'single'; sprite: string; variants: number; dualFull: boolean; mode: TileMode; grid?: GridMeta; edge?: string; edgeBody?: boolean }
  /** Wall set; `cap` set = interior rule (2 face rows + 16 cap frames at `cap + mask`). */
  | { kind: 'wall'; sprite: string; wall: WallMeta; mode: TileMode; cap?: number }
  /** No usable art: flat colour (`face` = darker south face / lines; `pattern` hints steps or planks). */
  | { kind: 'flat'; color: RGB; face: RGB; mode: TileMode; pattern?: 'steps' | 'planks' };

/** Reference stand-ins that exist from wave 0 (src/art/reference). */
const STAND_IN: Record<string, string> = {
  grass: 'ref.terrain.grass', grass_lush: 'ref.terrain.grass', dirt: 'ref.terrain.dirt',
  water: 'ref.terrain.water', water_lake: 'ref.terrain.water', water_pond: 'ref.terrain.water', deep_water: 'ref.terrain.water',
  water_spring: 'ref.terrain.water', cave_water: 'ref.terrain.water',
  terrace_wall: 'ref.wall.terrace', cliff: 'ref.wall.terrace',
};

const c = (r: number, g: number, b: number): RGB => [r / 255, g / 255, b / 255];
/** Flat fallback colours by terrain id, then by kind. `face` is the darker south face used for walls. */
const FLAT: Record<string, RGB> = {
  grass: c(98, 146, 70), grass_lush: c(82, 136, 64), snow: c(232, 238, 244), paddy: c(96, 138, 112),
  dirt: c(146, 106, 70), mud: c(106, 80, 58), sand: c(214, 190, 136), gravel: c(150, 146, 138), cave_floor: c(96, 88, 92),
  path_stone: c(168, 162, 150), path_cobble: c(146, 140, 134), path_plank: c(150, 112, 76),
  bridge_wood: c(156, 116, 76), stairs_stone: c(178, 172, 160),
  floor_wood: c(160, 118, 80), floor_mat: c(196, 176, 126), floor_stone: c(150, 146, 140), floor_earth: c(132, 100, 72),
  hedge: c(64, 112, 58), terrace_wall: c(132, 126, 118), cliff: c(118, 108, 104), cave_wall: c(76, 68, 74),
  wall_plaster: c(222, 210, 186), wall_wood: c(122, 86, 58), wall_stone: c(140, 136, 130),
  water: c(64, 128, 150), water_lake: c(56, 116, 146), water_pond: c(70, 134, 140), deep_water: c(40, 88, 124),
  water_spring: c(96, 156, 160), cave_water: c(44, 84, 104),
};
const FLAT_KIND: Record<TerrainDef['kind'], RGB> = {
  ground: c(128, 128, 96), floor: c(150, 120, 90), wall: c(120, 112, 108), water: c(64, 128, 150), void: c(16, 14, 20),
};

export function flatColor(def: Pick<TerrainDef, 'id' | 'kind'>): RGB {
  return FLAT[def.id] ?? FLAT_KIND[def.kind] ?? FLAT_KIND.ground;
}
const darker = (col: RGB, k: number): RGB => [col[0] * k, col[1] * k, col[2] * k];

function isDualSet(q: ArtQuery, id: string): boolean {
  const m = q.meta(id);
  return m?.autotile === 'dual' || (!m?.wall && q.count(id) >= 16 && q.count(id) % 16 === 0);
}
function dualVariants(q: ArtQuery, id: string): number {
  const v = Number(q.meta(id)?.variants);
  return Math.max(1, Number.isFinite(v) && v > 0 ? Math.min(v, Math.floor(q.count(id) / 16)) : Math.floor(q.count(id) / 16));
}
function wallMeta(q: ArtQuery, id: string): (WallMeta & { cap?: number }) | null {
  const w = q.meta(id)?.wall as Partial<WallMeta> & { cap?: unknown } | undefined;
  if (!w || !Array.isArray(w.cols) || !(Number(w.rows) >= 1)) return null;
  const mids = Math.max(1, Number(w.mids) || w.cols.length - 3);
  if (q.count(id) < w.cols.length * Number(w.rows)) return null;
  const cap = Number(w.cap);
  const hasCap = Number.isInteger(cap) && cap >= 0 && q.count(id) >= cap + 16;
  return { rows: Number(w.rows), mids, cols: w.cols, ...(hasCap ? { cap } : {}) };
}
function gridMeta(q: ArtQuery, id: string): GridMeta | null {
  const g = q.meta(id)?.grid as Partial<GridMeta> | undefined;
  if (!g || !Array.isArray(g.cols) || !(Number(g.rows) >= 1)) return null;
  const offset = Math.max(0, Number(g.offset) || 0), mids = Math.max(1, Number(g.mids) || g.cols.length - 3);
  return q.count(id) >= offset + g.cols.length * Number(g.rows) ? { offset, rows: Number(g.rows), mids, cols: g.cols } : null;
}

/** Id of the derived edge-only copy of a water set (body pixels cleared; registered at runtime by the world view). */
export const edgeSpriteId = (setId: string): string => `wv.edge.${setId}`;

/** Resolve the art of one terrain. Pure given the query. */
export function resolveTerrainArt(def: TerrainDef, q: ArtQuery): TerrainArt {
  const mode = modeOf(def);
  const cands: string[] = [def.sprite ?? `terrain.${def.id}`];
  if (def.sprite && def.sprite !== `terrain.${def.id}`) cands.push(`terrain.${def.id}`);
  const stand = STAND_IN[def.id];
  if (stand) cands.push(stand);
  for (const id of cands) {
    if (!q.has(id) || q.count(id) <= 0) continue;
    if (mode === TileMode.Wall) {
      const wm = wallMeta(q, id);
      if (wm) {
        const { cap, ...wall } = wm;
        return cap !== undefined ? { kind: 'wall', sprite: id, wall, mode, cap } : { kind: 'wall', sprite: id, wall, mode };
      }
      continue;
    }
    if (mode === TileMode.Dual) {
      if (isDualSet(q, id)) return { kind: 'dual', sprite: id, variants: dualVariants(q, id), mode };
      continue;
    }
    if (mode === TileMode.Water || mode === TileMode.Single || mode === TileMode.None) {
      if (isDualSet(q, id)) {
        const art: TerrainArt = { kind: 'single', sprite: id, variants: dualVariants(q, id), dualFull: true, mode };
        if (mode === TileMode.Water && q.count(id) >= 16) {
          const derived = edgeSpriteId(id);
          if (q.has(derived) && q.count(derived) >= q.count(id)) { art.edge = derived; art.edgeBody = false; } else { art.edge = id; art.edgeBody = true; }
        }
        return art;
      }
      if (q.meta(id)?.wall) continue;
      const v = Number(q.meta(id)?.variants);
      const grid = mode === TileMode.Single ? gridMeta(q, id) : null;
      // void: only its own art (`terrain.void`, interiors) is drawn; no flat fallback
      const nv = Math.max(1, Number.isFinite(v) && v > 0 ? v : q.count(id));
      return grid ? { kind: 'single', sprite: id, variants: nv, dualFull: false, mode, grid } : { kind: 'single', sprite: id, variants: nv, dualFull: false, mode };
    }
  }
  const col = flatColor(def);
  const pattern = /stair|step/.test(def.id) ? 'steps' : /bridge|plank|floor_wood/.test(def.id) ? 'planks' : undefined;
  return { kind: 'flat', color: col, face: darker(col, def.kind === 'wall' ? 0.72 : pattern ? 0.7 : 0.85), mode, ...(pattern ? { pattern } : {}) };
}

/** Frame of a 'single' terrain at a tile. */
export function singleFrame(art: Extract<TerrainArt, { kind: 'single' }>, variant: number): number {
  return art.dualFull ? variant * 16 + 15 : variant;
}

/** Build an ArtQuery over an atlas-like sprite map (frames per id with optional meta on the first frame). */
export function atlasQuery(sprites: ReadonlyMap<string, readonly { meta?: SpriteMeta }[]>): ArtQuery {
  return {
    has: (id) => sprites.has(id),
    count: (id) => sprites.get(id)?.length ?? 0,
    meta: (id) => sprites.get(id)?.[0]?.meta,
  };
}
