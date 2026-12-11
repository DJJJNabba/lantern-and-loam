/**
 * Room-shell helpers for the homes built by map-interiors-b (`int.quince_house` … `int.ferry_hut`).
 * Owner: map-interiors-b. Not a content module (the `_lib` folder is skipped by the content loader).
 *
 * A room is pure data (`RoomSpec`): an ASCII plan, furniture placements, wall pieces, decor and spots. `defineRoom`
 * turns it into a `MapDef` whose deterministic `build` paints it. The spec stays attached (`def.spec`) so the
 * verification script can check every placement and spot against the built map.
 *
 * Plan legend (fixed): `' '` void · `'#'` the room's wall terrain · `'.'` the room's main floor; any other char is
 * looked up in `spec.legend` (e.g. `{ m: 'floor_mat', s: 'floor_stone' }`). Interior convention (ARCHITECTURE §10 and
 * src/art/interiors/README.md): a void margin, a 3-row north wall (cap + 2 face rows), 1-wide side walls, a cap row in
 * the south. Wall pieces go on the LOWER face row (the wall tile directly above a floor tile) and are drawn as decor,
 * because walls are not buildable terrain for `m.object`.
 */
import type { MapDef } from '@/core/schema/world';
import type { MapBuilder } from '@/core/world';
import type { Dir, Json, RGB } from '@/core/types';
import type { LightSpec } from '@/core/schema/common';
import type { Layer } from '@/core/render';

/** [objectType, tx, ty, state?] — `tx,ty` = top-left of the footprint. */
export type Place = readonly [type: string, tx: number, ty: number, state?: Record<string, Json>];
/** [sprite, tx, ty, opts?] — anchored at the tile's bottom-centre (+dx/dy px). */
export type Deco = readonly [sprite: string, tx: number, ty: number, opts?: { dx?: number; dy?: number; layer?: Layer; frame?: number }];
/** [name, tx, ty, facing?] */
export type SpotDef = readonly [name: string, tx: number, ty: number, facing?: Dir];

export interface RoomSpec {
  id: string;
  name: string;
  /** Outdoor map that hosts the door, and the spot on it in front of the door (`door.<id>`). */
  host: string;
  hostSpot: string;
  wall: 'wall_wood' | 'wall_plaster' | 'wall_stone';
  floor: string;
  legend?: Record<string, string>;
  plan: readonly string[];
  /** Left tile of the 2×1 entry mat (on the last floor row); `small` = 1×1 mat. The exit warp covers the mat. */
  exit: { x: number; y: number; small?: boolean };
  furn: readonly Place[];
  /** Wall pieces (`furn.window`, `furn.scroll_*`, `furn.lantern_wall` …) on a lower wall-face row. */
  wallPieces?: readonly Place[];
  decor?: readonly Deco[];
  spots: readonly SpotDef[];
  lights?: readonly [tx: number, ty: number, light: LightSpec][];
  zones?: readonly [id: string, x: number, y: number, w: number, h: number, props?: Record<string, Json>][];
  ambient: RGB;
  ambience?: string[];
  region?: string;
}

export type RoomMapDef = MapDef & { spec: RoomSpec };

/** Warm wall-lantern glow (matches furn_lib LAMP(56,-18,0.8) for the object version). */
const WALL_LAMP: LightSpec = { radius: 56, color: [1, 0.66, 0.32], intensity: 0.8, flicker: 0.12, dy: -6, on: 'dark' };
const LIT_WALL = new Set(['furn.lantern_wall']);

/** Readable note for a `sign`-behaviour object (bookshelf, reading desk, wooden sign). */
export const note = (text: string): Record<string, Json> => ({ text });
/** A readable that opens an existing LoreDef (content.lore id). */
export const lore = (id: string, text?: string): Record<string, Json> => (text ? { lore: id, text } : { lore: id });

/** Paint a room spec into a builder. Returns the placements that did not fit (empty when the room is sound). */
export function buildRoom(m: MapBuilder, s: RoomSpec): string[] {
  const failed: string[] = [];
  const legend: Record<string, string> = { '#': s.wall, '.': s.floor, ...(s.legend ?? {}) };
  m.fill('void');
  s.plan.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const t = legend[row[x]];
      if (t) m.set(x, y, t);
    }
  });

  // exit: mat + walk warp on it, entry spot just inside (first spot = reachability root)
  const { x: ex, y: ey, small } = s.exit;
  const mw = small ? 1 : 2;
  if (!m.object(small ? 'furn.entry_mat_small' : 'furn.entry_mat', ex, ey)) failed.push(`entry_mat@${ex},${ey}`);
  m.warp({ area: { x: ex, y: ey, w: mw, h: 1 }, to: { map: s.host, spot: s.hostSpot, facing: 'down' }, kind: 'walk' });
  m.spot('entry', ex, ey - 1, 'up');
  m.spot('default', ex, ey - 1, 'up');

  for (const [type, x, y, state] of s.furn) if (!m.object(type, x, y, state)) failed.push(`${type}@${x},${y}`);
  for (const [type, x, y, state] of s.wallPieces ?? []) {
    const lit = LIT_WALL.has(type);
    m.decor(`obj.${type}`, x, y, lit ? { frame: 1 } : {});
    if (lit) m.light(x, y, WALL_LAMP);
    void state;
  }
  for (const [sprite, x, y, o] of s.decor ?? []) m.decor(sprite, x, y, o ?? {});
  for (const [x, y, l] of s.lights ?? []) m.light(x, y, l);
  for (const [id, x, y, w, h, props] of s.zones ?? []) m.zone(id, { x, y, w, h }, props);
  for (const [name, x, y, facing] of s.spots) m.spot(name, x, y, facing);
  return failed;
}

/** Make the MapDef for a room (indoor, no sky, warm ambient). */
export function defineRoom(s: RoomSpec): RoomMapDef {
  const height = s.plan.length;
  const width = Math.max(...s.plan.map((r) => r.length));
  return {
    id: s.id, name: s.name, kind: 'indoor', width, height, region: s.region ?? 'village', sky: false,
    ambient: s.ambient, ...(s.ambience ? { ambience: s.ambience } : {}),
    build(m) { buildRoom(m, s); },
    spec: s,
  };
}

/** Ambient presets (multiply the scene; lamps with `on: 'dark'` are lit indoors). */
export const AMBIENT = {
  /** Lamp-lit, honey-warm (cottages, kitchens). */
  hearth: [0.86, 0.76, 0.64] as RGB,
  /** Bright, tidy daylight with a warm cast. */
  day: [0.94, 0.89, 0.8] as RGB,
  /** Dim attic under a blackout curtain; the lamps do the work. */
  dusk: [0.62, 0.56, 0.62] as RGB,
  /** Cool timber cabin in the forest shade. */
  forest: [0.78, 0.78, 0.68] as RGB,
  /** Lake light: pale and a little blue. */
  lake: [0.84, 0.86, 0.86] as RGB,
} as const;
