# Lantern & Loam — Economy & Balance Pass

Owner: `balance`. Simulator: `tools/sim/` (README there). Guard rails: `tests/content/balance.test.ts` (19 tests, ~5 s).
Every number below was produced by `npx vite-node tools/sim/run.ts` on the real content; "before" numbers by
`run.ts --baseline`, which writes the pre-pass values back in memory (`tools/sim/changelog.ts`). Reports are written to
`.scratch/balance/report-{before,after}.md` and `{before,after}.json` (git-ignored; re-run to regenerate).

## 1. Headline

| | before | after |
|---|---|---|
| audit findings (crops, shops, loops, energy, animals, gifts, rites, grind, Depths, fishing, xp) | **49** | **2** (hen and cow payback — blocked by another owner's test, §6) |
| Hollow Stair floor 60 reached in year one (delver / completionist / farmer) | never (stuck at 39–40) | winter 17 / winter 18 / winter 22 |
| ninth lantern (Moon) | never | completionist: **Y2 summer 13** |
| lanterns lit in year one — casual / farmer / completionist | 3 / 7 / 8 | 3 / **8** / 8 |
| median regular-floor health cost, floors 31–40 / 41–50 / 51–60 | 36 % / 36 % / 35 % | **22 % / 20 % / 18 %** |
| boss fights 40 / 50 / 60 (share of the expected health) | 86 % / 94 % / 100 % | 66 % / 71 % / 75 % |
| animal payback (days, with the real affection ramp) | 23–50 | 19–20 (hen 23, cow 27 pending) |
| bounded shop→machine money loops | 7 | 0 |
| fish an attentive angler lands < 50 % at its min skill (legends < 33 %), with this wave's tension TUNING | 9 (Mistglass Minnow 8 %, Reedmouth Pike 17 %, Frostcrown/Old Petalback/Lanternfall King 0 %…) | none |

## 2. The model

Content is the source of truth: the sim reads every price, growth time, yield, drop table, hp, damage, xp, reward and
condition. Rule code that is pure is called directly: the tension minigame (`systems/fishing/tension.ts`, `quality.ts`,
`tables.ts`), the combat formulas (`content/monsters/_combat.ts`), the ranching affection constants and deluxe chance
(`systems/ranching/model.ts`), the weather tables (`engine/atmosphere/weather-table.ts`), the machine process
selection rule (first matching process wins), the skill curve, `TOOL_UPGRADES`, `STAIR_RULES`. A full real-system
playthrough per day was not practical (a year is ~100 hours of game time); the per-activity rates are closed form:

| assumption | value | why |
|---|---|---|
| energy / day | 270 (+200 and +100 % health of packed food on Depths days, 300 chimes) | `START_ENERGY`; delvers eat |
| field per tile | till 1.4 min + 2 E, water 0.45 min + 2 E worn (charge areas per can tier: 2, 1.33, 1.2, 0.89, 0.67 E/tile), harvest 0.35 min | tools.ts energies, `CHARGE_AREAS` |
| flumes | planners (non-casual) cover up to 80 % of field watering by ~day 50 | bamboo flume is a day-1 recipe |
| field size | casual ≤ 30 tiles; farmer 15 +3/day → 60 in spring, → 150 in summer (economy.md §11); lower field 110 + terrace 2 (90) + terrace 3 (100) + glasshouse 36 | economy.md |
| crop choice | 'best' = highest (harvests × yield × value − seeds) / remaining days that ripens in season; 'cheap' = seeds ≤ 40 | |
| quality | E[mult] from `rollQuality` (fine 3 %·L + 3 %, superb 1 %·L) | farming/growth.ts |
| machines | each archetype builds its list when unlocked (recipe skill/hearts) and affordable (materials bought at Ilka's prices) and loads the best value-add input | |
| forage | 6 pickups / hour of walking, ≤ 20 a day; value and xp = weighted mean of the season's ForageDefs (mist-only ×P(mist)) | wilds.md §3.3 budgets |
| fishing | cast cycle 6 s + bite wait (biteWait) + 22 s fight ≈ 1.2 landed / game hour; catches rolled by weight × P(weather); win rate from `humanBot` | wilds.md §9 |
| Depths | ~24 nodes explored per floor: plain rocks until the stairs (`STAIR_RULES`), half the veins/gems/seams passed; monsters = `gen.monsters` + 1 per 2 floors (combat system rule), 40 % fought on breather floors | depths.md §8–9 |
| combat | fight = 1.75 × pure TTK (`expectedDps`); attacks every telegraph + cooldown + 0.5 s; an attentive player is hit with p = clamp(0.45 − 0.6·(telegraph − 0.35), 0.12, 0.45) | depths.md §5 |
| friendship | talk 20 pts, gifts 45 (2/week, more for friends), 250 per bond | npc/types.ts |
| quests | the archetype's share of all quest money (12,910), 80 % in year one | |
| rites | `avail.ts` dates; set and relight money paid on those days; boon flags (glasshouse, tea shed, spirit glade, lower Stair, Night Market) feed back | |

`avail.ts` answers "first day this player can hold item X" for every item, with effort (casual 2.5, farmer 1.3,
completionist 1) stretching luck- and quantity-bound waits. Rite pacing is judged under the **farmer** model as the
brief asks; the farmer also fishes on rain days and delves a little in winter (a pure crop bot would never see a
Thunderhead Eel).

## 3. Archetype curves (after the pass)

Income per day by season, year one (█ = 250 chimes):

```
casual         sp ██                           488      farmer   sp ████                         1080
               su ███                          708               su █████████████                3207
               au ████                         1018              au █████████████████████        5157
               wi ██                           560               wi ███████████████████          4680
angler         sp █████                        1127     delver   sp ████                         1058
               su ████████                     1911              su ██████                       1533
               au ████████                     2024              au █████                        1341
               wi ██████                       1431              wi ██████████                   2477
tea-maker      sp ████                         882      rancher  sp ████                         897
               su ████████████                 2996              su ███████████                  2862
               au ███████████████████          4795              au ██████████████████           4414
               wi ██████                       1386              wi ██████████████████           4498
completionist  sp ██████ 1524 · su ███████████████ 3860 · au █████████████████ 4167 · wi ██████████████████████████ 6577
```

| archetype | week 1 / day | Y1 income sp · su · au · wi | net worth end Y1 | levels end Y1 (fa/fo/fi/de/co/te) | deepest Y1 / Y2 | lit Y1 |
|---|---|---|---|---|---|---|
| casual (2 h/day) | 499 | 13.7k · 19.8k · 28.5k · 15.7k | 69k | 6/6/1/2/0/2 | 0 / 0 | 3 |
| farmer | 584 | 30.2k · 89.8k · 144k · 131k | 314k | 9/8/3/8/9/4 | 60 / 60 | 8 |
| angler | 828 | 31.1k · 53.1k · 55.4k · 39.6k | 163k | 7/6/**10**/3/0/2 | 0 / 0 | 4 |
| delver | 771 | 29.6k · 42.9k · 37.5k · 69.3k | 148k | 7/4/0/**8**/10/2 | 60 / 60 | 4 |
| tea-maker | 598 | 24.7k · 83.9k · 134k · 38.8k | 240k | 8/8/0/5/3/**8** | 9 / 9 | 6 |
| rancher | 535 | 25.1k · 80.1k · 124k · 126k | 295k | **9**/8/0/5/3/2 | 9 / 9 | 4 |
| completionist | 876 | 42.7k · 108k · 116k · 184k | 359k | 9/8/4/8/10/5 | 60 / 60 | 8 |

Skills at the end of each season (fa/fo/fi/de/co/te):

| | spring 28 | summer 28 | autumn 28 | winter 28 | Y2 end |
|---|---|---|---|---|---|
| casual | 3/3/0/1/0/0 | 5/4/0/1/0/1 | 6/5/0/2/0/2 | 6/6/1/2/0/2 | 9/8/1/3/0/4 |
| farmer | 4/4/1/4/2/0 | 7/6/2/5/5/2 | 9/7/2/6/5/4 | 9/8/3/8/9/4 | 10/10/7/9/10/7 |
| angler | 3/3/7/1/0/0 | 5/4/9/2/0/1 | 6/5/10/2/0/2 | 7/6/10/3/0/2 | 9/8/10/4/0/4 |
| delver | 3/2/0/4/6/0 | 5/3/0/5/8/1 | 6/4/0/5/9/2 | 7/4/0/8/10/2 | 9/6/0/9/10/4 |
| tea-maker | 3/4/0/2/1/0 | 6/6/0/4/2/5 | 7/7/0/4/3/8 | 8/8/0/5/3/8 | 10/10/0/7/5/10 |

### Milestones (before → after; unchanged where one date is shown)

| archetype | first tool upgrade | coop | kitchen | floor 10 | floor 30 | floor 60 | terrace 2 / 3 | all eight | Moon |
|---|---|---|---|---|---|---|---|---|---|
| casual | sp 8 | sp 25 | — | — | — | — | — | — | — |
| farmer | sp 6 | su 1 | su 22 | sp 8 | su 8 | — → **wi 22** | su 22 / su 26 → su 27 | Y2 sp 7 → **wi 7** | — |
| angler | sp 6 | sp 15 | su 1 → sp 28 | — | — | — | — | — | — |
| delver | sp 5 | sp 16 → sp 15 | su 22 → su 21 | sp 4 | sp 15 | — → **wi 17** | — | — | — |
| tea-maker | sp 8 | su 4 | su 20 | — | — | — | — | — | — |
| rancher | sp 6 → sp 8 | sp 16 | su 28 → su 21 | — | — | — | — | — | — |
| completionist | sp 4 | sp 24 | su 20 → su 21 | sp 6 | sp 22 | — → **wi 18** | su 20 / su 21 → su 21 / su 25 | wi 7 | — → **Y2 su 13** |

Lanterns, first set completable / relit (after): casual — leaf sp 4 / au 8, grove sp 5 / au 9, herd sp 20 / au 8;
farmer — loam wi 7, leaf au 5, stream au 9 (was Y2 sp 7), grove au 6, hearth wi 2, stone wi 5, herd au 5, craft au 12;
completionist — craft au 3, leaf au 4, herd au 4, grove au 5, stream au 1, hearth wi 2, stone wi 4, loam wi 7, Moon Y2 su 13.
Every archetype completes a first offering set in spring week 1 (Leaf/Stream/Grove/Hearth sets are spring forage,
fish and campfire food).

## 4. What the audits check now (all pass except the two pending animals)

- **Crops** (`cropAudit`): every annual sits in its economy.md band (staple 2.5–6, solid 4–9, showcase 9–18 —
  Streamroot is the paddy showcase —, paddy 2.5–9, log 5–11, rare 25–50 g/tile/day) and none beats the next best of
  its tier in a season by > 40 %.
- **Shops** (`shopAudit`): an entry never costs less than one bought unit can fetch — base × the best shop buy
  multiplier (Kettle & Crane ×1.1, Night Market ×1.2) × the best sale perk (Tiller/Herder 1.1, Angler 1.15, Tea Master
  1.2, Crocksmith 1.25) — or after one machine step (extras valued at their own best sale).
- **Loops** (`loopAudit`): no recipe or machine turns unlimited-stock shop goods into profit.
- **Energy** (`energyAudit`): every edible ≤ 1.25 energy per chime of its value; shop food ≤ 0.65 energy per chime spent.
- **Animals** (`animalPayback`): pet + fed daily, grazing 60 % of days, ranching affection gains, deluxe chance and
  quality → products minus feed repay the price in 10–20 days.
- **Gifts**: every villager has a loved gift obtainable in each season of year one (farmer model; Juno's critters come
  from the bug net).
- **Rites**: every set completable by its story.md §3 "typical" date + one season of grace (farmer model).
- **Grind walls**: every rite/quest item needs ≤ 10 days of one action and never hangs on < 15 % per day luck.
- **Depths**: no single hit ≥ ⅓ of the expected health; bosses ≤ 80 %; biome median of a regular floor 8–25 % (the
  Root Cellars are gentle), no regular floor > 35 %; TTK 0.5–4 s.
- **Fishing**: every fish ≥ 50 % (legends ≥ 33 %) for an attentive angler at its min skill; early fish ≥ 60 % for a
  casual one. Fishing income: ~35–45 chimes per game hour at level 0 (lake/pond), ~55–110 at level 6–9 — a fishing day
  matches early farming and falls to ~50 % of the mid-game farmer, as wilds.md §9 intends.
- **Skills**: one curve ending at 15,000; specialists 8–10 in their skill at the end of year one; the completionist ≥ 5
  in five skills.
- **Pacing / first week**: casual first set in spring, 3–4 lanterns in Y1; farmer and completionist 6–8 in Y1; the
  ninth in Y2; the gift radishes fund a second seed buy; a mixed day in week 1 ends at 5–30 % energy (farmer: 13–24 %).

## 5. Changelog

| file | field | old → new | why |
|---|---|---|---|
| monsters/depths_lower.ts | mist_lurcher.damage | 19 → 15 | Depths: floors 31–60 cost 35–60 % health for an attentive player with the expected gear (band 10–25 %) |
| monsters/depths_lower.ts | prism_mite.damage · cooldown | 14 → 12 · 1.0 → 1.4 | same; ~1 s attack cadence left no window to answer a 0.4 s telegraph |
| monsters/depths_lower.ts | glasswing.damage | 17 → 14 | same |
| monsters/depths_lower.ts | seam_eel.damage · cooldown | 21 → 16 · 1.0 → 1.4 | same |
| monsters/depths_lower.ts | ember_beetle / ash_puff / slag_spitter .damage | 24 → 20 / 20 → 17 / 22 → 19 | same |
| monsters/depths_lower.ts | kindling_wyrm.damage · cooldown | 26 → 20 · 1.2 → 1.4 | same |
| monsters/depths_lower.ts | hollow_stag / lullmoth / vein_knot .damage | 32 → 25 / 26 → 22 / 28 → 24 | same |
| monsters/depths_lower.ts | pale_leveret.damage · cooldown | 30 → 23 · 1.1 → 1.4 | same |
| monsters/depths_bosses.ts | fogwright / old_kilnback / delving_dream .damage | 23 → 19 / 28 → 23 / 34 → 28 | boss fights cost 86 / 94 / 100 % of the expected health; nobody reached floor 60, so the Moon never lit |
| biomes/depths.ts | gen.monsters vaults / seams / embers / deep | 5 / 5 / 6 / 6 → 4 / 4 / 4 / 4 | with +1 per two floors (system rule) the 6th–8th floors had 8–9 fights |
| nodes/depths.ts | vein_copper / iron / silver / gold drops qty | [2, 4] → [2, 3] | a spring visit sold for ~2× depths.md §8.5 (250–450); the doc's own first lever. One 5-floor visit still gives 25 copper ore |
| animals/livestock.ts | duck.price | 1100 → 620 | payback 28 days (target 10–20) |
| animals/livestock.ts | angora_rabbit.price · productDays | 4000 → 1300 · 4 → 3 | payback 50 days |
| animals/livestock.ts | goat / bee_colony / silk_moth / koi .price | 3000 → 1050 / 600 → 380 / 1200 → 520 / 900 → 480 | payback 41 / 27 / 31 / 25 days |
| shops/outskirts.ts | pasture milk · goat_milk price | default 180 → 350 · default 280 → 500 | bought milk pressed into cheese worth up to 345 (goat 495): bounded loop |
| shops/outskirts.ts | inn rice_wine price | default 340 → 460 | rice vinegar from it fetched 450 |
| shops/festivals.ts | festival_harvest_table rice_wine price | default 340 → 460 | same |
| shops/outskirts.ts | fen_cart chestnut_honey · dried_fruit · ginger | 380 → 400 · 420 → 800 · 150 → 230 | hill mead 390; dried fruit carries `fruit` and casks into a 520 wine (780 with perks); pickled ginger 225 |
| crops/_data/rows-summer.ts | soybean.sell | 15 → 18 | 2.0 g/tile/day raw, below every staple; miso keeps ×2.4 |
| fish/_roster.ts | difficulty: frostcrown 92 → 54, old_petalback 85 → 59, lanternfall_king 90 → 62, deepmother 98 → 96 | | legends: refit to the tension `TUNING` another agent (qa-depths) changed during this pass (band/snap/strain now scale hard with difficulty, skill barely does): ≥ 33 % for an attentive angler at the legend's min skill (they were 0 %) |
| fish/_roster.ts | difficulty: lanternfin_char 40 → 34, snowmelt_smelt 40 → 34, lampmoss_loach 38 → 34, reedmouth_pike 58 → 48, veilfin 60 → 54, hoarfrost_char 62 → 50, thunderhead_eel 68 → 62, mistglass_minnow 72 → 50, lampjaw 74 → 68 | | same refit: every fish ≥ 50 % for an attentive angler at its min skill, early fish ≥ 60 % for a casual one (Mistglass Minnow was 8 %, Reedmouth Pike 17 %, Snowmelt Smelt 33 % casual). Re-run the guard if `TUNING` moves again |
| fish/_roster.ts | veilfin.minSkill | 3 → 2 | Stream `stand_like_sill` (2 of 4, paced autumn) slipped to Y2 for a farmer who fishes on rain days |

## 6. Proposed but not applied (another owner's test pins the number)

| file | field | now → proposed | blocked by | effect |
|---|---|---|---|---|
| animals/livestock.ts | hen.price · shaggy_cow.price | 800 → 620 · 2200 → 1300 | `src/systems/ranching/ranching.test.ts:93` `expect(g.wallet.money).toBe(start - 6 * 800 - 2200)` — please read `content.animals.get('hen').price` | payback 23 → 19, 27 → 19 days |
| items/farm_artisan.ts | pickles `flavored.add` · preserves `flavored.add` | 30 → 10 · 40 → 15 | `src/systems/crafting/crafting.test.ts:130,133` (`210 * 2 + 30`, `70 * 2 + 40`) | pickles are a 2-day machine at ×2.06–3.5 (median 2.79) and preserves median ×2.57 (×4.5 on berries): above economy.md's ×2–2.5 day-machine band and level with the 6-day cask. Effect on income is small (−2–4 %; the scale is volume, §7.1) |

`run.ts --proposed` plays both in memory.

## 7. Open issues

### 7.1 The strong-player curve is ~3× economy.md §3 (orchestrator decision)
The casual archetype (2 h of effort a day) lands on economy.md's *typical* column (spring 13.7k vs 5–7k is high
because of quests, rites and forage; summer 19.8k vs 12–18k, autumn 28.5k vs 20–30k, winter 15.7k vs 8–15k). The
optimising farmer earns 30k / 90k / 144k / 131k against the *strong* targets 11k / 30k / 60k / 25k. Crops alone are on
target (farmer crops 12k spring, 29k summer, 28k autumn); the rest is the artisan layer (pickles 52 % of artisan value,
then preserves, perilla oil, kraut), animals, tea, rites and quests that economy.md §11 left out of its crop-only sim.
Halving prices would wreck every relative balance the designers set (and dozens of pinned tests), so I did not. Choose:
(a) re-baseline economy.md §3 to the simulated curves above (recommended; they still rise season by season and keep
the 2:1 strong:typical spread in year one, wider in year two), or (b) throttle machine counts (e.g. pickling crock
20 clay + 5 stone → 25 clay + 10 stone + 1 copper bar; cask + 1 iron bar) and apply §6.

### 7.2 Rule issues for the integrators (`glue2`)
1. **Fishing skill barely matters** (`src/systems/fishing/tension.ts:133–152` `TUNING`, `quality.ts:31`). At the start
   of this pass difficulty did not matter either: every non-darter up to ~90 was landed 90–100 % at level 0. Mid-pass
   another agent (comments say `qa-depths`) raised `bandPerD 0.46, snapPerD 0.95, strainKeepPerD 0.5, reelPerD 0.16`
   and per-pattern weights: difficulty now bites, but L0 → L8 still changes almost nothing (e.g. Hoarfrost Char
   17/17/25/25/42 % at L0/2/4/6/8, Mistglass Minnow 0/8/8/8/17 %) — the only real jump is the level-10 perk. Skill must
   scale the fight: measured proposal on the pre-change TUNING (attentive bot, win % at L0/L3/L6/L10):
   `TUNING = { bandPerD: 0.2, snapPerD: 0.5, slackPerD: 0.9, spikePerD: 0.5, drainPerD: 0.8, tellPerD: 0.4, tellMin: 0.6 }`
   and `mods.band = 1 + 0.045·lv + 0.04·tier`, `mods.rise = max(0.5, (1 − 0.03·lv)·(1 − 0.05·calm))` →
   d60: diver 75/92/92/100, leaper 83/83/100/100; d80: diver 42/83/92/100, leaper 33/42/42/83, darter 8/17/17/42;
   d95: diver 0/42/58/100, phantom 25/50/58/75. Steady and bulldog stay easy (they need a strain lever:
   `strainKeepPerD > 0`). The skill part (`mods.band`, `mods.rise`) applies on top of the new TUNING as well; after it
   lands, the fish difficulties refit in §5 can go back up (re-run `tests/content/balance.test.ts`). Prototype:
   `setModsHook` from `tools/sim/fishing.ts` + mutate the exported `TUNING` in a script.
2. **Fishing xp ignores content** (`src/systems/fishing/quality.ts:76` `xp = 3 + ⌊difficulty / 3⌋`): `FishDef.xp`
   exists for every fish and is unused, so xp cannot be tuned in data. Use `fish.xp × (quality ≥ 1 ? 2 : 1) × (legendary ? 5 : 1)`.
   An 8-hour-a-day angler reaches Fishing 10 on autumn 28 (day 84), earlier than the other specialists (~day 100–112).
3. **Terrace job costs live in system code** (`src/systems/building/data.ts:17` 2,500 + 150 stone + 60 wood; terrace 3
   6,000 + 250 stone + 100 wood + 20 hardwood). Move them to a content file so balance can tune them; the sim uses
   these values (terrace 2 bought su 21–22, terrace 3 su 25–27 by the farmer and completionist).
4. **`dried_fruit` carries the `fruit` tag** (`src/content/items/farm_artisan.ts:62`): dried fruit can be casked,
   preserved, vinegared and dried again (value from the 200 base, not the source). Drop `fruit` (keep `dried`, `sweet`)
   or make machines skip `dried`. Owner: farmdata.
5. **Cooking awards farming xp** (crafting README: cook +15 first time, craft +3) while crafting.md §1 says cooking and
   workbench crafting give none; pick one and fix the other.
6. Depths monster count grows +1 per two floors in every biome (combat `populate`); fine, but it is why each biome's
   7th–8th floor is its hardest (floor 37: 33 %, 57: 31 % after the pass).

### 7.3 Pacing conflict
The brief asks for a casual to "light the first lantern in the first spring"; story.md requires every lantern to force
three seasons, so no relight can happen before summer's end. The sim's casual completes a first offering set on
spring 4–9 (Leaf `the_first_leaf`, Stream `snowmelt`, Grove `fiddleheads_and_fog`, Hearth `a_spare_bowl`) and relights
Leaf / Herd / Grove on autumn 8–9. If a spring relight matters more than the three-season rule, Grove is the cheapest
to make spring-only (story owner).

### 7.4 Model limits
The health model (hit chance from telegraph length) and the per-hour activity rates are estimates; compare relative
values (biome to biome, archetype to archetype) more than absolute ones. Boss fights use the generic attack cadence,
not `BOSS_SCRIPTS`. Quality slots in offerings add a flat delay. Co-op is not modelled.

## 8. Final wave (`fix-economy`)

Orchestrator decisions A–E, measured with `npx vite-node tools/sim/run.ts` (all seven archetypes, two years). Three
reports (in `.scratch/fix-economy/`, git-ignored): **before** = old simulator on the content at the start of the wave;
**model-fix** = the corrected simulator (below) on that same content; **after** = this wave's content. `run.ts
--pre-final` writes the wave's numeric changes back in memory (`changelog.ts` `FINAL_WAVE`); the Loam sets and Posy's
cutting are structural and stay.

### 8.1 Simulator model fixes (they move the "before" numbers, not the game)
| fix | effect |
|---|---|
| winter field: the model never planted in Stillsnow (kale, turnip, enoki, carry-over daikon/leek exist) | every archetype's winter +5–20 k |
| deluxe products: every product was processed as deluxe once affection passed 500 | rancher butter/cheese/yarn halved back to the real 50 % roll |
| tea: the first tea machine set was bought on day 0 by any archetype with cuttings (before Posy's lesson) | tea before the lesson removed |
| tea value from content (withering batch of `tea_leaf`, best plain cup, raw leaf price) instead of 290/3 and 30 | — |
| Posy's cuttings and `posy_first_tea` read from content (`posyTea(D)`: mail attachment → crop → deliver qty) | lesson day was a constant 40 |
| an upgraded watering can helps only once it is back from the forge | first-week energy no longer drops on purchase day |
| terrace job costs read from `src/content/buildings/_terraces.ts` | — |
| a tea-maker (≥ 20 bushes) fills the glasshouse with Kettlewick: bushes under glass flush in winter (`growth.ts`) | tea-maker winter loop |
| `SIM_GLASS=0` env: run without the glasshouse (measures the Loam boon) | — |

### 8.2 Changes (numbers in `tools/sim/changelog.ts` `FINAL_WAVE`)
- **A — Loam is the tutorial lantern** (`rites/loam.ts`, set ids kept): The First Furrow (unchanged) · Rows After Rain
  (3 of snow pea 3, broad bean 3, cabbage, buckwheat 5 → 250) · What the Hedges Give (3 of terrace violet 2, hollow
  leek 2, bank parsley 2, fiddlehead → 10 loam fertilizer) · The Toad's Larder (3 of any pickle, any dried good,
  poppy 2, cabbage → 300) · Kept Fine (fine cabbage, 2 fine snow pea, 3 fine vegetables → 5 rich loam). Every slot is
  spring-obtainable; every other lantern keeps its three-season sets. **`tests/content/story.test.ts` "every lantern
  forces three seasons" needs a Loam exemption (owner: storydata).**
- **B — artisan layer**: pickles ×2+30 / 2 d → **×1.75+10 / 4 d**; ember kraut 3 → 5 d; preserves ×2+40 / 2 d →
  ×2+15 / 3 d; fruit wine 6 → 7 d; cheese press 2 → 3 d; dried fruit 1 → 2 d, dried herb 12 h → 1 d; oil press
  12 h → 1 d with sesame oil 230 → 190, perilla oil 190 → 140. Tea is untouched (fast, same-day chain).
- **C — animals**: hen 800 → 620, shaggy cow 2,200 → 1,300; all eight species now pay back in 10–20 days (guard has
  no exceptions). `ranching.test.ts`, `crafting.test.ts`, `day.test.ts` read prices/formulas from content.
- **D — tea early, summer, winter**: Posy's welcome parcel gives 2 **Posy's Rooted Cutting**
  (`tea_kettlewick_rooted`, a Kettlewick bush that matures in 12 days, Kettlewick sprites, not sold) → first own
  harvest spring 14, `posy_first_tea` and the four tea machines **spring 17**; rolling table 30 wood + 1 hardwood →
  30 wood + 5 fiber. Summer: Lotus becomes the summer paddy showcase (13 d, seed 160, root 340, ~13 g/tile/day,
  Anselm 2 hearts), Pearl Rice 32 → 40, Dusk Eggplant 38 → 44, Bottle Gourd 55 → 62.
- **E — rules as data**: `dried_fruit` lost `fruit` (Fen's cart price 800 → 420 again); terrace costs moved to
  `src/content/buildings/_terraces.ts` (the building system adds geometry).

### 8.3 Result (Y1 income by season, k chimes: before → model-fix → after)
| archetype | sp·su·au·wi | Y1 total | winter / autumn | lit Y1 | Loam lit | tea machines |
|---|---|---|---|---|---|---|
| casual | 14·20·28·16 → 14·20·29·22 → **16·21·29·21** | 78 → 86 k | 55 → 72 % | 3 → 4 | — → sp 21 | su 9 → sp 17 |
| farmer | 30·90·144·117 → 30·90·144·137 → **34·111·162·146** | 381 → 453 k | 81 → 90 % | 8 → 8 | wi 7 → sp 17 | — → sp 17 |
| angler | 31·53·55·40 → 31·54·55·48 → **37·75·81·72** | 179 → 265 k | 71 → 89 % | 4 → 5 | — → sp 18 | su 14 → sp 17 |
| delver | 30·43·38·69 → 30·44·38·77 → **33·65·62·101** | 179 → 261 k | 185 → 163 % | 4 → 5 | — → sp 18 | su 14 → sp 17 |
| tea-maker | 25·84·134·39 → 25·84·134·58 → **26·85·188·121** | 282 → 421 k | 29 → 64 % | 6 → 6 | wi 7 → sp 18 | — → sp 17 |
| rancher | 25·80·124·126 → 25·81·110·121 → **28·95·131·147** | 355 → 401 k | 102 → 112 % | 4 → 5 | — → sp 18 | su 14 → sp 17 |
| completionist | 43·108·116·182 → 43·108·114·198 → **46·134·137·220** | 450 → 536 k | 157 → 161 % | 8 → 8 | wi 7 → sp 16 | — → sp 17 |

Artisan **value added** (out − in) in year one, farmer: 96 k (model-fix) → **67 k** (−30 %); rancher 55 k; completionist
46 k. Spring is now the lowest season for every archetype; summer sits above spring and (except farmer/rancher/
completionist, whose winter has the Depths and a full glasshouse) above winter.

### 8.4 Open: decision B's target is not reached, and why
The farmer ends year one at **453 k**, 3.6× economy.md §3's strong curve (126 k), not ~1.3×. The artisan layer is no
longer the cause — it adds 67 k. What the farmer earns, Y1: crops 139 k (+92 k of crops that went into machines),
artisan 158 k gross, depths 44 k, animals 39 k, rites 25 k, tea 24 k, forage 14 k, quests 6 k, fishing 5 k. The
raw crop value alone (~231 k) is 1.8× the strong curve, because §3 is a crop-only sim with a fallow winter and no
glasshouse before Stillsnow, while the content grows a full winter field (qa/year: winter was the bot's best season)
and decision A now opens the **glasshouse in spring week 3: worth ~95 k to the farmer and ~77 k to the angler in
year one** (`SIM_GLASS=0`). Recommended: (1) make the glasshouse restoration a paid Ilka job after the Loam relight
(rites/building owners; e.g. 15 k + materials puts it in mid-summer for a strong player); (2) re-baseline economy.md
§3 to these curves (owner farmdata) — or cut every crop price, which would break the relative balance this pass keeps.

### 8.5 Guards (tests/content/balance.test.ts, now all seven archetypes)
Casual relights Loam on spring 14–28; Posy's lesson and the tea machines by spring 18; winter ≥ 50 % of autumn for
every archetype; animal payback 10–20 days without exceptions. Failing at hand-off for other owners' reasons: the
Hollow Stair floor-60 boss (86 %), the legend fish guard and therefore "the ninth burns in year two" (no legendary
fish is landable under the current fishing TUNING, so the Moon's `the_low_steps_remember` never completes) — fix-depths.
