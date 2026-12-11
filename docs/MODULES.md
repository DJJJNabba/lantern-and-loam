# Module index (read the README of anything you build on)

| Module | README | What it gives you |
|---|---|---|
| Kernel | src/kernel/README.md | events, stores, actions/signals, clock, save, input, inventory, loaders, loop, `createTestGame()` (`@/kernel/testing`), `kernelOf(game)` |
| Renderer | src/engine/render/README.md | `game.renderer`: sprites, lights, atmosphere, UI draw |
| Art kit | src/art/README.md, src/art/kit/README.md | palette, PixelCanvas, sprite/sheet/tileset helpers, preview tool, style rules |
| Sprite store | src/engine/sprites/README.md | `game.sprites`, atlas baking |
| Fonts/text | src/engine/ui/font/README.md, src/art/fonts/README.md | `font.body|small|title`, layout, rich text |
| Audio | src/engine/audio/README.md | `game.audio`, sfx/music/ambience schemas |
| World model | src/engine/world/README.md, src/content/terrains/README.md | `game.world`, MapBuilder cookbook, behaviours, entity kinds, journal |

Design bibles: docs/design/lore.md (world), cast.md (28 villagers + REQUIRED SPOTS appendix), economy.md (farm data,
tags), wilds.md (fish/forage, tags), depths.md (mines, monsters, gear; §10 system spec).
Content READMEs: src/content/{crops,machines,animals,buildings,fish,forage,biomes,monsters,npcs,lore}/README.md.

## Added in wave 2
| Module | README | What it gives you |
|---|---|---|
| World view + camera | src/engine/worldview/README.md | drawing rules, `game.camera`, `game.worldview.setHighlight`, tools/map-preview.ts |
| UI toolkit | src/engine/ui/README.md | screens, HUD elements, widgets, dialogue (`ui.say/ask`), toasts, touch overlay |
| Players | src/engine/players/README.md | `game.player(s)`, actions `player.*`, item/tool hooks, `registerInventory`, drops, bed |
| Atmosphere | src/engine/atmosphere/README.md | day/night, weather (authority), `atmosphere.darkness`, particles, music/ambience direction |
| FX | src/engine/fx/README.md | `game.fx` presets, floating text, itemFly, pop, shake |
| Multiplayer | src/net/README.md, server/README.md | relay, host/guest sessions; nothing to do beyond ARCHITECTURE §3 |
| Dev tools | tools/README.md, src/systems/devtools/README.md | validate, coverage, F3 overlay, console, scenarios, sprite browser |
| Art catalogues | src/art/{terrain,decor,interiors,flora,crops,soil,farmobjects,characters,portraits,buildings,ui,fx}/README.md, src/art/items/*/README.md | every sprite id, frame layouts, state conventions |
| Cross-system APIs | src/core/apis.ts | agreed interfaces for menu, skills, npc, quests, crafting, shops, rites, cutscenes, farming, day |

## Added in wave 3 (systems: read the README before calling or extending)
| System id | README | Notes |
|---|---|---|
| `menu` | src/systems/menu/README.md | HUD, tabbed menu (`registerTab`), chests, `describeItem`, ItemGrid widget (`@/systems/menu/item-grid`) |
| `farming` | src/systems/farming/README.md | soil layer, `crop` objects, paddies, flume irrigation, `pestProtection` hooks |
| `day` | src/systems/day/README.md | shipping crate, nightly sale + ledger, day summary gate, morning banners, `passTime` |
| `title` | src/systems/title/README.md | title diorama, creator, load, co-op screens, settings, emotes |
| `resources` | src/systems/resources/README.md | `node`, `tree`, forage, regrowth, critters; place trees with `m.object('tree', x, y, { tree, stage })` |
| `crafting` | src/systems/crafting/README.md | machines (timestamps), recipes per player, crafting screen per station |
| `npc` | src/systems/npc/README.md | schedules across maps, talk, gifts, friendship, Social tab, `overrideSchedule`, `onMilestone` |
| `shops` | src/systems/shops/README.md | stock/hours/keepers, buy/sell screen, forge upgrades, `registerService` |
| `quests` | src/systems/quests/README.md | quest engine, journal, mail + mailbox, notice board requests |
| `cutscenes` | src/systems/cutscenes/README.md | local-theatre script runner: full step vocabulary, triggers, `cutscenes.commit` |
| `rites` | src/systems/rites/README.md | Nine Lanterns: offering screen, relighting, Warden awakenings, boon flag table |
| `world-basics` | src/systems/world-basics/README.md | `light`, `building`, `sign`, `seat`, `gate`, `station`, doors, placement ghost, area title cards |
| kernel session | src/kernel/README.md | `kernelOf(game).session`, `timeScale`/`hitstop`, multi-touch (`input.touches`, `claimTouch`) |
| boot/atlas | src/engine/sprites/README.md, src/engine/boot-screen | prebaked atlas (`npm run bake`), boot screen |

Maps: src/content/maps/README_farm.md, README_kettlewick.md, README_interiors_a.md, README_interiors_b.md, README_wilds_a.md.
Data bibles added: docs/design/crafting.md (recipes, shops, skills, BUFF CATALOGUE §7, XP table §9).
Dev maps: dev.view, dev.interior, dev.basics, dev.farm, dev.woods, dev.workshop, dev.village, dev.shop, dev.quests, dev.rite.

## Added in wave 4
| System / module | README | Notes |
|---|---|---|
| `fishing` | src/systems/fishing/README.md | tension-line minigame, traps, records, `rollCatch`, `startContest` |
| `skills`, `almanac` | src/systems/skills/README.md, src/systems/almanac/README.md | xp/levels/perks + `modifier(player, key)` hook table; collection log, Archive donations |
| `depths` | src/systems/depths/README.md, src/content/maps/_lib/depths/README.md | generated floors `depths:<n>`, stairs, waypoints, hazards, defeat |
| `combat` | src/systems/combat/README.md | weapons, dodge, 8 AI types, 6 bosses, `populate`, `spawn`, `onPlayerDown` |
| `ranching`, `building` | src/systems/ranching/README.md, src/systems/building/README.md | animals, troughs, carpentry catalogue + placement, upgrades, terrace restoration |
| players (v2) | src/engine/players/README.md | looks baked on every client, `setPose`, prompt registry, touch controls, pickup rules |
| world (v3) | src/engine/world/README.md, src/engine/worldview/README.md | protection (`canPlayerRemove`), wall pieces, `local.hidden`, `drawCharacter`, `routeCost`, auto quality |
| audio content | src/engine/audio/CATALOGUE.md, src/content/music/README.md, src/content/sfx/README.md | 361 sfx, 39 beds, 44 tracks + the main theme |
| story data | docs/design/story.md, src/content/{rites,quests,mail,festivals}/README.md | 9 rites, 95 quests, 82 letters, 8 festivals, flags table (§8), festival design notes (§6), finale outline (§9) |
| dialogue | src/content/dialogue/*.ts | all 28 villagers; priority ladder documented at the top of posy.ts |
| integration | docs/design/integration_report.md, tests/integration/** | first-week playthrough (headless + browser), door round trips, known issues with owners |
| art punch list | docs/design/art_punchlist.md | renderer soft-knee/tone-map requests (A), content fixes (B), title diorama (D) |
Maps added: paddies, high_pasture, steamrest, shrine_ruins, hollow_stair, cloudgate (README_wilds_b.md), depths template.
