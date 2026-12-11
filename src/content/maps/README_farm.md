# Farm-side maps — `farm`, `terrace_road`, farmhouse tiers, farm-building templates

Owner: map-farm. Files: `farm.ts`, `terrace_road.ts`, `int_farmhouse.ts`, `int_farm_buildings.ts`, helpers in
`_lib/farm/` (`kit.ts` contours/walls/stairs/slumps/trees/decor, `farm-build.ts`, `road-build.ts`, `rooms.ts`).
Overview images: `.scratch/map-farm/farm.png`, `road.png`, `int_*.png` (regenerate with the commands at the end).

## `farm` — Ninth Step Farm (96×84, region `farm`)
North is uphill. Three terraces held by 3-row mossy dry-stone walls; the river runs south down the west edge.
```
 y 0-2   cliff (back of the step) ──── cedars ───────────────────────────────────────────── N exit (x1-3, lane)
 y 3-16  UPPER step  terrace.3 (locked) · mist 0.7 · glasshouse ruin (14,5) · step-house ruin (25-33,4-9)
         old tea rows y5/8/11/14 x38-66 · Lark's Bench (60,~16) · boulders, brambles, logs · cedar/mistblossom
 y~18-20 wall B  stairs x69-70 (boulder below) · slumps x29, x49, x83
 y 21-36 MIDDLE step terrace.2 (locked) · mist 0.3 · Ninth Spring basin (18,22) + farm.spring · rill → cascade x21-22
         silted paddy beds (mud) x12-46 · brambles, boulders, logs, wild maples/birch east
 y~38-40 wall A  stairs x57-58 (boulder below) · Loam shrine nook x25-30 (wall steps back 2 rows) · slumps x66, x80
 y 41-80 LOWER field (open) · farmhouse (32,42) · yard · well · crate · pond (17,54) · gate bridge (y47-48)
 y~81-83 the farm's lowest wall, facing the Skirts
 West bank (x0-4): the public lane, cliff steps with stairs at x2-3, W exit (x0, y56-58). Only crossing: gate bridge.
 East: track from the yard to the E exit (x95, y60-62); cedar/maple fringe.
```
**Spots**: `start`(=`default`, 35,48) · `door.farmhouse` · `mailbox` · `shipping_crate` · `stone_toad` · `well` ·
`gate.path` · `farm_sign` · `footstone` · `lantern_loam` (stand point in front of the offering stone) · `pond` ·
`spring_basin` · `lark_bench` · `larks_ribbon` · `door.glasshouse` · `tea.old.<n>` (up to 6; 3 today) · `stairs.terrace.2|3` (below
each blocked stair) · `from.terrace_road` · `from.cedarhush` · `from.paddies`. Cast.md Appendix B: `gate.path`, `mailbox`.

**Warps**: N `terrace_road@from.farm` · W `cedarhush@from.farm` · E `paddies@from.farm` · farmhouse door (2 tiles
wide, covers the tier-1 door x35 and the tier-2..4 door x34) → `int.farmhouse@entry` · glasshouse door →
`int.glasshouse:farm@entry`, `requires: 'lantern.loam'`.

**Objects**: `build.farmhouse`, `yard.shipping_crate`, `furn.mailbox`, `build.well`, `struct.lantern_loam` +
`struct.offering_stone` (`state.lantern = 'loam'`), `build.glasshouse_ruined`, `farm.spring` (flume water source),
`crop` tea bushes (`tea_broadleaf`, ripe) at `tea.old.*`, real `tree.*` objects, nodes for debris.

**Zones**: `terrace.2` / `terrace.3` `{ locked: true, flag: 'farm.terrace.<n>', name }` (inner rects: every tile in
them is on that step) · `mist` ×2 · `stream` (ambience) ×2 · `pond { fish: 'pond' }` · `plot.*` (below).

### Building plots (zones `plot.<id>`, props `{ plot: true, use }`; all flat tillable grass, clear of paths)
| zone | rect (x,y,w,h) | intended |
|---|---|---|
| plot.east_yard | 50,41,14,6 | coop or barn beside the stairs approach |
| plot.house_side | 46,50,6,5 | storage shed |
| plot.well_meadow | 64,51,12,7 | barn / big barn (7×4 + apron) |
| plot.south_west | 12,62,14,8 | coop, silkhouse or tea shed |
| plot.orchard | 30,62,16,12 | fruit trees, hive stands |
| plot.big_field | 48,60,30,16 | the main crop field |
The loft upgrade (8 wide) needs x 32..39 at the house: keep x 39 free (it is). Old field-wall runs (`fence.stone`) at
y60 and y66 are removable with a pickaxe.

