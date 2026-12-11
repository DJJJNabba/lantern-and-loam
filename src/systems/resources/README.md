# systems/resources — nodes, trees, forage, regrowth, critters, birds

System id `resources` (no deps). Spec: docs/design/wilds.md (§3 forage budgets, §4 trees, §5 nodes, §6 critters).
Registers behaviours `node`, `tree`, `forage`, `tapper`, entity kind `critter`, item handlers (tree seeds/saplings,
tappers), tool handlers (`sickle` sweep, `net`), a shared store `resources`, extra sfx `res.*`, debug command `res`.

## Map authors
```ts
m.object('node.rock_large', x, y);                    // any NodeDef id (content/nodes) — behaviour 'node'
m.object('tree.cedar', x, y);                         // mature; or m.object('tree', x, y, { tree: 'cedar', stage: 2 })
m.object('tree.maple', x, y, { tapped: 'tapper.wood', tapReady: true });  // tapped tree
m.object('tree.plum', x, y, { stage: 4, fruit: 2, age: 120 });           // bearing fruit tree
m.zone('forage', area);   // forage only spawns inside `forage*` zones when a map has any
m.zone('regrow', area);   // weeds/twigs/pebbles only regrow inside `regrow*` zones when a map has any
```
Forage budgets come from the map id (wilds §3.3 table in `forage.ts` `BUDGETS`), else from the region.

## Rules (all authority; cosmetics follow replicated state via `onStateChange`)
- **Nodes**: tool kind must equal `NodeDef.tool` (weeds: any tool), tier ≥ `NodeDef.tier` else a dull thunk +
  toast. Damage/swing = `ToolSpec.power × POWER_SHARE (0.75)` (fallback tier+1) × (1 + charge/2), min 1: the worn axe
  fells a mature tree in 6–11 swings, a field stone takes 2 (wave-4 balance pass). `state.hp` = hp left.
- **Protected / veils (§12)**: objects the world says a player may not remove (`map.canPlayerRemove`, else
  `state.fixed`/`protected`: village trees, fences) only thunk + "belongs to the place" toast. Spirit-path veils
  (`node.bramble` + `state.veil`) are uncuttable always, solid except on mist days **once the Grove lantern burns**
  (`rite.grove`, `util.VEIL_FLAG`; final-wave decision), faint wisp light while open. The answer is registered as a
  world walk key (`world.addWalkKey`, guarded) so cached A* grids rebuild when weather or the flag changes. The
  cedarhush → spirit_glade warp also `requires: 'rite.grove'`. Break → drops as
  item entities (hop + magnet), `skill:xp` (NodeDef.xp), `node:broken`. Sickle sweeps an arc (wider with charge).
- **Trees** (`state`: tree, stage, days, hp, fruit, age, tapped, tapDays, tapReady, shaken, stump, stumpDay):
  growth by `TreeDef.stages` overnight (deciduous dormant in winter; young→mature blocked by an adjacent tree),
  axe chops (stage hp: mature = TreeDef.hp, young = half), the final blow fells it away from the player (local fall
  animation in `fall.ts`), leaves `tree.<id>.stump` (any axe; regrows to a sapling after 14 days on wild maps), drops
  land ~0.85 s later where the canopy hit, `tree:felled` + foraging xp. Interact: collect tap product → pick fruit
  (quality by `age`: 28/112/224 days) → shake once a day (`TreeDef.shake`, 10 % a critter). Fruit: +1/day in season,
  max 3, gone out of season. Tapper items (`tapper`, `brass_tapper`, or any item `places: 'tapper.*'`) go on mature
  tappable trees; ready after `tap.days × props.speed`; an axe pops the tapper off first. Seeds/saplings
  (`TreeDef.sapling`) plant on natural ground with no tree in the 8 neighbours (fruit: neighbours clear).
  Wild trees in forest/grove/pass/ruins self-seed (5 %/day, ≤ 2 a map a day, area cap); grove bamboo spreads 3 %/day.
- **Forage** (`state`: item, quality, rule, day): spawned each morning per map with
  `game.rng.stream('forage:<map>:<day>')`; night rules spawn hidden; expires after 3 days / out of season / when its
  `when` fails. Pick by interact (or any use): item + itemFly, `forage:picked`, `ForageDef.xp` foraging xp; quality
  rises with the `skills` foraging level. Dig spots need a hoe unless `props.handOk`.
- **Regrowth**: litter (weeds, twigs, pebbles) on natural untilled ground away from paths/warps/buildings: farm 2–4
  weeds (+2 spring, 0 winter) + 0–2 others, cap 30; wild maps 0–2, cap by area. Reed beds/clay/bamboo stands come
  back after 7 days, mossy stones 14. Storm mornings may split a wild tree into `node.charred_stump`.
- **Morning / catch-up**: the store remembers the last morning per map. `day:start` advances loaded maps; a map
  loaded later runs its missed nights (≤ 28) then the morning pass; a clock jump without a night only refreshes forage.
- **Critters**: ≤ 3 (6 fireflies at night) per outdoor map with players, from `CRITTER_SPAWNS`; flee from players
  moving near; despawn when invalid/far. Bug net (`net`) catches: item to `ctx.player`, 4 foraging xp,
  event `critter:caught` (declared here). Birds are local cosmetics (scatter when anyone comes near).

## API — `game.systems.get('resources')`
`advance(mapId)`, `spawnForage(mapId, { clear? })`, `grow(mapId, nights)`, `plant(mapId, tx, ty, tree, stage)`,
`critter(mapId, item, x, y)` (debug spawns of out-of-season critters are pinned), `freezeFx(on)` (screenshots),
`treeOf(mapId, tx, ty)`. Debug console: `res forage | res grow [n] | res critter <item> | res plant <tree> [stage]`.

## Files
`index.ts` system · `nodes.ts` · `trees.ts` (chop/shake/fruit/tap/view) · `growth.ts` (overnight, planting, tapper
item) · `fall.ts` (local shake + fall animation) · `forage.ts` · `regrowth.ts` · `daily.ts` (morning/catch-up) ·
`critters.ts` · `birds.ts` · `art.ts` (runtime-baked `res.bird`, `res.critter.*`) · `sfx.ts` · `state.ts` · `local.ts`
(per-game cosmetic scratch + authority timers) · `util.ts`. Objects: `src/content/objects/trees.ts`. Test map:
`src/content/maps/dev_woods.ts` (`dev.woods`).

## Verify
```
npx vitest run src/systems/resources
npm run shot -- --params "scenario=woods-chop&seed=1&at=fall" --ready "window.__scenarioDone === true" --out .scratch/resources/chop.png   # at=hit|fall|land|log
npm run shot -- --params "scenario=woods-boulder&seed=1" --ready "window.__scenarioDone === true" --out .scratch/resources/boulder.png
npm run shot -- --params "scenario=woods-clearing&seed=1&season=autumn" --ready "window.__scenarioDone === true" --out .scratch/resources/clearing.png
npm run shot -- --params "scenario=woods-dusk&seed=1" --ready "window.__scenarioDone === true" --out .scratch/resources/dusk.png
```
