/**
 * Public types of the combat system (id `combat`) + declaration merging for SystemApis and GameEvents.
 * Read README.md for the API in words.
 */
import type { IPlayer } from '@/core/player';
import type { Json, PlayerId } from '@/core/types';
import type { Entity } from '@/core/world';

export type Family = 'blade' | 'staff' | 'sickle' | 'mallet' | 'tool' | 'fist';

/** Arguments of the `combat.swing` action (sent by the swinging client at impact time). */
export interface SwingArgs {
  /** Aim angle in radians (0 = east, +y = south). Clamped to ±70° of the facing. */
  ang?: number;
  /** Combo step 0..2 (blades). */
  combo?: number;
  /** Mallet charge 0..1. */
  charge?: number;
  /** Client-side position of the swinger (used if within 28 px of the authority's copy). */
  x?: number;
  y?: number;
  /** Item the client believes it swung (must match the held stack; otherwise the held stack wins). */
  item?: string | null;
}

export interface SwingHit { id: number; monster: string; dmg: number; crit: boolean; kill: boolean }
export interface SwingResult { hits: SwingHit[]; family: Family }

export interface PlayerDownInfo { player: IPlayer; mapId: string; by: string | null }

export interface PopulateOpts {
  /** Depths floor number (1..60). Read from `depths:<n>` map ids when omitted. */
  floor?: number;
  /** Biome id; derived from the floor when omitted. */
  biome?: string;
  /** Spawn points in world px (feet). Default: `depths.spawnPoints(mapId)` if the depths system has it, else random free floor tiles. */
  points?: { x: number; y: number }[];
  /** Number of regulars to spawn (default: biome gen.monsters + 1 per 2 floors into the biome). */
  budget?: number;
  /** Allow spawning on waypoint floors (default false: floors 5, 15, 25 … get no regulars). */
  force?: boolean;
}

export interface CombatApi {
  /** (authority) Spawn a monster by MonsterDef id on any map. Returns the entity or null for unknown ids. */
  spawn(mapId: string, monsterId: string, x: number, y: number, opts?: { echo?: boolean; data?: Record<string, Json> }): Entity | null;
  /** (authority) Fill a Depths floor with regulars (or its boss on floors 10/20/…/60). Idempotent per map instance. */
  populate(mapId: string, opts?: PopulateOpts): Entity[];
  /** Turn off the automatic population of `depths:<n>` maps on load (the depths system then calls `populate`). */
  setAutoPopulate(on: boolean): void;
  /** (authority) Register a handler for a player whose health reached 0. Without any handler the player staggers back to 50%. */
  onPlayerDown(fn: (info: PlayerDownInfo) => void): () => void;
  /** (authority) Hurt a player with monster-style damage (defense, i-frames, knockback, thorns, last_ember). */
  hurtPlayer(player: IPlayer, damage: number, from: { x: number; y: number; monster?: string; kind?: 'melee' | 'projectile' | 'hazard'; knock?: number }): number;
  /** (authority) Apply a status: 'slow' (value = speed mult), 'burn', 'blind', 'drowsy' for `seconds`. */
  applyStatus(player: IPlayer, status: 'slow' | 'burn' | 'blind' | 'drowsy', seconds: number, value?: number): void;
  /** Live monsters (kind `monster`, not dying) on a map. */
  monsters(mapId: string): Entity[];
  /** Gear/held effect ids active for a player ('glow', 'thorns', …). */
  effects(player: IPlayer): Set<string>;
  /** Combat skill level (0 without the skills system). */
  combatLevel(player: IPlayer): number;
  /** Debug: invulnerable players (authority). */
  setGodmode(player: PlayerId, on: boolean): void;
}

declare module '@/core/game' {
  interface SystemApis { combat: CombatApi }
}

declare module '@/core/events' {
  interface GameEvents {
    /** (authority) A boss fell (or the Delving Dream was calmed). `echo` = a repeat visit (reduced rewards, flag already set). */
    'combat:bossDefeated': { boss: string; mapId: string; x: number; y: number; echo: boolean; players: PlayerId[] };
    /** (authority) The last regular on a populated floor died (depths may reveal the stairs where it fell). */
    'combat:floorCleared': { mapId: string; x: number; y: number };
    /** (authority) A player's health reached 0 (also passed to `onPlayerDown` handlers). */
    'combat:playerDown': { player: PlayerId; mapId: string; by: string | null };
  }
}
