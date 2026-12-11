# content/cutscenes/village — village scenes (owner: scenes-b)

100 scenes for the cutscenes system (`src/systems/cutscenes/README.md`): **70 friendship scenes** for the twenty
non-courtable villagers (3 each at 3 / 6 / 9 bonds; 5 each at 2 / 4 / 6 / 8 / 10 for Posy, Oriel, Garrick, Yew and
Sable, who carry the lantern story), **18 set-pieces** for the five village storylines, **12 ambient vignettes**.
Every file default-exports `SceneDef[]` into the content registry `cutscenes`, which the cutscenes system reads
directly (play, triggers, `cutscene list`). Local theatre only: clones, never real NPCs; outcomes are queued
`friendship` / `give` / `flag` steps committed by the system (skipping still commits). Original writing throughout.

## Files
`_kit.ts` staging builders (`open`/`close` cut framing, `cast`/`me`/`prop`, `say` with per-villager voice blips,
`choose` = choice + inline branches that always terminate, trigger helpers `near`, `rested`, `hearts`, `quest`) ·
`_lint.ts` step walker, running-time estimate, screenplay renderer · one file per villager (`posy.ts` …) ·
`story-school|bell|ledger|ferry|mist.ts` · `ambient.ts`. `_` files are not content.
Glue: system `scenes` (`src/systems/scenes-content`) registers two conditions:
`{ custom: { id: 'scenes.near', args: { spot, r } } }` (local player within r tiles of a spot) and
`{ custom: { id: 'scenes.rest', args: { id, days } } }` (scene unseen for `days`; weekly vignettes).

## Conventions
- Ids: `village.<npc>.h<bonds>`, `village.story.<line>.<beat>`, `village.ambient.<name>`.
- Outdoor scenes fire when the player is near the staging spot; interiors on entering the room. All bond scenes are
  `once` (per player); vignettes `once: false`, `priority: -10`, at most weekly, no outcomes, no player clone.
- Seated clones sit 3 px below the seat line (sorts them in front of chair backs) — use `cast(…, { anim: 'sit' })` /
  `pose(id, 'sit')`. Keep marks off furniture tiles (tables occlude clones).
