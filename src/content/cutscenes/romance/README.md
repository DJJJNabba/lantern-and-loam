# content/cutscenes/romance — the eight courtable villagers' scenes (owner: scenes-a)

80 scenes, one file per villager (`wren tobin sorrel ilka kesh maribel dorian lune`.ts, each default-exporting
`SceneDef[]`), loaded by the content loader into registry `cutscenes`, which the cutscenes system reads directly
(no loader system needed). `_kit.ts` is shorthand for steps/conditions (skipped by the loader). Premises: the
*Friendship arc* and *Courtship* of docs/design/cast.md. Local theatre only: clones, never real NPCs; outcomes go
through `cutscenes.commit`; only the triggering player watches.

## Ids and triggers (`romance.<npc>.<kind>`; every trigger excludes the 8 festival days; `once` per player)
| kind | trigger | priority |
|---|---|---|
| `h2 h4 h6 h8 h10` | `hearts ≥ n` + the previous milestone's flag (`romance.<npc>.h<n-2>`) + map / zone / time / weather / weekday below | 30 − n |
| `bouquet` | status `courting` (the npc system sets it when the `bouquet` is given), anywhere; opens with a cut to black | 60 |
| `date1` | courting, `hearts ≥ 8`, not partnered with someone else, place below | 40 |
| `date2` | courting, `hearts ≥ 9`, `romance.<npc>.date1`, not partnered elsewhere | 40 |
| `confession` | status `partner` (set by the npc system when the `keepsake` / Paired Cords is given at 10 bonds) + place below | 70 |
| `home` | partner + `romance.<npc>.partnered` + Restday (Sun) 06:00–10:00 in any farmhouse tier (`int.farmhouse[_2.._4]`) | 50 |

| npc | 2 | 4 | 6 | 8 | 10 | date 1 | date 2 | confession |
|---|---|---|---|---|---|---|---|---|
| wren | teahouse, Tue–Sat 9–12, dry | teahouse drying room 21:30+ | `bridge.upper` (zone `mist.oldbridge`) 19–21 clear | teahouse Mon 19:30+ (+Maribel) | farm `tea.old.1` mist 6–8:30 | `teahouse.garden` mist dawn | Posy's garden (`terrace_road`) Mon 9–12 (+Posy) | teahouse hearth 20:30+ (+Ysolde off) |
| tobin | `forge.yard` (zone `ambience.forge`) 17–19 | `shrine_ruins` `stone_table` Fri 13–17 (+Yew) | `int.hask_house` 19–22 | `int.smithy` 16:30–18:30 rain (+Hale) | farm porch 19:30+ wind | `chime.post` 18:30+ (+Lune) | Switchback bends dusk | `forge.yard` 18–21 |
| sorrel | apothecary 9–12 (not Wed) | Quince doorstep 22:30+ | `mushroom_logs` 6–9 rain | apothecary surgery 16–17:30 (+Maren) | `old_cedar` mist, `cedarhush.spirit_paths` | `fernbowl` the morning after rain | farm `shipping_crate` 6–9 | `river.bank` (zone `mist.kettle`) 19:30–22 |
| ilka | `switchback.wall` Tue/Thu 13–15:30 | `int.carpenter` 17–19:30 | `int.brandt_house` 18:30–21 (+Stellan) | farm upper wall 20:30+ clear, `farm.terrace.3` | same wall, morning, `story.ilka_wall` (+Stellan, Tobin) | Steamrest Inn Sat 18–21 (+Tobin, Berto) | `bridge.lower` Sun 9:30–13 | farm `lark_bench` 17–19:30 clear |
| kesh | `ferry.dock.end` (zone `ambience.reeds`) 17:30–20 | `boat.shed` rain morning | `int.ferry_hut` 20:30+ | `int.fishmonger` Sun 17:30+ (+Thessaly) | tarn mist 6–9, `tarn.ferry` (crossing to Heron Isle) | dock at dusk | `waterfall.pool` Fri (+Hale) | dock 21:00+ |
| maribel | noodle cart (zone `shop.noodle_cart`) 10–14 | `int.quince_house` 21+ (+Pim) | Archive Wed 17:30+ (+Dorian asleep) | `pantry.awning` rain 19:30+ | ropeway station 17:30+, `story.ledger.paid` (+Berto, Odessa, Pim, Wren, Dorian) | Steamrest `footbath` Wed 15–18 | Lantern Bridge 20–22 (+Nessa) | the shut cart 21:00+ |
| dorian | Archive 10–17 (ladder) | `woodlot.edge` Mon 10:30–12:30 | Archive 22:30+ rain | `inscription.wall.2` 17–19 (+Stellan) | square 15–16:30 clear (+Nessa) | Archive roof 19:30+ clear | teahouse Sun (+Wren) | `stargazing.rock.2` 21:00+ clear (+Linnet) |
| lune | `lantern.post.1` → `.3` → road, dusk | `int.lamp_loft` 14:30–17:30 | `int.lamp_loft` 22:30+ | `bridge.upper.2` mist 19–21:30 (+Sable) | `spirit_glade` mist, `spirit_glade.open` + `story.corra.letter` (+Sable) | Switchback head post 18–22:30 | farm door 21:30+ | `lamp_loft.roof` 22:30+ |

Order (enforced in `_kit.ts courtWhen`, fix-story): bouquet scene after `romance.<npc>.h8`; dates after the bouquet
scene (`romance.<npc>.courting`); confession after `romance.<npc>.h10`. A partnered player cannot start courting
anyone else: the npc system refuses the bouquet and plays this villager's bouquet scene (its `taken` branch).
Lune 10 is the sisters' unmasking, SHARED with `village.sable.h10` (cast.md): whichever plays first stages it and
sets `story.corra.unmasked` (+ `romance.lune.h10`); the other never fires.

## Flags set (shared; dialogue/schedules may read them)
`romance.<npc>.h2|h4|h6|h8|h10` (milestone seen) · `romance.<npc>.courting` · `romance.<npc>.date1|date2` ·
`romance.<npc>.partnered` (confession played — the villager has moved to the farm) · `romance.<npc>.home`.
Read: `farm.terrace.3`, `story.ilka_wall`, `cedarhush.spirit_paths`, `tarn.ferry`, `story.ledger.paid`,
`spirit_glade.open`, `story.corra.letter`, `rite.leaf`, `rite.stream`. Also `story.corra.unmasked` (Lune 10, see above). Never set: any `rite.*` flag.

## Conventions
- Every friendship scene: entrance and movement, a task on screen, a small surprise, a quiet beat, an ending image
  on black; exactly one choice (2–3 answers, each a different reply and +15…+45 friendship, never a trick).
- Partnered with someone else (`taken(npc)`): bouquet is accepted "with one hand" (Posy's custom = kindly not yet),
  10-bond scenes swap romantic lines for friendly ones, dates never fire.
- Interiors: nobody stands on the bottom rows (the dialogue box covers them) — the test checks it.

## Verify
```
npx vitest run tests/content/scenes_romance.test.ts   # vocabulary, actors, spots on real maps, ids, text fit, every path terminates + commits
npx vite-node .scratch/scenes-a/screenplay.ts         # readable screenplays -> .scratch/scenes-a/screenplay/<npc>.txt
npm run shot -- --params "scenario=scene-romance-play&seed=1&scene=romance.wren.h2" --ready "window.__scenarioDone === true" --out .scratch/x.png
# in game (debug): `cutscene romance.kesh.h10` · `cutscene list` · `cutscene unsee <id>`
```
