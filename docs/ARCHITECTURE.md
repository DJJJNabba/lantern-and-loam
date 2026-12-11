# Lantern & Loam — Architecture

Browser game. TypeScript, Vite, a custom WebGL2 renderer, fully synthesised audio, **zero runtime dependencies**
(the optional multiplayer relay server uses `ws`). Everything — art, sound, maps — is generated from code in this repo.

The contracts in `src/core/**` are the source of truth. This document explains how the pieces fit.

## 1. Layout and ownership

```
docs/                     GDD, ART_BIBLE, ARCHITECTURE, AGENT_GUIDE, design/*.md (bibles written by design agents)
src/core/                 CONTRACTS + content schemas. Orchestrator-owned. Read-only unless your brief says otherwise.
src/kernel/               events, clock, state stores, net (solo impl), save, input, rng, flags, conditions, loop, boot
src/net/                  multiplayer transport + replication (client side)
server/                   relay server (Node)
src/engine/render/        WebGL2 renderer
src/engine/audio/         synth engine (sfx, music sequencer, ambience)
src/engine/world/         world model (maps, objects, entities, collision, paths, journal)
src/engine/worldview/     world rendering, camera, map transitions
src/engine/ui/            immediate-mode UI toolkit, fonts, dialogue box, HUD shell, touch overlay
src/engine/fx/            particles, tweens, shake, floating text
src/engine/atmosphere/    day/night, seasons, weather visuals
src/engine/players/       player service, controller, inventory, interaction requests
src/art/kit/              pixel-art toolkit (indexed canvas, ramps, shading, outline, ASCII sprites, atlas baker)
src/art/palette.ts        master palette + rows
src/art/<domain>/         sprites: *.art.ts files default-exporting SpriteSource[]
src/systems/<name>/       gameplay systems: index.ts default-exports defineSystem({...})
src/content/<registry>/   data: files default-exporting definitions (see src/core/content.ts)
tools/                    Node tools: shot (headless screenshots), png, art preview, validate, map preview
dev/                      dev-only pages and scenes (demos, test maps)
.scratch/<agent>/         throwaway previews/screenshots (git-ignored)
```

**Plug-in by file convention.** Providers, systems, content and art are discovered with `import.meta.glob`. Nobody
edits a central list. A module that throws on load is logged to `window.__errors` and skipped.

**Ownership is exclusive.** Each agent owns the directories named in its brief and edits nothing else. Shared files
(`package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/core/**`) belong to the orchestrator. Need
something changed? Say so in your report.

Every owned directory gets a short `README.md` (≤ 120 lines): what it provides, its public API, how to verify it.
Later agents read these instead of your source.

## 2. Boot and frame loop

Boot (`src/main.ts` → `src/kernel/boot.ts`):
1. Create kernel services (events, settings, debug params, rng, state hub, net (solo), clock, input, save, flags, conditions).
2. Load content (`src/content/*/**.ts`) into registries.
3. Run providers in `order` (render 10, sprites/atlas 20, audio 30, world 40, worldview 50, ui 60, fx 70, atmosphere 80, players 90).
4. `init()` every system in dependency order (declare stores, actions, behaviours, screens, handlers).
5. Show the title screen; on New / Continue / Join: build state (`newGame()` on authority, or load, or receive host snapshot), then `start()` every system and emit `game:ready`.
6. Set `window.__ready = true` after the first frame is presented. Expose `window.__game` in dev.

Frame:
```
input.poll → ui input (consumes) → systems.update(dt) / providers.update(dt)          (every client)
fixed 60 Hz: clock.step → entity kinds simulate → systems.simulate(1/60)              (authority only)
renderer.begin(camera, atmosphere) → worldview draw → providers.draw → systems.draw → renderer.end world
ui: HUD → screens → dialogue → toasts → touch overlay → cursor
```

## 3. State, authority and multiplayer (read this twice)

Modes: `solo`, `host`, `guest`. Solo and host are **the authority**. The same code runs in all three.

**The eight rules**
1. **State lives in stores.** Persistent or shared gameplay state is JSON inside `game.state.shared(...)` /
   `game.state.perPlayer(...)` stores, or in the world model (objects, tile data, entity data). Never in module-level
   variables or class fields. Stores are saved and replicated for you; there are no per-system save hooks.
