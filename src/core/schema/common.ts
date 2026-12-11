/** Shared schema building blocks. OWNED BY THE ORCHESTRATOR. */
import type { Json, RGB, Season, Weather } from '../types';

/**
 * Declarative condition, evaluated by `game.conditions.test(cond, player?)`.
 * All listed fields must hold (logical AND). Per-player fields (hearts, hasItem, skill) use the given player.
 */
export interface Condition {
  season?: Season | Season[];
  /** Day of season, exact or inclusive [min, max]. */
  day?: number | [number, number];
  /** 0 = Mon .. 6 = Sun. */
  dayOfWeek?: number | number[];
  /** Year >= value, or inclusive [min, max]. */
  year?: number | [number, number];
  /** Minutes since midnight, inclusive [from, to). */
  time?: [number, number];
  weather?: Weather | Weather[];
  map?: string | string[];
  /** Shared flags that must be set / unset. */
  flag?: string | string[];
  notFlag?: string | string[];
  /** Friendship hearts with an NPC (0..10). */
  hearts?: { npc: string; min?: number; max?: number };
  hasItem?: { id: string; qty?: number };
  skill?: { id: string; min: number };
  quest?: { id: string; state: 'not_started' | 'active' | 'done' };
  /** Random chance 0..1 (rolled on the authority rng). */
  chance?: number;
  /** Custom predicate registered with `game.conditions.register(id, fn)`. */
  custom?: { id: string; args?: Json };
  all?: Condition[];
  any?: Condition[];
  not?: Condition;
}

/** One entry of a drop table. */
export interface Drop {
  item: string;
  qty?: number | [number, number];
  /** 0..1, default 1. */
  chance?: number;
  when?: Condition;
}

export type Reward =
  | { type: 'money'; amount: number }
  | { type: 'item'; id: string; qty?: number; quality?: 0 | 1 | 2 | 3 }
  | { type: 'friendship'; npc: string; points: number }
  | { type: 'recipe'; id: string }
  | { type: 'flag'; flag: string }
  | { type: 'xp'; skill: string; amount: number }
  | { type: 'mail'; id: string };

/** An ingredient / requirement: a specific item id, or any item carrying a tag. */
export interface Ingredient { id?: string; tag?: string; qty: number }

/** Static light attached to an object, entity or map. Radius in world px. */
export interface LightSpec {
  radius: number;
  color: RGB;
  intensity?: number;
  /** 0..1 flame-like flicker. */
  flicker?: number;
  /** Offset from the anchor, world px. */
  dx?: number;
  dy?: number;
  /** When the light is on. Default 'dark' (dusk..dawn and gloomy weather / indoors). */
  on?: 'always' | 'dark';
}

/** A timed stat modifier (from food, tea, hot springs, charms). */
export interface BuffSpec {
  /** e.g. 'speed', 'luck', 'farming', 'fishing', 'foraging', 'mining', 'combat', 'maxEnergy', 'defense', 'attack', 'magnet', 'warmth'. */
  stat: string;
  amount: number;
  /** In-game minutes. */
  minutes: number;
}
