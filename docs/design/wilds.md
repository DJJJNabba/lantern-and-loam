# The Wilds — Field Guide (fish, forage, trees, nodes, critters)

Owner: **wilddata** (naturalist). Everything here is original to Lantern & Loam. Data is the source of truth; this
guide explains it. Tables in §3 and §5 were generated from the data files (`.scratch/wilddata/tables.ts`).

| What | File |
|---|---|
| Fish roster (one row → ItemDef + FishDef) | `src/content/fish/_roster.ts` → `fish/roster.ts`, `items/wild_fish.ts` |
| Trap catches + junk tables | `src/content/fish/_tables.ts` (named exports `TRAP_TABLE`, `JUNK_TABLE`) |
| Bait and tackle | `src/content/items/wild_fishing.ts` |
| Forage items / rules | `src/content/items/wild_forage.ts`, `src/content/forage/wild.ts` |
| Trees / tree items | `src/content/trees/wild.ts`, `src/content/items/wild_trees.ts` |
| Canonical resources | `src/content/items/wild_resources.ts` |
| Resource nodes + their objects | `src/content/nodes/wild.ts`, `src/content/objects/wild_nodes.ts` |
| Forage pickup + tapper objects | `src/content/objects/wild_forage.ts` |
| Critters (+ `CRITTER_SPAWNS`) | `src/content/items/wild_critters.ts` |
| Tests | `tests/content/wild.test.ts` |

**Counts:** 48 fish (43 ordinary + 5 legendary; 6 cave), 8 trap catches, 6 junk, 6 bait, 7 tackle, 32 forage items
(37 spawn rules) + mistblossom petal, 8 trees, 6 seeds/saplings, 2 tap specialities (+ canonical resin, sap), 14 nodes, 3 forage objects, 2 tappers,
16 critters, 11 canonical resources. 144 items in total.

## 1. Regions at a glance — what makes each place special

| Map (region) | Waters | Special |
|---|---|---|
| `farm` (farm) | `pond`, `paddy` | Your own pond (Gilt Crucian, Moonscale Carp) and paddies (loaches, Bankhopper, Ricefield Eel at night). Spring leeks and violets on the walls, summer brambles to clear, winter Snowroot dig spots. Bramble thickets and boulders choke the upper steps. |
| `terrace_road`, `kettlewick` (village) | `river` | The three bridges: Three-Bridge Shiner all year, Emberwhisker under the middle bridge on summer nights. Goldfan trees by the square drop smelly nuts in autumn; mistblossoms bloom in spring. Hearth Ladybirds in winter eaves. |
| `cedarhush` (forest) | `river` (streams) | The richest forage: fiddleheads, mushrooms (Apricot Cap after rain, Russet Bolete, Rimecap in winter), Dewcap in mist, Glimmerfern glowing on summer nights. Logs and stumps for hardwood. Lanternfin Char and Copperback Trout in the streams. |
| `mirror_tarn` (lake) | `lake`, `tarn_deep` | The angler's place. Perch and carp for beginners; Veilfin in mist; ice fish in winter (Glassback Whitefish, Hoarfrost Char, Frostcrown in snow). After the ferry is mended, deep water: Tarn Sleeper, Lampjaw and the Deepmother. Reed beds and clay banks on the shore. |
| `paddies` (paddies) | `paddy`, `pond` | Duck ponds and paddies: Seedling Minnow in spring, Bankhopper in summer, eels at night. Bank Parsley, Ditch Caltrop in autumn. Lanternfall Skimmers over the stubble. |
| `high_pasture` (pasture) | — | Windy flowers: Skybell Lily, Terrace Violet, Goatsthyme; Mist Sorrel in mist; Thornhips into winter. Mantises and swallowtails. |
| `whisperstalk` (grove) | — | Bamboo: shoots dug in spring, bamboo stands to cut all year. Dewcap in mist, Glimmerfern at night. The Mist Moth flutters here in mist. |
| `steamrest` (springs) | `spring` | Hot-spring fish all year (Kettle Goby, Steamfin), Scaldjaw in the cold months, Bathhouse Pearlfin only while it snows. Spring Cress and Spring Salt every season, Kettle Orchid in the steam, Frostcress in winter. |
| `shrine_ruins` (ruins) | — | Wardwort by the old doors, Mistmote Lichen on the inscriptions in mist, mossy stones, mistblossom petals in spring. |
| `cloudgate` (pass) | — | High and late: Cloudstar flowers, pine nuts, Hushberries, Mistmote Lichen. Frost Springtails on the snow. |
| `spirit_glade` (map id) | — | Mist only. Dewcap and Mistmote Lichen in every season, and the Veilbloom, which glows. |
| `depths` (depths) | `cave` | Cave pools (suggest floors 11+, Drip Galleries onward): six cave fish, Blind Crayfish in traps. |

