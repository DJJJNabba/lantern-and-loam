/** Fishing, foraging, mining and combat schemas. Owner: orchestrator; owning system agents may extend additively. */
import type { Season, Weather } from '../types';
import type { Condition, Drop } from './common';

export interface FishDef {
  /** Same as the fish's item id. */
  id: string;
  /** Water kinds it lives in (TerrainDef.water): 'river' | 'lake' | 'pond' | 'spring' | 'cave' | 'paddy' | 'tarn_deep'. */
  waters: string[];
  /** Restrict to specific map ids / regions if set. */
  maps?: string[];
  seasons: Season[] | 'all';
  /** Active time windows, minutes since midnight. Omit = any time. */
  time?: [number, number][];
  weather?: Weather[];
  /** Spawn weight (rarer = lower). */
  weight: number;
  /** 1..100, drives the fishing minigame. */
  difficulty: number;
  /** Fight pattern: 'steady' | 'darter' | 'diver' | 'leaper' | 'bulldog' | 'phantom'. */
  pattern: string;
  /** Length range in cm (shown in the almanac). */
  size: [number, number];
  minSkill?: number;
  legendary?: boolean;
  xp: number;
}

/** Where wild items appear. */
export interface ForageDef {
  /** Item id spawned (also registry id; add a suffix if one item has several rules: 'chestnut@forest'). */
  id: string;
  item: string;
  /** Region ids or map ids. */
  where: string[];
  seasons: Season[];
  /** Terrain ids it may appear on. */
  on?: string[];
  /** Relative spawn weight. */
  weight: number;
  when?: Condition;
  /** Foraging xp. */
  xp?: number;
  /** In-world object def to place (default 'forage.<item>', drawn with the item icon). */
  object?: string;
}

/** Breakable resource node: rocks, ore veins, gem clusters, logs, stumps, weeds. */
export interface NodeDef {
  /** Object def id, e.g. 'node.copper'. */
  id: string;
  name: string;
  tool: 'pickaxe' | 'axe' | 'sickle';
  /** Minimum tool tier. */
  tier?: number;
  hp: number;
  drops: Drop[];
  xp?: { skill: string; amount: number };
  /** Mine biome ids / floors where it generates, with weight. */
  spawn?: { biome?: string[]; floors?: [number, number]; weight: number }[];
}

export interface MonsterDef {
  id: string;
  name: string;
  /** Sprite sheet id, default `monster.<id>`. */
  sprite?: string;
  hp: number;
  damage: number;
  defense?: number;
  /** World px per second. */
  speed: number;
  xp: number;
  /** AI archetype implemented by the combat system: 'wander' | 'chase' | 'hop' | 'ranged' | 'burrow' | 'swoop' | 'charge' | 'haunt' | 'boss'. */
  ai: string;
  /** Extra AI tuning. */
  aiProps?: Record<string, number | string | boolean>;
  aggro?: number;
  flying?: boolean;
  /** Collider size in px [w, h]. */
  size?: [number, number];
  drops: Drop[];
  /** Mine biomes / floor range where it spawns, with weight. */
  spawn?: { biome?: string[]; floors?: [number, number]; weight: number; when?: Condition }[];
  boss?: boolean;
  /** Bestiary text. */
  lore?: string;
}

/** A band of mine floors sharing a look, hazards and spawn tables. */
export interface BiomeDef {
  id: string;
  name: string;
  floors: [number, number];
  /** Terrain ids. */
  floor: string;
  wall: string;
  music?: string;
  ambient?: [number, number, number];
  /** Free-form generator tuning (room density, water, darkness ...). */
  gen?: Record<string, number | string | boolean>;
  description?: string;
}
