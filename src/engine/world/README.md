# engine/world — the authoritative world model

Pure logic (no DOM, no drawing). `provider.ts` (order 40) installs `game.world` (`IWorld`, concrete class `World`),
runs entity `simulate` on the authority and `animate` on every client. Public entry: `@/engine/world` (index.ts).

## Mental model
- **Map instance** (`WorldMap`, `IMap`): built once per client by `MapDef.build(m, ctx)` with a seeded `MapBuilder`
  (`hash(world.seed, instanceId)`), then changed ONLY through mutators. Templates: `depths:12` (`ctx.key`, `ctx.params`).
- **Terrain**: indices into a world-wide table (`world.terrain`, defs `src/content/terrains`). **Tile layers**: sparse
  JSON per tile owned by a system (`map.setTile('soil', tx, ty, {...})`).
- **Objects**: `ObjectDef` data + behaviour code. One object per tile; `(tx,ty)` = top-left of the footprint.
  Per-map uids. `objectDef(type)` never throws (unknown ids → solid 1×1 placeholder, logged once).
- **Entities**: global ids, spatial hash per map; `data` frozen, changed via `patchEntity`; transient by default:
  player, monster, drop, critter. **Decor / lights / spots / zones / warps**: static output of build().

## Journal (replication seam)
Every mutator (`setTerrain`, `setTile`, `placeObject`, `patchObject`, `removeObject`, `spawn`, `despawn`,
`patchEntity`, `teleport`) builds a `WorldOp` and runs it through ONE `applyOp`, then fires `world.onOp` (authority
ops, for the net layer) and `world.onChange` (every client). Mutators throw on guests. `obj.state`/`entity.data`
are deep-frozen in dev. Net agent:
```ts
world.onOp((op) => send(JSON.stringify(encodeOp(op))));      // host  (encodeOp keeps `undefined` deletions)
world.applyRemote(decodeOp(JSON.parse(msg)));                 // guest (fires onChange, never onOp)
world.setSeed(hostSeed); world.hydrateMap(world_snapshot);    // join / subscribe: MapSnapshot is plain JSON
```
`hydrateMap` rebuilds decor from the snapshot seed, emits `'map:loaded'`. Movement is not journaled; `teleport`
journals `ent>` (guests may teleport their own `netMove: 'owner'` entity locally). Builder objects get exactly the
state you pass - `onPlace` runs only for runtime `placeObject`.

## MapBuilder cookbook
```ts
// src/content/maps/mill.ts
import type { MapDef } from '@/core/schema';
export default {
  id: 'mill', name: 'Old Mill', kind: 'outdoor', region: 'farm', width: 48, height: 32,
  build(m, ctx) {
    m.fill('grass'); m.patches('grass_lush', { x: 0, y: 0, w: 48, h: 32 }, { scale: 6, threshold: 0.55 });  // ~1/3
    m.path('water', [[0, 10], [20, 14], [47, 12]], 3, 1.2);            // river: width 3, organic wobble
    m.rect('bridge_wood', 22, 12, 2, 5); m.rect('terrace_wall', 0, 20, 48, 2); m.rect('stairs_stone', 30, 20, 2, 2);
    m.ellipse('water_pond', 10, 26, 4, 3);                              // centre tile + radii (tiles)
    m.ascii(['WWWW', 'WDWW'], { W: 'wall_wood', D: 'floor_wood' }, 36, 3);   // ' ' and unknown chars skipped
    m.path('path_stone', [[37, 5], [31, 19], [31, 31]], 1);              // width-1 paths are 4-connected
    m.object('lantern.post', 33, 18, { lit: false });                   // false if blocked
    m.scatter([['node.rock_small', 3], 'node.stump'], { x: 0, y: 22, w: 48, h: 10 },
      { density: 0.04, on: ['grass', 'grass_lush'], avoid: [{ x: 28, y: 20, w: 6, h: 12 }], spacing: 1 });
    m.scatterDecor(['decor.flower_white', 'decor.tuft'], { x: 0, y: 0, w: 48, h: 32 }, { density: 0.05, on: ['grass'], sway: 1 });
    m.warp({ area: { x: 47, y: 24, w: 1, h: 4 }, to: { map: 'terrace_road', spot: 'west' }, kind: 'walk', requires: 'mill_open' });
    m.spot('default', 31, 24, 'down'); m.zone('millpond', { x: 6, y: 23, w: 9, h: 7 }, { fish: 'pond' });
    if (m.rng.chance(0.3)) m.object('forage.glow', m.rng.int(2, 8), 28);  // ONLY m.rng for randomness
  },
} satisfies MapDef;
```
Coordinates are tiles; `scatter.density` = fraction of tiles tried, `scatterDecor.density` = chance per tile; decor
anchors at the tile's bottom-centre (+dx/dy). Objects go on `buildable` terrain; ObjectDef tags:
`water` = water tiles only, `on_water` = water tiles 4-adjacent to land (fish traps), `anywhere` = any non-void tile,
`wall` = ALSO on a wall's lower face row (wall tile with walkable floor right below; `m.object('furn.lantern_wall', 9, 2)`
in a room whose floor starts at row 3). `water_source` is just a tag (wells sit on land). Full map: `sample-map.ts`.

