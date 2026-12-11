# systems/story — the main line, end to end (system id `story`, owner: scenes-c)

Deps `cutscenes`, `rites`, `quests` (all optional at runtime, guarded). The quests own the journal and most flags
(story.md §8: quest rewards set every `story.*` flag there; rites set `rite.*`/`lantern.*`/boons/`cloudgate.open`;
depths sets `depths.boss.*`/`depths.dream_calmed`; quests set `lantern.loam.found`). **Nothing in §8 is assigned to
"story" and nothing there is un-owned** — this system keeps the staging and post-game state on top.

## The state machine (authority)
| event | does |
|---|---|
| `rite:relit` (lanterns 1–8) | the first one ever sets `story.first_light.<rite>` (the first Ring scene; later Ring scenes skip it) |
| `rite:relit` moon | refreshes the "Lanterns Kept" page |
| `flag:set farm.terrace.2/.3` | Posy's letter `story.terrace.<n>` next morning (MailDefs defined here unless content has them) |
| `day:start` | Moon burnt but no finale committed → `story.postgame`; on the epilogue day (`light_kept` active) Posy keeps the Ring (`ninefold_ring`) and Oriel the square (`npc.overrideSchedule`) |
| committer `story.finale_done` | `story.postgame`, `story.credits`, almanac lore `lanterns_kept` for every player, then `clock.endDay()` — free play resumes next morning |

Flags kept (`STORY_FLAGS` in logic.ts): `story.first_light.<rite>`, `story.postgame`, `story.credits`, and the scene
flags `story.arrived`, `story.loam_shown`, `story.ring_first`, `story.ring_seen.<rite>`, `story.invited`,
`story.gates_opened`, `story.deep_door`, `story.firstflame_scene`, `story.night_before`.

## Scenes and their glue (local)
- Scene defs: `src/content/cutscenes/story` (README there: list, triggers, flags).
- Conditions: `story.auto` (scenes may trigger: a UI and a non-throwaway session, or `?story=1`; `?story=0` / `setAuto`),
  `story.near {spot, r}`, `story.moon_ready` (eight lit, Moon rite complete, unlit), `story.moon_eve` (eight lit, every
  Moon set but the Kindling done, Firstflame carried).
- Letters: after `mail:read` of an `ottilie_*` letter by the local player, `story.letter.<mail>` plays once the screen
  closes.
- Verbs (`steps.ts`): `story.whisper` (Warden text with `{player}`), `story.vo` (letter voice-over, `~` = Posy's hand),
  `story.card` (paper epilogue card), `story.credits` (paper scroll: "Made by a team of AI agents orchestrated by
  Claude", the cast with portraits, the Wardens, fictional thanks; music `credits`; confirm speeds it up), `story.ring`
  (Ring lantern target + flare), `story.crowd` (28 villagers on `finale.*`, walking up), `story.wave`, `story.hollows`.
- Overlay screen `story.overlay` (non-modal, above the cutscene stage) draws vo / card / credits.

## The opening (fix-coop)
`story.arrival` holds the solo clock (`holdClock`), runs ~20 s (four pages, a fade from the gate to the door) and ends with
the committer `story.opening`: the first controllable moment is 06:10 with full energy. Condition `story.not_guest`
keeps the host's arrival off co-op guests; a guest gets `story.welcome` once (≤ 5 s card: "Welcome to … Farm / Ana is
expecting you"). Letter beats: besides `mail:read` (authority-only event), the reader's client watches its replicated
`mail` store, so a guest who reads an `ottilie_*` letter gets the beat too (deduplicated).

## Moon rite and the Firstflame
`rites.offer` matches by item id with no category filter, so the `key` item `firstflame` is accepted (tested); no
rites change was needed. The finale lights the lantern through the rites committer `rite.relight` (idempotent).

## Post-game
`story.postgame`: at night (20:00–05:00) each lit great lantern on the current map has its Warden keeping watch
beside it (faint, breathing; draw hook; skipped during scenes). The villagers' "Light kept" lines are the dialogue
writers' (`when: { flag: 'rite.moon' }` lines already exist for several). Almanac: LoreDef `lanterns_kept` (kind
`almanac`, the nine and the day each was lit) is discovered for every player by the finale.

## API (`game.systems.get('story')`)
```ts
story.phase();          // { act: 1..7, name, next }   story.litCount();   story.auto;   story.setAuto(true|false|null)
await story.play('story.ring.first');
```
Console: `story` (phase) · `story flags` · `story auto on|off` · `story play <id>`; `cutscene <id>` plays without
recording.

## Verify
```
npx vitest run tests/integration/main-story.test.ts     # Act I..VI + epilogue at the state level (~20 s)
npm run shot -- --params "scenario=story-scene&scene=story.firstflame&at=30" --ready "window.__scenarioDone === true" --wait 0 --out .scratch/scenes-c/ff.png
```
