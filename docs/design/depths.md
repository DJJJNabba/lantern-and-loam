# The Hollow Stair: Depths and Gear Design

Owner: `depthsdata`. This is the readable version of the data in:

| File | What |
|---|---|
| `src/content/biomes/depths.ts` | 6 `BiomeDef`s with generator tuning |
| `src/content/biomes/_loot.ts` | `CHEST_TABLES`, `STAIR_RULES`, `WAYPOINT_RULES`, `DEFEAT_RULES` (not auto-loaded; import it) |
| `src/content/nodes/depths.ts` | 22 `NodeDef`s (rocks, veins, gems, seams, moss, jars, crates) |
| `src/content/objects/depths_nodes.ts` | the matching `ObjectDef`s (behaviour `node`) |
| `src/content/objects/depths_features.ts` | stairs, ladder, waypoint, lantern rack, vault lantern, chests, hazards, cave pool |
| `src/content/monsters/depths_upper.ts`, `depths_lower.ts` | 24 regular `MonsterDef`s |
| `src/content/monsters/depths_bosses.ts` | 6 bosses and `BOSS_SCRIPTS` |
| `src/content/monsters/_combat.ts` | `COMBAT` constants, `damageDealt`, `damageTaken`, `expectedDps` |
| `src/content/items/depths_minerals.ts` | ores, bars, mistglass, embershard, 16 gems/minerals, 4 stone eggs, `GEODE_TABLES`, `SMELTING` |
| `src/content/items/depths_relics.ts` | 30 relics, `ARCHIVE_SETS` |
| `src/content/items/depths_parts.ts` | 24 monster parts and 6 boss trophies |
| `src/content/items/depths_weapons.ts` | 24 weapons |
| `src/content/items/depths_gear.ts` | 10 hats, 8 boots, 14 charms, `GEAR_EFFECTS` |
| `src/content/items/tools.ts` | 30 tiered tools + 4 single tools, `TOOL_UPGRADES`, `CHARGE_AREAS` |
| `tests/content/depths.test.ts` | integrity tests |

The data files are the source of truth. If this document and the data disagree, the data wins. Fix the document.

---

## 1. The Stair at a glance

Sixty floors in six biomes of ten. Each visit builds new floors from the seed. Floor 10, 20, 30, 40, 50 and 60 are
boss floors. Lantern waypoints stand on every fifth floor. Floors 31–60 stay sealed until the Stone lantern is relit
(flag `rite.stone`; Dolm, the Delving Badger).

| Biome | Floors | Metal | Feel | New threat |
|---|---|---|---|---|
| Root Cellars | 1–10 | copper | warm brown earth, jars, roots | jars that are not jars |
| Drip Galleries | 11–20 | iron | wet limestone, glow-moss, pools | slick floors, things on the ceiling |
| Lantern Vaults | 21–30 | silver | carved halls, deep blue dark | the dark itself; relight lanterns to be safe |
| Mistglass Seams | 31–40 | silver, mistglass | bright crystal fog | you cannot see what is coming |
| Ember Roots | 41–50 | gold, embershard | basalt rifts, glowing roots | timed vents and cracks |
| The Sleeping Deep | 51–60 | moonsteel | white breathing hollows | drowsiness; big sleeping things |

### 1.1 Floor-by-floor pacing (what first appears where)

| Floor | First appearance |
|---|---|
| 1 | Garrick gives the **Rusted Delver's Blade**. Mosslings, cellar rocks, copper veins, storage jars, delver's crates. Loose ceilings. |
| 2 | Wick moths (drawn to your lantern). |
| 3 | Jar mimics, hidden among the storage jars. |
| 4 | Coal seams. |
| 5 | First **waypoint**. Stairs start visible (breather floor). Rootnoses. |
| 6 | Glow-moss clumps (sickle node). |
| 7 | First iron veins, rare. |
| 9 | Breather floor (stairs visible). |
| 10 | **The Brine Crock.** Reward: Crock-Breaker mallet. |
| 11 | Drip Galleries: drip-bats, glowsnails, cave pools (cave fish), drip slicks. Stray mosslings until 14. |
| 13 | Stone crabs. |
| 15 | Waypoint. Drip-efts. |
| 18 | First silver veins, rare. |
| 20 | **Old Gutterwhisker.** Reward: Whisker Crescent sickle. |
| 21 | Lantern Vaults: dead vault lanterns (4 per floor), gloom wisps, tallow crawlers. Jar mimics return; stone crabs until 24. Chests are more common. |
| 23 | Cairn sentinels. |
| 25 | Waypoint. Bell hermits. |
| 30 | **The Unlit Keeper.** Reward: Keeper's Pole staff. The way on is sealed until the Stone lantern burns. |
| 31 | Mistglass Seams: fog, mist banks, mistglass seams, mist lurchers, prism mites. Gloom wisps until 34. |
| 33 | Glasswings. |
| 35 | Waypoint. Seam eels. |
| 36 | First gold veins, rare. |
| 40 | **The Fogwright.** Reward: Seamcutter blade, Fogwright's Whorl charm. |
| 41 | Ember Roots: steam vents, ember cracks, embershard roots, ember beetles, ash puffs. |
| 43 | Slag spitters. |
| 45 | Waypoint. Kindling wyrms. |
| 48 | First moonsteel knots, rare. |
| 50 | **Old Kilnback.** Reward: Kilnback Maul. |
| 51 | Sleeping Deep: dream pools, hollow stags (asleep), lullmoths, moonsteel knots. |
| 53 | Vein knots. |
| 55 | Waypoint. Pale leverets. |
| 60 | **The Delving Dream** (the last Warden trial). Calm it to earn Dolm's Claw and Dolm's blessing. |

---

## 2. Minerals

### 2.1 Ores, bars, coal

Smelting happens in the furnace. The recipe or machine agent should build it from `SMELTING`.

| Ore | Sell | Main floors | Node | Bar | Sell | Smelt |
|---|---|---|---|---|---|---|
| `copper_ore` | 5 | 1–20 | Copper Vein (tier 0, hp 5) | `copper_bar` | 60 | 5 ore + 1 coal, 30 min |
| `iron_ore` | 10 | 11–30 | Iron Vein (tier 0, hp 8) | `iron_bar` | 120 | 5 ore + 1 coal, 2 h |
| `silver_ore` | 18 | 21–40 | Silver Vein (tier 1, hp 12) | `silver_bar` | 220 | 5 ore + 1 coal, 4 h |
| `gold_ore` | 30 | 41–60 | Gold Vein (tier 2, hp 18) | `gold_bar` | 360 | 5 ore + 1 coal, 5 h |
| `moonsteel_ore` | 60 | 51–60 | Moonsteel Knot (tier 3, hp 26) | `moonsteel_bar` | 700 | 5 ore + 2 coal, 8 h |

A bar is worth more than its five ores. That rewards smelting without making the ore worthless.

**Coal** (`coal`, defined by the wild agent) comes from coal seams (floors 4–60, richest at 41–50), Basalt Clinker,
storage jars, crates and ash puffs. In the Depths it is used to:
1. Smelt: 1 coal per bar (2 for moonsteel).
2. Relight dead vault lanterns: 1 coal, or 1 tallow lump, or 1 embershard.
3. Pay for forge work, through the forge's own recipes.

### 2.2 Special stone

| Id | Sell | Where | Uses |
|---|---|---|---|
| `mistglass` | 45 | Mistglass Seam (31–40, some at 51–60), Fogspar Cluster, Seams chests | lantern glass, Mistglass Visor, mist-themed crafts, Moon lantern offering |
| `embershard` | 55 | Embershard Root (41–50, some at 51–60), Basalt Clinker, ember beetles | fuel (burns a whole night), Ember Heart charm, warm crafts |

