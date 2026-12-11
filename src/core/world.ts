/**
 * World contract: maps, terrain, objects, entities, collision, pathfinding, interaction dispatch.
 * Owner: orchestrator. The world agents may ADD optional members, never rename/remove.
 *
 * MULTIPLAYER RULES (apply to every caller):
 *  - The world is authoritative on the host (or solo). EVERY mutation goes through the mutator methods below, which
 *    journal an op that is replicated to guests. Never mutate `obj.state`, `entity.data` or map arrays directly -
 *    they are frozen in dev builds.
 *  - Mutators throw on guests. Player intent reaches the authority through actions (see net.ts).
 *  - Simulation must work on ANY loaded map, not only `world.current` (players can be on different maps).
 */
import type { Dir, Json, PlayerId, Rect, TilePos, Unsub, Vec2 } from './types';
import type { LightSpec } from './schema/common';
import type { MapDef, ObjectDef, TerrainDef } from './schema/world';
import type { ItemDef, ToolKind } from './schema/item';
import type { IRenderer, Layer } from './render';
import type { Game } from './game';
import type { IPlayer } from './player';

// ---------------------------------------------------------------- objects

/** A placed object instance. `state` is JSON and readonly: change it with `map.patchObject`. */
export interface WorldObject {
  readonly uid: number;
  /** ObjectDef id. */
  readonly type: string;
  readonly mapId: string;
  /** Top-left tile of the footprint. */
  readonly tx: number;
  readonly ty: number;
  readonly state: Readonly<Record<string, Json>>;
  /** Placed by `MapDef.build` (world agent; saved + replicated). Drives `IMap.isProtected`. */
  readonly builtin?: boolean;
}

/** How an object should currently be drawn (returned by a behaviour's `view`, else derived from the ObjectDef). */
export interface ObjectView {
  sprite?: string;
  frame?: number;
  /** Named animation on the sprite, played on world time. */
  anim?: string;
  pal?: string | number;
  light?: LightSpec | null;
  /** Extra sprites drawn with the object (e.g. item on a machine, fruit on a tree): offsets in px from the anchor. */
  extras?: { sprite: string; frame?: number; dx: number; dy: number; layer?: Layer; pal?: string | number; bob?: boolean }[];
  /** Squash/stretch + shake hooks for juice. */
  scaleX?: number;
  scaleY?: number;
  hidden?: boolean;
}

/**
 * Behaviour shared by all objects whose ObjectDef.behavior equals `id`. Hooks marked (authority) run only on the
 * host/solo. Hooks receive the acting player where relevant - never use `game.player` inside them.
 */
export interface ObjectBehavior {
  id: string;
  /** (authority) After placement; set initial state via `map.patchObject`. */
  onPlace?(obj: WorldObject, game: Game, by?: IPlayer): void;
  /** (authority) Player pressed interact on it. Return true if handled. */
  onInteract?(obj: WorldObject, ctx: UseCtx): boolean | void;
  /** (authority) Player used a tool/item on it. Return true if handled. */
  onUse?(obj: WorldObject, ctx: UseCtx): boolean | void;
  /** (authority) Overnight step. */
  onDayEnd?(obj: WorldObject, game: Game): void;
  /** (authority) Every 10 in-game minutes (only for behaviours that set `ticks: true`). */
  onTick?(obj: WorldObject, game: Game, minutes: number): void;
  ticks?: boolean;
  /** (authority) Before removal; return drops etc. */
  onRemove?(obj: WorldObject, game: Game, by?: IPlayer): void;
  /** (all clients) Whether it currently blocks movement. Default: ObjectDef.solid. */
  solid?(obj: WorldObject, def: ObjectDef): boolean;
  /** (all clients) How to draw it right now. Pure function of state/time. */
  view?(obj: WorldObject, def: ObjectDef, game: Game): ObjectView | null;
  /** (all clients) Interaction verb for the prompt bubble, or null if not interactable now. */
  prompt?(obj: WorldObject, def: ObjectDef, game: Game, player: IPlayer): string | null;
  /** (all clients) Local reaction when replicated state changes (play fx/sfx). */
  onStateChange?(obj: WorldObject, prev: Readonly<Record<string, Json>>, game: Game): void;
}

// ---------------------------------------------------------------- entities

