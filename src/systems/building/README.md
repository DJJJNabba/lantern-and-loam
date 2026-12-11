# systems/building — Ilka's carpentry: farm buildings, upgrades, terrace walls, the glasshouse

System id `building` (deps world-basics, shops, npc, players — all optional). Owner: ranching agent.

## What it does
- **Catalogue**: a `Build` tab on the `carpentry` shop (`shops.registerService`), or the standalone **Carpenter's ledger**
  (`building.catalogue`) at Ilka's counter when there is no shops system. Lists BuildingDefs (not farmhouse/glasshouse),
  upgrades whose source exists (coop→big coop, barn→big barn, next farmhouse tier) and terrace wall jobs. Each shows a
  preview, days, size/capacity, costs (chimes + materials from the **bag and farm chests**, have/need), lock reasons
  (`when` flags, "Ilka is busy"). `Yours`: move / demolish **empty** buildings (½ materials back).
- **Placement** (`building.place`, local, non-modal): the player is taken to the farm, the camera pans freely (stick /
  drag / arrows), tap or click re-centres, the footprint snaps to tiles with green/red plates, the door front marked,
  `plot.*` zones glowing amber. Confirm (button, E / pad A) → `building.order`; Cancel / Esc / B → back where you were.
- **Construction**: a `site.<buildingId>` object (registered at init, same footprint, behaviour `construction_site`)
  drawn as a blueprint + timber frame + tarps + ladder + yard props (no scaffold art exists: composed from texels and
  `obj.yard.*`). Ilka gets `npc.overrideSchedule` to the nearest farm spot by day; if her entity is not beside the
  site, a cosmetic Ilka (`char.ilka` `use.right`) hammers with sawdust + `build.hammer` taps (local).
- **Finishing** (authority, `day:end` priority 5 on the night before `ready`): the exterior `build.<id>` with
  `state.bid`, `building:built {building}`, a toast for everyone, and a celebration **beat** (camera pan + sparkle the
  first time each player is on that map; per-player store `building.seen`).
- **Doors**: map warps are static, so this system registers a world-basics door hook (`wb.addBuildingHook`; it
  wraps the behaviour only when that API is missing): objects with `state.bid`
  open `int.<template>:<bid>` with params `{ map, tx, ty }` (tile in front of the door → the interior's exit mat
  returns there); farmhouse tiers go to `props.interior` (`int.farmhouse_2..4`). Other tiles go to hooks (`addHook`).
- **Upgrades**: in-place exterior swap keeping `bid` (coop/barn: interior instance changes with the template).
  Farmhouse: swap + flags `farmhouse.tier.<n>` + **carry-over** from the old interior: built objects present in both
  get the old state (chest contents), player-placed objects move to the same tile or into a "Moving box" chest by the
  entry, players whose bed (`player.home`) was in the old house wake in the new one.
- **Terraces**: jobs `terrace.2` (2,500 + 150 stone + 60 wood, 2 days) and `terrace.3` (6,000 + 250 stone + 100 wood
  + 20 hardwood, 3 days, after 2) — **proposed numbers, economy.md has none**. On completion: flag `farm.terrace.<n>`,
  every object with `state.rubble === 'farm.terrace.<n>'` removed, slumped wall rows relaid (`setTerrain` →
  `terrace_wall`, slump columns from README_farm.md), beat panning up the stairs.
- **Glasshouse**: flag `rite.loam` or `lantern.loam` swaps `build.glasshouse_ruined` → `build.glasshouse` (the farm's
  static warp then leads into `int.glasshouse:farm`) and also opens the terraces below it (README_farm.md).
- **Adoption**: building objects that maps place with an interior/animal kind (dev maps) are registered on
  `map:loaded`, keeping `state.bid` (e.g. `dev.coop`).

- **Order book**: while a job is on (Ilka away on the farm), a shops override keeps the carpentry counter open in its
  hours with an order-book greeting, so the Build tab and furniture stay usable.

## API (`game.systems.get('building')`)
```ts
const b = game.systems.get('building');
b.homes(); b.home('b3');   // { bid, id, def, kind, name, map, uid, tx, ty, door, front, template, interior, capacity }
b.ensureInterior('b3');    // (authority) instantiate int.coop:b3 with exit params
b.job(); b.tier(); b.offers();
await b.place('coop');     // local: placement mode; b.place('coop', 'b3') moves an existing building
b.openCatalogue();
b.addHook({ interact(o, ctx, home) {...}, use(...), prompt(o, player, home) {...} });   // non-door building tiles
b.setOccupied((bid) => animalsThere ? 'Find them a new home first.' : null);           // veto move/demolish
b.placeNow('barn', 'farm', 64, 52); b.finishNow();                                      // (authority) debug/scenarios
```
Actions: `building.order {key, map?, tx?, ty?}` · `building.move {bid, tx, ty}` · `building.demolish {bid}` ·
`building.seen {key}`. Signals: `building.travel`, `building.ledger`. Store `building` (shared): `{ next, buildings:
{bid: {id, map, tx, ty, uid, day}}, job, terraces, beats }`. Pure helpers: `site.ts` (`checkSite`, `tileRefusal`,
`plotsFor`, `firstFit`), `finish.ts` (`restoreTerrace`, `carryOver`, `probeBuild`), `materials.ts`.

**Site rules**: farm map (or any outdoor map with `plot.*` zones), 1 tile from the edge, ground terrain that is
buildable (no water, walls, paths, `dirt` tracks, paddies, stairs), no objects (crops, debris, forage), no tilled soil,
no warps, not on a locked terrace zone, door front walkable, nobody standing there.

## Verify
```
npx vitest run src/systems/building     # placement validity, order costs (bag + chest), timeline, door round trip,
                                        # adoption/move/demolish, coop + farmhouse upgrades with carry-over,
                                        # terrace restoration on the real farm, glasshouse, co-op purse
npm run shot -- --params "scenario=ranch-build&step=catalogue|place|site|done|terrace" --ready "window.__scenarioDone===true"
```
Debug: `build list|homes|ui|place <id> <tx> <ty>|order <id> <tx> <ty>|finish|terrace <n>`.
Screens: `.scratch/ranching/{cat,cat-m,place,place-m,farm-place,site,farm-site,done,terrace}.png`.