2. **Only the authority mutates.** Mutate inside action handlers, `events.onAuthority(...)` handlers, behaviour hooks
   marked (authority), or `simulate()`. Store/world mutators throw on guests.
3. **Player intent is an action.** UI and input code call functions returned by `game.net.action(id, handler)`. The
   handler runs on the authority with `ctx.player` = whoever asked. Validate there (reach, items, money), then mutate.
4. **`game.player` is only the local player.** Use it for camera, HUD and input. In any handler use `ctx.player`.
   Per-player data (inventory, energy, skills, friendships) is keyed by player id.
5. **The world changes only through its mutators** (`placeObject`, `patchObject`, `setTile`, `spawn`, `patchEntity`…),
   which journal ops for replication. `obj.state` and `entity.data` are read-only (frozen in dev).
6. **Cosmetics follow state.** Prefer reacting to replicated changes (`world.onChange`, `store.onChange`,
   `behavior.onStateChange`) to play fx/sfx — that works on every client. World-positioned `game.fx.*` /
   `game.audio.sfx({x,y})` calls made on the authority are also mirrored to clients on that map. UI sounds are local.
7. **Never assume a pause or a single map.** Time keeps running in multiplayer menus. Players can be on different
   maps: simulate every loaded map (`world.loaded()`), not just `world.current`.
8. **Determinism where it is shared.** `MapDef.build` uses only `m.rng`. Gameplay randomness uses `game.rng` (authority).
   `Math.random()` is for cosmetics only.

What is shared vs per-player: shared — world, farm, chimes (`game.wallet`), flags, lanterns/rites, quests, almanac,
shop stock, clock/weather. Per-player — backpack, hotbar, energy/health, buffs, skills, friendships, position, look.

Player movement is owned by the player's own client (smooth, no round-trip); everything else is validated by the host.
NPCs, animals and monsters are simulated on the host and interpolated on guests. Cutscenes are **local theatre**: they
use local-only actor clones and commit their results through an action at the end.

Transport: `server/relay.ts` (Node + `ws`) relays JSON messages inside rooms; it is mounted on the Vite dev server
(`/relay`) and on the production host server (`npm run host`). Guests receive a snapshot (clock, stores, the map they
are on) then ops for the maps they are subscribed to.

## 4. World model essentials

- Tile = 16 px. World positions are px (float). An entity's position is its **feet**. `(tx, ty)` of an object is the
  top-left tile of its footprint; its sprite anchor sits at the footprint's bottom-centre.
- **Terrain** is a semantic grid of `TerrainDef` ids. The view picks art by autotile rule (`dual` = dual-grid masks by
  priority, `wall`, `water`, `single`). Map authors paint meaning, not tile indices.
- **Objects** are data (`ObjectDef` in `src/content/objects`) + a code **behaviour** (`world.behaviors.register`).
  One object per tile footprint. State is JSON.
- **Tile data layers** (`map.getTile/setTile`) hold sparse per-tile JSON owned by a system (e.g. `'soil'`).
- **Maps** are built by deterministic `build(m)` functions (`MapBuilder`): ASCII blocks, shapes, paths, noise patches,
  scatter, objects, warps, named **spots**, zones, lights. NPC schedules and warps refer to spots by name.
- **Interaction dispatch**: the player system turns input into `use` / `interact` actions; the authority builds a
  `UseCtx` and asks, in order: entity → object behaviour → tile handlers registered with `world.onTool/onItem/onInteract`.
  First handler to return `true` wins.

## 5. Rendering essentials

Palette-indexed atlas + palette-row lookup in the shader; albedo and emissive targets; smooth light map; projected
sprite shadows; water shader; wind sway; cloud shadows; fog; bloom; colour grade. See `src/core/render.ts` and the
ART_BIBLE. World scale and UI scale are independent integers.

**Scale policy (`setScale('auto','auto')`)**, device px = CSS px × devicePixelRatio:
- World scale: the integer that makes the view height closest to 270 world px (desktop) or 220 (touch), min 2.
- UI scale: the largest integer such that the UI virtual size is ≥ 400 × 216 — but on mouse devices cap it so the
  virtual height is ≥ 270 (more room). Typical: 1080p desktop → 4 (480×270); phone 2532×1170 → 5 (506×234).
- **UI safe box: every screen fits in 400 × 216.** Lay out inside `f.safe`.