/** A free-moving thing: players, NPCs, animals, monsters, item drops, critters. Position is the FEET point in world px. */
export interface Entity {
  readonly id: number;
  /** EntityKind id: 'player','npc','animal','monster','drop','critter', ... */
  readonly kind: string;
  mapId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Dir;
  /** Collider box centred on x, bottom at y. */
  w: number;
  h: number;
  /** Blocks other solid entities. */
  solid: boolean;
  /** Current sprite sheet + animation + animation clock (seconds). */
  sprite: string;
  anim: string;
  animTime: number;
  /** Replicated JSON data (hp, def id, owner ...). Change with `world.patchEntity`. */
  readonly data: Readonly<Record<string, Json>>;
  /** Local-only scratch (never replicated or saved): tweens, AI caches. */
  local: Record<string, unknown>;
  /** Saved with the world (false for monsters, drops, critters by default). */
  persistent: boolean;
}

export interface EntityKind {
  id: string;
  /** (authority) Fixed-step simulation. */
  simulate?(e: Entity, dt: number, game: Game): void;
  /** (all clients) Per-frame visual update (advance animTime, pick anim). */
  animate?(e: Entity, dt: number, game: Game): void;
  /** (all clients) Custom drawing. Default: draws `sprite`/`anim` with a blob shadow. */
  draw?(e: Entity, r: IRenderer, game: Game): void;
  /** (authority) */
  onInteract?(e: Entity, ctx: UseCtx): boolean | void;
  onUse?(e: Entity, ctx: UseCtx): boolean | void;
  /** (all clients) */
  prompt?(e: Entity, game: Game, player: IPlayer): string | null;
  light?(e: Entity, game: Game): LightSpec | null;
  /** Position replication: 'authority' (host simulates, guests interpolate) or 'owner' (the owning client moves it: players). */
  netMove?: 'authority' | 'owner';
}

// ---------------------------------------------------------------- maps

export interface Warp {
  /** Trigger area in tiles. */
  area: Rect;
  to: { map: string; spot?: string; tx?: number; ty?: number; facing?: Dir };
  /** walk = triggers on touch; door = requires interact and plays a door sound. */
  kind: 'walk' | 'door';
  /** Shared flag required to pass (else `lockedText` is shown). */
  requires?: string;
  lockedText?: string;
}

export interface Zone { id: string; area: Rect; props?: Record<string, Json> }
export interface Spot { name: string; tx: number; ty: number; facing?: Dir }

/** Context handed to MapDef.build. */
export interface MapBuildCtx {
  /** Instance key for template maps ('12' for mine floor 12), else ''. */
  key: string;
  /** Extra parameters supplied by whoever instantiated a template map. */
  params: Record<string, Json>;
  game: Game;
}

/**
 * Deterministic map painter handed to MapDef.build. Coordinates are tiles. Terrain ids come from content.terrains.
 * Higher-level helpers keep map files short and readable.
 */
export interface MapBuilder {
  readonly width: number;
  readonly height: number;
  /** Seeded rng: the ONLY allowed source of randomness in build(). */
  readonly rng: { next(): number; int(min: number, max: number): number; pick<T>(a: readonly T[]): T; chance(p: number): boolean };

  fill(terrain: string): void;
  set(tx: number, ty: number, terrain: string): void;
  get(tx: number, ty: number): string;
  rect(terrain: string, x: number, y: number, w: number, h: number): void;
  ellipse(terrain: string, cx: number, cy: number, rx: number, ry: number): void;
  poly(terrain: string, points: [number, number][]): void;
  /** Stroke a path through points with a width in tiles; `wobble` adds organic irregularity. */
  path(terrain: string, points: [number, number][], width?: number, wobble?: number): void;
  /** Organic blob/patches using value noise inside a rect. */
  patches(terrain: string, area: Rect, opts?: { scale?: number; threshold?: number; on?: string[] }): void;
  /** Paint from ASCII rows using a legend char -> terrain id (unknown chars / ' ' are skipped). */
  ascii(rows: string[], legend: Record<string, string>, ox?: number, oy?: number): void;
  /** Replace `from` terrain with `to` inside an area. */
  replace(from: string, to: string, area?: Rect): void;

  /** Place an object (ObjectDef id) with its top-left footprint tile at tx,ty. Returns false if blocked. */
  object(type: string, tx: number, ty: number, state?: Record<string, Json>): boolean;
  /** Scatter objects randomly. `types` may carry weights. */
  scatter(types: string | (string | [string, number])[], area: Rect, opts: { density: number; on?: string[]; avoid?: Rect[]; spacing?: number }): number;
  /** Non-interactive, non-solid decoration sprite (pebbles, flowers, grass tufts): cheap and not saved. */
  decor(sprite: string, tx: number, ty: number, opts?: { layer?: Layer; frame?: number; dx?: number; dy?: number; sway?: number }): void;
  scatterDecor(sprites: string | string[], area: Rect, opts: { density: number; on?: string[]; sway?: number; layer?: Layer }): number;