**Map → water kinds wanted from the map/terrain agents:** farm pond `pond`; farm paddies `paddy`; the farm's spring
source should be `pond` (it is cold until the springs relight; `spring` fish are hot-spring fish); Kettlewick river and
Cedarhush streams `river`; Mirror Tarn shallows `lake`, its deep water `tarn_deep` (from the dock/ferry/far shore);
Reed's Commons duck ponds `pond`; Steamrest pools `spring`; Hollow Stair pools `cave`.
Note: `terrains/base.ts` currently maps `deep_water` to `lake`; Mirror Tarn's deep water needs `water: 'tarn_deep'`
(a dedicated terrain such as `tarn_deep`), or the three deep fish can never bite.

## 2. Fishing — rules for the fishing system

- A fish can bite if: water kind ∈ `waters`; current map ∈ `maps` (if set; for template maps compare the part before `:`,
  so `depths:14` matches `depths`); season matches; clock in any `time` window (omitted = any); weather ∈ `weather`
  (omitted = any); player fishing level ≥ `minSkill`. Roll by `weight` among candidates.
- **Patterns** for the tension-line minigame: `steady` (long rests, mild surges), `darter` (short, frequent sideways
  surges), `diver` (long downward surges; tension climbs fast), `leaper` (surge ends in a jump: the line goes slack
  for a beat, reel or lose it), `bulldog` (heavy, slow, long surges; endurance), `phantom` (surges are poorly
  telegraphed; the float barely moves). `difficulty` scales surge strength, frequency and how quickly slack loses it.
- **Legendary** fish: one catch each counts for the almanac; they may be caught again but should be at most once per
  day. Suggest gating them behind the Stream lantern being offered to (flag set by the rites agent) or skill only.
- **Junk:** on a bite, roll junk first at 8 % base, −1 % per fishing level, min 2 %; junk is landed instantly (no
  minigame). Junk table: `JUNK_TABLE` (`waters: ['any']` matches every water).
- **Bamboo fish traps** (crafted by another agent): one roll each morning over `TRAP_TABLE` rows for the trap's water.
  Baited (any `bait` item) = always a trap catch; unbaited = 50 % trap catch, 50 % junk. Trap catches have quality.
- Night = 20:00–02:00 (1200–1560). Dawn 06:00–09:00, dusk 17:00–22:00, morning 06:00–12:00.

### 2.1 Fish table

★ = legendary. Weather "any" means no restriction. Price is base (quality multiplies it).

