# content/cutscenes/story — the main-line scenes (owner: scenes-c)

`SceneDef[]` files in the content registry `cutscenes` (the cutscenes system reads the registry directly: `cutscene
list`, triggers, `play`). `_lib.ts` (skipped by the loader) holds the shared vocabulary: the `AUTO` gate, tile/spot
targets, the Kindling Song verses, accents, the 28 villagers oldest→youngest, finale places, Ring lines and watchers.
Custom verbs (`story.whisper|vo|ring|crowd|wave|hollows|credits|card`) and conditions are defined by
`src/systems/story` (README there); unknown verbs are skipped, so every scene degrades gracefully.

Every `when.cond` starts with `{ custom: { id: 'story.auto' } }`: scenes trigger by themselves only in real sessions
(title flow, saves, co-op), or with `?story=1` — never in `?map=…` screenshot sessions or headless tests.

## Scenes
| id | file | trigger (`when`) | commits |
|---|---|---|---|
| `story.arrival` | arrival.ts | `farm`, Y1 Mistbloom 1, 06:00–10:00, not a co-op guest (`story.not_guest`): Posy at the gate, the key, a fade to the door, "Kettle first". ~20 s, clock held (`holdClock`) | `story.arrived`, `call story.opening` (06:10, full energy) |
| `story.posy_lantern` | arrival.ts | `farm`, flag `lantern.loam.found` (quests sighting), 06:00–21:00: Posy shows the dark Lantern of Loam | `story.loam_shown` |
| `story.letter.<mail>` | letters.ts | none — the story system plays it after the local player closes `ottilie_tea_chest`, `ottilie_duck_letter`, `ottilie_almanac_last`, `ottilie_moon_notes`, `ottilie_to_posy` (music `letter`, one line in her hand) | — |
| `story.ring.first` | village.ts | `kettlewick` zone `festival.square`, 17:00–23:30, any of lanterns 1–8 lit: the first Ring lantern at dusk, villagers drift in, Elder Oriel's speech, "Light kept" | `story.ring_first` |
| `story.ring.<rite>` ×8 | village.ts | same place/time, `rite.<rite>` + `story.ring_first`, not the first-lit lantern: the Ring flares, the villager most tied to it speaks (`RING_LINES`) | `story.ring_seen.<rite>` |
| `story.invitation` | village.ts | `farm`/`kettlewick`/`terrace_road` 16:00–23:00, `cloudgate.open`, Moon unlit: the grey thins off the summit; Yew | `story.invited` |
| `story.dolms_gates` | depths.ts | `depths:30` within 5 tiles of spot `gates`, `rite.stone`: three thumps, Dolm's shape, "a stone for a stone", the Gates grind open | `story.gates_opened` |
| `story.deep_door` | depths.ts | `depths:50` within 5 tiles of `door`, `depths.boss.old_kilnback`: «For the one who woke me.», nine dots, the door rolls aside | `story.deep_door` |
| `story.firstflame` | depths.ts | `depths:60`, `depths.dream_calmed`: the Dream curls up and fades, votives kindle, the Wardens' Bed (hollows awake/asleep, the owl's never used), Dolm: "Who is it for?" ("Me." → "Again."), the lantern takes the Firstflame, the Keeping Words copied | `story.firstflame_scene` |
| `story.night_before` | finale.ts | `int.farmhouse` 18:00–02:00, `story.moon_eve` (eight lit, Moon sets done but the Kindling, Firstflame carried): Posy at the door; "never a thing one person could carry" | `story.night_before` |
| `story.finale` | finale.ts | `cloudgate` zone `finale`, `cloudgate.open`, `story.moon_ready` (Moon rite complete, unlit) **or** `rite.moon` already lit; not `story.postgame` | `rite.relight` (rites committer) mid-scene; `story.finale_done` at the end |

The arrival/letter/item hand-offs are flavour: quest progress never depends on a scene (the Firstflame item is the
`the_firstflame` quest reward; the Moon relight also has the rites system's own paths).

## The finale (`story.finale`, ~4.5 min, skippable, commits on skip)
1. **The climb** — fade in at dusk on the switchback below the arch; the player walks up; the whole village (28 clones
   with lanterns) climbs behind and settles on `finale.1..28`; night falls; Posy: "We're done with that."
2. **The lighting** — the names (choice), the lantern set on the Kindling Stone, the wind drops, the heart catches
   (`rite.theatre` moon lit) → `call rite.relight {rite:'moon'}` + `commit`; music `finale`; the ring of light.
3. **Eight answer** — camera sweep down the eastern cloud sea as tiny lights flare one under another (Herd, Hearth,
   Stone, Stream, Grove, Craft, Leaf, Loam); card: the Ninefold Ring blazes.
4. **Hush** — the snowbank at `hush.sleep` lifts; wings fill the sky in silence; "{player}." "Ottilie." "She said
   you'd come…"; the grey lifts (fog → 0, silver tint); every bell rings once.
5. **The song** — the eight arrive on `warden.<key>` as the Kindling Song verses appear; Hush's verse; the refrain with
   the lanterns lifting oldest → youngest (`story.wave`), Posy last: "Light kept, Tilly."
6. **The truth** — "It was never a bargain. Only company." / "We slept because we thought everyone had gone." /
   "You are still here." / "So are we."
7. **Ottilie's last letter** (voice-over) → the player looks up → **dawn** → the epilogue card → the **credits**
   (paper scroll, music `credits`) → travel home → `call story.finale_done` (post-game, the night ends).
If the Moon was lit another way, the scene starts at 4 with Hush already awake and the village gathered.

## Verify
```
npx vitest run tests/integration/main-story.test.ts
npx tsx tests/integration/serve.ts 5391 &
TAG=finale N=14 DT=17 npx tsx tools/shot.ts --url http://127.0.0.1:5391 --params "scenario=story-scene&scene=story.finale" \
  --ready "window.__scenarioDone === true" --wait 0 --script .scratch/scenes-c/board.ts      # storyboard frames
```
In game: `cutscene story.finale` (with the state from `tools/scenario/story-scene.ts`), `story` for the phase.