  warp(w: Warp): void;
  spot(name: string, tx: number, ty: number, facing?: Dir): void;
  zone(id: string, area: Rect, props?: Record<string, Json>): void;
  light(tx: number, ty: number, light: LightSpec): void;
  /** True if no solid terrain/object occupies the tile. */
  isFree(tx: number, ty: number): boolean;
}

/** A live map instance. */
export interface IMap {
  readonly id: string;
  readonly def: MapDef;
  readonly width: number;
  readonly height: number;
  readonly seed: number;

  // --- terrain
  terrainAt(tx: number, ty: number): string;
  inBounds(tx: number, ty: number): boolean;
  /** (authority) Change terrain at runtime (digging a paddy, bridging). */
  setTerrain(tx: number, ty: number, terrain: string): void;

  // --- per-tile data layers owned by systems (e.g. 'soil'): sparse, JSON, saved + replicated
  getTile<T = Json>(layer: string, tx: number, ty: number): T | undefined;
  /** (authority) Set or clear (undefined) a tile data value. */
  setTile(layer: string, tx: number, ty: number, value: Json | undefined): void;
  /** Iterate all tiles carrying data in a layer. */
  tiles<T = Json>(layer: string): Iterable<{ tx: number; ty: number; value: T }>;

  // --- objects
  objectAt(tx: number, ty: number): WorldObject | undefined;
  object(uid: number): WorldObject | undefined;
  objectsIn(area: Rect): WorldObject[];
  objectsOf(typeOrBehavior: string): WorldObject[];
  canPlace(type: string, tx: number, ty: number): boolean;
  /** (authority) */
  placeObject(type: string, tx: number, ty: number, state?: Record<string, Json>, by?: IPlayer): WorldObject | null;
  /** (authority) Shallow-merge into state (a key set to undefined is deleted). */
  patchObject(obj: WorldObject | number, patch: Record<string, Json | undefined>): void;
  /** (authority) */
  removeObject(obj: WorldObject | number, by?: IPlayer): void;

  // --- collision / queries
  /** Terrain or a solid object blocks this tile. */
  isSolid(tx: number, ty: number): boolean;
  isWater(tx: number, ty: number): boolean;
  /** Walkable and free of solid objects. */
  isFree(tx: number, ty: number): boolean;

  // --- static features
  readonly warps: readonly Warp[];
  readonly zones: readonly Zone[];
  spot(name: string): Spot | undefined;
  readonly spots: readonly Spot[];
  zonesAt(tx: number, ty: number): Zone[];

  // --- entities on this map
  readonly entities: readonly Entity[];

  // --- optional extensions (world agent)
  /** Template instance key ('' for normal maps) and the params it was built with. */
  readonly key?: string;
  readonly params?: Readonly<Record<string, Json>>;
  /** Cosmetic decorations placed by the builder (view-only; not saved or replicated; identical on every client). */
  readonly decor?: readonly Decor[];
  /** Static lights placed by the builder. */
  readonly lights?: readonly MapLight[];
  /** Increments on every terrain / tile-data / object change (cheap cache key for views). */
  readonly version?: number;
  /** Resolved TerrainDef at a tile (void def out of bounds). */
  terrainDef?(tx: number, ty: number): TerrainDef;
  /** Whether a placed object currently blocks movement (behaviour `solid()` override, else ObjectDef.solid). */
  objectSolid?(obj: WorldObject): boolean;
  /** Zone by id. */
  zone?(id: string): Zone | undefined;
  /**
   * Map-built fixture players may not pick up / push / destroy (ARCHITECTURE §12). `removeObject(obj, player)` throws
   * a `ProtectedError` (ActionError code 'protected') for these; check first with `canPlayerRemove`.
   */
  isProtected?(obj: WorldObject | number): boolean;
  /** Whether a player may remove (pick up, break, fell) this object. */
  canPlayerRemove?(obj: WorldObject | number, player?: IPlayer | null): boolean;
  /** Object an interaction aimed at (tx, ty) reaches: the tile's object, else a `wall` piece on the wall tile above. */
  targetObjectAt?(tx: number, ty: number): WorldObject | undefined;
}

/** A cosmetic decoration placed by `MapBuilder.decor`: sprite anchor in world px (tile bottom-centre + dx/dy). */
export interface Decor { sprite: string; x: number; y: number; layer?: Layer; frame?: number; sway?: number }
/** A static map light placed by `MapBuilder.light` (centre of the tile + light.dx/dy). */
export interface MapLight { tx: number; ty: number; light: LightSpec }

