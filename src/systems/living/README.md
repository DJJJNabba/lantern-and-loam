# systems/living — the valley is inhabited at every hour

System id `living` (deps npc, world-basics, players; all optional at runtime). Owner: living. Art: `src/art/living`.
Scenarios: `tools/scenario/living-{square,farm,dusk}.ts`.

## What it does
| Part | Where | State |
|---|---|---|
| **Lamplighter's round** — street lamps on Lune's round are held dark at dusk and catch as her pole reaches them (≤ 2.5 tiles), the rest ripple after her (1.1 game-min/tile, ≤ 16 tiles from where she walked), stragglers light 10–35 min after she leaves the map's last round stop; then released to the schedule. No round (festival plan, storm, offstage) = plain schedule. A player may light a held lamp: interact → lit, +15 Lune friendship once per evening per player, toast + her happy emote. | `lamps.ts` | AUTHORITY: world-basics' documented `state.on` (wins over the dusk schedule) via `patchObject`; shared store `living.round` |
| **Villager activities** — `doing` → prop + work particles + quiet positional sfx + rare emotes: broom, anvil sparks/clang (smiths) vs timber knocks, stirring pot + steam (cooks), book, paper, can + droplets, rod line + bobbing float on the nearest water, teacup + steam, noodle bowl, board game, zzz, notes, embers at Lune's pole; children (and the teacher in the yard) play tag; walkers hurry (faster gait + splashes) in rain. Unknown `doing` → null (npc's own idle/anim). | `activity.ts` (pure table), `activity-view.ts` | LOCAL |
| **Pettable animals** — cats Hob (terrace_road), Pewter + Inkpot (Kettlewick) with a favourite spot per time of day; the stray dog visiting the farm 07:00–11:30 from day 3 (5 days of fuss → flag `living.dog.adoptable`, quest hook only); Butter the yak by Fen's cart on her market days. Pet once per day per animal per player. | `pets.ts` | AUTHORITY entities kind `living.pet` (not persistent, only on maps with players); shared store `living.petted` |
| **Wildlife** — herons (paddies, Tarn, river) take off when approached; frogs hop into water; fish shadows near banks scatter; squirrels at trunks; a dawn fox at the forest edge that melts away; serow silhouettes on High Pasture rocks; Hollis's owl + 2 owlets at the Cedarhush owl tree after dusk. | `wildlife.ts`, engine `critters.ts` | LOCAL |
| **Farm life** — birds on fences, posts, chimes, mailboxes; butterflies over flowering crops; bees in lines of 2–3 between hives and flowers; a crow at unguarded fresh seeds at dawn (visual only). | `farmlife.ts` | LOCAL |
| **Ambient** — shrine bell 06/12/18 (distance-attenuated across Kettlewick, faint next door); chimes + scare-chimes ring on gust rising edges (positional, ≤ 2 per gust, 6–10 s each); meal-time chimney smoke leaning downwind; after-rain puddles (decals) that dry by noon; dawn dew sparkle; Fen's hand bell at her cart. | `ambient.ts` | LOCAL (deterministic puddle tiles) |
| **Ambience variants** — see precedence below. | `audio.ts` | LOCAL |

## API (`game.systems.get('living')`, guard with `game.systems.has('living')`)
```ts
living.isHeld('kettlewick', uid);     // lamp held dark for tonight's round (all clients, from the store)
living.roundWindow();                 // { start, end, maps, late } from Lune's replicated plan, or null
living.pets;                          // ['cat.hob', 'cat.mist', 'cat.ink', 'dog.stray', 'yak.butter']
living.stats();                       // { critters, activities, puddles, drawn, ms } (perf / debug)
```
Pure helpers: `lamps.ts` (`roundWindow`, `holdTime`, `releaseTime`, `shouldIgnite`, `track`, `isRoundLamp`),
`activity.ts` (`pickActivity`, `ACTIVITIES`, `IDLE_DOINGS`, `attachOffset`), `ambient.ts` (`bellCrossed`,
`bellVolume`, `puddleAlpha`, `mealTime`), `audio.ts` (`refineAmbience`), `pets.ts` (`canPet`, `PETS`).
Signal `living.thanks`. Flag `living.dog.adoptable`. Entity kind `living.pet` (data `{pet, act, spot, hx, hy}`).

## Conventions for others
- **Round lamps** = `light` behaviour, not toggle/always/station, `state.on` unset, on `kettlewick` (all) and
  `terrace_road` (within 4 tiles of `switchback.lantern`). A lamp a player toggled (`state.on` boolean) is never touched.
- **New activity**: add a row to `ACTIVITIES` (+ `ALIAS` for synonyms). Props are `living.*` sprites; sfx lists fall
  through to the first id that exists. Context variants go in `pickActivity`.
- **Ambience precedence**: atmosphere decides which beds play and how loud. living wraps `audio.ambience` once and only
  renames generic beds to variants that exist — `birds → birds.<season>` (outdoors), indoor `rain.light/heavy →
  rain.roof` (+ 30 % light rain), `cave.drips → cave.<biome>` (+ 35 % drips) when the map has a `biome` param/def. It
  never adds a bed or raises a gain; the last request is replayed on `map:enter` / `season:change`.
- Budgets: ≤ 26 local creatures (× quality: touch 0.6, `gfx.quality`/`fx.quality` low 0.6), ≤ 14 villagers with
  activity juice per frame, everything culled to the camera.

## Debug
`living` (round + lamp counts + perf) · `living hold` / `living release` · `living pets` · `living critters` ·
`living off|on` (local cosmetics off, for A/B perf).

## Verify
```
npx vitest run src/systems/living     # 20 tests: round window/ordering/reach/straggle, world hold→light→release,
                                      # player lights + thanks once (2 players), away nights, activity selection +
                                      # fallback + coverage of real schedules, sprite/sfx ids, bell/puddles/ambience,
                                      # pets (spots, co-op once a day, snapshot), dog flag, budgets, creature lifetimes
npm run shot -- --params "scenario=living-dusk&seed=1&settle=20" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/living/dusk.png
npm run shot -- --params "scenario=living-square&seed=1&time=1600&at=square.bench.1" --ready "window.__scenarioDone === true" --out .scratch/living/sq.png
npm run shot -- --params "scenario=living-farm&seed=1&time=0630" --ready "window.__scenarioDone === true" --out .scratch/living/farm.png
```
Storyboards (private no-HMR server, see src/engine/ui/README.md): `.scratch/living/story.ts` (`MODE=square|farm|dusk`)
→ `.scratch/living/sheet-*.png`; perf A/B on `--mobile` + CPU throttle: `.scratch/living/perf.ts`.