### 2.3 Gems and minerals by depth (16)

All carry `archive.minerals` and can be donated to the Archive's mineral cabinet.

| Depth | Id | Cat. | Sell | Main source |
|---|---|---|---|---|
| 1 | `cellar_quartz` | mineral | 15 | Quartz Pocket, cellar rocks |
| 1 | `ochre_nodule` | mineral | 12 | Quartz Pocket (also a dye) |
| 1 | `loam_agate` | gem | 30 | Quartz Pocket, cellar chests |
| 2 | `drip_calcite` | mineral | 25 | Calcite Bloom |
| 2 | `glowmoss_jasper` | mineral | 35 | Calcite Bloom, glowsnails |
| 2 | `cave_pearl` | gem | 60 | Calcite Bloom, drip-bats (rare), Gutterwhisker |
| 3 | `bellstone` | mineral | 70 | Jade-Shot Pillar Base, bell hermits |
| 3 | `lamp_amber` | gem | 90 | Jade-Shot Pillar Base |
| 3 | `vault_jade` | gem | 110 | Jade-Shot Pillar Base, Unlit Keeper |
| 4 | `fogspar` | gem | 150 | Fogspar Cluster, prism mites (rare) |
| 4 | `veil_opal` | gem | 190 | Fogspar Cluster (15%) |
| 5 | `smokeglass` | mineral | 140 | Garnet Geode Wall, slag spitters |
| 5 | `cinder_garnet` | gem | 220 | Garnet Geode Wall |
| 6 | `moonmilk_stone` | mineral | 260 | Dreaming Cluster, Moonmilk Mound |
| 6 | `dreamstone` | gem | 380 | Dreaming Cluster, lullmoths (rare) |
| 6 | `warden_eye` | gem | 700 | Dreaming Cluster (1%), heart eggs, the Delving Dream |

### 2.4 Stone eggs (geodes)

Garrick cracks them at the Lodge for 25 chimes each. Hale does the same at the forge. Roll one entry by weight from
`GEODE_TABLES`. A relic entry pays out only until that relic has been donated once; after that, roll again.

| Egg | Sell | Found | Best rolls |
|---|---|---|---|
| `stone_egg` | 25 | floors 1–30: rocks, jars, gem pockets | copper/iron ore, quartz, agate, calcite, cave pearl (2/111), Mica Pane relic |
| `mist_egg` | 60 | 31–40 | silver ore, mistglass, fogspar, veil opal, Votive Heron (only source besides Seams chests) |
| `ember_egg` | 90 | 41–50 | gold ore, embershard, garnet, smokeglass, Votive Bear |
| `heart_egg` | 150 | 51–60 | moonsteel ore, moonmilk, dreamstone, Warden's Eye (1/60), Votive Owl |

---

## 3. Relics and the Archive (30 relics in 6 sets)

Relics are `category: 'artifact'` with tags `relic`, `archive.set.<set>` and `depth.<n>`. Each one's `lore` line hints
at the Bargain. Sell prices are low (35–300) because the Archive is where they belong.

| Set (`ARCHIVE_SETS`) | Relics | Set reward (for the Archive agent) |
|---|---|---|
| **The Lamplighters' Bench** (`lamplighters`) | Wick Trimmer, Lantern Hook, Mica Lantern Pane, Oil Ladle, Soot-Marked Lantern Cap | Recipe: Builder's Lantern; 500 chimes |
| **Marks of the Masons** (`masons`) | Mason's Mark Stone, Stone Plumb Bob, Marking Chisel, Step Keystone, Lime Trowel | Ilka repairs terrace walls at half price |
| **The First Tea Table** (`tea_table`) | Crackle-Glaze Tea Bowl, Leaf-Press Seal, Kettle-Lid Bird, Offering Cup | Rare tea cultivar seed: Stairleaf |
| **Water-Works** (`waterworks`) | Flume Clasp, Sluice Peg, Toad-Mouth Spout, Water-Clock Bowl | Recipe: Builder's Drip Head (5×5) |
| **Votives of the Nine** (`votives`) | Toad (Brumble), Macaque (Pekoe), Heron (Sill), Fox (Russet), Bear (Oben), Badger (Dolm), Serow (Tuft), Moth (Vesper), Owl (Hush) | Charm: Ninefold Knot (`charm_ninefold_knot`) |
| **Cords and Reckonings** (`reckonings`) | Tally Cord, Old Chime String, Bargain Tablet | Lore: *The Bargain*, read aloud by Dorian; 1,000 chimes |

Where relics come from: every plain rock has 2–4 relics of its biome at 0.2–0.3%. Storage jars hold the five
tea-and-tally relics at 0.8%. Delver's crates hold seven fittings at 0.6%. Some monsters have a 0.4–1% relic, and
each biome's chest table holds 2–3 relics. Votive Heron comes only from mist eggs and Seams chests. Votive Owl and
the Bargain Tablet are found only in the Sleeping Deep. The test suite checks that every relic has at least one
source.

The votives also carry `warden.<id>` tags, so the rite agent can ask for "a votive of this Warden" in an offering.

---

## 4. Monsters

### 4.1 Regulars (24)

Archetype (`ai`) ids are in §10. Each biome uses four different archetypes. Telegraph times are the wind-up before
damage, and none is shorter than 0.35 s.

| Biome | Monster | AI | HP | Dmg | Def | Spd | XP | Telegraph | What makes it distinct |
|---|---|---|---|---|---|---|---|---|---|
| Cellars | Mossling | hop | 14 | 5 | 0 | 40 | 3 | squash 0.45 s | hops in short arcs, follows warmth |
| Cellars | Wick Moth | swoop | 10 | 4 | 0 | 55 | 3 | wing flare 0.5 s | goes for the nearest light source |
| Cellars | Jar Mimic | charge | 26 | 8 | 1 | 90 | 6 | lid rattle 0.6 s | disguised as `depths.storage_jar` until near or hit |
| Cellars | Rootnose | burrow | 18 | 6 | 0 | 50 | 4 | soil bulge 0.55 s | surfaces within 20 px of you |
| Galleries | Drip-Bat | swoop | 30 | 9 | 1 | 80 | 7 | drops from ceiling 0.5 s | roosts, swoops, returns |
| Galleries | Glowsnail | wander | 48 | 8 | 3 | 18 | 7 | shell pulse 0.7 s | leaves a slowing slime trail |
| Galleries | Stone Crab | charge | 55 | 11 | 4 | 60 | 9 | claws raised 0.55 s | front armour halves damage; hit the sides |
| Galleries | Drip-Eft | ranged | 36 | 10 | 1 | 45 | 8 | throat swell 0.6 s | spits water beads, keeps away, flees when hurt |
| Vaults | Gloom Wisp | haunt | 60 | 13 | 2 | 45 | 12 | dim flicker 0.6 s | fades in and out, passes through walls, snuffs lanterns, will not enter lit circles |
| Vaults | Tallow Crawler | chase | 80 | 14 | 2 | 38 | 13 | wick flare 0.5 s | slows and softens near light |
| Vaults | Cairn Sentinel | charge | 95 | 17 | 6 | 110 | 16 | stone shuffle 0.8 s | dormant until near, rolls, stunned if it hits a wall |
| Vaults | Bell Hermit | ranged | 70 | 12 | 4 | 25 | 14 | bell sway 0.75 s | expanding sound rings with a gap |
| Seams | Mist Lurcher | chase | 110 | 19 | 3 | 70 | 20 | eye glint 0.55 s | invisible beyond 40 px unless you have `mistsight` |
| Seams | Prism Mite | hop | 40 | 14 | 2 | 50 | 10 | refract glow 0.4 s | splits into two 18-HP mites once |
| Seams | Glasswing | swoop | 85 | 17 | 3 | 95 | 18 | wing chime 0.55 s | invisible in fog; you hear it before it dives |
| Seams | Seam Eel | burrow | 120 | 21 | 4 | 85 | 22 | fog ripple 0.65 s | swims through mist banks |
| Embers | Ember Beetle | charge | 150 | 24 | 7 | 120 | 28 | shell glow 0.6 s | leaves an ember trail; its back takes ×1.5 |
| Embers | Ash Puff | wander | 110 | 20 | 3 | 30 | 24 | swell 0.9 s | bursts into a blinding ash cloud when it dies |
| Embers | Slag Spitter | ranged | 135 | 22 | 5 | 35 | 26 | cheek glow 0.7 s | lobbed arcs that leave hot puddles |
| Embers | Kindling Wyrm | burrow | 170 | 26 | 6 | 90 | 30 | floor cracks glow 0.7 s | breaches in an arc |
| Deep | Hollow Stag | charge | 240 | 32 | 8 | 140 | 40 | antlers lowered 0.8 s | sleeps until you come within 56 px; long straight charge |
| Deep | Lullmoth | haunt | 160 | 26 | 5 | 50 | 34 | wing hush 0.7 s | drowsy dust: no dodge, slower, for 2 s |
| Deep | Vein Knot | ranged | 210 | 28 | 10 | 10 | 38 | veins brighten 0.75 s | rooted turret, fan of 3 shards |
| Deep | Pale Leveret | hop | 150 | 30 | 6 | 65 | 34 | ears flatten 0.45 s | blinks 48 px every 3 s |

