# systems/guide — hints, where-next, Map and Guide tabs

System id `guide` (owner: onboarding; deps `players`, `menu`, both optional). Teaches through the world without
walls: one small paper tag at a time, the where-next lantern, a painted map, and Ottilie's Almanac Notes.

## Pieces
| File | What |
|---|---|
| `cond.ts` | pure `testCond(HintCond, Facts)`, item/text/map matching (unit-tested) |
| `engine.ts` | pure scheduler `HintEngine`: one hint at a time, hold time, priority, quiet spell (12 s; 2.5 s after "done"; priority ≥ 80 = urgent skips it), pauses while blocked, ends on `done`/`doneEvent`/ttl/tap |
| `facts.ts` | `buildFacts`: local snapshot from REPLICATED state (held item, prompt/use verb, aim tile, things near, bag, soil, clock, quests, fishing phase) — works on guests |
| `predicates.ts` | `{ custom: id }` predicates (moved, drySown, canEmpty, birthdayToday, unreadMail …) |
| `runtime.ts` | per-game glue: stores, settings, blocked() (menus, dialogue, cutscenes, day banners, quest fanfare, sleeping) |
| `hud.ts` | HUD `guide.hint` (the tag, glyphs for the input mode, tap to put away) and `guide.marker` (where-next lantern) |
| `marker.ts` | objective → place (`objectiveTarget`), first exit via `world.findRoute` (`nextHop`), `GoalTracker` |
| `map-tab.ts` / `guide-tab.ts` | menu tabs `map` (order 32) and `guide` (order 95) |
| `glyphs.ts` | `[use] [interact] [menu] [move] [hotbar] [tap] [hold] [drag] [pinch] …` → key caps / pad buttons / touch icons |

## State (ARCHITECTURE §3)
Per-player store `guide` `{ seen: {hintId: dayIndex}, visited: {outdoorMapId: true} }`, mutated only by actions
`guide.seen {id}`, `guide.visit {map}` (only the place you stand in), `guide.reset` — all `ctx.player`. Everything
else (event counts, engine timers) is local and cosmetic. Device settings: `guide.hints`, `guide.marker` (Settings
rows "Hints", "Where-next lantern", "Show hints again" via `menu.addSettings`).

## API
```ts
const gd = game.systems.has('guide') ? game.systems.get('guide') : null;
gd?.nudge('hint.paddy');        // show an unseen hint now (your system's special moment); false if busy/seen/off
gd?.active(); gd?.dismiss(); gd?.seen(); await gd?.reset();
gd?.openGuide('tea'); gd?.openMap();
gd?.goal();                     // { quest, map, x, y, via, npc } for the local player
gd?.hintsOn(); gd?.setHintsOn(false); gd?.markerOn();
```
Add hints as data in `src/content/guide/*.ts` (see its README) — no code needed. Targets for event/flag objectives
(the marker) are `target.*` entries there.

## Rules for hints
Once per player; never while a menu/dialogue/cutscene/banner (quest fanfare, level-up), the area title card or a
nearby monster/boss is up (the where-next lantern keeps below the title card's published `wb.title` rect); one at a time; ≤ 2 lines (~66 chars, tested);
skip a hint whose `done` already holds; hints of other input modes are skipped, not marked seen.

## Verify
```
npx vitest run src/systems/guide         # conditions, engine (once/cooldown/toggle/blocked/done), routing, pages,
                                         # real game: move→mailbox goal→Posy via the Switchback, hoe hint, per-player
npx tsx tests/integration/serve.ts 5753 &
npx tsx tools/shot.ts --url http://127.0.0.1:5753 --script tools/scenario/guide-storyboard.shot.ts            # .scratch/onboarding/d-*
TAG=m npx tsx tools/shot.ts --url http://127.0.0.1:5753 --mobile --script tools/scenario/guide-storyboard.shot.ts
npm run shot -- --params "scenario=guide-tabs&view=map|guide|hint|marker" --ready "window.__scenarioDone === true" --out x.png
```
Debug: `hint list`, `hint <id>`, `hint reset`, `hint off|on`.