## Writing an object behaviour
```ts
game.world.behaviors.register({
  id: 'jar', ticks: true,                                  // ticks -> onTick every 10 game minutes (authority)
  onDayEnd: (o, g) => g.world.map(o.mapId).patchObject(o, { age: (o.state.age as number ?? 0) + 1 }),
  onInteract: (o, ctx) => { ctx.map.removeObject(o, ctx.player); ctx.player.give('jam'); return true; },  // remove FIRST
  solid: (o) => o.state.open !== true,                     // all clients; walkability updates automatically
  view: (o) => ({ frame: Math.min(3, o.state.age as number ?? 0) }),
  onStateChange: (o, prev, g) => { if (o.state.age !== prev.age) g.fx.emit('sparkle', o.tx * 16 + 8, o.ty * 16 + 8); },
});
```
`onDayEnd` runs on `'day:end'` (priority -10) on every loaded map (pending saved maps restored first). Treat missing
state keys as defaults (builder objects start with `{}`).

## Writing an entity kind
```ts
world.entityKinds.register({ id: 'heron', netMove: 'authority',
  simulate(e, dt, g) { g.world.move(e, e.vx * dt, e.vy * dt, { flying: true }); },   // authority, fixed 60 Hz
  animate(e, dt) { e.animTime += dt; e.anim = e.vx || e.vy ? 'fly' : 'idle'; },     // every client, current map
  onInteract(e, ctx) { ctx.player.notify('It eyes you.'); return true; } });
world.spawn({ kind: 'heron', mapId: 'mirror_tarn', x: 200, y: 180, w: 10, h: 6, data: { mood: 1 } });
```
Maps with players simulate every step; others every `COARSE_STEP` (0.5 s, accumulated dt). `spawn`/`teleport` to an
unloaded map instantiate it.

## Protected map objects (ARCHITECTURE §12)
Build-placed objects carry `obj.builtin = true` (saved + in snapshots; derived from the build for old saves/hosts).
`map.isProtected(o)`: `state.fixed`/`state.protected` → true; player-placed → false; builtin → true unless behaviour
`node|tree|forage|crop` (or tag `harvestable`) or `state.loose`.
`map.canPlayerRemove(o, player)` = !isProtected. **`map.removeObject(o, player)` on a protected object throws
`ProtectedError`** (ActionError, code `'protected'`, "That is fixed in place.") BEFORE `onRemove` - so "remove, then
give" pickup code never duplicates items, and the action caller sees a refusal. Without `by` (systems) never refused.
Check `canPlayerRemove` FIRST when you patch state before removing (hp, `snapped`, `picked`) or fell without removing.

## Interaction targeting, hidden entities
`map.targetObjectAt(tx, ty)` = the tile's object, else a `wall` piece on the wall tile above; `dispatchInteract` uses
it (tools hit only the tile itself). `entity.local.hidden = true` (or the cutscenes' `local.cutsceneHidden`) is
LOCAL: skipped by collisions on this client and by dispatch for this client's own requests (`ctx.player.isLocal`);
the view skips its body/lights/bubbles/target. `isHiddenEntity(e)` from `@/engine/world`.

## Routes and idle maps
`world.routeCost(mapId, from, to)`: walking cost in tiles between spot names / `warp:<i>` / `warp:<toMapId>` (null =
unknown/unreachable), from a skeleton built once per map from its static build (~7 ms for 100×84; the map is not kept
loaded; runtime fences ignored). Idle unloading is opt-in: `setAutoUnload(s)` / `unloadIdle(s)`; `setKeepAlive(mapId,
reason, keep?)` pins; `unloadBlocker(id)` = template | current | players | keep | simulating entity | ticking object.
Unloaded maps keep their delta and restore lazily (`'map:unloaded'`). Dispatch: entity → behaviour → tile handlers.

## Other API notes
- `move(e, dx, dy, { ignoreEntities, flying })`: AABB sliding, ≤1 px sub-steps, corner rounding (`NUDGE`), escape.
- `findPath` A* 8-neighbour (`allowAdjacent`, `maxSteps` 6000); `findRoute` BFS over warps (probe builds, cached).
  Grids cache on `walkVersion`; a rule outside the map that changes behaviour `solid()` registers
  `world.addWalkKey((mapId) => key)` → Unsub (key change = rebuild). The day's weather is built in (mist veils, QT-E1).
- `travel(map, {spot|tx,ty,facing}, {transition})`: spot → tile → `default`; the view's `setTransition` runner calls
  `swap()`; teleports the local entity; emits `map:leave`/`map:enter`. `current` follows the local entity's map.
- Persistence: slice `'world'`; per map a delta vs the build (+`builtin`), restored lazily. Template instances are
  saved too when `world.isPersistent(id)`: `int.*` interiors by default (`int.coop:<bid>` keeps player-placed objects +
  tile data, rebuilt from saved `params`), `map(id, { persistent: true })` / `setPersistent(id, on)` for others
  (Depths floors stay throwaway). `world.addSpeedModifier((mapId, x, y) => factor)` → Unsub (× terrain speed).

Saved `nextEntity` = highest SAVED entity id + 1 (transient respawns do not drift it, Y-04). Perf (`perf.test.ts`, 16
maps, 23k objects, 208 entities): simulate ~30 µs, `tick` ~0.4 ms, `day:end` ~4 ms; avoid per-frame `objectsOf`.
Testing: `testing.ts` `makeWorldTestGame({ objects, maps, mode, seed })`, `fakePlayer(e)`; `npx vitest run src/engine/world`.
