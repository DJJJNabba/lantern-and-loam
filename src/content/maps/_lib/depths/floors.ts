/**
 * Floor numbering, biome lookup and the special-floor table of the Hollow Stair. Pure; shared by the generator
 * (src/content/maps/depths.ts) and the `depths` system.
 */
import type { BiomeDef } from '@/core/schema';
import BIOMES from '@/content/biomes/depths';
import { STAIR_RULES, WAYPOINT_RULES } from '@/content/biomes/_loot';

export const MAP_ID = 'depths';
export const FIRST_FLOOR = 1;
export const LAST_FLOOR = 60;
/** Size of the template map: the largest biome; smaller biomes are centred inside solid rock. */
export const MAP_W = 56;
export const MAP_H = 42;

/** Boss monster id per boss floor (content/monsters/depths_bosses.ts). */
export const BOSSES: Record<number, string> = {
  10: 'brine_crock', 20: 'old_gutterwhisker', 30: 'unlit_keeper', 40: 'fogwright', 50: 'old_kilnback', 60: 'delving_dream',
};

/** Floor number of a map id ('depths:12' -> 12), or 0 when it is not a Depths floor. */
export function floorOf(mapId: string | null | undefined): number {
  if (!mapId || !mapId.startsWith(MAP_ID + ':')) return 0;
  const n = parseInt(mapId.slice(MAP_ID.length + 1), 10);
  return Number.isFinite(n) && n >= FIRST_FLOOR && n <= LAST_FLOOR ? n : 0;
}
export const floorMapId = (floor: number): string => `${MAP_ID}:${floor}`;
export const isDepthsMap = (mapId: string | null | undefined): boolean => floorOf(mapId) > 0;

export function clampFloor(n: number): number { return Math.max(FIRST_FLOOR, Math.min(LAST_FLOOR, Math.round(n) || 1)); }

export function biomeOf(floor: number): BiomeDef {
  const f = clampFloor(floor);
  return BIOMES.find((b) => f >= b.floors[0] && f <= b.floors[1]) ?? BIOMES[0]!;
}
/** 1..6 biome grade. */
export function biomeIndex(floor: number): number { return Math.min(6, Math.floor((clampFloor(floor) - 1) / 10) + 1); }

export const isBossFloor = (f: number): boolean => f % STAIR_RULES.bossFloorsEvery === 0;
export const isWaypointFloor = (f: number): boolean => WAYPOINT_RULES.floors.includes(f);
/** A calm lantern hall floor: waypoint floors that are not boss floors (5, 15, 25 ...). */
export const isHallFloor = (f: number): boolean => isWaypointFloor(f) && !isBossFloor(f);
/** Floors that start with the stairs in view (5 and 9 of every ten). */
export const opensVisible = (f: number): boolean => STAIR_RULES.openFloors.includes(f % 10);
/** Floor that needs `rite.stone` to enter (31+). */
export const sealedFrom = WAYPOINT_RULES.lowerSealFrom;
export const sealFlag = WAYPOINT_RULES.lowerSealFlag;

/** Number generator tuning with the defaults of depths.md §9. */
export function gen(b: BiomeDef, key: string, fallback: number): number {
  const v = b.gen?.[key];
  return typeof v === 'number' ? v : fallback;
}
export function genStr(b: BiomeDef, key: string, fallback = ''): string {
  const v = b.gen?.[key];
  return typeof v === 'string' ? v : fallback;
}

/** Regular monsters on a floor: base + 1 per 2 floors into the biome; none on hall (waypoint) floors and boss floors. */
export function monsterBudget(floor: number): number {
  if (isHallFloor(floor) || isBossFloor(floor)) return 0;
  const b = biomeOf(floor);
  return gen(b, 'monsters', 4) + Math.floor((floor - b.floors[0]) / 2);
}
/** Hazards: base + 1 per 3 floors into the biome; none on hall floors. */
export function hazardBudget(floor: number): number {
  const b = biomeOf(floor);
  if (isHallFloor(floor) || !genStr(b, 'hazards')) return 0;
  return gen(b, 'hazardCount', 0) + Math.floor((floor - b.floors[0]) / 3);
}
/** Dead vault lanterns per floor (exact). */
export function lanternBudget(floor: number): number { return gen(biomeOf(floor), 'lanternNiches', 0); }

/** Floor ids of the travel picker: floor 1 + lit waypoints, sorted. */
export function startFloors(lit: readonly number[]): number[] {
  return [1, ...lit.filter((f) => isWaypointFloor(f))].filter((f, i, a) => a.indexOf(f) === i).sort((a, b) => a - b);
}

/** Short title for the floor card. */
export function floorTitle(floor: number): { title: string; sub: string } {
  const b = biomeOf(floor);
  let sub = `Floor ${floor}`;
  if (floor === 31) sub = "Floor 31 - Past Dolm's Gates";
  else if (floor === 51) sub = 'Floor 51 - Beyond the Deep Door';
  else if (floor === 60) sub = "Floor 60 - The Wardens' Bed";
  else if (isHallFloor(floor)) sub = `Floor ${floor} - Lantern Hall`;
  return { title: b.name, sub };
}
