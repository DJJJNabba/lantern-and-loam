# systems/world-basics — lights, doors, signs, seats, gates, stations, placement

System id `world-basics` (API `game.systems.get('world-basics')`). Registers the object behaviours `light`,
`building`, `sign`, `seat`, `gate`, `station` and (if nobody else did) `door`, plus placement rules, the area-name
title card, arrival polish and the `dev.basics` showcase map (`src/content/maps/dev_basics.ts`).

## Behaviours (ObjectDef `behavior` + `props`)
| id | what it does | state / props |
|---|---|---|
| `light` | lit by the **shared dusk schedule** (view-only, identical on every client: clock minutes + season + weather + tile hash; ~50 game-minute stagger from `DUSK[season]`, off 06:00–06:40); indoors/caves always; storms all day, rain/mist/snow an hour early | `state.on` (player toggle, wins) · `props.toggle` (default: furniture lamps) · `props.lit` / `light.on:'always'` burn always · frames `props.litFrameOffset` (connects mask + n) / `props.litFrame` / `props.animLit`+`props.anim` / sprite anims `lit`/`unlit` · `props.station` (campfire) = interact opens that station |
| `building` | lit frame (`props.litFrame`) + lantern light on the same schedule; door on `props.door` → the map's warp in front of it (or on it) → travel with `door` transition + sfx; chimney smoke (`meta.smoke`) when cooking hours / someone inside / shop open; steam (`meta.steam`) | refusals: warp `requires` (`lockedText`), `props.shop` hours (`shops.isOpenNow`, else ShopDef `hours`/`closed`), homes with residents (`NpcDef.home.map === props.interior`) 08:00–20:00 and only once met (lenient without `npc`), `props.broken`. Farm buildings (`props.building`) always open |
| `sign` | paper reading screen (`wb.sign`); lore stones emit `'lore:found'` once per player | `state.lore`/`props.lore` (LoreDef id) · `state.text`/`props.text` (rich text) · writable (`props.writable`, default yard signs): `wb.sign.write` + use a held item to hang its icon (`state.icon`) · `props.frameFromState: 'dots'` |
| `seat` | sit (snap, face `props.facing` (down), `sit.<dir>` pose via `players.setPose` when the players provider has it (replicated) + local fallback, movement locked), stand on any move input; +3 energy / 10 min | `state.sit = { [slot]: playerId }`; seats = `props.seats` or footprint width (2×1 bench seats two) |
| `gate` | open/close by any player; not solid while open (animals/NPCs blocked when closed); refuses to close on someone | `state.open`, `state.openedAt`; `props.autoClose` / `state.autoClose` minutes (`true` = 30) + closes overnight; frame `mask + 16·open` |
| `station` | interact → that player's client calls `crafting.openStation(props.station)` (toast without crafting) | `props.station` |
| `door` | interior doors/stairs: warp on/under the footprint → `requires` check, `state.seq` bump (all clients play anim `open` ~0.9 s + door sfx by type), travel; `props.partition` → toggles `state.open` (solid while closed) | |

Tool hits (`onUse` with any tool but can/rod) pick up `remove:'hand'` objects whose interact is taken (lamps,
benches, signs, stations). Plain hand-removable objects are picked up by the players provider's interact fallback.

## Door hook, hot springs, pickup (wave 5)
- `wb.addBuildingHook({ interact?, use?, prompt? })` -> Unsub: another system's say over `building` objects, asked
  before the static door warp (the building system routes runtime doors `int.<template>:<bid>` and farmhouse tiers
  through it; ranching hatches + the koi pond go through the building system's own hooks).
- `soak.ts`: zones `{ hot: true, restores: 'energy'|'health'|'both', flag? }` restore a player WADING in their water
  (12 energy / 4 health per 10 game minutes) once the flag is set (Steamrest `springs` needs `rite.hearth`).
- Tool pick-up of `remove:'hand'` objects goes through `players.pickUpObject` (§12 protection, in-use, spill).

## Placement (on top of the players provider's placeable handler, priority -10)
- `world.onItem(places)` at priority **-5**: refuses warp tiles and named spots ("Keep the doorway clear.");
  `props.facings: true` objects are placed facing the player (`state.dir`, frames 0..3 = down,right,up,left).
- Ghost preview (draw hook): the held `places` object on `game.player.target`, footprint plate green/red.

## API
```ts
const wb = game.systems.get('world-basics');
wb.isLit('dev.basics', uid);             // light/building lit right now (same on host and guests)
wb.showTitle('Lantern Festival', 'Autumn 27');   // area-name card (HUD, eases in/out)
```
Pure helpers: `schedule.ts` (`autoLit`, `lightIsOn`, `DUSK`, `STAGGER`), `building.ts` (`buildingAccess`,
`warpAtDoor`), `placement.ts` (`placementRefusal`, `canPlaceHere`), `sign.ts` (`signText`, `sanitizeSign`).

Actions: `wb.stand {}`, `wb.sign.write {map, uid, text?, icon?: string|null}` (reach 4 tiles, writable only).
Signals: `wb.ui` (open sign / station on one client), `wb.travel` (door travel of one client).
Store: per-player `worldBasics` `{ lore: { [id]: true } }`.

## Conventions for map makers
- Building doors: put the `door` warp on the tile **in front of** `props.door` and a spot `door.<id>` on it;
  the interior's exit `walk` warp targets that spot (arrival faces away from the door, no title card).
- Title cards use the poetic season ("Kettlewick — Mistbloom 2"); long sign/book titles wrap below the title font.
- Named outdoor maps show their `MapDef.name` once per visit (not when stepping out of their own interiors).
- Leave warp tiles and spots free: players cannot place objects there.

## Local-only (cosmetic) bits
Ignite flare + `lantern.light` sfx + `ember` fx when a lamp comes on within 12 tiles; chimney/steam puffs;
footstep on arrival; door animation timers. All live in `Runtime` (no gameplay state).

## Verify
```
npx vitest run src/systems/world-basics        # schedule, toggles, stations, doors/hours, lore once, signs,
                                               # 2-player bench + 3rd refused, regen, gates (2 players), placement
npx vite-node tools/map-preview.ts -- dev.basics --spots --out .scratch/world-basics/map.png
npm run shot -- --params "map=dev.basics&spot=lanterns&time=1930&freeze=1" --out .scratch/world-basics/x.png
```
Screens: `.scratch/world-basics/lane-{1200,1900,1930,2200}.png`, `sit*.png`, `sign-*.png`, `gate.png`,
`ghost-*.png`, `interior.png`, `title-1200.png` (`flow.ts` / `times.ts` scripts in the same folder).