| Fish | Water | Seasons | Time | Weather | Pattern | Diff | Min skill | Size cm | Price |
|---|---|---|---|---|---|---|---|---|---|
| Pebble Loach `pebble_loach` | river | all | any | any | steady | 8 | 0 | 6–12 | 15 |
| Three-Bridge Shiner `bridge_shiner` | river (kettlewick) | all | 06:00–20:00 | any | darter | 14 | 0 | 5–10 | 20 |
| Bellstone Sculpin `bellstone_sculpin` | river | all | any | any | bulldog | 30 | 0 | 8–18 | 40 |
| Rush Barb `rush_barb` | river | Sp Su | any | any | darter | 22 | 0 | 10–22 | 30 |
| Lanternfin Char `lanternfin_char` | river | Sp Au | 06:00–09:00, 17:00–22:00 | any | darter | 40 | 2 | 22–45 | 65 |
| Copperback Trout `copperback_trout` | river | Sp Au | 06:00–19:00 | any | leaper | 45 | 2 | 25–55 | 75 |
| Rainfleck Minnow `rainfleck_minnow` | river, pond | Sp Su Au | any | rain/storm | steady | 12 | 0 | 4–8 | 25 |
| Whiskered Mudcat `whiskered_mudcat` | river | Su Au | 20:00–02:00 | any | bulldog | 55 | 3 | 30–70 | 95 |
| Glowgill Minnow `glowgill_minnow` | river | Su | 20:00–02:00 | any | steady | 20 | 0 | 5–9 | 35 |
| Thunderhead Eel `thunderhead_eel` | river | Su Au | any | storm | diver | 68 | 4 | 60–120 | 180 |
| Frostlip Gudgeon `frostlip_gudgeon` | river | Wi | any | any | steady | 24 | 0 | 8–15 | 32 |
| Snowmelt Smelt `snowmelt_smelt` | river | Wi | 06:00–12:00 | any | darter | 40 | 1 | 10–18 | 50 |
| Tarn Perch `tarn_perch` | lake | all | any | any | steady | 15 | 0 | 12–28 | 22 |
| Moonscale Carp `moonscale_carp` | lake, pond | Sp Su Au | any | any | bulldog | 35 | 0 | 30–70 | 55 |
| Cascade Jumper `cascade_jumper` | lake (mirror_tarn) | Sp Su | 06:00–19:00 | any | leaper | 48 | 2 | 25–50 | 80 |
| Ferrywake Bream `ferrywake_bream` | lake | Su | any | any | steady | 24 | 0 | 20–40 | 38 |
| Starwatch Goby `starwatch_goby` | lake | Sp Su Au | 20:00–02:00 | any | darter | 26 | 0 | 6–12 | 40 |
| Dusk Smelt `dusk_smelt` | lake | Au | 17:00–22:00 | any | darter | 30 | 0 | 12–20 | 45 |
| Reedmouth Pike `reedmouth_pike` | lake | Au Wi | any | any | darter | 58 | 3 | 50–100 | 110 |
| Veilfin `veilfin` | lake, river | Sp Su Au | any | mist | phantom | 60 | 3 | 20–40 | 140 |
| Whiskerjaw `whiskerjaw` | lake | Su Au | 20:00–02:00 | any | bulldog | 62 | 4 | 60–130 | 150 |
| Glassback Whitefish `glassback_whitefish` | lake | Wi | any | any | phantom | 50 | 2 | 25–45 | 85 |
| Hoarfrost Char `hoarfrost_char` | lake | Wi | 06:00–12:00 | any | leaper | 62 | 4 | 30–60 | 130 |
| Duckweed Loach `duckweed_loach` | pond, paddy | Sp Su | any | any | steady | 10 | 0 | 6–12 | 16 |
| Gilt Crucian `gilt_crucian` | pond | all | any | any | bulldog | 30 | 0 | 12–26 | 42 |
| Blushing Bitterling `blushing_bitterling` | pond | Sp | any | any | darter | 20 | 0 | 5–9 | 34 |
| Mossback Newt `mossback_newt` | pond, paddy | Sp Au | any | mist | phantom | 32 | 1 | 10–18 | 60 |
| Ricestraw Loach `ricestraw_loach` | paddy | Sp Su | any | any | steady | 12 | 0 | 8–16 | 18 |
| Seedling Minnow `seedling_minnow` | paddy | Sp | 06:00–19:00 | any | darter | 14 | 0 | 3–6 | 22 |
| Bankhopper `bankhopper` | paddy | Su | 06:00–19:00 | any | leaper | 36 | 0 | 8–14 | 55 |
| Ricefield Eel `ricefield_eel` | paddy, pond | Su Au | 20:00–02:00 | any | diver | 42 | 1 | 30–70 | 60 |
| Kettle Goby `kettle_goby` | spring | all | any | any | steady | 22 | 0 | 6–12 | 40 |
| Steamfin `steamfin` | spring | all | any | any | darter | 34 | 0 | 10–18 | 55 |
| Scaldjaw `scaldjaw` | spring | Au Wi | any | any | bulldog | 64 | 4 | 40–80 | 160 |
| Bathhouse Pearlfin `bathhouse_pearlfin` | spring | Wi | any | snow | phantom | 55 | 3 | 12–22 | 150 |
| Dripblind Fry `dripblind_fry` | cave (depths) | all | any | any | steady | 26 | 0 | 4–8 | 45 |
| Lampmoss Loach `lampmoss_loach` | cave (depths) | all | any | any | darter | 38 | 0 | 8–15 | 70 |
| Echo Carp `echo_carp` | cave (depths) | all | any | any | bulldog | 48 | 2 | 30–60 | 100 |
| Lantern Newt `lantern_newt` | cave (depths) | all | any | any | phantom | 52 | 2 | 10–20 | 110 |
| Needle Eel `needle_eel` | cave (depths) | all | any | any | diver | 60 | 3 | 40–90 | 130 |
| Mistglass Minnow `mistglass_minnow` | cave (depths) | all | any | any | leaper | 72 | 5 | 6–10 | 260 |
| Tarn Sleeper `tarn_sleeper` | tarn_deep (mirror_tarn) | all | any | any | bulldog | 70 | 5 | 80–160 | 220 |
| Lampjaw `lampjaw` | tarn_deep (mirror_tarn) | all | 20:00–02:00 | any | phantom | 74 | 6 | 30–60 | 280 |
| **Old Petalback** ★ `old_petalback` | lake (mirror_tarn) | Sp | 06:00–12:00 | any | leaper | 85 | 6 | 90–140 | 900 |
| **Emberwhisker** ★ `emberwhisker` | river (kettlewick) | Su | 20:00–02:00 | any | bulldog | 88 | 7 | 120–190 | 1000 |
| **Lanternfall King** ★ `lanternfall_king` | river | Au | 17:00–22:00 | any | leaper | 90 | 8 | 70–110 | 1100 |
| **Frostcrown** ★ `frostcrown` | lake (mirror_tarn) | Wi | any | snow | darter | 92 | 8 | 80–120 | 1200 |
| **Deepmother** ★ `deepmother` | tarn_deep (mirror_tarn) | all | 22:00–02:00 | any | phantom | 98 | 9 | 200–320 | 2000 |

Ordinary (no weather limit) river + lake fish per season: spring 10, summer 12, autumn 12, winter 9.
Specials: **mist** Veilfin, Mossback Newt · **storm** Thunderhead Eel · **rain** Rainfleck Minnow · **snow** Bathhouse
Pearlfin, Frostcrown · **night** Mudcat, Glowgill, Starwatch Goby, Whiskerjaw, Ricefield Eel, Lampjaw, Emberwhisker,
Deepmother · **winter ice** Frostlip Gudgeon, Snowmelt Smelt, Glassback Whitefish, Hoarfrost Char (+ Frostcrown).

### 2.2 The five legends (item `lore` holds the almanac text)

- **Old Petalback** (spring, Mirror Tarn mornings) — a carp who lived under the island's mistblossom so long that
  petals took root in her scales; she rises to see whether the tree still blooms. Natural hook for the Mistblossom
  Viewing festival.
