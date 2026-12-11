# Continuity report — the written content agreeing with itself and firing in play

Owner: fix-story (final fix wave). Canon order when texts disagree: lore.md / cast.md > story.md > quests, mail,
lore entries > scenes > dialogue. Fixes are the smallest edit to the less canonical text. Scripts:
`.scratch/fix-story/{text,ledger,gates,names,talks,fest,hidecount}.ts` (vite-node). Tests added:
`tests/content/{flags,terminology,scene_triggers}.test.ts`, `src/systems/cutscenes/staging.test.ts`, one npc test.

## 1. Continuity audit

Method: every player-visible string (10,323 rows: 6,217 dialogue, 2,663 scene, 431 quest, 174 mail, 112 lore, 246
festival talk, bios, rites, fallback voice — `tests/content/visible-text.ts`) dumped with source and speaker, then
searched for Stair-calendar years (1139–1203, 'NN), ages and spans ("thirty-three years"), family words, birthdays,
lantern keepers and dark dates, and every reveal-type line checked against the scene/flag that should reveal it.

### Canon table used (lore.md §0/§3/§11, cast.md at-a-glance + family trees)
| Fact | Canon | Checked against |
|---|---|---|
| Now | Mistbloom 1, 1204 of the Stair | all spans below |
| Ottilie | 1122–1203 (81); keeper Loam+Moon from 1146; Loam dark 1196 (74), Moon 1199 (77) | Posy h8 ('99, 77) ✓, night_before (53 Long Nights) ✓ |
| Dark dates | Herd 1163 · Stone 1171 · Hearth 1176 · Stream 1180 · Grove 1184 · Craft 1188 · Leaf 1191 | Oriel lit-lines (28 y, 20 y, 33 y) ✓, Kesh 24 y ✓, Garrick 33 y ✓ |
| Garrick | 77; knee on floor 14, winter '71; Deep Door 1158; Wenna to the Gates 1193, died 1194 | ✓ (tall tales left as tall tales) |
| Corwin Orlo | last Stream keeper; father of Thessaly, Dell, Rook; in Ostry with Dell since 1180 | fixed 2 |
| Kesh | 28; father Rook (old ferryman) in the lowlands | fixed 1 |
| Corra / Sable | 33; 17 in 1188; fled 1195 (Lune 18); back 1199; Lune 27 | fixed 4 |
| Oriel's 1188 vote | a secret: told in Oriel 6 (The Old Vote), public at Lanternfall Y1 | ordering fixed (6 lines) |
| Ages / birthdays | 28 villagers, cast.md table | every "birthday tomorrow" line and every stated age ✓ |
| Festival dates | Sp 13/26, Su 11/27, Au 14/28, Wi 12/28 | FestivalDefs ✓; romance/village triggers never on them ✓ |

### Contradictions fixed (14) and ordering violations fixed (10)
| Where | Was | Now | Why |
|---|---|---|---|
| dialogue/posy | chimney 1150, "Seventy years, he's sworn it" | "Fifty-four years" | 1204 − 1150 |
| dialogue/ysolde ×2 | argued with Posy "since 1140" | 1157 | Ysolde is 66 (born 1138) |
| romance.lune.h10 | Corra: "You were eleven when I went" | "eighteen" | Corra fled 1195 (cast.md) |
| romance.lune.h10 | "Lune's face, nine years older" | "six years older" | 33 vs 27 |
| romance.lune.h10 | "I did. Every mist. Nine years." (the glade lantern) | "Since I came back." | back in 1199 |
| romance.kesh.h6 | "Corwin Orlo. My father." | "Rook Orlo. My father." | Corwin is his grandfather |
| quests/corwins_pike | Corwin "lives in Ostry with Kesh's father" | "with Kesh's aunt Dell" | cast.md, Thessaly's own line |
| village.oriel.h10 | "For thirty-four years I had nothing to say them over" | "Since the last one went out…" | lanterns burned until 1199 |
| dialogue/oriel | Corra "left before there was one [next year]" | "There never was one. In the end she left." | she left in 1195 |
| story.ring.loam | Ottilie kept Loam "Forty years" | "Fifty" | 1146–1196 |
| festivals/harvest_table | "Chestnuts rolled down the Hundred Steps" | "roasted on a hot iron until they pop" | the activity is `chestnut_roast` |
| FestivalDefs activities | harvest_table / steam_snow_fair / long_night ids ≠ modules | ids of the modules | contract with the system |
| romance.wren.bouquet | trailing space in a page | trimmed | proofreading |
| Sable 10 + Lune 10 | BOTH stage the unmasking (restaged if both play) | one shared moment, see below | cast.md "Shared with Sable's 10" |
Ordering: Oriel's 1188 lines (5 dialogue lines + the Craft relit line) waited for nothing — now gated on
`oriel.told_1188` (set by Oriel 6) / `story.oriel_minutes` / `story.oriel_confessed`; romance order (bouquet scene
after 8-bond scene, dates after bouquet scene, confession after 10-bond scene) and the partnered-bouquet rule (§3).

### Judgement calls
- **Shared unmasking.** Whichever of `village.sable.h10` and `romance.lune.h10` plays first stages it and sets
  `story.corra.unmasked`; the other never fires. Sable's also sets `romance.lune.h10` so Lune's courtship chain
  continues. Lune's scene now completes the quest's talk objectives too. Both swap to `char.sable.unmasked` /
  `portrait.sable.unmasked` (fix-polish art; the stage keeps the old sheet/portrait if the art is absent).
- **"Nine years" without "I"** (cast.md) kept as written although she fled in 1195 and returned in 1199: read as
  "since she fled". Garrick's mutually contradictory tall tales (stag/badger, floor 14/50) are deliberate.
- **Kesh's float "Wenna. She came back once. Then didn't."** kept (reads as a death, not a departure).
- **Wenna "shut Gates at floor 30"** kept: the Gates sit between 30 and 31.
- story.md (storydata's) still says Corwin went "to his son" and lists old festival activity ids — the data wins.

## 2. Flag ledger (`tests/content/flag-ledger.ts`, `tests/content/flags.test.ts`)
Reads = Condition `flag`/`notFlag` everywhere in content (dialogue, scenes, quests, mail, shops, festivals, objects),
`flag` objectives, branch flags; sets = quest/rite/mail rewards, scene `flag` steps, dialogue choices, defs that set
by nature (rites, buildings, monsters) + system-set patterns (rites boons from `wardens.ts`, depths, building,
festivals, story, almanac, pets). Now **128 read / 156 set, 0 read-never-set, no misspelt near-duplicates**.
Wired: `depths.deep_door` (read by the Deep Door object, set by nobody → set by `story.deep_door`), `bram.lessons`
(Bram follow-up line), `hollis.room_idea` (Maren notices the string), `pim.told_maribel` (Maribel's line),
`oriel.told_1188` (new, see §1), `romance.lune.h10` from Sable 10. Set-never-read that remain on purpose:
`romance.<npc>.courting|date2|h10|home` and the story.md §8 milestone flags (documented for schedules/dialogue).
New beat lines: every villager says the Keeping Words back once after `story.keeping_words` (`dialogue/_beats.ts`).

## 3. Courtship rules (npc system)
- Partnered with someone else → a bouquet is taken "in one hand": consumed, no courtship, and the villager's own
  `romance.<npc>.bouquet` scene plays its kind `taken` branch on that client (payload `scene`; fallback pages).
- Keepsake still needs courting + 10 bonds and no partner elsewhere. Order enforced in `romance/_kit.ts`.
- Festival one-on-ones: the Vigil walk already ranked partner > courting > bonds; the Long Night reflections now
  always seat the partner (then anyone courted) beside you.

## 4. Scene staging and hooks
- `hideOthers` step + `autoHideOthers` rule (cutscenes `staging.ts`): ≥ 2 actors, not only the farmhouse, not a
  repeatable vignette → every real villager on the map is hidden (walk-ins too). Applies to 171/202 scenes.
- Scenes that ARE the conversation complete `talk` objectives (`talks: [...]`, committer `npc.talked`): 13 scenes.
- `rites.overrideAwakening` (public); the Moon's awakening is `story.finale`. `npc.addInteractHook` replaces the
  festivals' entity-kind wrap; `npc.addGiftExemption` makes the Mistblossom drawn-name gift exempt from the weekly
  limit; the Vigil hoods street lamps via `state.on`; festival `input` runs outside store updates.

## 5. Trigger reachability (`tests/content/scene_triggers.test.ts`)
For each of the 197 triggered scenes a solver builds a plausible state (date avoiding festivals, weather, time,
map, a FREE tile within reach of the near-spot or inside the zone, flags, bonds incl. courting for > 8, status,
quest states, items) on a full headless game; the real trigger must fire, the scene end (skipped) and commit, and
not fire again. Result: **all fire exactly once** except the two covered by main-story (`story.finale`,
`story.night_before`). The only failure found during the sweep was a harness artefact (times before 06:00).

## 6. Proofreading (`tests/content/terminology.test.ts`)
Canonical place/season/festival/Warden/shop names, chimes as money, British spelling, doubled words (deliberate
stammers allowed), spacing, `{c:}`/`{e:}`/placeholder markup. One real defect found (trailing space).

## Remaining
- Flags are shared world flags: in co-op one player's `romance.*`/`oriel.told_1188` gates the other's scenes/lines.
- Most quests still lack the per-giver "active" and "done" lines story.md §10 asks for.
- The sweep does not check that a cast villager's own schedule puts them near the scene at that hour (clones play
  regardless); `depths.deep_door` should also be set by depths when Kilnback falls if the door becomes blocking.