### 4.2 Monster parts (uses)

| Part | From | Sell | Tags `use.*` | Intended recipes (for the craft agent) |
|---|---|---|---|---|
| `moss_tuft` | Mossling, glow-moss | 4 | fertilizer, gear | Moss Knot charm; basic fertilizer |
| `wick_dust` | Wick Moth | 8 | glow, dye | Wick Bead charm; glow paint for lanterns |
| `mimic_brine` | Jar Mimic, jars | 12 | pickling, remedy | pickling-crock starter (faster pickles) |
| `rootnose_whisker` | Rootnose | 6 | bait, gear | root bait |
| `bat_felt` | Drip-Bat | 14 | gear | Bat-Felt Hood |
| `glow_slime` | Glowsnail | 10 | fertilizer, glow | glow fertilizer (night crops) |
| `crab_plate` | Stone Crab | 18 | gear | Crab-Plate Helm, Crab-Claw Charm |
| `eft_tail` | Drip-Eft | 16 | remedy, bait, gear | Eft-Skin Boots; healing salve |
| `gloom_essence` | Gloom Wisp | 24 | dye, remedy | ink-black dye; sleep draught |
| `tallow_lump` | Tallow Crawler | 18 | lantern, fuel | candles; vault-lantern fuel |
| `sentinel_core` | Cairn Sentinel | 30 | gear, offering | Stair Compass (alt recipe) |
| `bell_shard` | Bell Hermit | 26 | gear, lantern | Echo Bell; wind chimes |
| `lurcher_fur` | Mist Lurcher | 34 | gear, dye | Mistglass Visor lining; grey dye |
| `prism_dust` | Prism Mite | 28 | dye, glow | rainbow lantern glass |
| `glasswing_scale` | Glasswing | 36 | gear, lantern | Glasswing Boots |
| `seam_eel_fin` | Seam Eel | 40 | bait, remedy | cave-fish bait |
| `beetle_carapace` | Ember Beetle | 46 | gear, fuel | Cinderwalk Boots (alt); Ember Heart |
| `ash_down` | Ash Puff | 38 | gear, fertilizer | Ember Hood (alt); ash fertilizer |
| `slag_bead` | Slag Spitter | 42 | fuel, dye | copper-swirl glaze |
| `wyrm_scale` | Kindling Wyrm | 52 | gear, remedy | burn salve |
| `root_antler` | Hollow Stag | 70 | gear, offering | Root-Antler Circlet (alt) |
| `lull_dust` | Lullmoth | 60 | remedy, dye | deep-sleep tea blend (energy +) |
| `vein_core` | Vein Knot | 80 | gear, fuel | Moonsteel Helm/Sabatons (with bars) |
| `leveret_tuft` | Pale Leveret | 64 | gear, bait | Leveret-Fur Boots |

Boss trophies are `crock_seal`, `gutter_whisker`, `keepers_lamp_cage`, `fogwright_whorl`, `kilnback_brick` and
`dream_lantern_wick`. They carry `trophy` and `use.offering` and suit Archive display or the Stone and Moon lanterns.

### 4.3 Bosses (full scripts in `BOSS_SCRIPTS`)

Each boss is `ai: 'boss'` with `aiProps.script`. It changes phase at 50% HP. Beating it sets
`depths.boss.<id>`; the Delving Dream sets `depths.dream_calmed` instead. The boss chest and the stairs appear when
it falls.

| Floor | Boss | HP / Dmg / Def | Arena | Attacks (wind-up → active → recover) | Phase 2 | Reward |
|---|---|---|---|---|---|---|
| 10 | **The Brine Crock** | 260 / 10 / 1 | round store-room ringed by 8 jars | Lid Slam 0.9→0.2→1.2 (40 px shockwave); Brine Spray 0.7→1.0→0.8 (60° cone, slow puddles); Call the Jars 1.0 (mimic or 2 mosslings) | double slam; spray sweeps 90° | Crock-Breaker, Brine Crock Seal, 3 stone eggs |
| 20 | **Old Gutterwhisker** | 600 / 14 / 3 | black pool with 4 islands | Whisker Sweep 0.8→0.4→0.9 (180°, 56 px); Spit Volley 0.6 (3-bead fan); Belly Flop 1.1→0.2→**2.5** stranded | pool drains: it chases on land; telegraphed dripstone falls | Whisker Crescent, Barbel, 2 cave pearls |
| 30 | **The Unlit Keeper** | 1000 / 18 / 5 | pillared hall, 6 dead lanterns; takes +50% inside lit circles | Pole Sweep 0.9→0.35→1.0 (270°); Hook and Pull 0.7 (64 px pull, kick 0.5 s later); Great Douse 1.5 (all lanterns out, 2 gloom wisps) | blue fire in its cage: 4 homing flames every 6 s; double sweep | Keeper's Pole, Lamp-Cage, vault jade |
| 40 | **The Fogwright** | 1500 / 23 / 6 | crystal dome with a central pillar; fog pulses every 10 s | Fog Breath 1.2→2.0 (sight 32 px); Glass Spines 0.6, 5 spines in a line 0.15 s apart; Shell Spin 1.0→4.0→2.0 dizzy | shell cracks: always visible, fog permanent, 3 spine lines, shards become prism mites | Seamcutter, Fogwright's Whorl (charm), Shell Whorl |
| 50 | **Old Kilnback** | 2200 / 28 / 9 | basalt chamber, a vent in each corner | Kiln Belch 1.0 (5 coals → 3 s ember puddles, marked 0.6 s); Stomp Quake 1.2→0.25 (72 px, all vents burst); Shell Slide 0.8→1.5→2.5 (wall hit drops rocks) | overheats: burning trail, +20% dmg, rear kiln door takes ×2 | Kilnback Maul, Kilnback Brick, 2 gold bars, 3 embershards |
| 60 | **The Delving Dream** | 3200 "unrest" / 34 / 10 | perfectly round white hollow | Burrow Dive 0.9 (40 px eruption under you); Claw Rake 3 × 0.5 s (L-R-L, 48 px); Dream Swell 1.4→3.0 (moonlight rings with gaps) | 9 votive lights ring the hollow; touching a lit one while the Dream is within 64 px staggers it 3 s (each relights after 20 s) | Dolm's Claw, Dreaming Wick, Warden's Eye, flag `depths.dream_calmed` |