### Restoration — how each step unlocks (for the quests / Ilka / building systems)
Every rubble object that blocks a step carries `state.rubble = 'farm.terrace.<n>'` (boulders at the stair feet and on
the slumped wall sections; mossy stones on the stair tops). To open a step when its flag is set:
1. remove every object on `farm` whose `state.rubble === 'farm.terrace.<n>'` (authority, `map.removeObject`);
2. optionally rebuild slumped walls: the slumps keep their cap row (still impassable); restoring = `setTerrain` the
   rubble rows back to `terrace_wall` (the band rows are `wall top .. top+2`);
3. treat zone `terrace.<n>` as unlocked when `flags.has(flag)` (tilling/building/placing should check `locked`).
Order: terrace.2 first (stairs x57 from the lower field), then terrace.3 (stairs x69 from the middle step). The
boulders are `node.boulder` (pickaxe tier 2), so a copper pickaxe can also clear them — by design an early-game
reward; if the story must gate harder, the quests system should refuse hits on `state.rubble` objects until the flag.
The ruined glasshouse stands on the upper step: the Loam boon should come with (or after) terrace.3, or swap the
`build.glasshouse_ruined` for `build.glasshouse` and also clear `farm.terrace.3`.

**Farmhouse upgrades**: the building system swaps `build.farmhouse` → `build.farmhouse_kitchen|_cellar|_loft` at the
same tile (door moves from x+3 to x+2; the static door warp already covers both). The warp targets `int.farmhouse`;
tiers 2–4 need the system to redirect (e.g. handle the door in the `building` behaviour via `props.interior`). REQUEST.

## `terrace_road` — the Switchback (40×70, region `farm`)
Six shelves, five 3-row walls (y 9, 21, 33, 45, 57) with stairs alternating east (x33) / west (x13); road legs at
y 6, 15, 27, 39, 51, 63. River (Ladder Rapids) down x5-9; S exit bottom-left (x1-3) over the bridge; N exit x19-21.
Spots: all Appendix B (`fen.*`, `overlook`, `ropeway.station(.cart)`, `shrine.roadside(.2)`, `switchback.bend.1|2|
lantern|wall`, `wick_cottage.door|garden|garden.2`) + `ropeway_station`, `tired_shrine`, `fen_stop`, `lantern_leaf`,
`waystone_9`, `door.wick_cottage`, `fen.cart.pos` (top-left tile for `struct.fen_cart` on cart days — not placed by the
map), `from.farm`, `from.kettlewick`. Objects: `build.ropeway_station`, `build.house_e` (door warp →
`int.wick_cottage@entry`), `struct.lantern_leaf` + offering stone, waystones (`state.dots` 1..9, `state.text`),
lantern posts, bench, trough, rail. Zones: `mist` (top two shelves), `stream`.

## Interiors
`int.farmhouse` (18×11), `_2`/`_3` (22×11), `_4` (22×18 incl. the loft box below, linked by stairs warps).
Spots: `entry`, `default`, `bed` (beside Ottilie's bed), `hearth`, `tea_chest`, `almanac`, `kitchen` (2+),
`cellar.stairs`/`cellar.shelves` (3+), `loft`, `loft.bed`, `stairs.landing` (4). Exit: walk warp on the entry mat →
`farm@door.farmhouse`. Wall pieces (windows, scrolls, clocks) are decor because the builder refuses objects on wall
terrain.

**Templates** (`template: true`): `int.coop` (6) 12×9, `int.coop_large` (12) 16×10, `int.barn` (6) 16×10,
`int.barn_large` (12) 22×12, `int.tea_shed` 16×11 (`slot.1..12`), `int.silkhouse` 14×10 (`slot/stall.1..8`),
`int.glasshouse` 20×15 (tillable `dirt` beds, zone `glasshouse`, `farm.spring` cistern), `int.shed` 12×9
(`slot.1..8`). Animal homes: `stall.1..cap`, `nest.N` (coops), `feed.N`, `water.N` in front of the troughs.
**Instancing**: open `int.<id>:<building uid>` with params `{ map: 'farm', tx, ty }` = the outdoor tile in front of
the door; the exit mat warps there. No params → spot `door.<id>` on `farm` (e.g. `door.glasshouse`).

## Verify
```
npx vite-node tools/map-preview.ts -- farm --out .scratch/map-farm/farm.png --spots [--season autumn]
npx vite-node tools/map-preview.ts -- int.coop:1 --out .scratch/map-farm/coop.png --spots --scale 3
npx vite-node tools/validate.ts -- --only world      # grep the report for maps:farm / terrace_road / int.farm*
npm run shot -- --params "map=farm&spot=start&time=0800&hud=0" --out .scratch/map-farm/dawn.png
```