- Mist scenes (all of Sable's) require weather `mist`; Sable never says "I" until the last scene.

## Conversations and staging (fix-story)
`talks: ['npc', …]` on a scene = it IS that conversation: quest `talk` objectives complete on commit (committer
`npc.talked`, system `scenes`). Scenes with ≥ 2 actors hide the other real villagers on the map while they play
(cutscenes `autoHideOthers`); vignettes do not.

## Flags set
`story.corra.letter` (Sable 8, the letter read aloud) and `story.corra.unmasked` (Sable 10, the unmasking) — the
flags Sable's and Yew's dialogue already read. `village.sable.h10` also sets `romance.lune.h10` (the unmasking is
shared with Lune's 10; neither fires once `story.corra.unmasked` is set); Oriel 6 sets `oriel.told_1188` (his 1188
lines wait for it). Nothing else: the storyline quests set their own `story.*` flags,
and no storyline quest waits on a flag that nobody sets (checked by the test). Friendship +20…+100 per scene;
gifts: `candied_chestnuts` (Posy 2), `charm_echo_bell` (Hale 9), `tarn_perch` (Thessaly 3).

## Friendship scenes (trigger: map, hours, conditions)
- **anselm** — `h3` Rivals (the scoreboard) (paddies, 0945-1130, anselm 3+, not storm/snow, near dyke.path) · `h6` Captain (the storm) (paddies, 1630-1900, anselm 6+, rain/storm, near duck_pond) · `h9` Never Won (int.reed_farmstead, 2045-2300, anselm 9+)
- **berto** — `h3` Act One (int.inn, 1900-2100, berto 3+) · `h6` The Mushroom Truce (int.inn, 1130-1330, berto 6+, autumn) · `h9` Understudy (steamrest, 1415-1630, berto 9+, rain/storm, near springs.edge)
- **bram** — `h3` Who's Singing (high_pasture, 1945-2130, bram 3+, not rain/storm/snow, near pasture_hut.porch) · `h6` Song for the Village (the book) (int.pasture_hut, 1745-2000, bram 6+, rain/storm) · `h9` Practice (eyes open) (high_pasture, 1500-1645, bram 9+, not rain/storm/snow, near singing.rock)
- **fen** — `h3` Rarities (terrace_road, 1900-2100, fen 3+, Tue/Sat, near fen.camp) · `h6` The Blue Door (kettlewick, 2100-2230, fen 6+, Tue/Sat, near bridge.lower) · `h9` The Float (int.ferry_hut, 1830-2130, fen 9+, kesh 6+, Tue/Sat)
- **garrick** — `h2` Bigger Each Time (hollow_stair, 1200-1400, garrick 2+, not rain/storm/snow, near lodge.porch.chair) · `h4` The Edge (the Stone lantern) (hollow_stair, 1715-1830, garrick 4+, near mine.mouth.edge) · `h6` Lamp Lit (int.lodge, 2300-0200, garrick 6+) · `h8` Wenna (int.lodge, 1830-2200, garrick 8+, rain/storm) · `h10` Lights Out (int.lodge, 2000-0200, garrick 10+, flag story.wenna)
- **hale** — `h3` Temperature (int.smithy, 0800-1700, hale 3+, not Fri) · `h6` The Charcoal (the wedding bell) (shrine_ruins, 0800-0930, hale 6+, Sun, winter 1-7, near stone_table) · `h9` The Key (int.smithy, 0600-0830, hale 9+, flag story.bell.cast)
- **hollis** — `h3` Release (cedarhush, 1445-1630, hollis 3+, spring, near owl_tree) · `h6` Two Houses (Sunday dinner with Maren) (int.ranger_cabin, 1830-2100, hollis 6+, Sun) · `h9` Prints (cedarhush, 0545-0745, hollis 9+, mist, near spirit_path.start)
- **juno** — `h3` Gerald (kettlewick, 0630-0840, juno 3+, rain/storm, near apothecary.herb_garden) · `h6` The Jar (int.thane_house, 1945-2045, juno 6+) · `h9` The Evidence (cedarhush, 0745-0930, juno 9+, Sat, near owl_tree.2)
- **linnet** — `h3` Two Desks (int.school, 1430-1730, linnet 3+, Mon/Tue/Wed/Thu/Fri) · `h6` The Stone Chart (shrine_ruins, 1645-1900, linnet 6+, not rain/storm/snow, near ruins.hall) · `h9` Five Desks (int.school, 0800-1200, linnet 9+, flag story.school.saved)
- **maren** — `h3` The Overlook (eyes shut) (terrace_road, 1245-1415, maren 3+, not rain/storm/snow, Thu, near overlook) · `h6` The Letter (int.maren_house, 1930-2200, maren 6+, rain/storm) · `h9` Partner (Vey & Solace) (kettlewick, 1700-1900, maren 9+, sorrel 8+, not rain/storm/snow, near door.apothecary)
- **nessa** — `h3` The Race (Nessa vs Fen and Butter) (farm, 0810-0915, nessa 3+, Tue, near mailbox) · `h6` Six Shelves (int.courier_loft, 1745-2000, nessa 6+) · `h9` The Letter (undelivered) (int.courier_loft, 2030-2330, nessa 6+, quest undelivered_letter active)
- **odessa** — `h3` Stocktake (On Account) (int.pantry, 1530-1800, odessa 3+, Sun) · `h6` The Lamp Under the Door (int.quince_house, 2245-0200, odessa 6+) · `h9` Tam's Letter (int.pantry, 1400-1600, odessa 9+, not Sun)
- **oriel** — `h2` The Permit (int.elder_hall, 0900-1630, oriel 2+, not Sun) · `h4` Chess Lesson (int.elder_hall, 0730-1100, oriel 4+, Tue) · `h6` The Old Vote (1188) (int.elder_hall, 1400-1700, oriel 6+, rain/storm) · `h8` Juno's Letter (int.thane_house, 1930-2200, oriel 8+) · `h10` The Words (Lanternfall) (kettlewick, 2130-0100, oriel 10+, autumn 28, flag story.act2, near bridge.middle)
- **pim** — `h3` The Dare (the crane bell) (kettlewick, 0750-0850, pim 3+, Mon/Tue/Wed/Thu/Fri, near square.center) · `h6` The Storeroom (int.pantry, 1830-1945, pim 6+, autumn/winter) · `h9` Lantern of His Own (hollow_stair, 1245-1430, pim 9+, Sat, near lodge.porch)
- **posy** — `h2` Two Leaves and a Bud (terrace_road, 0600-0830, posy 2+, not rain/storm/snow, near wick_cottage.garden) · `h4` Two Cups (the two chairs) (int.wick_cottage, 1800-2030, posy 4+, rain/storm) · `h6` The Overlook (terrace_road, 1600-1800, posy 6+, not rain/storm/snow, near overlook) · `h8` The Ribbon (the month they did not speak) (farm, 0600-0900, posy 8+, mist, flag story.ribbon_found, near larks_ribbon) · `h10` The Lids (int.wick_cottage, 0900-2000, posy 10+, flag story.posy_lids)
- **sable** — `h2` The Reading (terrace_road, 1130-1400, sable 2+, mist, near shrine.roadside.2) · `h4` Bread (cedarhush, 0700-0930, sable 4+, mist, near spirit_path.end) · `h6` The Bridge ("always has") (kettlewick, 1800-1945, sable 6+, mist, near bridge.upper.end) · `h8` The Letter (read aloud; signed Corra) (shrine_ruins, 0800-1200, mist, quest undelivered_letter_read active, not has corra_letter, near shrine.steps.2) · `h10` Unmasked (Mist Sister pay-off) (spirit_glade, 2030-0200, mist, flag rite.grove+story.corra.letter, (quest the_glade_lantern active | sable 10+ lune 8+))
- **stellan** — `h3` Drains (kettlewick, 0900-1200, stellan 3+, rain/storm, near square.bench.1) · `h6` The Tremor (int.brandt_house, 1845-2030, stellan 6+) · `h9` The Last Wall (the recarved stone) (kettlewick, 1745-1900, stellan 9+, not rain/storm/snow, near bridge.lower)
- **thessaly** — `h3` Gills (kettlewick, 0800-1230, thessaly 3+, not Thu, near fishmonger.stall) · `h6` Stew on Trial (int.inn, 1830-2130, thessaly 6+, Tue) · `h9` Aunt's Letters (int.fishmonger, 1900-2200, thessaly 9+)
- **yew** — `h2` The Reading (kettlewick, 0640-0800, yew 2+, near square.crane) · `h4` Reckless (shrine_ruins, 1300-1630, yew 4+, Fri, near stone_table) · `h6` Silence (int.shrine_hall, 1815-2100, yew 6+) · `h8` The Charcoal (Yew and Hale) (shrine_ruins, 0930-1200, yew 8+, Sun, winter 1-7, near courtyard.gate) · `h10` First Whisper (shrine_ruins, 0600-1200, yew 10+, (flag rite.loam | flag rite.leaf | flag rite.stream | flag rite.grove | flag rite.hearth | flag rite.stone | flag rite.herd | flag rite.craft), near shrine.steps)
- **ysolde** — `h3` The Overlook (the only tea she envied) (terrace_road, 0915-1100, ysolde 3+, not rain/storm/snow, Mon, near overlook) · `h6` Progress (int.teahouse, 1945-2200, ysolde 6+) · `h9` Two Cups ("There she is") (int.teahouse, 1445-1700, ysolde 9+, Mon)

## Storyline set-pieces (serve the quests in src/content/quests/storylines.ts)
| id (`village.story.`) | beat | trigger | quest step served |
|---|---|---|---|
| `bell.cracked` | Ninety-Two Seconds (the night pour) | kettlewick, 2100-0100, quest bell_first_cast active, near forge.yard | bell_first_cast |
| `bell.blessing` | The Reeve's Blessing (honour the old bell) | int.elder_hall, 0900-1630, quest bell_old_moulds active | bell_old_moulds: reeve, Ilka, Garrick |
| `bell.casting` | The Casting (father and son, in the snow) | kettlewick, 1000-1600, quest bell_casting active, winter, near forge.yard | bell_casting |
| `bell.first_ring` | The Bell's First Ring (Long Night, pay-off) | shrine_ruins, 1645-2000, winter 28, (flag story.bell.cast | quest bell_casting active), near shrine.bell | bell_casting: Hear the bell ring at the Long Night Kindling |
| `ferry.moulds` | Nobody Has the Moulds (oarlocks) | int.smithy, 0800-1700, quest ferry_oarlocks active, not Fri | ferry_oarlocks: Get Hale to admit he has the moulds |
| `ferry.caulk` | Keep Her Afloat (the caulking) | mirror_tarn, 0900-1700, quest ferry_keep_afloat active, near ferry.dock | ferry_keep_afloat |
| `ferry.crossing` | The Ferry's First Crossing (pay-off, after the Stream lantern) | mirror_tarn, 0800-1800, flag rite.stream, quest ferry_far_shore active, near ferry.dock | ferry_far_shore: Cross to the far shore with Kesh |
| `ledger.budget` | The Budget (Oriel sees the red column) | int.elder_hall, 0900-1630, quest ledger_on_account active | ledger_on_account: Speak to the reeve, carefully |
| `ledger.rounds` | Paid in Kind (asking round) | kettlewick, 1000-1700, quest ledger_paid_in_kind active, near notice_board | ledger_paid_in_kind: Ilka, Thessaly, Fen, Berto, Bram |
| `ledger.evening` | The Ledger Evening (pay-off; Odessa 10) | kettlewick, 1700-2030, flag story.ledger.paid, Sun, near pantry.door | after ledger_paid_in_kind (story.ledger.paid) |
| `mist.hob` | Hob Is Missing (the masked figure) | cedarhush, 0600-1800, mist, quest hob_is_missing active, near spirit_path.start | hob_is_missing: Follow the mist / Speak to the masked figure |
| `mist.posy_knows` | I Know That Walk (Posy watches the road) | terrace_road, 0900-1800, mist, flag story.sable.met, near wick_cottage.garden | after hob_is_missing (story.sable.met) |
| `mist.yew_guessed` | What Yew Guessed | int.shrine_hall, 1200-2100, (quest undelivered_letter_read active not has corra_letter | flag story.corra.letter) | undelivered_letter_read: Ask Sister Yew what she has guessed |
| `mist.round` | Light Kept (Corra walks the round beside Lune) | kettlewick, 1730-2100, flag story.corra.unmasked, winter 28, near from.terrace_road | after the unmasking (story.corra.unmasked); Long Night coda |
| `school.letter` | Under Five (Juno finds the letter) | int.school, 1400-1730, quest school_letter active, Mon/Tue/Wed/Thu/Fri | school_letter: Hear Juno out / Ask Linnet |
| `school.charter` | Any Person Who Would Learn (the charter) | int.archive, 0900-1800, quest school_charter active | school_charter: Search the Archive / Help Dorian |
| `school.night_class` | Night Class (the first lesson) | int.school, 1700-2100, flag story.school.pupils, Sun | after school_pupils (story.school.pupils); Linnet 8 |
| `school.count` | The School Count read aloud (pay-off) | kettlewick, 1845-2100, quest school_inspector active, autumn 28, near bridge.middle.2 | school_inspector: Be in the square for Lanternfall |

Pay-offs: `school.count` (the count read aloud at Lanternfall) · `bell.first_ring` (Tobin and Hale ring the new
bell together, `bell.shrine` at full volume) · `ledger.evening` (paid in kind at the Pantry door) ·
`ferry.crossing` (keyed to `rite.stream`; ends by landing the player at `ferry.far`) · `village.sable.h10`
(unmasking to Lune) + `mist.round` (Long Night coda). Nessa 9 stages `undelivered_letter`; Linnet 9 follows
`story.school.saved`; Hale 9 follows `story.bell.cast`; Garrick 10 follows `story.wenna`; Posy 10 `story.posy_lids`.

## Ambient vignettes (weekly, 15–30 s)
`stellan_court` (kettlewick, 0900-1200, near square.bench.1, not rain/storm/snow) · `yew_chess` (shrine_ruins, 1300-1630, near stone_table, Fri) · `berto_chairs` (int.inn, 0930-1130, near stage) · `noodle_bicker` (kettlewick, 1200-1400, near square.noodle_stall, not rain/storm/snow, not Sun) · `nessa_pim_race` (kettlewick, 1530-1730, near square.center, not rain/storm/snow) · `hollis_owlet` (cedarhush, 0600-0730, near ranger_cabin.porch, not rain/storm/snow) · `bram_goats` (high_pasture, 1815-1945, near goat.fold, not rain/storm/snow) · `porch_tales` (hollow_stair, 1830-2130, near lodge.porch.chair, not rain/storm/snow) · `anselm_brags` (kettlewick, 1200-1330, near square.center.3, Mon/Thu) · `thessaly_rain` (kettlewick, 0800-1230, near fishmonger.stall, rain/storm, not Thu) · `snowball_war` (kettlewick, 0745-0850, near square.center, snow, Mon/Tue/Wed/Thu/Fri) · `teahouse_feud` (int.teahouse, 1000-1130, near table.1, not Mon)

## Verify
```
npx vitest run tests/content/scenes_village.test.ts   # vocabulary, actors/spots vs real maps, speakers, emotions,
                                                      # outcomes, sprites/sfx/music, triggers, 45–100 s, storyline flags
npx vite-node .scratch/scenes-b/screenplay.ts         # proofreading screenplay -> .scratch/scenes-b/screenplay.txt
npm run shot -- --params "scenario=scene-village-play&scene=village.posy.h4" --ready "window.__scenarioDone === true" --out x.png
SCENE=village.posy.h4 npm run shot -- --script tools/scenario/scene-village-board.ts   # 8-frame storyboard
```
Debug console: `cutscene village.posy.h4` plays any scene without its trigger.