The Delving Dream is calmed, not killed. At 0 "unrest" it lies down, curls up and fades into Dolm's sleeping shape.
The scene that follows belongs to the story agent.

---

## 5. Combat numbers

All values are in `COMBAT` in `src/content/monsters/_combat.ts`.

| Quantity | Value |
|---|---|
| Player health | 100 + 5 per Combat level (max 150). Gear `maxHealth` adds on top. |
| Damage dealt | `max(1, round(raw × (1 + 0.1·attack + 0.03·combatLvl) × (crit ? critMult : 1) − monsterDef))`. `raw` is rolled uniformly in `weapon.damage`. Mallets ignore 50% of defense and of `armorFront`. |
| Damage taken | `max(ceil(0.2 × dmg), dmg − playerDefense)`. Defense is the sum of gear `defense` plus `defense` buffs. |
| Crit | weapon `critChance` (default 4%) + 1% per luck; × weapon `critMult` (default 1.6) |
| Knockback | weapon `knockback` px × (1 − monster `aiProps.weight`), over 0.15 s. The player is knocked back 24 px when hit. |
| Player i-frames | 0.8 s after a hit, with the sprite blinking |
| Monster hit rules | one hit per swing per monster; 0.2 s flash; 0.25 s hit-stun (bosses ignore it) |
| Dodge-step | 48 px over 0.18 s; invulnerable for the first 0.14 s; 0.5 s cooldown; costs 1 energy |
| Telegraph floor | 0.35 s minimum wind-up on every attack |
| Unarmed | 1–2 damage, 2 swings/s, 18 px reach |

### 5.1 Time to kill, per biome, using the weapon expected at that depth

TTK is the pure damage-per-second estimate from `expectedDps`: crits included, swing animation included, no misses.
Real fights take about 1.5–2× longer. "Hits to fall" uses expected player HP and defense (105/1, 115/3, 120/5,
130/6, 140/8, 150/10).

| Biome | Monster | HP | Def | Weapon | TTK | Dmg taken | Hits to fall |
|---|---|---|---|---|---|---|---|
| Cellars | Mossling | 14 | 0 | Copper Shortblade | 0.9 s | 4 | 27 |
| Cellars | Wick Moth | 10 | 0 | Copper Shortblade | 0.6 s | 3 | 35 |
| Cellars | Jar Mimic | 26 | 1 | Copper Shortblade | 1.9 s | 7 | 15 |
| Cellars | Rootnose | 18 | 0 | Copper Shortblade | 1.1 s | 5 | 21 |
| Cellars | *Brine Crock* | 260 | 1 | Copper Shortblade | 19 s | 9 | 12 |
| Galleries | Drip-Bat | 30 | 1 | Iron Hewing Blade | 1.2 s | 6 | 20 |
| Galleries | Glowsnail | 48 | 3 | Iron Hewing Blade | 2.3 s | 5 | 23 |
| Galleries | Stone Crab | 55 | 4 | Iron Hewing Blade | 2.9 s | 8 | 15 |
| Galleries | Drip-Eft | 36 | 1 | Iron Hewing Blade | 1.4 s | 7 | 17 |
| Galleries | *Old Gutterwhisker* | 600 | 3 | Iron Hewing Blade | 28 s | 11 | 11 |
| Vaults | Gloom Wisp | 60 | 2 | Vault-Keeper's Sword | 1.6 s | 8 | 15 |
| Vaults | Tallow Crawler | 80 | 2 | Vault-Keeper's Sword | 2.2 s | 9 | 14 |
| Vaults | Cairn Sentinel | 95 | 6 | Vault-Keeper's Sword | 3.3 s | 12 | 10 |
| Vaults | Bell Hermit | 70 | 4 | Vault-Keeper's Sword | 2.1 s | 7 | 18 |
| Vaults | *Unlit Keeper* | 1000 | 5 | Vault-Keeper's Sword | 33 s | 13 | 10 |
| Seams | Mist Lurcher | 110 | 3 | Fogpiercer | 2.9 s | 13 | 10 |
| Seams | Prism Mite | 40 | 2 | Fogpiercer | 1.0 s | 8 | 17 |
| Seams | Glasswing | 85 | 3 | Fogpiercer | 2.3 s | 11 | 12 |
| Seams | Seam Eel | 120 | 4 | Fogpiercer | 3.3 s | 15 | 9 |
| Seams | *Fogwright* | 1500 | 6 | Fogpiercer | 45 s | 17 | 8 |
| Embers | Ember Beetle | 150 | 7 | Seamcutter | 3.1 s | 16 | 9 |
| Embers | Ash Puff | 110 | 3 | Seamcutter | 1.9 s | 12 | 12 |
| Embers | Slag Spitter | 135 | 5 | Seamcutter | 2.6 s | 14 | 10 |
| Embers | Kindling Wyrm | 170 | 6 | Seamcutter | 3.4 s | 18 | 8 |
| Embers | *Old Kilnback* | 2200 | 9 | Seamcutter | 49 s | 20 | 7 |
| Deep | Hollow Stag | 240 | 8 | Moonsteel Longblade | 3.4 s | 22 | 7 |
| Deep | Lullmoth | 160 | 5 | Moonsteel Longblade | 2.1 s | 16 | 10 |
| Deep | Vein Knot | 210 | 10 | Moonsteel Longblade | 3.2 s | 18 | 9 |
| Deep | Pale Leveret | 150 | 6 | Moonsteel Longblade | 2.0 s | 20 | 8 |
| Deep | *Delving Dream* | 3200 | 10 | Moonsteel Longblade | 49 s | 24 | 7 |

Intent: a regular dies in 1–3.5 s of contact, and a boss fight lasts 40–100 s in practice. Nothing kills a
properly geared player in fewer than seven hits. The tests enforce a 0.6–6 s TTK band and the rule that no single
hit takes a third of the player's health.

---

## 6. Weapons and gear

### 6.1 Weapons (24)

Family stats come from `FAMILY` in `depths_weapons.ts`. "DPS" means expected damage per second with no defense.

| Family | Identity | Speed | Reach | Knockback | Crit |
|---|---|---|---|---|---|
| Blade | balanced | 2.0/s | 30 px | 24 | 6% ×1.75 |
| Staff | long reach; hits every monster in its arc | 1.4/s | 42 px | 44 | 4% ×1.6 |
| Sickle | fast and critical; weak into armour | 2.8/s | 24 px | 12 | 12% ×1.6 |
| Mallet | slow; ignores half of defense; huge push | 1.0/s | 30 px | 64 | 3% ×2.5 |

