/** Farming system: state shapes, constants and contract extensions (declaration merging). */
import type { Unsub } from '@/core/types';

/** Tile data layer 'soil' (sparse JSON per tile, saved + replicated by the world). */
export interface SoilTile {
  tilled: true;
  watered?: boolean;
  /** Fertilizer item id applied to this tile (its ItemDef.effect says what it does). */
  fert?: string;
  /** Consecutive dry nights with nothing planted (reverts to plain ground). */
  idle?: number;
}

export const SOIL_LAYER = 'soil';
export const CROP_OBJECT = 'crop';
export const CROP_BEHAVIOR = 'crop';
export const LOG_BEHAVIOR = 'crop_log';
export const FLUME_BEHAVIOR = 'flume';
export const CHIME_BEHAVIOR = 'scare_chime';
export const SPRING_BEHAVIOR = 'farm_spring';

/** Dry, empty nights before tilled soil may revert (then 50 % per night). */
export const SOIL_REVERT_NIGHTS = 3;
/** Consecutive harvests within this many seconds climb the pitch ladder `harvest.pop.0..7`. */
export const HARVEST_LADDER_SECONDS = 1.1;
/** Farming level from which the hover card shows exact days to ripe. */
export const DAYS_HINT_LEVEL = 1;

/** Per-player farming store (`farming.player`): water left in the kettle-can (null = full). */
export interface FarmPlayerState { water: number | null }

export interface CropInfo {
  crop: string;
  name: string;
  kind: string;
  stage: number;
  stages: number;
  ripe: boolean;
  dead: boolean;
  picked: boolean;
  dormant: boolean;
  /** Days until ripe (null when dead/dormant). */
  daysLeft: number | null;
  watered: boolean;
  flooded: boolean;
  needsWater: boolean;
}

export interface SoilInfo {
  tilled: boolean;
  watered: boolean;
  paddy: boolean;
  flooded: boolean;
  fert: string | null;
  crop: CropInfo | null;
}

/** Extra pest protection provider (ranching: ducks on paddies). Returns 0..1 for a tile. */
export type PestProtector = (mapId: string, tx: number, ty: number) => number;

declare module '@/core/apis' {
  interface FarmingApi {
    /** (authority) Till a tile (tillable terrain, nothing on it). */
    till(mapId: string, tx: number, ty: number): boolean;
    /** Crop on a tile (crop objects and planted mushroom logs), or null. */
    cropAt(mapId: string, tx: number, ty: number): CropInfo | null;
    /** Everything a tooltip needs about a tile, or null for plain ground. */
    soilInfo(mapId: string, tx: number, ty: number): SoilInfo | null;
    /** 0..1 protection from pests (scare-chimes count fully; ranching adds ducks via addPestProtector). */
    pestProtection(mapId: string, tx: number, ty: number): number;
    addPestProtector(fn: PestProtector): Unsub;
    /** A flume object at this tile currently carries water. */
    isFlowing(mapId: string, tx: number, ty: number): boolean;
    /** A paddy tile whose paddy area is fed by water / a flowing flume or sluice. */
    isFlooded(mapId: string, tx: number, ty: number): boolean;
    /** (authority) Recompute flume networks of a map now (normally automatic on change). */
    recompute(mapId: string): void;
    /** (authority, debug) Grow every crop on a map by n nights (water assumed). */
    growAll(mapId: string, nights?: number): void;
  }
}