Missing sprite ids draw a visible placeholder and are listed by `game.sprites.missing()`; the game keeps running.

Sprite id conventions: `terrain.<id>`, `obj.<objectId>`, `crop.<cropId>`, `tree.<treeId>`, `item.<itemId>`,
`char.<npcId>`, `portrait.<npcId>`, `animal.<id>`, `monster.<id>`, `build.<id>`, `ui.<name>`, `fx.<name>`,
`font.<id>`. Seasonal variants `<id>@winter`. Autotile/connect frames are indexed by mask.

## 6. Input and mobile

Logical actions (`InputAction`) are fed by keyboard+mouse, gamepad and the touch overlay. Gameplay reads actions and
`input.pointer`, never raw DOM events. `input.mode` is `kbm | gamepad | touch`.

Touch scheme: left-thumb virtual stick; right cluster **Use** / **Interact** / **Menu**; tap a tile within reach = use
the held item there; tap a thing = interact; tap far ground = walk there (pathfind); hotbar is tappable and swipeable;
long-press = alt (details / split stack); two-finger pinch = world zoom. Landscape only (portrait shows a rotate hint).
No feature may depend on hover or on a keyboard. Audio unlocks on first touch. Installable (web manifest).

Performance budget: 60 fps on a mid-range phone. ≤ 4 full-screen passes at world resolution, ≤ 6k sprites, ≤ 64 lights
per frame; avoid per-frame allocations in hot loops; cull to the camera.

## 7. Debug and verification

Debug URL params (parsed into `game.debug.params`, applied after `game:ready`; any of them skips the title screen and
starts a throwaway solo session):

| Param | Effect |
|---|---|
| `map=<id>` `spot=<name>` / `tx=&ty=` | Start on a map at a spot or tile |
| `time=1830` `day=12` `season=autumn` `year=2` `weather=mist` | Set clock and weather |
| `freeze=1` | Stop the clock |
| `give=id:qty,id:qty` `money=5000` `flags=a,b` | Starting inventory, chimes, flags |
| `hud=0` | Hide the HUD (clean screenshots) |
| `touch=1` | Force touch mode and overlay |
| `seed=123` | World seed |
| `cmd=<command;command>` | Run debug commands (`game.debug.run`) |
| `net=host` / `net=join&room=ABCD` | Start hosting / join a room |

Commands every agent can run:
```
npm run typecheck                         # tsc over the whole project (fix errors in files you own; report others)
npx vitest run <path>                     # unit tests (colocated *.test.ts)
npm run shot -- --out .scratch/<you>/x.png --params "map=farm&time=1830&season=autumn&weather=mist"
npm run shot -- --mobile --out .scratch/<you>/m.png --params "map=farm&touch=1"
npm run shot -- --page /dev/<yours>.html --out ...        # dev pages
npx vite-node tools/art-preview.ts -- <sprite-id-prefix> --out .scratch/<you>/sheet.png   # contact sheets (from wave 1)
```
Then **open the PNG with your image-reading tool and look at it.** `tools/shot.ts` documents `--eval` and `--script`
for multi-step and two-player flows.

## 8. Code standards

- Strict TypeScript. No `any` in public APIs. No runtime npm dependencies. No DOM access outside `kernel`, `engine/render`,
  `engine/audio`, `engine/ui` (and tools/dev).
- Import contracts from `@/core` (or `@/core/<file>`). Import other modules only through their documented public entry.
- Files: kebab-case. One concept per file; keep files under ~500 lines.
- Extend shared typings by declaration merging (`GameEvents`, `SystemApis`) in files you own.
- Pure logic gets unit tests. Visual work gets screenshots you have actually looked at.
- Log through `game.debug.log(channel, ...)`; no noisy `console.log` in shipped paths.

## 9. Shared id contracts (agreed between parallel agents)

**Character animations** (every `char.*` sheet, 24×32 frames, built by the character rig): `idle.<dir>`, `walk.<dir>`,
`use.<dir>` (tool swing, 4 frames, event `impact` on frame index 2), `water.<dir>`, `cast.<dir>`, `hold.<dir>` (rod out),
`carry.<dir>` / `carrywalk.<dir>` (item overhead), `sit.<dir>`, `sleep`, `hurt`, `cheer`. `<dir>` = down|up|left|right.
The held tool/weapon is drawn by the player system as the item icon swinging around the hand, not baked into sheets.

