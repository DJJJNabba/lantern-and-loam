# systems/crafting — machines, recipes, the crafting screen

System id `crafting` (API `game.systems.get('crafting')`, `CraftingApi` in `src/core/apis.ts` + extras below).
Owns object behaviours **`machine`** (every `MachineDef` object) and **`compost`** (`yard.compost_bin`), the
per-player store **`crafting`** (`{ known, made }`), actions `crafting.craft` / `crafting.load`, screens `crafting`
and `crafting.picker`, and the menu's **Craft** tab (hand recipes) when the `menu` system exists.

## Machines (pure function of the clock)
State lives on the object (`map.patchObject`), so it replicates and survives saves; nothing ticks per frame:
`{ process, input{id,qty,quality?,meta?}, extras?, startedAt, doneAt, output, ready?, stage?, by }`, times in
**absolute game minutes** `dayIndex*1440 + clock.minutes` (a night between 22:00 and 06:00 counts as 8 h).
- **Load**: use/interact with a held item → process chosen per the `machines/_data/row.ts` contract (array order,
  specific ids before tag catch-alls, enough qty, extras in the bag, `when`, then `fuel`). Interact with something else
  / empty hands → the one fitting bag stack is loaded, or a small picker (`crafting.picker`) when several fit; empty
  hands + nothing fits falls through to the players' hand pick-up.
- **Work**: `view()` → `{ anim: 'idle'|'working'|'done' }` + an item bubble (product when done; oxidation stage).
  `prompt()` → "Add Tea Leaf", "Withering... 2h left", "Collect Withered Leaf", basket: "Half-Oxidised Leaf - 10h to
  Full-Oxidised Leaf". The authority's 10-minute tick (and `day:start`) sets `ready` → positional `machine.done`
  chime + sparkle on every client (`onStateChange`).
- **Collect**: interact when done → `player.give` (quality per `keepQuality`, `flavor` → `meta.of`), item fly, pop,
  `item:crafted {kind:'machine', recipe: <object id>}`, `skill:xp` (teacraft for `tea_machine`, else farming).
  Holding a fitting item collects *and* reloads. Machines hold their product forever.
- **Pick up**: swing an axe/pickaxe at it (or empty-hand pick-up when idle). `onRemove` returns the input + extras
  (mid-work) or the product (done) to the remover.
- **Special cases**: oxidation basket `props.pick='elapsed'` starts the longest process; collecting yields the
  longest one with `minutes ≤ elapsed` (before 3 h the rolled leaf comes back) — each stage reached chimes.
  Bee hive `props.producer`: no input, 4-day cycles in season, honey `meta.of` = nearest ripe `flower` crop within
  `radius` (farming `cropAt().ripe`), else `special` crop/tree, else `wild_honey`. Compost bin: `props.inputTag/
  inputQty/output/outputQty/minutes`. Furnace/firing pan: `fuel` taken from the bag. Cellar: just long timers.

Wave 5: map-built machines are fixtures (`map.canPlayerRemove`) — tools do not pick them up. A players use-check
makes Use with an item an idle machine accepts "can act" (loads it; no "Eat?"). Skills: furnace speed + coal-free
every Nth bar (state `smelts`), withering speed, finished-tea quality bump on collection.

## Recipes
Hand recipes are RecipeDefs WITHOUT `station`; in content use `craft(..., HAND)` from `recipes/_data/lib.ts` (an
explicit `undefined` used to fall back to 'workbench' and hid every hand recipe from the menu's Craft tab).
- Known = `RecipeDef.unlock` missing/`default`, or learned (`learn`). Auto-unlock: skill level, hearts, flag, quest
  done (via `game.conditions` resolvers), `SkillDef.levels[].recipes`; re-checked on `skill:xp`, `npc:hearts`,
  `flag:set`, `quest:completed`, `day:start`, `player:join`, `game:ready`. Shop recipes: a **recipe scroll** item
  (`recipe_<recipeId>`, or a `recipe:<id>` tag) is learned on `item:bought` or when used. Toast "New recipe
  learned: X!" + `quest.done` sfx for the learner.
- `crafting.craft {recipe, station, uid?, times, picks?}` (authority): validates knows + station within 3 tiles
  (kitchen also cooks campfire food; workbench also hand recipes), plans with `plan.ts` (bag first, then chests
  holding `state.items` within **5 tiles of the station**), consumes, gives `times × output.qty`. Cook/brew quality =
  rounded average ingredient quality. `item:crafted` (kind craft/cook/brew); xp: cook → farming (+15 first time),
  brew → teacraft (+10 first time), craft → +3 farming first time.

## Screen
`api.openStation('workbench'|'kitchen'|'tea_table'|'campfire'|'hand')` (local) / `openStationFor(player, station, uid?)`
(authority → that client). Themed per station (frame, accent, header motes, verb, sfx). Category chips, "Can make"
filter, grid (menu `itemGrid` when present) with silhouettes + unlock hints for unknown recipes, detail with
description, food stats, ingredients (need / have, "n from chest", tag ingredients show candidates to tap), stepper +
Max, craft → ingredients fly into the box, product pops with sparkles (tea table pours first).

## Extra API
`learnQuiet(p, ids)` (no per-recipe toasts; skills shows one level-up summary; unlock checks batch their toasts too),
`learned(p)`, `timesMade(p, r)`, `itemName(stack)` ("Pickled Mistheart Cabbage"), `basePrice(stack)` (flavoured =
source × mult + add), `stackPrice(stack)` (× quality), `machinePhase(obj)`, `checkUnlocks(p?)`.
Pure helpers: `logic.ts` (selection, `outputFor`, `elapsedPick`, names/prices, `formatLeft`), `plan.ts`.

## Debug / verify
Commands: `learn <id|all>`, `station <id>`. Test map **`dev.workshop`** (every station + stocked chests, every machine,
state row, poppies by the hive). Scenarios: `craft-tea-chain` (pick → wither → roll → oxidise 1 h/5 h/16 h → fire;
`window.__craftResult`), `craft-machine-states`.
```
npx vitest run src/systems/crafting
npm run shot -- --params "scenario=craft-tea-chain&seed=1" --ready "window.__scenarioDone === true" --out .scratch/crafting/chain.png
npm run shot -- --params "scenario=craft-machine-states&seed=1" --ready "window.__scenarioDone === true" --out .scratch/crafting/states.png
npm run shot -- --params "map=dev.workshop&spot=kitchen&cmd=learn all;station kitchen" --out .scratch/crafting/kitchen.png
```