| Weapon | Family | Dmg | Level | DPS | How to get it |
|---|---|---|---|---|---|
| Rusted Delver's Blade | blade | 3–5 | 1 | 8.4 | Garrick's gift on the first visit |
| Copper Shortblade | blade | 6–9 | 6 | 15.7 | Lodge shop, 600 |
| Iron Hewing Blade | blade | 11–15 | 15 | 27.2 | Lodge shop after floor 15, 2,200 |
| Vault-Keeper's Sword | blade | 17–22 | 25 | 40.8 | Vaults chests |
| Seamcutter | blade | 26–33 | 40 | 62.5 | The Fogwright |
| Moonsteel Longblade | blade | 36–46 | 55 | 85.7 | Hale forges it: 3 moonsteel bars + 1 dreamstone |
| Cedar Walking Staff | staff | 4–6 | 1 | 7.2 | Lodge shop, 250 |
| Lantern Pole | staff | 9–13 | 12 | 15.8 | Lodge shop after floor 10, 1,400 |
| Iron-Shod Staff | staff | 14–19 | 20 | 23.7 | Galleries and Vaults chests |
| Keeper's Pole | staff | 20–27 | 30 | 33.7 | The Unlit Keeper; gives off light (`glow` 64) |
| Fogpiercer | staff | 25–33 | 36 | 41.6 | Seams chests |
| Emberwood Staff | staff | 32–42 | 46 | 53.0 | Embers chests |
| Grass Hook | sickle | 2–4 | 2 | 9.0 | Lodge shop, 300 |
| Moss Reaper | sickle | 4–6 | 8 | 15.0 | Mossling drop (0.8%), Cellars chests |
| Whisker Crescent | sickle | 8–11 | 20 | 28.8 | Old Gutterwhisker |
| Silver Moon Sickle | sickle | 11–14 | 27 | 37.5 | Lodge shop after floor 25, 4,200 |
| Glasswing Sickle | sickle | 14–18 | 34 | 48.0 | Glasswing drop (1.2%) |
| Cinder Crescent | sickle | 19–24 | 48 | 65.6 | Embers chests |
| Rice-Pounder Mallet | mallet | 8–12 | 4 | 10.4 | Lodge shop, 500 |
| Crock-Breaker | mallet | 12–17 | 10 | 15.2 | The Brine Crock |
| Cooper's Mallet | mallet | 16–22 | 16 | 19.9 | Galleries chests |
| Stonebreaker Maul | mallet | 22–30 | 24 | 27.2 | Lodge shop after floor 20, 3,600 |
| Kilnback Maul | mallet | 44–58 | 50 | 53.3 | Old Kilnback |
| Heartstone Mallet | mallet | 56–72 | 58 | 66.9 | Deep chests |

The Lodge shop agent should gate shop weapons on the deepest floor reached (`obtain.shop` tag). The level bands above
say when each one unlocks.

### 6.2 Hats (10), boots (8), charms (14)

Each player has one hat slot, one boots slot and two charm slots. Stat keys: `speed` (1 = +5% move), `luck`,
`attack`, `mining`, `magnet`, `warmth`, `maxHealth`, `crit`.

| Hat | Def | Stats / effect | Obtain |
|---|---|---|---|
| Reed Delver's Cap | 1 | | Lodge 200 |
| Lamp-Brim Hat | 1 | `glow` | Lodge 900 |
| Bat-Felt Hood | 2 | speed 1 | craft (bat felt) |
| Crab-Plate Helm | 4 | | craft (crab plate) |
| Vault Cowl | 3 | `quiet_step` | Vaults chests |
| Mistglass Visor | 3 | `mistsight` | craft (mistglass, lurcher fur) |
| Ember Hood | 5 | warmth 2, maxHealth 10 | Embers chests |
| Root-Antler Circlet | 5 | attack 2 | Hollow Stag (1.5%) |
| Dreamer's Cap | 3 | luck 2, `relic_nose` | Deep chests |
| Moonsteel Helm | 7 | maxHealth 15 | forge (moonsteel bars + vein core) |

| Boots | Def | Stats / effect | Obtain |
|---|---|---|---|
| Straw Sandals | 1 | speed 1 | Lodge 150 |
| Cellar Clogs | 2 | | Lodge 500 |
| Eft-Skin Boots | 2 | `sure_foot` | craft (eft tail) |
| Vault Greaves | 4 | maxHealth 10 | Vaults chests |
| Glasswing Boots | 3 | speed 1, `dodge_light` | craft (glasswing scale) |
| Cinderwalk Boots | 5 | `vent_ward` | Embers chests |
| Leveret-Fur Boots | 4 | speed 2, `quiet_step` | craft (leveret tuft) |
| Moonsteel Sabatons | 6 | speed 1 | forge |

| Charm | Stats / effect | Obtain |
|---|---|---|
| Brass Chime Charm | luck 1 | Lodge 400 |
| Moss Knot | `regen` | craft (moss tuft) |
| Lodestone Bead | magnet 2 | chests |
| Jar-Eye Charm | `jar_sense` | Jar Mimic (2%) |
| Wick Bead | `glow` (40 px) | craft (wick dust) |
| Crab-Claw Charm | def 1, `thorns` | craft (crab plate) |
| Stair Compass | `stair_sense` | Lodge 2,500 |
| Echo Bell | `counter_step` | craft (bell shard) |
| Prospector's Bead | mining 1, `ore_luck` | Vaults and Seams chests |
| Fogwright's Whorl | def 2, `mistsight` | The Fogwright |
| Archivist's Thread | `relic_nose` | gift from Dorian (Archive milestone: 10 donations) |
| Ember Heart | maxHealth 10, `last_ember` | craft (embershard, beetle carapace) |
| Dolm's Claw | def 2, mining 2, `gem_finder` | The Delving Dream |
| Ninefold Knot | luck 3, `warden_favor` | Archive set reward (Votives of the Nine) |

### 6.3 Named effects (required behaviour)

These are also in `GEAR_EFFECTS` in `depths_gear.ts`. The combat or delving system implements them.

| Effect | Behaviour |
|---|---|
| `glow` | Wearer or holder emits light, radius = `item.effect.value` px, default 56. Counts as a light for gloom wisps, tallow crawlers and wick moths. |
| `mistsight` | Visibility in fog and mist weather is doubled. Mist lurchers are always visible. |
| `vent_ward` | Steam vents and ember cracks deal no damage and no burn. |
| `stair_sense` | When the stairs are hidden, every 5 rocks broken plays a soft chime and an arrow toward them. |
| `ore_luck` | +20% chance of one extra ore from any ore drop. |
| `gem_finder` | Gem and mineral node drop chances ×1.5. Gem clusters sparkle through up to 4 tiles of wall. |
| `relic_nose` | Relic drop chances ×1.5. One floor in four has a buried relic spot (dig it with the hoe). |
| `last_ember` | Once per day, a lethal hit leaves you at 1 HP with 1.5 s of invulnerability and an ember burst (knockback 64). |
| `thorns` | Contact attackers take 25% of the damage they dealt (pre-defense, minimum 1). |
| `sure_foot` | No slow or slip from drip slicks, glowsnail slime, dream pools or shallow water. |
| `dodge_light` | Dodge-step costs no energy and goes 25% further. |
| `quiet_step` | Monster aggro radius ×0.6. Sleeping hollow stags do not wake from footsteps. |
| `regen` | +1 HP every 4 s once no monster has hit you for 6 s. |
| `counter_step` | A dodge that passes through an attack in its first 0.1 s makes the next swing a guaranteed crit. |
| `jar_sense` | Jar mimics within 5 tiles tremble visibly. |
| `warden_favor` | +1 to the upper quantity of every node drop. Dead vault lanterns relight without fuel and their safety radius is +50%. |
| `geode` (item effect) | Marks a stone egg. Garrick and Hale open it with `GEODE_TABLES[item.id]`; `value` is its depth grade. |

---

## 7. Tools

Ids follow `<tool>_<tier>`, where tier is `worn | copper | iron | silver | moonsteel`. The kettle-can's id is
`watering_can_*`. The single tools are `shears`, `milk_pail`, `bug_net` and `hand_lantern`.