**Portraits**: `portrait.<npcId>` 48×48 with named frames via `anims`: `neutral`, `happy`, `sad`, `angry`, `surprised`, `blush`.

**UI skin sprites** (drawn by the UI-skin art agent; the toolkit falls back to flat rects when one is missing):
nine-slices `ui.panel` (default paper-in-lacquer), `ui.panel.paper`, `ui.panel.wood`, `ui.panel.dark`, `ui.tooltip`,
`ui.slot`, `ui.slot.selected`, `ui.slot.hotbar`, `ui.button`, `ui.button.hover`, `ui.button.down`, `ui.button.disabled`,
`ui.tab`, `ui.tab.active`, `ui.bar.frame`, `ui.bar.energy`, `ui.bar.health`, `ui.bar.fill`, `ui.dialogue`, `ui.nameplate`,
`ui.choice`, `ui.choice.selected`, `ui.toast`, `ui.prompt`, `ui.input`, `ui.scroll.track`, `ui.scroll.thumb`,
`ui.slider.track`; plain sprites `ui.slider.knob`, `ui.check`, `ui.check.on`, `ui.cursor`, `ui.cursor.hand`,
`ui.arrow.next`, `ui.arrow.left`, `ui.arrow.right`, `ui.quality.1|2|3`, `ui.bond.empty|half|full`, `ui.close`,
`ui.touch.stick.base`, `ui.touch.stick.knob`, `ui.touch.btn` (+ `.use`, `.interact`, `.menu` glyph overlays), `ui.logo`;
12×12 icons `ui.icon.<name>`: coin, energy, health, clock, sun, moon, bond, quest, mail, map, bag, craft, skills,
almanac, social, settings, sort, trash, lock, check, cross, plus, minus, info, star, gift, key, hammer, fish, leaf,
sword, lantern, save, players, chat, emote, and `weather.<id>` / `season.<id>` stamps.

**Object sprite frames**: default sprite `obj.<objectId>`; `connects` objects use frame = 4-bit mask (N=1,E=2,S=4,W=8);
`variants: n` objects use frames 0..n-1; machines use named anims `idle`, `working`, `done` where they differ.

**Terrain art**: `terrain.<terrainId>`; dual-grid sets use frame = variant×16 + corner mask (see src/art/README.md).

**Git Bash note**: pass `--page dev/x/index.html` (no leading slash) to `npm run shot`.

## 10. World graph and map conventions

```
                    cloudgate
                        |            (cloudgate needs flag `cloudgate.open`)
                  shrine_ruins ---- steamrest
                        |
   high_pasture --- kettlewick --- mirror_tarn
        |               |               |
   hollow_stair    terrace_road         |
        |               |               |
    cedarhush -------- farm --------- paddies
        |
   whisperstalk        (spirit_glade: hidden, reached from cedarhush by a mist path)
```
Edges (side of the map where the exit sits): farm N ↔ terrace_road S · terrace_road N ↔ kettlewick S · farm W ↔ cedarhush E ·
farm E ↔ paddies W · paddies N ↔ mirror_tarn S · kettlewick E ↔ mirror_tarn W · kettlewick W ↔ high_pasture E ·
kettlewick N ↔ shrine_ruins S · shrine_ruins E ↔ steamrest W · shrine_ruins N ↔ cloudgate S · high_pasture S ↔ hollow_stair N ·
hollow_stair S ↔ cedarhush N · cedarhush S ↔ whisperstalk N · cedarhush ↔ spirit_glade · hollow_stair → `depths:1` (door).

- **Arrival spots**: every map defines a spot `from.<otherMapId>` a tile or two inside each exit; the neighbour's warp
  targets `{ map, spot: 'from.<thisMapId>' }`. Exits are 2–3 tiles wide `walk` warps on the map edge.
- **Doors**: a building object's door tile is `props.door`. The outdoor map adds a `door` warp on the tile in front of
  it → `{ map: 'int.<id>', spot: 'entry' }` and a spot `door.<id>` (e.g. `door.teahouse`) on that same tile. The interior
  has spot `entry` just inside and a `walk` warp on its exit mat → `{ map: <outdoor>, spot: 'door.<id>' }`.
- **Required spots**: docs/design/cast.md Appendix B lists every spot NPC schedules use, per map. Place all of them.
  `farm` needs spot `start` (outside the farmhouse door); `int.farmhouse` needs `bed` and `entry`.