/** Full JSON state of one live map instance (multiplayer join / map subscribe). See `IWorld.snapshotMap`. */
export interface MapSnapshot {
  v: 1;
  id: string;
  /** Map seed used by build(). */
  seed: number;
  params: Record<string, Json>;
  nextUid: number;
  /** Terrain as an id palette + run-length pairs [paletteIndex, count, ...] in row-major order. */
  terrain: { ids: string[]; rle: number[] };
  /** layer -> flat [tx, ty, value, tx, ty, value, ...]. */
  tiles: Record<string, Json[]>;
  /** `builtin` = placed by the map build (omitted when false). */
  objects: { uid: number; type: string; tx: number; ty: number; state: Record<string, Json>; builtin?: boolean }[];
  entities: Record<string, Json>[];
}

/** Transition runner installed by the view: play the out-effect, call `swap()` (moves the player + switches map), play the in-effect. */
export type WorldTransition = (kind: 'fade' | 'none' | 'door', swap: () => void, info: { from: string | null; to: string }) => Promise<void>;

export interface PathOpts { maxSteps?: number; allowAdjacent?: boolean; avoidEntities?: boolean }

export interface IWorld {
  /** The map the LOCAL player is viewing. View/UI use only. */
  readonly current: IMap;
  /** Get (instantiating if needed) a map by id. Template instances: 'mine:12'. */
  map(id: string, params?: Record<string, Json>): IMap;
  hasMap(id: string): boolean;
  /** Maps currently instantiated. */
  loaded(): IMap[];
  /** (authority) Drop a template instance (mine floors when empty). */
  unload(id: string): void;

  readonly behaviors: { register(b: ObjectBehavior): void; get(id: string): ObjectBehavior | undefined };
  readonly entityKinds: { register(k: EntityKind): void; get(id: string): EntityKind | undefined };
  objectDef(type: string): ObjectDef;

  // --- entities
  /** (authority) */
  spawn(init: { kind: string; mapId: string; x: number; y: number; sprite?: string; anim?: string; facing?: Dir; w?: number; h?: number; solid?: boolean; data?: Record<string, Json>; persistent?: boolean }): Entity;
  /** (authority) */
  despawn(e: Entity | number): void;
  /** (authority) Shallow-merge into entity.data. */
  patchEntity(e: Entity | number, patch: Record<string, Json | undefined>): void;
  /** (authority, or owner for 'owner' kinds) Move an entity to another map/position. */
  teleport(e: Entity, mapId: string, x: number, y: number, facing?: Dir): void;
  entity(id: number): Entity | undefined;
  entitiesNear(mapId: string, x: number, y: number, radius: number, kind?: string): Entity[];
  /** Move with tile + object + solid-entity collision and wall sliding. Returns the actual displacement. */
  move(e: Entity, dx: number, dy: number, opts?: { ignoreEntities?: boolean; flying?: boolean }): Vec2;
  /** A* over tiles. Returns tile path excluding the start, or null. */
  findPath(mapId: string, from: TilePos, to: TilePos, opts?: PathOpts): TilePos[] | null;
  /** Shortest chain of maps via warps (for NPC travel): list of { map, warp } hops, or null. */
  findRoute(fromMap: string, toMap: string): { map: string; warp: Warp }[] | null;

  /** Move the LOCAL player's view to a map (with a fade). Resolves when the new map is visible. */
  travel(mapId: string, to: { spot?: string; tx?: number; ty?: number; facing?: Dir }, opts?: { transition?: 'fade' | 'none' | 'door' }): Promise<void>;

  // --- interaction dispatch (see player.ts for UseCtx): entity -> object -> tile handlers, first to return true wins
  /** Register a handler for using a TOOL kind on a tile (hoe on ground, can on water ...). */
  onTool(kind: ToolKind, handler: UseHandler, priority?: number): Unsub;
  /** Register a handler for using a non-tool ITEM (seeds, placeables, food) selected by predicate. */
  onItem(match: (def: ItemDef) => boolean, handler: UseHandler, priority?: number): Unsub;
  /** Register a handler for the bare-hands/interact button on a tile with no interactable entity/object. */
  onInteract(handler: UseHandler, priority?: number): Unsub;
  /** (authority) Run the dispatch for a use/interact request. Called by the player system's actions. */
  dispatchUse(ctx: UseCtx): boolean;
  dispatchInteract(ctx: UseCtx): boolean;

