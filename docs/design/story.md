# Lantern & Loam — Story Bible

> Owner: `storydata` (narrative designer). Data: `src/content/rites/*.ts` (the nine RiteDefs),
> `src/content/quests/{main,storylines,villagers,favours}.ts` (+ the quests agent's `starter.ts`),
> `src/content/mail/{ottilie,lanterns,calendar,friends}.ts` (+ `starter.ts`), `src/content/festivals/festivals.ts`,
> `src/content/items/story_keys.ts`, and the `gifts` field of every `src/content/npcs/<id>.ts`.
> Tests: `npx vitest run tests/content/story.test.ts`. Canon: GDD §4/§11/§16, lore.md, cast.md. Where this file and
> those disagree, they win and this file should be fixed. Everything here is original to this project.

## Contents
1. [The story in one page](#1-the-story-in-one-page) · 2. [Acts, triggers and flags](#2-acts-triggers-and-flags) ·
3. [The Nine Lanterns: offerings and pacing](#3-the-nine-lanterns-offerings-and-pacing) · 4. [Quest graph](#4-quest-graph) ·
5. [Mail calendar](#5-mail-calendar) · 6. [Festival design notes](#6-festival-design-notes) ·
7. [Story items and hooks for other owners](#7-story-items-and-hooks-for-other-owners) · 8. [Flags](#8-flags) ·
9. [Finale script outline](#9-finale-script-outline) · 10. [Dialogue hooks](#10-dialogue-hooks) · 11. [Gift tastes](#11-gift-tastes)

---

## 1. The story in one page

You come up the Skirts road with Ottilie Lark's letter. The farm is yours; the nine great lanterns are dark; the
Wardens are not angry, they are **waiting**. Over a year (or two) you relight the lanterns one offering at a time, and
the village wakes with them.

**Why the lanterns went dark** is told in pieces, and nobody is the villain:

| Lantern | Dark since | Why (who tells you, where) |
|---|---|---|
| Herd | 1163 | The Ambersides sold the flock and went to Ostry (`amberside_letter`, a week after the Herd lantern). |
| Stone | 1171 | Garrick broke his knee carrying a stranger's child out of floor 14 (`badger_tale`, `wennas_lantern`). |
| Hearth | 1176 | No keeper; the springs cooled over two winters (Berto, `hearth_lantern`). |
| Stream | 1180 | Corwin Orlo went down to his son in Ostry (`stream_lantern`, `corwins_pike` → `corwin_reply`). |
| Grove | 1184 | The Marrows ran out of heirs (Hollis, `grove_lantern`). |
| Craft | 1188 | The hungry winter: **Oriel cast the deciding vote** not to fund oil and paper, and young Corra was told "next year" (`oriel_hungry_winter` → `lanternfall_y1`, `rite.craft.reaction`). |
| Leaf | 1191 | **Posy broke her hip** on the Switchback (`leaf_lantern`, `rite.leaf.reaction`). |
| Loam | 1196 | Ottilie chose to spend her strength on the Moon (`loam_relit`). |
| Moon | 1199 | Ottilie could not finish the last switchback; Hollis carried her down (`tillys_cairn`). |

The deep truth arrives at the bottom of the Stair (`the_firstflame` → `the_keeping_words`): the bargain was never a
trade. The Hollen and the Wardens agreed to **keep each other company**. The Wardens slept because they believed
everyone had gone. The player does not defeat or pay anything: they come back and say "we're still here", and the
mountain believes them. Ottilie's five letters walk alongside: the tea chest (her cultivar), the letter to Posy (her
truth), the duck letter (her love), the keeper's notes (the way up), the almanac's last page ("I hope whoever comes
looks up" — Posy: "They came, Tilly").

---

## 2. Acts, triggers and flags

| Act | Quests (main) | Starts when | Ends when | Flags set |
|---|---|---|---|---|
| **I. Arriving** | starter chain `grandmother_letter` → `meet_posy` → `first_radishes` → `first_shipment` → `village_intro` → `loam_lantern` → `first_rite`; `tea_chest` | new game | first offering at Loam (`rite:offered` rite `loam`) | `lantern.loam.found` (quests system), `story.loam_seen`, `story.tea_chest` |
| **II. The First Light** | `the_eight_more`, `loam_relit`, `yew_first_whisper` | `first_rite` done | Loam relit (earliest early Stillsnow Y1) | `story.ledger_read`, `story.act2`, `story.yew_heard` |
| **III. The Village Wakes** | `leaf_lantern`, `stream_lantern`, `grove_lantern`, `hearth_lantern`, `halfway_up`, `lanternfall_y1` | `the_eight_more` done | four lanterns lit; Lanternfall Y1 | `story.four_lights`, `story.oriel_confessed` |
| **IV. The Deep Stair** | `stone_lantern`, `keepers_notes`, `dolms_gates`, `the_deep_door`, `the_firstflame` | `the_eight_more` / deepest ≥ 21 / `rite.stone` | Delving Dream calmed (`depths.dream_calmed`); `firstflame` in hand | `story.moon_notes`, `story.firstflame` |
| **V. The Long Night** | `the_keeping_words`, `long_night_y1`, `herd_lantern`, `craft_lantern`, `eight_lights`, `tillys_cairn` | Stillsnow Y1; `the_firstflame` done; eight lit | `cloudgate.open`; Tilly's Cairn reached | `story.keeping_words`, `story.long_night_1`, `story.act5`, `story.cairn` |
| **VI. The Ninth Lantern on Cloudgate** | `moon_lantern`, `light_kept` | `tillys_cairn` + `the_firstflame` done | Moon relit; epilogue in the square | `story.finale`, `story.epilogue` (rites: `rite.moon`, `mist.silver`, `finale.done`) |

The eight lantern quests are guidance only (journal + giver's voice); they complete on `rite.<id>`. Lanterns 1–8 can be
lit in any order. Acts III–V overlap by design: a player may light Stone before Leaf.

---

## 3. The Nine Lanterns: offerings and pacing

Rules used: Loam's first set completes inside the first two weeks; **every lantern forces at least three seasons**
(test: a set *forces* season S if more of its items are S-only than its `need` allows you to skip); a few N-of-M sets,
tag slots and quality slots; rewards follow economy.md (early sets 150–400, late sets 600–1,000; relights 1,000–5,000
plus a thing tied to the boon). "Strong" = greedy player (economy.md §11), "typical" = 5–7k spring.

| # | Set (id) | Items (need) | Becomes completable (strong / typical) | Reward |
|---|---|---|---|---|
| **Loam** | `first_furrow` The First Furrow | 5 radish, 3 mustard greens, 2 scallion, 1 hollow leek | **spring day ~9** / spring wk 2 (Posy's seeds; leek is wild) | 5 cabbage seeds |
| | `rows_in_the_high_sun` | eggplant 2, cucumber 5, corn 2, chili 5 (3 of 4) | summer wk 2 | 400 |
| | `what_the_frost_spares` | squash, 3 sweet potato, 3 carrot, 5 red bean | autumn wk 2 | 10 rich loam |
| | `the_toads_bed` | kale 3, turnip 3, snowroot 2, leek 1 (3 of 4) | winter wk 1–2 | 600 |
| | `kept_fine` | fine cabbage, 3 fine rice, 1 superb vegetable | spring wk 3 (fertilizer) / summer | 3 spirit loam |
| | **relight** | | **early Stillsnow Y1** / Stillsnow Y1 | 1,000 + 5 goldthread crocus seeds; glasshouse (`farm.glasshouse`) |
| **Leaf** | `the_first_leaf` | 3 mistblossom petal, 2 terrace violet, 1 mist sorrel, 3 any tea leaf (3 of 4) | spring wk 1–3 | 200 |
| | `two_leaves_and_a_bud` | 10 any tea leaf, night jasmine, green tea | summer wk 2–3 (cuttings mature ~summer 1; Posy's lesson) | 500 |
| | `three_cups` | green, oolong, black tea | summer wk 3 | 600 |
| | `what_the_macaque_steals` | chrysanthemum, 3 climbing grape, 2 goldfan nut, sweet bean bun (3 of 4) | autumn wk 2 | 2 candied chestnuts |
| | `its_honest` | 2 fine tea, 3 superb tea leaf | summer–autumn (mist mornings) | 5 mist tonic |
| | **relight** | | **autumn wk 2–3** / late autumn Y1 | 1,500 + 2 Cloud Needle cuttings; tea shed, gentle mist, rare cultivars |
| **Stream** | `snowmelt` | blushing bitterling (farm pond), 2 pebble loach, rush barb | spring wk 1–2 | 20 loam worms |
| | `long_days_on_the_water` | ferrywake bream, glowgill minnow, bankhopper, 2 tarn perch (3 of 4) | summer wk 1 | 10 hopper bait |
| | `return_the_first` | dusk smelt, lanternfin char, moonscale carp | autumn wk 1 (Fishing 2) | 500 |
| | `ankle_deep` | duckweed loach, gilt crucian, 3 any trap catch | spring–summer (traps: Fishing 3 or Orlo's) | 2 fish traps |
| | `stand_like_sill` | veilfin, thunderhead eel, mossback newt, whiskerjaw (2 of 4) | summer–autumn (Fishing 3–4, mist/storm/night) | heron-quill float |
| | **relight** | | **autumn wk 1–2** / autumn Y1 | 1,500 + 10 sinker dough; the ferry (`tarn.ferry`) |
| **Grove** | `fiddleheads_and_fog` | 3 fiddlehead, 2 bamboo shoot, 3 hollow leek, wardwort | spring wk 1–2 | mushroom log |
| | `take_one_of_three` | 3 brookmint, 5 hillbramble berry, glimmerfern, apricot cap (3 of 4) | summer wk 1–2 | 350 |
| | `the_long_way_round` | 2 russet bolete, 5 wild chestnut, 3 pine nut, 3 climbing grape | autumn wk 1 | 2 tappers |
| | `what_the_mist_keeps` | dewcap, mistmote lichen, mist sorrel (2 of 3) | first mist day | 400 |
| | `heartwood` | 50 wood, 10 hardwood, 3 resin, 10 moss | spring wk 2 (copper axe or Ilka 2) | 2 cedar balm |
| | **relight** | | **autumn wk 1** / autumn Y1 | 1,500 + wardenroot seed + 2 mistblossom seeds; spirit paths, Spirit Glade |
| **Hearth** | `a_spare_bowl` | porridge, 2 steamed rice, stick-grilled fish, mushroom skewers (3 of 4; all campfire) | spring wk 2–3 | 300 |
| | `obens_larder` | 2 bamboo shoot, 3 cucumber, 3 sweet potato, 1 any honey | autumn wk 2 (honey: Fen's chestnut honey any Tuesday) | 5 spring salt |
| | `ember_and_root` | 2 ember-roast sweet potato, 2 toasted nuts, Heron's Share | autumn wk 2 (Kesh 2 bonds) | 500 |
| | `something_hot_in_stillsnow` | snowroot broth, rimecap stew, 2 hung smelt, Ninefold hotpot (2 of 4) | winter wk 1 (kitchen ~autumn Y1) | 2 butter tea |
| | `oben_never_eats_alone` | 5 any dish, 2 any cup of tea | whenever (the inn sells dishes) | 2 comb honey |
| | **relight** | | **early Stillsnow Y1** (in time for the Fair) / winter Y1 | 1,500 + a bee hive; hot springs, bathhouse |
| **Stone** | `dolms_change` | 99 stone, 15 copper ore, 5 coal | spring (floors 1–10) | 300 |
| | `the_mountains_bones` | 5 copper, 3 iron, 1 silver bar | summer–autumn (silver floor 18+ or the forge after Gutterwhisker) | 800 |
| | `cellar_gallery_vault` | loam agate, drip calcite, cave pearl, bellstone, lamp amber (3 of 5) | summer–autumn (floors 1–30) | 5 stone eggs |
| | `what_the_old_hands_left` | badger votive, crock seal, gutter whisker, 2 any relic (3 of 4) | summer–autumn (bosses 10, 20) | 700 |
| | `what_a_badger_digs_for` | 5 hillbramble berry, 5 wild chestnut, 3 snowroot, 10 loam worms | **winter** (summer + autumn + winter) | 5 delver's loaf |
| | **relight** | | **early Stillsnow Y1** / Stillsnow Y1 | 2,000 + 3 mist eggs; floors 31–60 (`depths.lower`) |
| **Herd** | `hen_and_duck` | 6 hen egg, 3 duck egg | late spring (coop 4k) / summer | 20 hay |
| | `milk_and_wool` | 3 any milk, 1 any wool, goat cheese (2 of 3) | summer–autumn (barn / rabbits) | 600 |
| | `rest_the_high_meadow` | 3 terrace violet, 2 skybell lily, 3 thornhip, 3 goatsthyme | autumn wk 1 (spring + summer flowers kept) | 400 |
| | `fodder_for_the_long_winter` | 10 hay, 5 ember leaf, 3 corn | autumn | 300 |
| | `sure_footing` | 1 any deluxe product, 2 fine milk, 2 superb eggs | autumn (affection) | 800 |
| | **relight** | | **late autumn Y1** / winter Y1–spring Y2 | 2,000 + mulberry sapling; upper meadow, silk, deluxe breeds |
| **Craft** | `vespers_palette` | 5 mistblossom petal, 5 ember pepper, 5 ember leaf, ochre nodule | autumn wk 1 | 20 bark paper |
| | `a_crooked_lantern` | amber, red, pink, green paper lanterns, small stone lantern (3 of 5) | spring wk 3–4 (Lune 2–3, Stellan 2) | 5 lamp oil |
| | `the_crock_shelf` | 3 pickles, 2 preserves, 1 any dried good | summer (Farming 2–3) | 600 |
| | `made_by_hand` | 5 bark paper, incense, 2 lamp oil | spring (Fen's Saturday incense; Lodge oil) | 400 |
| | `the_long_wait` | fruit wine, goat cheese, dark brick tea, clear rice wine (2 of 4) | autumn (cask Farming 6, press, cellar) | 800 |
| | **relight** | | **late autumn Y1** / winter Y1 | 2,500 + 2 lantern gourd seeds; the Night Market (Fridays) |
| **Moon** | `the_kindling` | **Firstflame**, Warden's Eye (the Dream's drop), 2 lamp oil | after floor 60 | — |
| | `the_years_turning` | mistblossom petal, skybell lily, ember leaf, hushberry (one per season) | any winter with a full store | 500 |
| | `the_low_steps_remember` | wardenroot, a radiant tea, a legendary fish | year 2 (wardenroot 40 days in mist) | 1,000 |
| | `the_middle_steps_remember` | veilbloom, Long Night soup, dreamstone | after Grove + Long Night Y1 card + floors 51–60 | 1,000 |
| | `the_high_steps_remember` | any deluxe product, blue paper lantern, moonpetal | Stillsnow (moonpetal seeds from `eight_lights` / `tillys_cairn`) | 1,000 |
| | **relight** | requires the other eight | **Long Night Y1** (exceptional) / **Stillsnow Y2** (typical) | 5,000 + `finale_light_kept`; the finale |

Pacing in one line: Loam's first set by day 10; Stream, Grove and Leaf light in Lanternfall Y1; Loam, Hearth and Stone
light at the turn of Stillsnow; Herd and Craft late Y1 or early Y2; the Moon on a Stillsnow night.

---

## 4. Quest graph

`→` = `next` (starts on completion); `⇢` = `start` condition (also needs the listed season/hearts/flag).
Quest ids are in the data files; the test proves the graph acyclic and reachable from the starter chain.

```
MAIN
grandmother_letter → meet_posy → first_radishes → first_shipment → village_intro → loam_lantern → first_rite
meet_posy ⇢ tea_chest → lark_ribbon_find → lark_ribbon_tin (⇢ also posy_first_tea)
first_rite ⇢ the_eight_more → {leaf, stream, grove, hearth, stone, herd, craft}_lantern, halfway_up, eight_lights
first_rite ⇢ loam_relit → yew_first_whisper
first_rite ⇢ lanternfall_y1 (autumn 21–28, Y1) · long_night_y1 (winter 21–28, Y1)
first_rite + deepest ≥ 21 ⇢ keepers_notes
stone_lantern → dolms_gates → the_deep_door → the_firstflame → the_keeping_words
eight_lights → tillys_cairn ;  tillys_cairn + the_firstflame ⇢ moon_lantern → light_kept

STORYLINES (side)
School:  village_intro + spring 8+ ⇢ school_letter → school_charter ⇢(summer/autumn) school_pupils → school_inspector
Bell:    village_intro + deepest ≥ 1 ⇢ bell_first_cast ⇢(summer+) bell_old_moulds ⇢(autumn+) bell_out_loud ⇢(winter) bell_casting
Ledger:  village_intro + spring 10+ ⇢ ledger_jar ⇢(summer/autumn) ledger_tams_letter → ledger_on_account ⇢(autumn/winter) ledger_paid_in_kind
Ferry:   village_intro + deepest ≥ 1 ⇢ ferry_oarlocks → ferry_keep_afloat ⇢(+posy_first_tea) ferry_sail ;  rite.stream ⇢ ferry_far_shore
Mist:    meet_posy + mist ⇢ hob_is_missing → mist_company ⇢(Nessa 6) undelivered_letter → undelivered_letter_read ⇢(rite.grove) the_glade_lantern ⇢(rite.stream) sables_teacher

VILLAGERS / FAVOURS (side)                       giver      starts
flume_lesson, forage_lesson                      ilka/sorrel first_radishes
storm_limb                                       hollis     first_radishes, spring/summer
bug_net_lesson → (⇢ summer) two_hundred_seven     juno       village_intro
kesh_first_cast ⇢ kesh_dare_char ⇢ corwins_pike   kesh       village_intro / spring|autumn / autumn|winter
kesh_first_cast ⇢ thessaly_ugly_three (summer), ice_fishing_practice (winter 1–11)   thessaly
garrick_first_delve → garrick_brine_crock ; ⇢ pim_first_floor (summer/autumn, giver odessa)
wennas_lantern → wennas_lantern_home             garrick    Garrick 4 + deepest ≥ 21
dorian_cases ⇢ dorian_votives (deepest ≥ 21) ; badger_tale (rite.stone)        dorian
almanac_1139 → posy_win (autumn or Posy 4) ; fifty_years (Posy 6 + Ysolde 4) ; paired_cords (courting anyone)   posy/ysolde
missing_fifth_cup (spring 3–11 Y1, First Flush prep) wren ; ysolde_adequate (posy_first_tea) ysolde
four_hundred_pages (Sorrel 2) ; winter_fever (winter, maren) ; owlet_watch (summer storm, hollis)
carrot_itis (ledger_jar + Maribel 3) ; nine_notices (summer/autumn, odessa) ; stellan_vs_garrick (Pim 2, giver pim)
britts_roses (Stellan 2) ; oriel_hungry_winter (autumn, the_eight_more) ; ilkas_kept_wall (Ilka 4) ; anselms_bridge (Anselm 6 + Ilka 4)
ropeway_mailsack → ropeway_deliveries (Nessa 3) ; butter_ride (cart days, giver pim) ; the_real_rarity (rite.grove, fen)
forty_goats (summer/autumn, bram) ; duck_census (summer storm, anselm) ; bathhouse_reopens (rite.hearth, berto)
Festival prep (Y1): missing_fifth_cup (sp 3–11) · mistblossom_names (sp 18–25, yew) · splash_practice (su 1–10, anselm) ·
firefly_hoods (su 20–26, linnet) · the_usual (au 7–13, maribel) · forty_two_flames (au 8–26, lune) ·
a_play_in_three_acts (au 1–24, berto) · ice_fishing_practice (wi 1–11, thessaly) · kindling_oil (wi 18–26, yew)
```

Counts: 23 new main quests (30 with the starter chain), 72 new side quests (22 storyline steps, 50 villager/favour),
every one of the 28 villagers gives at least one. `posy_first_tea` (starter) teaches the four tea machines incl. the
firing pan; crafting data references it.

**Objective mechanics used** (all exist): `talk`, `reach` (map + spot), `deliver`, `collect` (tag `relic`/`votive`),
`craft` (item), `catch` (fish), `flag`, and `event` on `rite:offered`, `rite:relit`, `festival:start`, `floor:reached`,
`crop:planted`, `forage:picked`, `node:broken` (match `mapId`), `critter:caught`, `mail:read`, `npc:met`.

---

## 5. Mail calendar

Every `when` fires once per player on the first morning it holds. Mail without `when` is sent by a quest/rite reward.

| When | Mail (from) |
|---|---|
| Spring 1 | `grandmother_letter`, `nessa_mailbox` (starter) · `posy_welcome` after `meet_posy` · `odessa_flyer` day 2 |
| Spring 3 | `almanac_mistbloom` (Oriel) |
| first Tuesday after `meet_posy` | `fen_cart_first` (Fen) |
| after `village_intro` | `inn_dish_of_the_day` (Berto), `oriel_crane` (starter) |
| deepest floor ≥ 1 | `lodge_tally` (Garrick) |
| Spring 11 / 24 | `invite_first_flush` (Ysolde) / `invite_mistblossom_viewing` (Yew) |
| Spring 15+ | `pim_pond` (Pim) |
| Summer 1 | `almanac_highsun` · Summer 8+ `pim_ransom` · Summer 9 `invite_paddy_splash` (Anselm) · Summer 25 `invite_firefly_vigil` (Linnet) |
| Autumn 1 | `almanac_lanternfall` · Autumn 12 `invite_harvest_table` (Berto) · Autumn 26 `invite_lanternfall` (Lune) |
| Winter 1 | `almanac_stillsnow` · Winter 10 `invite_steam_snow_fair` (Berto) · Winter 26 `invite_long_night_kindling` (Oriel) |
| friendship milestones | one note from each of the 28 villagers at 2–4 bonds (`note_<npc>`); recipes match their friendship unlocks |
| 8 bonds with any courtable | `posy_bouquet` (attaches a `bouquet`) |
| boss `depths.boss.brine_crock` | `forge_iron` (Hale) |
| each relighting (next morning) | `rite.<id>.reaction` — Posy, Wren, Thessaly, Hollis, Berto, Garrick, Bram, Oriel, Yew |
| after boons | `pantry_glasshouse_seeds` (loam) · `carpentry_tea_shed`, `teahouse_cuttings` (leaf) · `inn_bathhouse` (hearth) · `pasture_silk`, `amberside_letter` (herd; Sunday after) · `night_market_opens` (craft) |
| Year 2 spring 5+, Loam lit | `parent_letter` |
| quest rewards | `ottilie_tea_chest`, `ottilie_to_posy`, `ottilie_moon_notes`, `ottilie_duck_letter`, `ottilie_almanac_last`, `ropeway_letter`, `corwin_reply`, `linnet_school_saved`, `odessa_policy`, `kesh_float`, `lune_corra`, `garrick_sleeps`, `berto_curtain`, `pim_vegetable`, `posy_they_came`; rite reward `finale_light_kept` |

**Ottilie's five letters, at story beats:** tea chest (Act I, `tea_chest`), the duck letter (Act II, Loam relit — under
the glasshouse tile), the last almanac page (Act III, four lanterns), the keeper's notes (Act IV, deepest 21+), the
letter to Posy (autumn Y1 or Posy 4 — and the letter is handed to Posy as an item).

---

## 6. Festival design notes

FestivalDefs are in `src/content/festivals/festivals.ts`; `activities` ids are the contract with the festival system.
General rules for all eight: the village is on the venue map from opening; shops close (the `festival_<id>` stall
opens); villagers follow festival overrides (`npc.overrideSchedule`); quests listen to `festival:start` (emit it when
the first player arrives or at opening — `lanternfall_y1`, `long_night_y1`, `school_inspector` and `bell_casting`
depend on it). Rewards are small and social: friendship (+40–80 to the villagers you join), a ribbon/trophy item where
noted, and the stall's recipe cards. Nobody loses chimes at a festival. All activities must work with touch (tap
targets, no hover) and in co-op (each player scores separately; shared rewards to the farm).

### First Flush — spring 13, 09:00–15:00, `kettlewick` (`festival.square`, `festival.first_flush.bushes`)
- **Day:** 06:00 Ysolde sets the first bud on a saucer at `ninefold_ring` (cutscene if a player is there). 09:00 open.
  10:00–11:00 `flag_picking`. 12:00 lunch at the stall. 13:00 `blind_tasting`. 14:30 results by Oriel at `square.crane`.
- **`flag_picking`:** 60 game-minutes among potted bushes in the `bushes` zone. Each bush shows sprigs of three
  kinds (bud, flag, pair). Tap/use to pick; only flags score (+1); a pair is −1 ("three is greed"); a bud is 0 but
  Pekoe's share — the first bud of the day placed on the saucer gives +3. Score = flags; Wren scores 41–48, Anselm 30.
- **`blind_tasting`:** nine cups at the long table; for each, choose cultivar (Kettlewick Common, Broadleaf, Red
  Terrace, Cloud Needle, Silvertip, Shade Jade) and grade (Kitchen/Guest/Festival/Lantern). 1 point each half. Hints:
  item descriptions of the teas; players with Teacraft ≥ 3 see one wrong answer greyed. Wren 13–15 of 18.
- **`fastest_flag` / `nose_guess`:** children's race (Pim, Juno; the player may join, 3 flags fastest); sniff a lid
  and name one of three teas, any time, once.
- **Who stands where:** Ysolde `square.crane` (judge), Wren at the bushes, Posy heckling on `square.bench.1`,
  Maribel `square.noodle_stall`, Oriel `square.center`, Pim at the bushes "helping", Fen's goods at `market.pitch.1`.
- **Topics:** Posy vs Ysolde on the 1139 tie; Wren's nerves; "first to Pekoe". After `rite.leaf`, Pekoe's tracks on
  the saucer at dawn (the bud is gone, a flower left in its place).
- **Rewards:** winner of picking gets a `flag_ribbon` ×3 and +100 with Ysolde and Wren; tasting score ≥ 12 →
  `tea_leaf_first_flush` ×3. First Flush rice and the flag ribbon card at the stall.

### Mistblossom Viewing — spring 26, 10:00–16:00, `kettlewick` (`festival.mistblossom_viewing`: Hundred Steps + avenue)
- **Day:** 10:00 blankets out. `gift_exchange` all day. 12:00 `blossom_silence` (one game-minute; the HUD fades,
  the music drops to wind, petals thicken). Afternoon `petal_catch` and `picnic`.
- **`gift_exchange`:** at arrival the player draws a villager's name from Yew's bowl (`shrine.steps` stand-in:
  Yew at the top of the Hundred Steps). Giving that villager any gift today counts as a birthday-strength gift (×3,
  not ×8) and is outside the weekly limit; another villager has drawn *you* and gives you a small item
  (their friendship note gift tier).
- **`petal_catch`:** petals drift down in the zone; tap/walk into one before it lands. Nine catches = a wish:
  +1 luck buff for the rest of the day and a `petal_garland`. Pim never makes nine.
- **Who:** Yew top of the steps; Lune painting blossom on lanterns at the avenue; Linnet teaching petal-counting to
  Pim and Juno; Stellan asleep on a blanket; Hollis at the Cedarhush edge "not enjoying it"; Maribel's stall.
- **Topics:** things people meant to say all winter; "she's breathing pink"; Sable is seen on the shrine steps in mist years.

### Paddy Splash — summer 11, 09:00–15:00, `paddies`
- **Day:** 09:00 Anselm's speech about ducks at `farmstead.porch`. 10:00 `planting_race`. 12:00 cold noodles. 13:00
  `duck_herding`. 14:00 `mud_tug`; `frog_catch` all day for children.
- **`planting_race`:** each player gets a lane in `paddy.north`/`paddy.south` (flags on stakes) and 12 seedlings.
  Plant one per tile in a straight line; time + straightness (each tile off the lane line costs 2 s). Anselm 95 s,
  Ilka & Tobin team 100 s. The Reeds have won since 1196; beating Anselm sets him happily furious (+150 Anselm).
- **`duck_herding`:** eleven ducks, three gates in a row, a bamboo pole: ducks move away from the player at walking
  pace; tap to wave the pole (scatter a little). Time to pen all eleven. Captain always goes last.
- **`mud_tug`:** best of three button/tap-rhythm tug over the ditch; losers go in. Oriel is splashed regardless.
- **Who:** Anselm `dyke.path`, Linnet `duck_pond.2`, Ilka & Tobin `paddy.south`, Juno at the ditch with a frog jar,
  Maribel serving at `farmstead.porch`, Oriel on a stool by the sluice.
- **Rewards:** race winner `ribboned_straw_hat`; herding under 90 s → 10 `grain_mash`.

### Firefly Vigil — summer 27, 20:00–24:00, `kettlewick` (`festival.firefly_vigil`: riverside walk)
- **Day:** 20:00 all lanterns hooded (blue smudge light). `vigil_walk` along the Kettle. 24:00 `firefly_count` result at
  `oldbridge`. `name_saying` at the bridge for anyone who asks.
- **`vigil_walk` / `firefly_count`:** walk slowly (running scatters them and resets your count for the minute); a
  counter in the corner ticks as fireflies blink within your lantern radius. Invite one villager to walk with you
  (talk → "walk with me?"); they follow at your pace and talk once at the halfway lamp — a quiet scene per villager
  (romance-friendly). At midnight each says a number; closest to Linnet's true count wins luck for a week
  (+1 luck buff 7 days). "Enough" is always an allowed answer.
- **Who:** Linnet on the school roof (`school.tree` stand-in until a roof spot exists), Yew on Oldbridge, pairs on
  `bridge.*` and `river.bank*`; Juno and Pim allowed to stay up.
- **Topics:** the dead of the summer; Ottilie; who people would walk with. No loud lines.

### Harvest Table — autumn 14, 11:00–17:00, `kettlewick` (`festival.harvest_table.tables`)
- **Day:** 11:00 tables. `potluck` 11–13 (place any cooked dish on your seat's plate). 13:00 judging: Oriel and
  Berto walk the table, then Oben's bowl. 15:00 `chestnut_roll` down the Hundred Steps. `fountain_bobbing` all day.
- **`potluck` judging:** never a score shown; every dish gets one line from Oriel and one from Berto keyed to its
  tags (sweet/savory/spicy/warm, fish_dish, festival dish, value band). One dish is chosen for the Village Book: the
  highest (price × 1.5 if the dish uses a seasonal autumn crop) — the player's if it beats Posy's pickles (which it will
  not in year 1 unless it is Oben's pot or better). Reward: the dish's recipe goes in the book (flavour) and +200 with
  Berto, Oriel and Maribel.
- **`chestnut_roll`:** pick a chestnut, flick power with a timing bar; furthest down the steps wins 3 `candied_chestnuts`.
- **Who:** Stellan in the place of honour at `square.center`, judging walls not food; Posy with her pickles; Dorian
  with something store-bought; Berto cooking too much at `square.noodle_stall`; Maribel serving.

### Lanternfall — autumn 28, 16:00–23:00, `kettlewick` (`festival.lanternfall`, `launch` tile on Lantern Bridge)
- **Day:** 16:00 `lantern_making` with Lune on `bridge.middle`. 18:30 Berto's play in years when `story.play_staged`
  (cutscene). 19:00 `ledger_reading` by Oriel at `bridge.middle.2` (main story beat: the year's lanterns are read
  aloud; `lanternfall_y1` confession; `school_inspector` result). 20:00 the bell: `lantern_float`. `whose_lantern` after.
- **`lantern_making`:** choose a paper colour you know (amber always), write two short lines (preset choices: let go
  of / hope for; touch friendly) — purely personal.
- **`lantern_float`:** on the bell every lantern launches; the camera follows yours round the bend. Kesh rows out to
  free stuck ones. With each great lantern lit, one more large lantern joins the flotilla.
- **`whose_lantern`:** three lanterns drift by; guess the painter (Lune/Juno/Wren). +50 with whoever you guess right.
- **Topics:** what people let go of; Oriel's 1188 vote (Y1); Bram sings if `story.play_staged` or Bram 6+.

### Steam & Snow Fair — winter 12, 10:00–16:00, `steamrest` (ice fishing on `mirror_tarn` `ice.hole`)
- **Day:** 10:00 `snow_sculpture` theme announced by Berto at `inn.door` ("Wardens"). 11:00–13:00 `ice_fishing`
  (Thessaly at the scales; if the festival system can only host one map, run it at `springs.edge` as "pool fishing").
  13:00 `egg_race` at the egg pool. 14:00 `snowball_war`. `spring_soak` only when `steamrest.hot`.
- **`snow_sculpture`:** place 5–9 snow blocks on a 3×3 plot and choose a Warden silhouette; judged by Ilka and
  Stellan who argue (score = blocks placed × symmetry bonus). Tobin's snow bell actually rings.
- **`ice_fishing`:** 60 game-minutes, heaviest single fish wins; weights from the catch `size`. Frostcrown on a snow
  day wins outright and Thessaly says nothing for a full minute. Prize: `red_cord_knot`.
- **`egg_race`:** cook three eggs in the pool (net bag, timing) — perfect = 3 `steamrest_eggs`.
- **`snowball_war`:** children vs everyone; the children always win; joining is +50 Pim and Juno.
- **Tone:** cold and brave while the springs are cold (lanterns hooded with frost, Berto over-cheerful); joyful
  after `rite.hearth` (`spring_soak`: +energy, +warmth buff, "In you go").

### Long Night Kindling — winter 28, 17:00–24:00, `kettlewick` (`festival.square`, `festival.long_night_kindling.steps`)
- **Day:** 17:00 `brazier_lighting` by Yew at the shrine (top of the Hundred Steps; `shrine.steps` once
  `shrine_ruins` exists). 17:30 `kindling_round`. 21:00 `names` at `ninefold_ring`. 22:00 `reflections`.
- **`kindling_round`:** everyone carries a flame (the player's hand lantern lights) down the nine posts and through
  the village behind Lune; touching each lantern post lights it (~30 posts); the last one is the Switchback head
  post, and everyone says "Light kept" together. In years with `story.bell.cast`, the new bell rings at midnight and
  Lune times the last post to its note.
- **`names`:** Oriel speaks the year's dead. Year 1: "Ottilie Lark" first. Player choice: say a name of your own
  (free text or "I'll say the name").
- **`reflections`:** sit beside one villager (any met); they say one thing they are glad of from the year (keyed to
  quests done/flags), the player picks one of three of their own. Children asleep in laps.
- **Finale year:** if `rite.moon` happens tonight, the village sees the Pass light from the square (see §9).

---

## 7. Story items and hooks for other owners

`src/content/items/story_keys.ts` (all 0-price; sprites `item.<id>` still to draw — placeholders until then):

| id | category | Given by | Used by |
|---|---|---|---|
| `firstflame` | key | `the_firstflame` reward (when `depths.dream_calmed` is set) | Moon rite `the_kindling` (consumed: set on the Kindling Stone) |
| `bouquet` | misc | mail `posy_bouquet` (8 bonds with any courtable villager) | npc system: courting at 8 bonds |
| `keepsake` (Paired Cords) | misc | `paired_cords` reward (while courting anyone) | npc system: partner at 10 bonds |
| `ottilie_straw_hat` | gear (hat, farming +1) | `long_night_y1` reward | wear it |
| `lark_ribbon_cutting` | misc | `lark_ribbon_find` (×3) | `lark_ribbon_tin` |
| `letter_to_posy` | key | `almanac_1139` | `posy_win` |
| `tin_lids_box` | misc | `lark_ribbon_tin` | keepsake (Posy loves it if returned) |
| `ropeway_mailsack` | misc | `ropeway_mailsack` | `ropeway_deliveries` |
| `corra_letter` | key | `undelivered_letter` | `undelivered_letter_read` |
| `wenna_lantern` | misc | `wennas_lantern` | `wennas_lantern_home` |
| `bell_mould` | misc | `bell_old_moulds` | `bell_out_loud` |
| `bronze_oarlocks` | misc | `ferry_oarlocks` | `ferry_keep_afloat` |
| `tam_letter` | misc | `ledger_tams_letter` | `ledger_on_account` (Odessa also loves it as a gift) |
| `school_charter` | key | `school_charter` | `school_pupils` |
| `reader_mask` | key | `sables_teacher` | keepsake |

**Requests to other owners (hooks, not done by me):**
- **Shops:** please also stock `bouquet` at the Pantry when the browsing player has 8+ bonds with any courtable
  villager (`when: { any: [{ hearts: { npc: 'wren', min: 8 } }, …] }`, 300 chimes), and `keepsake` at the Kettle & Crane
  (or Lune's Night Market pitch) when the player is courting anyone (custom `npc.status`), 1,000 chimes — so co-op
  players and second courtships are never stuck on the one-time mail/quest.
- **Crafting:** optional recipe `bouquet` = 3 `tag:flower` + 1 `fiber`, workbench, unlock `{ hearts: any courtable ≥ 8 }`.
- **Rites:** `firstflame` is a `key` item — please make sure `rites.offer` accepts key-category stacks.
- **Depths:** set `depths.boss.<id>` (brine_crock, old_gutterwhisker, unlit_keeper, old_kilnback) and
  `depths.dream_calmed` exactly as depths.md §4.3 says; Dolm's question ("Who is it for?") belongs in the scene after
  the Dream — any answer naming someone other than the player, default "Everyone".
- **Lore/maps:** none of Ottilie's letters are placed as map objects; they arrive by mail at the beats above. If a map
  later places `note_tea_chest` etc. as readable objects, keep the mail anyway (the mail is the story beat).
- **Cutscenes:** finale outline §9; the awakening scenes are the rites system's.

---

## 8. Flags

**Set by story content** (quest `flag` rewards). Dialogue, schedules, maps and shops may read any of these.

| Flag | Set by | Meaning / readers |
|---|---|---|
| `story.loam_seen` | `loam_lantern` (starter) | found the Lantern of Loam |
| `story.tea_chest` | `tea_chest` | read Ottilie's tea-chest note |
| `story.ledger_read` | `the_eight_more` | knows the Ledger and the Ring |
| `story.act2` | `loam_relit` | first lantern lit |
| `story.yew_heard` | `yew_first_whisper` | Yew heard a Warden (Yew's lines change) |
| `story.four_lights` | `halfway_up` | four lanterns lit |
| `story.oriel_confessed` | `lanternfall_y1` | Oriel's 1188 vote is public |
| `story.oriel_minutes` | `oriel_hungry_winter` | minutes of 1188 found |
| `story.moon_notes` | `keepers_notes` | read Ottilie's keeper's notes |
| `story.firstflame` | `the_firstflame` | carrying the Firstflame |
| `story.keeping_words` | `the_keeping_words` | the truth at the bottom is known (village lines) |
| `story.long_night_1` | `long_night_y1` | first Long Night kept |
| `story.act5` | `eight_lights` | eight lit; Yew's moonpetal given |
| `story.cairn` | `tillys_cairn` | stood at Tilly's Cairn |
| `story.finale` | `moon_lantern` | ninth lantern lit |
| `story.epilogue` | `light_kept` | epilogue played |
| `story.school.letter`, `story.school.charter`, `story.school.pupils`, `story.school.saved` | School Count chain | night-class schedule variants (Bram, Nessa, Garrick at `int.school`) after `.pupils` |
| `story.bell.tried`, `story.bell.together`, `story.bell.cast` | Bell chain | new shrine bell rings at Long Night after `.cast` |
| `story.ledger.jar`, `story.ledger.found`, `story.ledger.paid` | Ledger chain | Maribel to cookery school (Y2 spring) after `.paid` |
| `story.ferry.patched`, `story.ferry.sail`, `story.ferry.crossed` | Ferry chain | Kesh's lines; Nessa adds the far shore |
| `story.sable.met`, `story.corra.letter`, `story.corra.unmasked`, `story.reader_mask` | Mist Sister chain | Corra's clear-day schedule (Y2) after `.unmasked` |
| `story.ribbon_found`, `story.posy_lids`, `story.posy_won`, `story.fifty_years` | Posy quests | Posy/Ysolde lines |
| `story.badger_tale`, `story.wenna` | Garrick quests | Garrick sleeps without his lamp after `.wenna` |
| `story.ropeway_letters`, `story.fen_rarity`, `story.ilka_wall`, `story.rivals_crossing`, `story.pim_lantern`, `story.bathhouse`, `story.play_staged` | villager quests | flavour lines; Pim walks Juno home at dusk after `.pim_lantern`; play at Lanternfall after `.play_staged` |

**Read by story content, set by other systems:**

| Flag | Set by | Read by |
|---|---|---|
| `lantern.loam.found` | quests system sighting | `loam_lantern` (starter) |
| `rite.loam` `rite.leaf` `rite.stream` `rite.grove` `rite.hearth` `rite.stone` `rite.herd` `rite.craft` `rite.moon` | rites (also `lantern.<id>` and boon flags: `farm.glasshouse`, `recipe.tea_shed`, `farm.mist_gentle`, `tea.rare_cultivars`, `tarn.ferry`, `cedarhush.spirit_paths`, `spirit_glade.open`, `steamrest.hot`, `steamrest.bathhouse`, `depths.lower`, `pasture.upper_meadow`, `ranch.silk`, `ranch.deluxe`, `kettlewick.night_market`, `mist.silver`, `finale.done`) | lantern quests, mail, side quests |
| `cloudgate.open` | rites (eight lit) | `eight_lights` |
| `depths.boss.brine_crock`, `depths.boss.unlit_keeper`, `depths.boss.old_kilnback` | depths | `garrick_brine_crock`, `forge_iron`, `wennas_lantern`, `the_deep_door` |
| `depths.dream_calmed` | depths | `the_firstflame` |

Custom conditions used: `quests.deepest` (quests), `npc.status` (npc). Events used: see §4.

---

## 9. Finale script outline

For the cutscene writers. Trigger: the rites system's Moon awakening (`theatre('moon')`) after the last offering; the
lines below are the story beats around it. Text rules: short lines; Wardens speak without quotation marks, two lines
at most; Hush says the player's name.

1. **The climb (gameplay).** `cloudgate` from `shrine_ruins`. Snow, night, cloud sea below. At `tilly_cairn` (if not
   seen) a short beat: Hollis's flat stone, "Far enough, Tilly. — H." The player may sit.
2. **The Kindling Stone.** The player sets the Firstflame lantern on `kindling_stone`; the last slot fills. Wind drops.
   Optional: the player says names (Long Night years: the reeve's list; otherwise Ottilie's).
3. **The heart catches.** The mistglass block glows from inside; the light goes *out* through the cloud like a ring
   on water (camera pull-out to `cloud_sea`).
4. **Eight answer.** Far below, eight points of light flare one under another down the mountain — Herd, Hearth,
   Stone, Stream, Grove, Craft, Leaf, Loam on the farm. In Kettlewick the Ninefold Ring blazes (cut to the square:
   whoever is there; on the Long Night, everyone).
5. **Hush.** The snowbank beside the lantern lifts and turns: it was the owl's back all along. Eyes open. Wings fill the
   sky. No sound.
6. **Hush speaks.** `{player}.` (beat) `Ottilie.` (long beat) `She said you'd come. She said it every Long Night. I heard.`
7. **The grey lifts.** Mist below turns silver and gentle (`mist.silver`). Every bell, chime and lantern-bell on the
   mountain rings once (the shrine bell is Tobin's if `story.bell.cast`).
8. **Light kept.** On the Long Night: every villager in the square says "Light kept" (play the village line-up,
   oldest to youngest; Posy last, touching the Ring). Otherwise the line comes in `finale_light_kept` next morning.
9. **Descent / credits.** Each Warden glimpsed in its place, awake: Brumble yawning in the toad's bed, Pekoe stealing
   Wren's notebook, Sill at the Lip, Russet on the Listening Cedar, Oben chin-deep at Steamrest, Dolm at the Stair
   arch counting pebbles, Tuft on the Knuckle, Vesper over the Night Market, Hush on the Pass.
10. **Epilogue quest** `light_kept`: the Ring, Posy, Oriel; `posy_they_came` arrives the next morning. Year 2 continues.

---

## 10. Dialogue hooks

For the dialogue writers (lines keyed with `when: { quest: { id, state: 'active' } }` or the flags above):
- Every quest `giver` should have one line while their quest is `active` (the journal text is in their voice; the
  line can echo it) and one `once` line on `done`.
- `talk` objectives complete on any chat; a quest-specific `once` line with `when: { quest: { id, state: 'active' } }`
  and `priority: 10` makes those moments land (e.g. `the_keeping_words`: Dorian reads the marks; Yew's answer).
- After `story.keeping_words`, a village-wide line set: "We're still here."; after `story.finale`, "Light kept." as
  greeting from everyone for a week.

---

## 11. Gift tastes

Filled for all 28 villagers in `src/content/npcs/<id>.ts` (`gifts` only), from cast.md *Gifts*. 7–8 loves, 8–12
likes, 3–6 dislikes, 2–5 hates each; ids beat tags beat categories, so specific loves override broad dislikes
(Sable loves the blue lantern but dislikes loud colours; Juno dislikes gems but loves beetles). Every villager has at
least two loves obtainable in the first spring (shops from day one, spring forage, spring festivals) — tested.
Notable mappings where the bible names something that is not an item: Wren's brass tea scale → `furn_scales`;
Ysolde's plum-blossom branch → `furn_vase_branches`; Bram's goat bell → `charm_brass_chime`; Fen's and Nessa's map
scroll → `furn_scroll_mountain`; Garrick's lamp wick → `dream_lantern_wick` and `lamp_oil`; Odessa's letter from Tam →
story item `tam_letter`; Yew's plain steamed buns → `steamed_rice`; Lune's moon cakes → `nine_dot_honey_cakes`.