- **Lanterns**: the nine great lanterns stand at fixed map/spot ids given in docs/design/lore.md (e.g. `farm` / `lantern_loam`).
- **Zones**: `mist` zones carry `{ mist: 0..1 }`; ambience zones `{ ambience: { stream: 1 } }`; restorable farm terraces are
  zones `terrace.<n>` with `{ locked: true, flag: 'farm.terrace.<n>' }`.
- Interiors are surrounded by `void`, use the 2-row wall rule from src/art/interiors/README.md, and are small (≤ 24×18).
- Preview every map: `npx vite-node tools/map-preview.ts -- <mapId> --out .scratch/<you>/<map>.png --spots`.

## 11. System conventions

- Cross-system APIs are declared in `src/core/apis.ts` (menu, skills, npc, quests, crafting, shops, rites, cutscenes,
  farming, day). Implement the one with your system id; guard calls to the others with `game.systems.has(id)`.
- Report progress to other systems with the **standard gameplay events** in `src/core/events.ts` (`crop:harvested`,
  `item:crafted`, `fish:caught`, `npc:gifted` …). Award skill xp by emitting `skill:xp`.
- Menu pages are tabs: `game.systems.get('menu').registerTab({...})`.
- Settings keys (via `game.settings`): `reduceMotion`, `audio.master|music|sfx|ambience`, `gfx.quality` (auto|low|high),
  `fx.quality`, `touch.tapToMove`, `touch.stickSide`, `ui.scale`, `autosave`.
- Conditions resolvers: `hearts` (npc), `skill` (skills), `quest` (quests), `hasItem` (players). Custom conditions are
  registered by their owning system (`rained_yesterday`, `misty`, `depths.floor_at_least`, …).
- Object behaviours are registered by exactly one system. Registered so far / assigned: `bed` (players); `light`,
  `building`, `sign`, `seat`, `gate`, `station` (world-basics); `chest` (menu); `shipping` (day); `crop`, flumes,
  scare-chimes (farming); `machine`, `compost` (crafting); `node`, `tree`, `forage`, tappers (resources);
  `mailbox`, `notice_board` (quests); `rite_lantern`, `rite_offering`, `rite_witness` (rites); `display_case` (almanac);
  `fish_trap` (fishing); `feed_trough`, `water_trough` (ranching); `waypoint`, depths fixtures (depths).

## 12. Decisions after wave 3 (binding)

- **Skill ids**: `farming`, `foraging`, `fishing`, `delving`, `combat`, `teacraft`. (`mining` survives only as a buff stat key.)
- **Lantern flags**: relighting sets both `rite.<id>` and `lantern.<id>`; eight lit sets `cloudgate.open`; farm terraces
  use `farm.terrace.<n>`. Boon flag table: src/systems/rites/README.md.
- **Map-built objects are protected**: anything placed by `MapDef.build` cannot be picked up, pushed or destroyed by
  players unless it is harvestable by nature (behaviours `node`, `tree`, `forage`, `crop`) or carries `state.loose`.
  Player-placed objects are always removable by their owner or any co-op player.
- **Wall pieces**: objects tagged `wall` may be placed on wall terrain (lower face row) and are interactable from the
  floor tile below.
- **Hosting**: `int.wick_cottage` is entered from `terrace_road`; the Steamrest Inn (`int.inn`) stands in `kettlewick`;
  `int.shrine_hall` in `shrine_ruins`; `int.lodge` in `hollow_stair`.
- **Paddies** are cut with a CHARGED hoe swing on tilled soil beside water or a flowing flume (never by a plain swing).
- **Spirit paths**: `node.bramble` objects with `state.veil` are impassable and uncuttable except on mist days, when
  they become walk-through wisps.
- **Shop counters** are `furn.shop_counter` objects with state/props `shop`, or zones `shop.<id>`.
- **Readable objects**: the `sign` behaviour reads `state.lore`, then `state.text`, then `props.text`.
- **Screenshots**: when the shared dev server keeps reloading under you, run your flow against a private no-HMR
  server as described in src/engine/ui/README.md.
- **Production**: `npm run build` = bake atlas + bundle; dev-only code (devtools, scenarios, `@/kernel/testing`) must
  not be imported from shipped modules.