| Tool | Spec meaning | worn | copper | iron | silver | moonsteel |
|---|---|---|---|---|---|---|
| Hoe | power (tiles per swing at charge 0), energy, charge | 1 / 2 / 0 | 2 / 2 / 1 | 3 / 2 / 2 | 4 / 2 / 3 | 5 / 2 / 4 |
| Kettle-Can | capacity, energy, charge | 40 / 2 / 0 | 55 / 2 / 1 | 70 / 2 / 2 | 85 / 2 / 3 | 100 / 2 / 4 |
| Axe | power (damage to trees and stumps), energy, charge | 2 / 2 / 0 | 3 / 2 / 0 | 5 / 2 / 1 | 7 / 2 / 1 | 10 / 2 / 2 |
| Pickaxe | power (damage to nodes), energy, charge | 2 / 2 / 0 | 3 / 2 / 0 | 5 / 2 / 1 | 7 / 2 / 1 | 10 / 2 / 2 |
| Sickle | power, energy, charge | 1 / 1 / 0 | 2 / 1 / 1 | 3 / 1 / 2 | 4 / 1 / 3 | 5 / 1 / 4 |
| Fishing rod | power (reel strength), capacity (tackle slots), charge (cast steps) | 1 / 0 / 3 | 2 / 0 / 3 | 3 / 1 / 4 | 4 / 1 / 4 | 5 / 2 / 5 |

- **Charge areas** for the hoe, kettle-can and sickle are in `CHARGE_AREAS` (tiles, indexed by level):
  0 = 1×1, 1 = 1×3, 2 = 1×5, 3 = 3×3, 4 = 3×5. A charged use costs `energy × (level + 1)`.
- **Axe and pickaxe charge**: level 1 strikes the target plus the two tiles beside it. Level 2 strikes a 3×3 area.
- **Node tiers**: a node needs `tool.tier ≥ node.tier`. With a lower-tier pickaxe the swing clinks off with a "too
  hard" puff. Cellar rock takes 2 worn swings. Silver veins need a copper pick, gold an iron pick, moonsteel a silver pick.