  // --- rendering hooks (all clients)
  /** Draw extra world-space things each frame (soil overlays, selection markers ...). */
  addDrawHook(fn: (map: IMap, r: IRenderer, visible: Rect) => void, order?: number): Unsub;
  /** Change notifications (all clients), e.g. to play fx when a replicated object changes. */
  onChange(fn: (op: WorldOp) => void): Unsub;

  // --- optional extensions (world agent)
  /** World seed (maps are built from hash(seed, mapId)). */
  readonly seed?: number;
  /** Set the world seed (guests: from the host's snapshot). Does not rebuild maps already loaded. */
  setSeed?(seed: number): void;
  /** Ops produced by authority mutators, in order (for replication). Not fired for `applyRemote`. */
  onOp?(fn: (op: WorldOp) => void): Unsub;
  /** (guest) Apply an op received from the host. Notifies onChange listeners. */
  applyRemote?(op: WorldOp): void;
  /** Full JSON state of a loaded map (instantiating it if needed). */
  snapshotMap?(id: string): MapSnapshot;
  /** Replace (or create) a map instance from a snapshot. Emits 'map:loaded'. */
  hydrateMap?(snapshot: MapSnapshot): IMap;
  /** Install the view's transition runner used by `travel` (null restores the instant default). */
  setTransition?(fn: WorldTransition | null): void;
  /** Draw hooks registered with addDrawHook, sorted by order (for the world view). */
  drawHooks?(): readonly { fn: (map: IMap, r: IRenderer, visible: Rect) => void; order: number }[];
  /** Override which entity `current`/`travel` treat as the local player (default: game.player.entity). */
  setLocalEntity?(e: Entity | null): void;
  /** Resolved TerrainDef by id (unknown ids resolve to plain ground). */
  terrainDef?(id: string): TerrainDef;
  /** Movement speed multiplier of the terrain under a world point (mud 0.8 ...). */
  speedAt?(mapId: string, x: number, y: number): number;
  /**
   * Estimated walking cost in TILES between two named places on a map (spot names or `warp:<i>` / `warp:<mapId>`),
   * from a cached route skeleton (built once per map, no map instance kept). null = unreachable / unknown.
   */
  routeCost?(mapId: string, from: string, to: string): number | null;
  /** Keep a loaded map from idle unloading (`reason` null = release that reason). */
  setKeepAlive?(mapId: string, reason: string, keep?: boolean): void;
}

export type UseHandler = (ctx: UseCtx) => boolean | void;

/** Context of one "use" or "interact" request, always evaluated on the authority. */
export interface UseCtx {
  game: Game;
  /** The acting player (NOT necessarily the local one). */
  player: IPlayer;
  map: IMap;
  /** Target tile and the precise world point aimed at. */
  tx: number;
  ty: number;
  px: number;
  py: number;
  facing: Dir;
  /** Held stack and its def (null for bare hands / interact). */
  stack: { id: string; qty: number; quality?: number; meta?: Record<string, Json> } | null;
  item: ItemDef | null;
  /** Tool kind if the held item is a tool. */
  tool: ToolKind | null;
  /** Charge level 0..n from holding the button (area tools). */
  charge: number;
  /** Object / entity at the target, if any. */
  object?: WorldObject;
  entity?: Entity;
}

/** Journal of world mutations (replication + change listeners). */
export type WorldOp =
  | { op: 'terrain'; map: string; tx: number; ty: number; terrain: string }
  | { op: 'tile'; map: string; layer: string; tx: number; ty: number; value: Json | undefined }
  | { op: 'obj+'; map: string; obj: { uid: number; type: string; tx: number; ty: number; state: Record<string, Json> } }
  | { op: 'obj~'; map: string; uid: number; patch: Record<string, Json | undefined> }
  | { op: 'obj-'; map: string; uid: number }
  | { op: 'ent+'; map: string; ent: Record<string, Json> }
  | { op: 'ent~'; id: number; patch: Record<string, Json | undefined> }
  | { op: 'ent-'; id: number }
  | { op: 'ent>'; id: number; map: string; x: number; y: number };

export interface ICamera {
  /** Centre in world px. */
  x: number;
  y: number;
  /** Entity to follow (default: local player). */
  follow(e: Entity | null, opts?: { snap?: boolean }): void;
  /** Temporarily look at a point (cutscenes). */
  panTo(x: number, y: number, seconds: number): Promise<void>;
  /** Visible world rect. */
  readonly bounds: Rect;
  shake(intensity: number, seconds?: number): void;
  /** Players currently on a given map (for interest management). */
  playersOn?(mapId: string): PlayerId[];
}
