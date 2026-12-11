/**
 * Per-client runtime of world-basics: LOCAL cosmetic scratch only (flare timers, door animation timers, cached
 * object lists). No gameplay state lives here - that is in world object state and the `worldBasics` player store.
 */
import type { Game } from '@/core/game';
import type { ObjectDef } from '@/core/schema/world';
import type { IPlayer } from '@/core/player';
import type { IMap, UseCtx, WorldObject } from '@/core/world';
import { isIndoor, lightSeed, type LightEnv } from './schedule';
import type { UiMsg } from './util';

export interface TravelMsg { player: string; map: string; spot?: string; tx?: number; ty?: number; facing?: 'up' | 'down' | 'left' | 'right'; sfx?: string }

/** A system's say over `building` objects (doors of runtime buildings, hatches ...): first non-null answer wins. */
export interface BuildingHookDef {
  /** (authority) Interact on any tile of the building; true = handled. */
  interact?(o: WorldObject, ctx: UseCtx): boolean | null | undefined;
  /** (authority) Use an item/tool on any tile of the building; true = handled. */
  use?(o: WorldObject, ctx: UseCtx): boolean | null | undefined;
  /** (all clients) Prompt for the tile the player aims at; null = no opinion. */
  prompt?(o: WorldObject, def: ObjectDef, player: IPlayer): string | null | undefined;
}

export class Runtime {
  /** Code hooks other systems add to the `building` behaviour (registrations, not gameplay state). */
  readonly buildingHooks: BuildingHookDef[] = [];
  /** `${map}:${uid}` -> game.now when the light came on (ignite flare). */
  readonly litAt = new Map<string, number>();
  /** `${map}:${uid}` -> last observed lit state (diffing for ignite sfx/fx). */
  readonly litSeen = new Map<string, boolean>();
  /** `${map}:${uid}` -> game.now when a door was opened (brief open animation). */
  readonly doorAt = new Map<string, number>();
  /** Chimney puff timers. */
  readonly smokeT = new Map<string, number>();
  /** Cached lists per behaviour for the current map. */
  private cacheKey = '';
  private cache = new Map<string, WorldObject[]>();
  /** Senders (set in init). */
  sendUi: (m: UiMsg, to?: { player?: string }) => void = () => {};
  sendTravel: (m: TravelMsg, to?: { player?: string }) => void = () => {};
  /** Invoker of the `wb.stand` action. */
  stand: () => Promise<unknown> = async () => undefined;
  /** Resolves the `sit.<dir>` animation of a player sheet (players module), or null without it. */
  sitPose: ((sheet: string, dir: 'up' | 'down' | 'left' | 'right') => unknown) | null = null;
  /** Local seat bookkeeping. */
  seatLocked = false;
  standRequested = 0;
  /** Area title card currently shown. */
  title: { text: string; sub: string; t: number } | null = null;
  lastOutdoor: string | null = null;

  private envCache: { now: number; map: string; env: LightEnv } | null = null;

  constructor(readonly game: Game) {}

  env(map: IMap | string): LightEnv {
    const g = this.game;
    const id = typeof map === 'string' ? map : map.id;
    const c = this.envCache;
    const now = (g as Partial<Game>).now ?? 0;
    if (c && c.map === id && c.now === now && c.env.minutes === g.clock.minutes) return c.env;
    let def;
    try { def = typeof map === 'string' ? g.world.map(map).def : map.def; } catch { def = undefined; }
    const env: LightEnv = { minutes: g.clock.minutes, season: g.clock.season, weather: g.clock.weather, indoor: isIndoor(def) };
    this.envCache = { now, map: id, env };
    return env;
  }

  seed(o: WorldObject): number { return lightSeed(o.mapId, o.tx, o.ty); }

  /** Objects of a behaviour on a map, cached per map version (cheap per-frame lookups for the current map). */
  objects(map: IMap, behavior: string): WorldObject[] {
    const key = `${map.id}#${map.version ?? 0}`;
    if (key !== this.cacheKey) { this.cacheKey = key; this.cache.clear(); }
    let l = this.cache.get(behavior);
    if (!l) { l = map.objectsOf(behavior); this.cache.set(behavior, l); }
    return l;
  }

  key(o: WorldObject): string { return `${o.mapId}:${o.uid}`; }

  spriteOf(def: ObjectDef): string { return def.sprite ?? `obj.${def.id}`; }

  hasAnim(def: ObjectDef, anim: string): boolean {
    try { return !!(this.game as Partial<Game>).sprites?.anim(this.spriteOf(def), anim); } catch { return false; }
  }

  frameCount(def: ObjectDef): number {
    try { return (this.game as Partial<Game>).sprites?.frames(this.spriteOf(def)).length ?? 0; } catch { return 0; }
  }
}