- **Emberwhisker** (summer nights, under Kettlewick's middle bridge) — children say the Firefly Vigil's fireflies are
  sparks shaken from his whiskers.
- **Lanternfall King** (autumn dusk, rivers) — the terrace-builders floated lanterns to light his road home; the
  Lanternfall festival may have begun as a courtesy to a fish.
- **Frostcrown** (winter, only while it snows, Mirror Tarn) — Hush the Snow Owl stooped on her once and missed; she
  bears three pale scratches. Natural centrepiece for the Steam & Snow Fair ice-fishing contest.
- **Deepmother** (Mirror Tarn deep water, 22:00–02:00, all year) — the Orlo family legend: she towed the ferry a full
  turn round the island; Kesh keeps the line above his door. Good Kesh heart-event material.

### 2.3 Trap catches and junk

| Trap catch | Waters | Weight | Price | | Junk | Waters | Weight | Price |
|---|---|---|---|---|---|---|---|---|
| Stream Snail `stream_snail` | river | 10 | 12 | | Driftwood `driftwood` | river, lake, tarn_deep | 10 | 3 |
| Stone Crayfish `stone_crayfish` | river, lake | 8 | 28 | | Waterlogged Sandal `waterlogged_sandal` | any | 8 | 0 |
| Bank Crab `bank_crab` | river, paddy | 6 | 30 | | Tangled Line `tangled_line` | any | 8 | 0 |
| Glass Shrimp `glass_shrimp` | lake, pond | 10 | 14 | | Cracked Teacup `cracked_teacup` | river, lake, pond | 5 | 1 |
| Tarn Mussel `tarn_mussel` | lake, tarn_deep | 7 | 22 | | Soggy Lantern Paper `soggy_lantern_paper` | river, lake | 6 | 0 |
| Paddy Snail `paddy_snail` | paddy, pond | 10 | 10 | | Clump of Pondweed `clump_of_pondweed` | pond, paddy, lake, spring | 8 | 1 |
| Steam Shrimp `steam_shrimp` | spring | 10 | 26 | | | | | |
| Blind Crayfish `blind_crayfish` | cave | 10 | 48 | | | | | |

Junk is meant for recycling recipes (driftwood → wood, tangled line → fiber, pondweed → fertilizer) — crafting agent's call.

### 2.4 Fishing gear (effect ids for the fishing system)

Bait: one consumed per cast (and per trap per day). Tackle: one slot on copper+ rods; wears out after 20 catches.

| Item | `effect.id` | value | What it should do |
|---|---|---|---|
| Loam Worms `loam_worms` | `bait.basic` | 0.5 | Bite wait × value (halves the wait). |
| Bran Ball `bran_ball` | `bait.bran` | 2 | Bite wait × 0.6; `steady`/`bulldog` fish weight × value (carp-kin, loaches). Best in ponds and paddies. |
| Hopper Bait `hopper_bait` | `bait.surface` | 2 | Bite wait × 0.6; `darter`/`leaper` fish weight × value. |
| Glowmoss Bait `glowmoss_bait` | `bait.glow` | 2 | Bite wait × 0.6; fish tagged `night` and all `cave` fish weight × value; night windows open 60 min earlier. |
| Dewcap Paste `dewcap_paste` | `bait.mist` | 0.5 | Mist-only fish may bite on `cloudy`/`rain` days at weight × value. |
| Sinker Dough `sinker_dough` | `bait.deep` | 1.5 | `tarn_deep` fish and fish tagged `fish.large` weight × value; legendary weight × value. |
| Cork Float `cork_float` | `tackle.float` | 0.25 | Slack grace (time before a slack fish slips away) + value × 100 %. |
| Heron-Quill Float `heron_quill_float` | `tackle.quill` | 0.3 | Surges are telegraphed value seconds earlier (counters `phantom`). |
| Bell Float `bell_float` | `tackle.bell` | 1 | A bell sfx + haptic at the bite; hook window + value seconds (accessibility). |
| Split Sinker `split_sinker` | `tackle.sinker` | 0.2 | Surge strength of `diver` and `bulldog` fish × (1 − value). |
| Silk Leader `silk_leader` | `tackle.leader` | 0.15 | Tension tolerance before snapping × (1 + value). |
| Brass Spinner `brass_spinner` | `tackle.spinner` | 0.3 | Rest phases × (1 + value) for `darter` and `leaper` fish. |
| Red Cord Knot `red_cord_knot` | `tackle.quality` | 0.1 | + value chance that the catch's quality is one tier higher. |

Suggested sources: Orlo's Catch sells worms, bran balls, cork floats, split sinkers; Kesh gifts the heron-quill float
(heart event); glowmoss bait and dewcap paste are crafted from glow-moss (depths agent) / `dewcap`.

## 3. Forage

### 3.1 Spawn rules

Objects: `forage.pickup` (item icon on a little shadow), `forage.dig_spot` (wriggling soil; hoe, or hand with a short
dig), `forage.glow` (pickup with a soft light at night). `where` holds region ids, or the map id `spirit_glade`.

| Rule id | Item | Where | Seasons | Condition | Weight | Price |
|---|---|---|---|---|---|---|
| `bamboo_shoot` | Bamboo Shoot | grove | Sp | — (dig) | 12 | 35 |
| `fiddlehead` | Fiddlehead | forest, lake | Sp | — | 10 | 25 |
| `hollow_leek` | Hollow Leek | forest, village, farm | Sp | — | 10 | 20 |
| `terrace_violet` | Terrace Violet | farm, village, pasture | Sp | — | 8 | 30 |
| `bank_parsley` | Bank Parsley | paddies, village | Sp Su | — | 9 | 18 |
| `mistblossom_petal` | Mistblossom Petal | village, ruins | Sp | — | 6 | 25 |
| `mist_sorrel` | Mist Sorrel | pasture, ruins | Sp Su | mist | 7 | 40 |
| `kettle_orchid` | Kettle Orchid | springs | Sp Su | — | 5 | 70 |
| `wardwort` | Wardwort | ruins, forest | Sp Su Au | — | 6 | 45 |
| `goatsthyme` | Goatsthyme | pasture | Sp Su Au | — | 8 | 20 |
| `dewcap` | Dewcap | forest, grove, ruins | Sp Su Au | mist | 8 | 60 |
| `dewcap@glade` | Dewcap | spirit_glade | all | mist | 10 | 60 |
| `mistmote_lichen` | Mistmote Lichen | ruins, pass, forest | all | mist | 5 | 75 |
| `mistmote_lichen@glade` | Mistmote Lichen | spirit_glade | all | mist | 8 | 75 |
| `veilbloom` | Veilbloom | spirit_glade | all | mist (glow) | 3 | 200 |
| `hillbramble_berry` | Hillbramble Berry | pasture, farm, village | Su | — | 12 | 22 |
| `brookmint` | Brookmint | village, forest, lake | Su | — | 9 | 24 |
| `skybell_lily` | Skybell Lily | pasture | Su | — | 7 | 45 |
| `glimmerfern` | Glimmerfern | forest, grove | Su | night 20:00–02:00 (glow) | 6 | 55 |
| `apricot_cap` | Apricot Cap | forest | Su Au | after rain | 8 | 40 |
| `cloudstar` | Cloudstar | pass | Su Au | — | 5 | 90 |
| `wild_chestnut` | Wild Chestnut | forest, village | Au | — | 10 | 18 |
| `pine_nut` | Pine Nut | pass, forest | Au | — | 7 | 22 |
| `goldfan_nut` | Goldfan Nut | village, ruins | Au | — | 6 | 30 |
| `russet_bolete` | Russet Bolete | forest, grove | Au | — | 9 | 45 |
| `russet_bolete@rain` | Russet Bolete | forest, grove, farm | Au | after rain | 6 | 45 |
| `climbing_grape` | Climbing Grape | forest, lake, village | Au | — | 9 | 28 |
| `thornhip` | Thornhip | pasture, pass | Au Wi | — | 7 | 26 |
| `ember_leaf` | Ember Leaf | forest, village, farm | Au | — | 8 | 12 |
| `ditch_caltrop` | Ditch Caltrop | paddies | Au | — | 9 | 32 |
| `snowroot` | Snowroot | farm, forest, pasture | Wi | — (dig) | 10 | 40 |
| `snowroot@paddies` | Snowroot | paddies | Wi | — (dig) | 6 | 40 |
| `frostcress` | Frostcress | springs, lake | Wi | — | 9 | 30 |
| `rimecap` | Rimecap | forest, grove | Wi | — | 7 | 55 |
| `hushberry` | Hushberry | forest, pass | Wi | — | 8 | 35 |
| `spring_cress` | Spring Cress | springs | all | — | 10 | 28 |
| `spring_salt` | Spring Salt | springs | all | — | 5 | 50 |

"After rain" = `{ any: [{ weather: ['rain','storm'] }, { custom: { id: 'rained_yesterday' } }] }` — the weather/
conditions owner should register `rained_yesterday`; until then these spawn only on rain days.

### 3.2 Forage by season × region

| Region | Spring | Summer | Autumn | Winter |
|---|---|---|---|---|
| farm | leek, violet | bramble berry | ember leaf, bolete (rain) | snowroot (dig) |
| village | leek, violet, parsley, petal | bramble berry, brookmint | chestnut, goldfan nut, grape, ember leaf | — (critters, goldfan bare) |
| forest | fiddlehead, leek, wardwort, dewcap*, lichen* | brookmint, glimmerfern (night), apricot cap (rain), wardwort | chestnut, pine nut, bolete, grape, ember leaf, apricot cap | snowroot, rimecap, hushberry, lichen* |
| lake | fiddlehead | brookmint | grape | frostcress |
| springs | kettle orchid, cress, salt | kettle orchid, cress, salt | cress, salt | frostcress, cress, salt |
| ruins | petal, wardwort, sorrel*, dewcap*, lichen* | wardwort, sorrel*, dewcap* | goldfan nut, wardwort, dewcap* | lichen* |
| pass | lichen* | cloudstar | cloudstar, pine nut, thornhip | thornhip, hushberry, lichen* |
| grove | bamboo shoot (dig), dewcap* | glimmerfern (night), dewcap* | bolete, dewcap* | rimecap |
| pasture | violet, goatsthyme, sorrel* | bramble berry, skybell lily, goatsthyme, sorrel* | goatsthyme, thornhip | snowroot, thornhip |
| paddies | parsley | parsley | caltrop | snowroot (dig) |
| spirit_glade | dewcap*, lichen*, veilbloom* | same | same | same |

`*` = mist only. Distinct forage items per season: spring 15, summer 16, autumn 17, winter 10.

### 3.3 Daily spawn budgets and respawn

Run once per map at 06:00 on the authority (`game.rng`). For each map: `n = min(budget, cap − existing)`, choose
rules valid for (map region or map id, season, `when`), pick by weight, place on free walkable non-path ground tiles
(map authors can restrict with a `forage` zone). Mist-only rules roll only when today's weather is mist; on a mist day
add the **mist bonus** spawns. Night rules (`glimmerfern`) are placed at 06:00 but stay hidden and unpickable outside
their time window (or the forage system may spawn them at 20:00 — its choice). Unpicked forage despawns at the end of
its season, or the next morning if its `when` no longer holds (mist items fade when the mist lifts).

| Map | New/day | Cap | Mist bonus | Notes |
|---|---|---|---|---|
| farm | 1–2 | 6 | +1 | Only on untilled, unbuilt tiles; never on paths/flooring. |
| terrace_road | 0–1 | 3 | — | |
| kettlewick | 1–2 | 5 | — | |
| cedarhush | 3–5 | 12 | +2 | The foraging heart. |
| mirror_tarn | 2–3 | 7 | +1 | Shore tiles only. |
| paddies | 1–2 | 5 | +1 | Banks only. |
| high_pasture | 2–3 | 8 | +1 | |
| whisperstalk | 2–3 | 8 | +2 | +2 extra `bamboo_shoot` dig spots/day in spring. |
| steamrest | 1–2 | 5 | — | |
| shrine_ruins | 1–2 | 6 | +2 | |
| cloudgate | 1–2 | 5 | +1 | |
| spirit_glade | 0 | 8 | +4 | Mist only; everything there is mist-gated. |

**Resource regrowth (nodes):** each morning, on outdoor non-farm maps, refill author-placed `regrow` spots: twigs,
weeds, small rocks 10 % chance each per empty spot per day; `node.reed_bed`, `node.clay_deposit`,
`node.bamboo_stand` 1 week after cleared; `node.rock_mossy` 2 weeks. Logs, stumps, boulders, brambles do **not**
regrow (they are one-time obstacles that gate areas or terrace steps). On the **farm**, each morning spawn 2–4 weeds and
0–2 twigs/pebbles on random untilled grass of the lower field (cap 30), more in spring (+2) and none in winter; the
upper steps start dense with brambles, boulders, stumps and logs that never come back once cleared.

## 4. Trees

hp assumes axe power worn 1 / copper 2 / iron 3 / silver 4 / moonsteel 5 per swing. Stage days sum to maturity.

| Tree | Kind | Seed | Days to mature | hp | Felled | Tap (days) | Shake |
|---|---|---|---|---|---|---|---|
| Mountain Cedar `cedar` | evergreen | cedar cone | 22 | 12 | wood 10–14, hardwood 50 %, cones | **Cedar Balm** (7) | cone 25 %, moss in mist/rain |
| Crag Pine `pine` | evergreen | pine cone | 18 | 10 | wood 8–12, cones, resin 30 % | **Resin** (5) | cone 30 %, pine nut 20 % (autumn) |
| Ember Maple `maple` | deciduous | maple key | 22 | 12 | wood, hardwood 1–3, keys | **Maple Syrup** (8) | key 30 % (sp/su), ember leaf 35 % (autumn) |
| Paper Birch `birch` | deciduous | birch catkin | 15 | 8 | wood 6–10, catkins | **Sap** (2) | catkin 30 % (sp/su) |
| Wild Chestnut `chestnut` | deciduous | wild chestnut | 26 | 14 | wood, hardwood 2–4 | — | chestnut 1–2 at 60 % (autumn) |
| Mistblossom `mistblossom` | deciduous | mistblossom seed | 30 | 14 | wood, hardwood, seed 25 % | — | petals 1–3 at 70 % (spring); seed 5 % (summer) |
| Goldfan `goldfan` | deciduous | goldfan nut | 30 | 16 | wood, hardwood 2–3 | — | nut 50 %, golden leaf 40 % (autumn) |
| Whisperstalk Bamboo `bamboo` | evergreen | bamboo rhizome | 7 | 4 | bamboo 3–5, rhizome 10 % | — | shoot 20 % (spring) |

**Rhythms:** shake once per tree per day. Mature wild trees drop their seed onto an adjacent free tile 5 %/day (not on
the farm's tilled ground). Felled trees leave a stump (`node.stump`) for hardwood; on wild maps a stump regrows into a
sapling after 2 weeks so forests never run out. Bamboo spreads: a mature clump puts up a new culm on a free adjacent
grove tile 3 %/day. Mistblossoms are the festival trees (Mistblossom Viewing, spring 26): give them a full blossom
sprite variant in spring and petal fall particles. Goldfans turn pure yellow in autumn and drop all leaves on one
windy day. Deciduous trees use `@winter` bare sprites; evergreens keep needles (snow-dusted variant).

Tappers: objects `tapper.wood` (props.speed 1) and `tapper.brass` (props.speed 0.5 = half the days), placed on a
mature tappable tree; items `tapper` / `brass_tapper` are crafted (crafting agent).

## 5. Resource nodes (outdoor)

| Node id | Name | Tool (min tier) | hp | Drops |
|---|---|---|---|---|
| `node.rock_small` | Pebble Pile | pickaxe | 1 | stone 1–2, clay 5 %, coal 2 % |
| `node.rock_large` | Field Stone | pickaxe | 3 | stone 3–5, coal 6 %, clay 8 % |
| `node.rock_mossy` | Mossy Stone | pickaxe | 3 | stone 2–4, moss 1–2, mistmote lichen 10 % in mist |
| `node.boulder` (2×2) | Terrace Boulder | pickaxe (iron) | 12 | stone 14–20, coal 30 %, clay 30 % |
| `node.clay_deposit` | Clay Bank | pickaxe | 2 | clay 2–4, stone 30 % |
| `node.twig` | Fallen Branch | axe | 1 | wood 1–2, moss 5 % |
| `node.stump` | Old Stump | axe (copper) | 6 | hardwood 2–3, wood 1–3, moss 30 % |
| `node.log` (2×1) | Mossy Log | axe (iron) | 12 | hardwood 6–8, moss 1–3, russet bolete 25 % (autumn) |
| `node.charred_stump` | Lightning Stump | axe | 4 | coal 1–3, wood 1–2 |
| `node.bamboo_stand` | Bamboo Stand | axe | 4 | bamboo 3–5, shoot 15 % (spring), rhizome 3 % |
| `node.weeds` | Weeds | sickle | 1 | fiber 60 %, moss 3 % |
| `node.brush` | Thick Brush | sickle | 2 | fiber 2–3, wood 30 % |
| `node.bramble` | Bramble Thicket | sickle (copper) | 4 | fiber 2–4, wood 40 %, berries (summer), thornhip (autumn/winter) |
| `node.reed_bed` | Reed Bed | sickle | 2 | reed 2–4, fiber 40 % |

XP: pickaxe nodes give `mining`, axe/sickle nodes give `foraging`. Weeds should also break to any tool swing.
A storm has a 10 % chance per wild map to turn one tree into a `node.charred_stump` (a little lightning story).

## 6. Critters for Juno (bug net)

Category `misc`, tags `bug`, `critter`, `season.*`. Spawn table: named export `CRITTER_SPAWNS` (where, seasons, when,
weight, `motion` hint for the ambient-critter renderer). Juno pays a small bonus and comments on first catches.

| Critter | Where | When | Price |
|---|---|---|---|
| Lantern Swallowtail | village, pasture, farm | spring–summer, day, fair weather | 40 |
| Petal Hoverfly | village, ruins, farm | spring, day (around mistblossoms) | 20 |
| Mist Moth | grove, forest, spirit glade | spring–autumn, mist only | 90 |
| Teaback Jewel Beetle | farm, village | spring–summer, day (tea bushes) | 55 |
| Tarn Strider | lake, farm pond, paddies | spring–summer, day, on water | 25 |
| Ember Firefly | paddies, lake, village, farm | summer nights (Firefly Vigil) | 45 |
| Jade Darner | lake, paddies | summer, day | 50 |
| Bell Cicada | forest, village, grove | summer, day | 35 |
| Cedar Horn Beetle | forest | summer nights | 80 |
| Lacquer Stag | forest, ruins | summer, dusk 18:00–22:00 | 70 |
| Prayerleaf Mantis | pasture, farm | summer–autumn, day | 65 |
| Lanternfall Skimmer | paddies, farm, village | autumn, day | 40 |
| Chime Cricket | farm, village, pasture | autumn nights | 30 |
| Pillstone Woodlouse | ruins, forest, farm | all year, any time (under stones) | 10 |
| Hearth Ladybird | village, springs, farm | winter, day | 30 |
| Frost Springtail | forest, pass, pasture | winter, on snow / clear days | 45 |

## 7. Canonical resources

| id | Main sources |
|---|---|
| `wood` | any tree, twigs, stumps, brush, driftwood recycling |
| `hardwood` | stumps, mossy logs, felled cedar/maple/chestnut/mistblossom/goldfan |
| `stone` | all rock nodes (+ mine rocks, depths agent) |
| `fiber` | weeds, brush, brambles, reed beds |
| `clay` | clay banks, rocks (chance), boulders |
| `bamboo` | bamboo stands, planted bamboo |
| `resin` | pine tap (5 days), pines when felled |
| `coal` | lightning stumps, rocks/boulders (chance), mine (depths agent) |
| `sap` | birch tap (2 days) |
| `reed` | reed beds |
| `moss` | mossy stones, logs, stumps, cedars shaken in mist/rain |

## 8. Item tags used (reliable for recipes, gifts, quests, offerings)

| Tag | Meaning |
|---|---|
| `fish` | every rod-caught fish (48). |
| `water.<kind>` | water it lives in: `river`, `lake`, `pond`, `spring`, `paddy`, `cave`, `tarn_deep` (also on trap catches/junk). |
| `region.<id>` | region it comes from: farm, village, forest, lake, springs, ruins, pass, grove, pasture, paddies, depths, spirit_glade. |
| `season.<s>` | seasons it is available (fish with `seasons: 'all'` carry all four). |
| `weather.<w>` | needs that weather (`mist`, `rain`, `storm`, `snow`). |
| `night` | only at night (20:00–02:00). |
| `ice` | winter-only fish. |
| `fish.small` / `fish.large` | max length ≤ 20 cm / min length ≥ 40 cm (recipes: "any small fish" for fry, "any large fish" for grills). |
| `eel`, `newt` | eels (4) and newts (2). |
| `legendary` | the five legends. |
| `rare` | hard to find: legendary, weight ≤ 3, or single-weather. Good for the Moon lantern and loved gifts. |
| `spirit` | touched by mist or the Wardens (mist fish/forage, glade items, mistblossom). Sable and Sister Yew like these. |
| `trap_catch` | fish-trap catches (8). |
| `junk` | fishing junk (6). |
| `bait` | consumable bait (6); `tackle` attachable tackle (7) with sub-tags `float`, `sinker`, `silk`, `lure`, `charm_knot`. |
| `forage` | every wild-gathered forage item (32). |
| `vegetable`, `fruit`, `berry`, `herb`, `mushroom`, `flower`, `nut`, `root`, `allium`, `lichen`, `leaf` | food/plant group. |
| `sweet`, `sour`, `spicy`, `warm`, `seasoning`, `medicinal` | flavour/use hints for cooking and remedies. |
| `mineral_salt` | Spring Salt (seasoning). |
| `decor`, `festival` | decorative leaves; festival items (mistblossom petal). |
| `tree_seed` | plants a wild tree (cones, keys, catkin, mistblossom seed, rhizome, chestnut, goldfan nut). |
| `tap`, `syrup`, `resin`, `incense`, `sap` | tapper products and aromatic gums. |
| `wood`, `hardwood`, `stone`, `fiber`, `clay`, `bamboo`, `coal`, `reed`, `moss`, `earth` | resource kinds; `resource` = any canonical resource; `fuel` = burnable (wood, hardwood, coal, pine cone). |
| `bug`, `critter`, `glow` | Juno's critters; `glow` = light-emitting. |

## 9. Balance note — fishing vs farming

Assumptions: 1 game hour ≈ 45 real seconds; a cast + bite + fight takes ~40–70 s real, so a focused angler lands
roughly **0.8–1.2 fish per game hour**, ~10–12 per full fishing day after travel.

| Stage | Typical haul (base) | Chimes / fishing day |
|---|---|---|
| Week 1, skill 0, river/pond | loaches, shiners, perch, sculpin (avg ~25) | 250–350 |
| Season 2, skill 3–4, lake + night | carp, char, mudcat, pike (avg ~60, some fine quality) | 600–900 |
| Year 2, skill 7+, deep/cave/mist | sleeper, lampjaw, veilfin, cave fish (avg ~150) | 1,400–2,000 |

Plus traps: ~25 chimes per baited trap per day (passive). Legendaries (900–2,000) are once-in-a-while windfalls,
not income. Forage adds ~150–300/day for a dedicated walk (more on mist days, which also feed tea).

**Intended relation:** fishing is a reliable, seed-free, weather-proof income that matches early farming (a 1-acre
plot of starter crops) and then falls to roughly **50–70 % of a well-run mid-game farm** per day of player time,
because farming scales with land, machines and sprinklers/flumes while fishing scales only with skill and time.
Fishing should stay best on rain/storm/mist days (no watering needed, special fish appear) — that is its niche. If the
farm agent's crop prices make starter crops earn < 250/day by week 2, lower common fish prices by ~20 %; if a fishing
day ever beats a mid-game farm day, trim `tarn_deep` and cave prices first (not common fish).

## 10. Open points for other agents

- **Fishing system:** implement the bite filter in §2 (including `maps` prefix match for `depths:<n>`), patterns, junk
  and trap rolls (`TRAP_TABLE`/`JUNK_TABLE` in `src/content/fish/_tables.ts`), gear effects in §2.4.
- **Forage system:** budgets §3.3; objects `forage.pickup`/`forage.dig_spot`/`forage.glow`; store the item id in
  `obj.state.item`.
- **Conditions owner:** register custom condition `rained_yesterday`.
- **Crafting agent:** items `tapper`, `brass_tapper`, the bamboo fish trap, glowmoss bait and dewcap paste recipes.
- **Map agents:** paint water kinds per §1, place nodes by id, mark `forage` zones and `regrow` spots.
- **Farm agent:** the farm's fruit-tree chestnut should use a different item id than `wild_chestnut` (or reuse it).