- Single tools: Shears (Bram, 900), Milk Pail (Bram, 1,000), Bug Net (Juno's gift or Pantry, 400). The Hand Lantern
  (Lune or the Lodge, 600) has a light radius of 5 tiles (`glow` 80) and is needed for comfort on floor 21 and below.

### 7.1 Forge upgrades (Hale), any tiered tool

| To | Bars | Chimes | Days |
|---|---|---|---|
| Copper | 5 copper bars | 500 | 2 |
| Iron | 5 iron bars | 1,500 | 2 |
| Silver | 5 silver bars | 3,500 | 2 |
| Moonsteel | 5 moonsteel bars + 1 gold bar | 8,000 | 2 |

---

## 8. Rules of the Stair

### 8.1 Finding the stairs down (`STAIR_RULES`)

- Each non-boss floor hides one stair under a rock. The generator picks the rock but does not reveal it.
- Breaking a rock reveals the stairs with chance `biome.gen.stairRockChance + 0.012 × rocksBrokenThisFloor`. Once
  fewer than 20% of the floor's original rocks remain, the next rock is certain to hold them. Nobody gets stuck.
- If the stairs are still hidden when the last monster on the floor dies, they appear where it fell with a 50% chance.
- Floors ending in 5 or 9 start with the stairs in view (5 is a waypoint floor; 9 is a breather before the boss).
- On boss floors the stairs and the boss chest appear when the boss falls. Floor 60 has no stairs down; a ladder up
  and the Dreaming Wick's light lead home.
- `charm_stair_compass` (`stair_sense`) gives an audible pulse and an arrow.

### 8.2 Lantern waypoints (`WAYPOINT_RULES`)

- A `depths.waypoint` lantern stands beside the arrival ladder on floors 5, 10, 15, …, 55. Lighting it is free.
- Lit waypoints are shared: in co-op, one player lighting it unlocks it for everyone.
- The Lodge's `depths.lantern_rack` lists floor 1 plus every lit waypoint as a start floor.
- Floors 31 and deeper need the shared flag `rite.stone`. Until then the floor-30 stairs show a sealed stone door
  with a badger paw-print and the line "The Stair sleeps below. Wake the Stone lantern."

### 8.3 Defeat (`DEFEAT_RULES`)

- At 0 HP the screen dims to a lantern glow. The player wakes in the Delvers' Lodge one hour later, with Garrick
  telling a tall tale beside the bed.
- Health and energy are restored to 50%.
- Up to five random stacks of items picked up **this visit** are lost. Weapons, gear, charms, tools, relics and boss
  drops are never lost, and no chimes are lost (chimes are shared in co-op).
- Co-op: a fallen partner can be revived by another player holding Interact for 3 s within 24 px (revives at 25% HP).
  If everyone falls, all wake at the Lodge.

### 8.4 Dead vault lanterns

`depths.vault_lantern` appears 4 per floor in the Vaults, 1 in the Seams and 2 in the Deep. Relight one with
1 coal, tallow lump or embershard (free with `warden_favor`). It then burns for 240 game minutes and makes an 80 px
safe circle. Monsters with the `haunt` archetype will not enter it. Tallow crawlers inside it are slowed. The Unlit
Keeper takes +50% damage inside one. The Keeper's Great Douse puts lanterns out; they can be relit.

### 8.5 Loot economy vs farming income

The Stair should be worth a day. It should not be the best way to earn chimes. Its real payout is bars (tool
upgrades), gear, relics and lantern offerings. Estimates are for a typical 6-hour visit, selling everything raw:

| Stage | Floors per visit | Raw sale value | Comparable farm day | Notes |
|---|---|---|---|---|
| Spring Y1, worn/copper | 4–6 (1–10) | 250–450 | 300–700 | copper for the first upgrade (25 ore + 5 coal per 5 bars) |
| Summer Y1 | 5–7 (11–25) | 500–900 | 800–1,500 | iron, eggs, first relics |
| Autumn Y1 | 5–7 (21–40) | 900–1,600 | 1,500–3,000 | silver, mistglass, chests ×3 rolls |
| Winter Y1 | 5–8 (31–50) | 1,500–2,800 | 1,000–2,000 (winter is lean) | winter is the delving season by design |
| Year 2+ | 6–10 (41–60) | 2,500–4,500 | 4,000–8,000 | moonsteel; gems are the jackpots |

Levers if delving is too rich: lower `qty` on veins, then gem chances. Do not lower relic chances.

---

## 9. Generator: intended feel per biome

Defaults for any missing `gen` key: `rooms 0.5`, `corridor 2`, `water 0`, `darkness 0.5`, `fog 0`, `hazardCount 0`,
`lanternNiches 0`, `rocks 0.2`, `monsters 4`, `chestChance 0.15`, `stairRockChance 0.02`. Monster count grows by 1
every 2 floors within a biome. Hazard count grows by 1 every 3 floors. All randomness comes from `m.rng`.

Legend for the sketches: `#` wall, `.` floor, `<` ladder up, `r` rock, `c`/`i`/`s`/`g`/`M` copper/iron/silver/gold/
moonsteel vein, `*` gem cluster, `J` storage jar, `X` crate, `~` cave pool, `L` dead vault lantern, `W` waypoint,
`$` chest, `^` loose ceiling, `,` drip slick, `%` mist bank, `m` mistglass seam, `e` embershard root, `v` steam vent,
`=` ember crack, `o` dream pool, `"` glow-moss, `k` coal, `@` monster spawn.

### Root Cellars: `warren`
Small rooms joined by short two-tile tunnels, like a rabbit warren. Rooms are storerooms lined with jars. There is
little water and the dark is warm and easy. Each floor should feel like someone's forgotten pantry.

```
Floor 3                                   Floor 8
##############################            ##############################
#<..r..#####JJJJ.#####..r..c.#            #.....##..r..k.##JJJ..J####.#
#..@...##.....@....##...r...##            #.<....##.r.....#J.@...r.##.#
#..r.r....r....JJ....r....####            #..r...........r...J....J...#
####.###..JJ.r..r.##..####...#            ##.##.###..^..####.##....@..#
###...####J..*..###..r..X.r..#            #r..c.####...r..#..r.##...r.#
##..r.@..##.....##...@...r..##            #..r.....#..r..##.@..#.."..##
#..c...r..##.r.##..r..#####..#            ##..r.X..###....r..r...$.r..#
#J..r....^...r.....r.....JJJ.#            #..i...@......r.###..r...J.##
##############################            ##############################
```

### Drip Galleries: `gallery`
Long east-west galleries with wide corridors. Pools sit in the low ends and drip slicks gather near them. Glow-moss
lines the walls, and bats roost over the pools. The player should see across a gallery but not reach the far side
directly.

```
Floor 12                                  Floor 17
################################          ################################
#<..r...""....r.....r..i...""..#          #"..r..##########..r...~~~~..#
#...@...........,,...........r.#          #<...r..##.....i.##..,,~~~~~.#
###..~~~~~..r...,,..r...@....###          #..r..,,....r..@.....,,..r...#
#.r..~~~~~~....r....###...r....#          ####.~~~~...####....r...@..###
#..r..~~~~..@...####.#..~~~~...#          #...~~~~~~.r.##.*..r..###..r.#
##........r...##"...r..~~~~~~.##          #.@..~~~~...r..r....~~~..i...#
#.i...r..*.....r..X.....~~~..r.#          #r....r...$..""..r...~~...r.k#
################################          ################################
```

### Lantern Vaults: `halls`
Rectangular halls, pillars on a grid, narrow doorways and true right angles: this place was built, not dug. Every
hall has one or two dead lanterns in wall niches. Darkness is 0.85, so a light matters. Chests are more common.
There is no water.

```
Floor 22                                  Floor 27
################################          ################################
#L....#######L######....L.....##          ##L######..L.....L..######L###
#<.r..#..r.....@.....#..r..s..##          #<....r##..#..#..#..##...r..##
#..#..#..#..#..#..#..#..#..#..##          #..r..........@.........r..$##
#......r.....J....r.......r...##          ###.####..#..#..#..#..####..##
######.####.######..#####.######          #..r..s#..r.....r....#r.@..r.#
#..@...#..r..$..#....r..#..r...#          #..#...#..#..#..#..#.#..#..*.#
#L.#..#..#..#..L#..#..#..#..#.L#          #L...r..........J.....r....L.#
################################          ################################
```

### Mistglass Seams: `caverns`
Big open caverns with rounded walls and few corridors. Mist banks drift slowly (8 px/s) and fog covers everything
(0.75). The floor is bright but visibility is short. Mistglass seams glint through the fog and act as landmarks.
The player should feel lost in a pleasant way and navigate by the glints.

```
Floor 33                                  Floor 38
################################          ################################
###<....%%%.....m....%%%......##          #<.....%%%%....##....m...%%%.#
##.....%%%%%..r...@..%%%%..r...#          #..r..%%%%%%..####..r...%%%%.#
#..r....%%%..r....r....%%..m...#          #.m....%%%%....##..@...r..%..#
#...m......r...*.....r.....s...#          ##.....r...r.........*.....###
#..r..@....%%%%.....r....@.....#          #..s...%%%...r..m..r...%%%..##
##....r...%%%%%%..m....r..%%..##          #.r...%%%%%..@......%%%%..r..#
###..$.....%%%%.....r....%%%..##          ##..r..%%%....r...$..%%..r..##
################################          ################################
```

### Ember Roots: `rifts`
Long diagonal rifts with glowing root-cords along the walls. Vents and cracks sit in the rifts' chokepoints, so the
player learns their rhythm to pass. Pools are hot. The basalt reads dark, the roots read bright, and the hazards
read on beat.

```
Floor 43                                  Floor 48
################################          ################################
#<..r..##########.....g..r..####          #<...####..e..r.##########...#
#.r..v..r..#######..r...v..e..##          ##.r...v..####..r.v..r..###..#
##..r..==...r..####..@.....r...#          ###..r...==...##...@..==..r..#
####...r..@...e..###..r..==..r.#          #####..r...r...k...r.....r.###
#..k..####...r....v...####..r..#          #..g...####..*..v..####..r...#
#.r..*..####..r.....r...####..r#          #.r..@...####..r....r..##..e.#
#..g..$..####...e...r....####.##          ##...r..$..####...e.......####
################################          ################################
```

### The Sleeping Deep: `hollow`
Large rounded chambers, bubble-like, joined by short throats. Light fog (0.2), dream pools in the chambers' low
centres, and hollow stags asleep along the edges. Moonsteel glows pale blue. It should feel quiet, vast and kind,
but heavy.

```
Floor 52                                  Floor 57
################################          ################################
####<...######......######..####          ###<..###.....M...###....L###
##...r....##..r..@..##..r...M.##          ##..r....##.r...##...r.@...###
#..r..oo...##..oo..##..r..oo...#          #..oo..r..##.oo.##..r..oo..r.#
#..@..oo..r..r.oo.r...r...oo.r.#          #..oo.@...r..oo..r..*..oo....#
##..r....##..*....##..@.r....###          ##..r...##..r....##..r....M.##
####..L####..r..M..####....$####          ###..$####...@....####..r..###
################################          ################################
```

---

## 10. Ids for system agents

### 10.1 AI archetypes (`MonsterDef.ai`) and the `aiProps` they read

Every archetype reads `telegraph` (wind-up s, ≥ 0.35), `tell` (animation id played during the wind-up), `cooldown` (s)
and `weight` (knockback resistance 0..1).

| `ai` | Required behaviour | Extra `aiProps` |
|---|---|---|
| `wander` | Drift randomly; within `aggro` px, turn toward the player and attack at melee range after the telegraph. | `trail` ('slow'), `trailSlow`, `trailLife` (s); `deathCloud`, `cloudRadius`, `cloudBlind` (s), `cloudDamage`; `bounceWhenHit` |
| `chase` | Path toward the player inside `aggro`; telegraph, then lunge `lunge` px. | `lunge`; `stealth` + `visibleWithin` (invisible beyond, unless `mistsight`); `circles` (orbit before closing); `meltsNearLight` (s inside a light before slowing), `slowsWhenLit` (speed mult) |
| `hop` | Move only in hops of `hopDist` px over `hopTime` s; squash telegraph before an attacking hop. | `hopDist`, `hopTime`; `splitInto`, `splitCount`, `splitHp`, `splitGenerations`; `blink`, `blinkDist`, `blinkCooldown` |
| `ranged` | Keep `keepAway` px; telegraph, then fire `projectile` at `projectileSpeed` px/s up to `range`. | `projectile` ('water_bead','sound_ring','slag_glob','ore_shard'); `ringGrowth` (px/s, rings have one 40° gap); `arc` (lobbed, lands on target tile, marked); `puddle` (s); `fan` (count, 20° apart); `rooted`; `fleesWhenHurt` (HP share); `hidesInShell` (s invulnerable after firing) |
| `burrow` | Submerge for `burrowTime`, travel unseen to within `surfaceNearPlayer` px, show `tell` for `telegraph`, erupt (hit), stay up `surfaceTime` (vulnerable). | `medium` ('soil' default, 'mist' = only inside mist banks); `surfaceArc` (breach travels 32 px) |
| `swoop` | Hover or roost; telegraph, then dash `swoopDist` px through the player's position; return. | `roost` (hangs from ceiling, ignored until aggro); `drawnToLight` (targets the nearest light, including the player's lantern); `invisibleInFog`; `chimeBeforeSwoop` (positional sfx during the telegraph) |
| `charge` | Line up; telegraph; dash `chargeDist` px in a straight line; `recover` s vulnerable. | `disguise` (object id to mimic until `aggro` or `wakeOnHit`); `sideways` (strafes while idle); `armorFront` (damage share blocked from the front); `rolls` + `stunOnWall` (s); `dormantUntilNear` (px); `leavesEmbers` (s ember trail); `backVulnerable` (mult); `sleeps` + `wakeRadius` |
| `haunt` | Alternate `visibleTime` (hittable) and `fadeTime` (invisible, untargetable, drifting closer); never enters lit lantern circles; dims as its tell. | `avoidsLight`; `snuffsLanterns` (touching a lit vault lantern puts it out); `phaseThroughWalls`; `dustCloud` ('drowsy') + `drowsyFor` (s) |
| `boss` | Run `BOSS_SCRIPTS[aiProps.script]`: cycle the three attacks by cooldown; switch to phase 2 at `phaseAt` HP; spawn `adds`; on 0 HP set `flag`, reveal the stairs and spawn `depths.boss_chest`. | `script`; `calmNotKill` (Delving Dream: play a lie-down instead of a death) |

