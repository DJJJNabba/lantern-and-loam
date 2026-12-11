/** Terrain, object and map schemas. OWNED BY THE ORCHESTRATOR (ask before changing). */
import type { Json, RGB } from '../types';
import type { LightSpec } from './common';
import type { MapBuilder, MapBuildCtx } from '../world';

export interface TerrainDef {
  /** e.g. 'grass','dirt','sand','gravel','path_stone','water','deep_water','paddy','terrace_wall','cliff','floor_wood','wall_plaster','cave_floor','cave_wall','void'. */
  id: string;
  name?: string;
  /** ground = walkable land; water = impassable water; wall = impassable raised face (retaining walls, cliffs, interior walls); floor = interior walkable; void = nothing. */
  kind: 'ground' | 'water' | 'wall' | 'floor' | 'void';
  solid?: boolean;
  /** Hoe can till it. */
  tillable?: boolean;
  /** Draw priority for dual-grid blending: higher terrains overlap lower ones at borders. */
  priority: number;
  /** How the view picks tile art: dual = dual-grid 16-mask set; wall = wall cap/face set; single = random variants; water = animated water shader. */
  autotile: 'dual' | 'wall' | 'single' | 'water';
  /** Sprite sheet id, default `terrain.<id>`. */
  sprite?: string;
  /** Uses the seasonal palette row / `@season` variants. */
  seasonal?: boolean;
  /** Footstep sfx id suffix: 'grass' | 'dirt' | 'stone' | 'wood' | 'sand' | 'water' | 'snow' | 'mat'. */
  footstep?: string;
  /** Movement speed multiplier (mud 0.8 ...). */
  speed?: number;
  /** For water: what fish table applies ('river'|'lake'|'pond'|'spring'|'cave'|'paddy'). */
  water?: string;
  /** Objects/decor can be placed on it. Default true for ground/floor. */
  buildable?: boolean;
}

/**
 * Data definition of a world object (anything that sits on the tile grid: trees, rocks, crops, machines, chests,
 * furniture, fences, lanterns, buildings, doors, signs ...). Behaviour comes from `behavior` (an id registered in code
 * by a system via `world.behaviors.register`), configured through `props`.
 */
export interface ObjectDef {
  /** dotted id, e.g. 'rock.small', 'machine.tea_roller', 'furn.low_table', 'fence.bamboo', 'lantern.paper_red'. */
  id: string;
  name?: string;
  /** Sprite id (default `obj.<id>`). Anchor is placed at the bottom-centre of the footprint. May be taller than the footprint. */
  sprite?: string;
  /** Footprint [w, h] in tiles, default [1, 1]. (tx, ty) of an object is the TOP-LEFT tile of its footprint. */
  size?: [number, number];
  /** Blocks movement. Default true (false for layer 'floor'). */
  solid?: boolean;
  /** floor = flat on the ground under everything (rugs, paths, flumes); object = y-sorted; overhead = above entities. */
  layer?: 'floor' | 'object' | 'overhead';
  /** Behaviour id implemented in code, e.g. 'machine','chest','crop','tree','node','forage','door','bed','sign','light','seat','shipping','rite_lantern'. */
  behavior?: string;
  /** Behaviour configuration. */
  props?: Record<string, Json>;
  light?: LightSpec;
  /** Item id dropped/returned when picked up or broken; also conventionally the item that places it. */
  item?: string;
  /** How the player removes it. Default 'none' for scenery, 'hand' for craftables. */
  remove?: 'hand' | 'axe' | 'pickaxe' | 'sickle' | 'none';
  /** Hit points for tool removal. */
  hp?: number;
  /** Wind sway amplitude in px (foliage). */
  sway?: number;
  shadow?: 'none' | 'blob' | 'cast';
  /** Autotile group: sprite frame = 4-bit neighbour mask (N=1,E=2,S=4,W=8) of adjacent objects in the same group (fences, flumes, walls, paths). */
  connects?: string;
  /** Number of random visual variants (frames 0..variants-1) chosen by position hash. */
  variants?: number;
  seasonal?: boolean;
  /** Tooltip / interaction verb shown to the player ("Open", "Read", "Light"). */
  prompt?: string;
  tags?: string[];
}

export interface MapDef {
  /** e.g. 'farm','kettlewick','cedarhush','int.teahouse'. Template maps (mine floors, building interiors) are instanced as `<id>:<key>`. */
  id: string;
  name: string;
  kind: 'outdoor' | 'indoor' | 'cave';
  width: number;
  height: number;
  /** Region id used by fish/forage tables and the almanac: 'farm','village','forest','lake','springs','ruins','pass','grove','pasture','paddies','depths'. */
  region?: string;
  /**
   * Deterministic builder. Paint terrain, place objects, warps, spots, zones and lights.
   * MUST only use `m.rng` for randomness so host and guests build identical maps from the same seed.
   */
  build(m: MapBuilder, ctx: MapBuildCtx): void;
  /** Instanced per key (mine floors, farm-building interiors). */
  template?: boolean;
  /** Music track id and ambience layer ids. */
  music?: string;
  ambience?: string[];
  /** Indoor/cave base light colour (multiplies the scene). Outdoor maps use the sky. */
  ambient?: RGB;
  /** Exposed to weather and day/night. Default: kind === 'outdoor'. */
  sky?: boolean;
}