Status ids used by hazards and monsters: **drowsy** (no dodge, speed ×0.7, `drowsyFor` s), **blind** (sight radius
32 px), **burn** (2 HP/s for `burn` s; `vent_ward` immune), **slow** (speed × value).

### 10.2 Object behaviours

| Behaviour | Objects | Required behaviour |
|---|---|---|
| `node` | all `depths.rock_*`, `vein_*`, `gem_*`, `seam_*`, `glowmoss_clump`, `storage_jar`, `supply_crate` | Look up `content.nodes.get(obj.id)`. Tool kind and tier must match. Subtract tool power from hp. Roll `drops` and grant `xp`. If `props.weaponBreakable`, any weapon hit counts as power = weapon min damage. Run the stair roll on `depths.rock_*` breaks. |
| `depths_stairs` | `depths.stairs_down` (`dir: 'down'`), `depths.ladder_up` (`dir: 'up'`) | Down goes to the next floor (`depths:<n+1>`) and checks the `rite.stone` seal at 31. Up returns to the Hollow Stair mine mouth. |
| `waypoint` | `depths.waypoint` | Interact while unlit: set `state.lit = true` and add the floor to the shared lit-waypoint store. Light is emitted only while lit. |
| `waypoint_select` | `depths.lantern_rack` | Menu of floor 1 plus the lit waypoints. Choosing one starts on that floor. |
| `vault_lantern` | `depths.vault_lantern` | Interact with one of `props.fuel` in hand: consume it and set `state.litUntil`. While lit: light on, safe circle `safeRadius` px, applies the `haunt` and `meltsNearLight` rules. |
| `depths_chest` | `depths.chest`, `depths.boss_chest` | Open once per floor instance. `table: 'auto'` means `CHEST_TABLES[biome]`; `'boss'` means the boss drop set plus 2 extra biome rolls. |
| `depths_hazard` | `loose_ceiling`, `drip_slick`, `mist_bank`, `steam_vent`, `ember_crack`, `dream_pool` | By `props.kind`. `falling_dirt`: on proximity, telegraph `warn` s (dust trickle and shadow), then damage within `radius`; rearm after `rearm` s. `slick`: slow plus slip. `mist_bank`: lowers sight inside `radius`, drifts `drift` px/s, carries seam eels. `steam`/`ember`: on a timer `period`, warn `warn` s (hiss and glow), burst for `burst` s doing `damage` and knockback or burn. `drowsy`: slow; after `drowsyAfter` s inside, apply drowsy for `drowsyFor` s. |
| `marker` | `depths.cave_pool` | No interaction. Tells the fishing system that adjacent water uses the `cave` table. |

### 10.3 Custom conditions used in drops

`{ custom: { id: 'depths.floor_at_least', args: <n> } }`: true when the current Depths floor is at least n. Used by
`depths.supply_crate`. The delving system must register it with `game.conditions.register`.

### 10.4 Item tags used

| Tag | Meaning |
|---|---|
| `ore`, `bar`, `metal`, `smeltable` | metals |
| `gem`, `mineral` | gem and mineral items (also the category) |
| `archive.minerals` | donatable to the Archive mineral cabinet |
| `relic`, `archive.set.<lamplighters\|masons\|tea_table\|waterworks\|votives\|reckonings>` | Archive relics and their display set |
| `votive`, `warden.<brumble\|pekoe\|sill\|russet\|oben\|dolm\|tuft\|vesper\|hush>` | Warden votives |
| `depth.<1..6>` | biome grade (1 = Root Cellars … 6 = Sleeping Deep) |
| `geode` | stone eggs |
| `mistglass`, `lantern_glass`, `embershard`, `fuel`, `warm`, `light`, `dye` | material roles |
| `monster_part`, `use.<fertilizer\|bait\|remedy\|dye\|glow\|gear\|fuel\|pickling\|lantern\|offering>` | monster parts and their intended uses |
| `trophy`, `boss_drop` | boss trophies |
| `rare`, `spirit` | shared conventions from `ItemDef.tags` |
| `offering.moon` | suggested Moon-lantern offering (Warden's Eye) |
| `weapon`, `weapon.<blade\|staff\|sickle\|mallet>` | weapons |
| `gear`, `gear.<hat\|boots\|charm>` | wearables |
| `obtain.<shop\|chest\|drop\|boss\|forge\|craft\|gift\|archive>` | how a weapon or wearable is obtained |
| `tool`, `tool.<kind>`, `tier.<worn\|copper\|iron\|silver\|moonsteel>` | tools |

### 10.5 Flags set or read

`rite.stone` (read: unseals floor 31), `depths.boss.brine_crock`, `depths.boss.old_gutterwhisker`,
`depths.boss.unlit_keeper`, `depths.boss.fogwright`, `depths.boss.old_kilnback`, `depths.dream_calmed`.

### 10.6 Terrain ids required (for the art and world agents)

`cave_floor` and `cave_wall` already exist. The Depths also need:

| Id | Kind | Autotile | Footstep | Notes |
|---|---|---|---|---|
| `cave_floor_moss` | ground | dual | stone | wet limestone with glow-moss flecks (emissive specks) |
| `cave_wall_limestone` | wall | wall | | dripstone face, blue-grey |
| `vault_floor` | floor | dual | stone | fitted flagstones, worn paths |
| `vault_wall` | wall | wall | | dressed stone blocks, mason's marks |
| `cave_floor_crystal` | ground | dual | stone | milky crystal gravel |
| `cave_wall_mistglass` | wall | wall | | crystal faces, soft emissive glints |
| `cave_floor_ember` | ground | dual | stone | basalt with orange root-glow seams (emissive) |
| `cave_wall_basalt` | wall | wall | | columnar basalt |
| `cave_floor_moonmilk` | ground | dual | sand | soft white, faintly shimmering |
| `cave_wall_heart` | wall | wall | | smooth pale shell-curves; slow "breathing" shading |
| `cave_water` | water | water | water | `water: 'cave'`, dark and still, glow from beneath in the Galleries |

Music ids referenced: `depths_cellars`, `depths_galleries`, `depths_vaults`, `depths_seams`, `depths_embers`,
`depths_deep` (plus a boss layer of the audio agent's choosing).
