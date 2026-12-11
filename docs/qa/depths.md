# QA — the action side: the Hollow Stair, combat, bosses, fishing

Owner: `qa-depths`. Everything here was measured by bots playing the REAL systems and content headlessly
(`tests/qa/depths/**`, README there) plus in-browser storyboards (`tools/scenario/qa-depths-look.ts`, images in
`.scratch/qa-depths/`). Re-run: `npx vitest run tests/qa/depths` (≈ 10 min); long runs: see the README.

**The bots.** *Competent*: walks at the player's speed with world collision, mines the nearest rocks, fights with the
band's expected weapon, sees a telegraph 0.22 s after it starts (human reaction), walks out of it or dodge-steps at
the last moment through the combat client's own dodge, punishes recoveries, eats at 40 % health, takes the stairs as
soon as they show. *Masher*: walks into the nearest monster and swings on cooldown, never dodges. *Evader*: never
attacks, keeps 48–90 px away and evades — whatever still hits it is a candidate for "unavoidable". Gear per band =
depths.md §5.1 (copper shortblade → moonsteel longblade, expected defense, Combat level 1/3/4/6/8/10).

## 1. Findings

| id | sev | area | what | repro / test | status | owner |
|---|---|---|---|---|---|---|
| QD-04 | **blocker** | depths × combat | After a boss is beaten once, every later descent's boss floor (entered from its waypoint, or rebuilt after an unload) had **no guardian**: combat kept its per-map population record across floor rebuilds, so no echo spawned → no victory → no stairs → the way down from waypoints 10–50 was gone until a reload. All rebuilt floors were also empty. | `bugs.test.ts` QD-04 | **fixed** (`combat/index.ts`: a freshly built `depths:*` instance forgets the old record) | qa-depths |
| QD-01 | major | depths | Boss floors opened early: killing a boss's adds (Call the Jars, Great Douse wisps) fired `combat:floorCleared`, which rolled the 50 % last-monster stairs **with the boss alive** — the bot walked past a living Unlit Keeper. | `bugs.test.ts` QD-01 | **fixed** (`depths/index.ts`: boss floors open only on victory) | qa-depths |
| QD-06 | major | combat | The Warden-sealed chest was placed where the boss fell. On floor 20 Gutterwhisker often dies at an island tip; the 2-wide solid chest walled the player onto a 1-tile peninsula: **stranded** (5 of 12 seeds). | `bugs.test.ts` QD-06; descent seeds 1, 6, 16 | **fixed** (`combat/hits.ts`: the generator's reserved `chest` spot) | qa-depths |
| QD-05 | major | combat | Rebuilt floors: populate spawned the full budget on fewer surviving points (monsters stacked on one point) and fell back to the boss spot when depths said the boss was already beaten (a beaten boss rose again). | `bugs.test.ts` QD-05 | **fixed** (`combat/mobs.ts`: trust depths spawn points) | qa-depths |
| QD-03 | minor | combat AI | Ground monsters pressed into rocks/jars forever (steering only pathed round *walls*; hoppers hopped straight at the target). A mossling and the player would stare at each other across one rock; the bot timed out 3 floors this way. | `bugs.test.ts` QD-03 | **fixed** (`geom.clearWalk`, `steer`, hop `aimAround`) | qa-depths |
| QD-02 | minor | combat | Every combat slow was ~40 % weaker than designed: statuses were encoded at 8 %/speed point but the controller reads 5 %: a 0.6 slime slow walked at 0.75, drowsy 0.7 at 0.8. | `bugs.test.ts` QD-02 | **fixed** (`combat/hurt.ts`) | qa-depths |
| QD-07 | polish | combat tuning | The Unlit Keeper's hit circle (24 px) covered 42 % of its 41×57 sprite; swings at its body whiffed. | `fairness.test.ts` hitboxes | **fixed** (size 16×24 → 20×32) | qa-depths |
| QD-09 | **major (feel)** | combat tuning | Regular monsters are no threat with the expected gear: every regular dies in 1–8 s, before its second attack (1v1, the masher takes **≤ 1 hit per monster**); on real floors the competent bot loses a median **0 %** HP per regular floor (target 10–25 %), the masher 0–15 % even in the Sleeping Deep (target: struggles). Biome spawn budgets were *lowered* this wave by another agent (vaults/seams/embers/deep 5/5/6/6 → 4), which makes it safer still. | `fairness.test.ts`, `masher.test.ts`, descent | open — numbers proposed in §4 | balance / combat (coordinate) |
| QF-03 | major (feel) | fishing tuning | Legendaries are too easy for a skilled angler with the best gear: 48–98 % (target 10–30 %). Leapers and darters stay easy at any difficulty once you have skill + tackle; bulldogs and phantoms carry the difficulty. | `fishing.test.ts` (`it.fails`) | open (partly tuned, §3.3) | qa-depths / fishing |
| QF-02 | minor | fishing tuning | Hard fish (55–75) for a mid angler spread 0.06–0.89 instead of 30–60 % (was 1.00 for all before tuning). | `fishing.test.ts` (`it.fails`) | open (partly tuned) | qa-depths / fishing |
| QD-08 | minor | depths × day | 02:00 inside the Depths: the player wakes on the **farm** with everything found (no Lodge, no toll), while running out of *energy* on the same floor sends you to the Lodge and costs up to 5 stacks. Inconsistent, and a free "escape rope". | `floors.test.ts` "02:00 inside the Depths" (records `two-am.json`) | open — suggest routing the 02:00 pass-out through `beginDefeat` when on a Depths floor | glue3 / depths |
| QD-10 | minor | art / depths | The stairs down are a small unlit grey block: in the Vaults (darkness 0.85) and Deep they read like a rock until you are on them. Give `depths.stairs_down` a soft light + a glint. | `look-07-stairs.png` | **fixed (art)**: brighter rim + emissive spirit glints (`.scratch/fix-polish/monsters-night.png`); a real light is depthsdata's |  art-depths / depthsdata |
| QD-11 | polish | UI | First-time hint bubbles sit right of the player's head — exactly where monsters and telegraphs are (every fight shot); on mobile "Hold Use to cast farther" shows **during** the reel fight; the catch card overlaps the WASD hint. | `look-13-fight.png`, `m-fish-tell.png`, `fish-catch.png` | open | glue2 / ui |
| QD-12 | polish | art | Drip Galleries: drip-efts and stone crabs are dark slate on a dark slate floor; only their telegraph reads. | `look-13-fight.png`, `m-look-13-fight.png` | **fixed**: emissive accent clusters on crab/eft/bat (fix-polish) | art-monsters / art-polish |
| QD-13 | minor (design) | depths | The Hand Lantern (needed below 21) and a weapon share the hand: while fighting the light shrinks to 44 px. Suggest a belt lantern (light while a weapon is held) or `glow` on the Vault-Keeper's Sword. | `look-23-lantern.png` vs `look-23-weapon.png` | open | design / depthsdata |
| QD-14 | polish | docs | 18 % of ordinary floors start with the stairs in view (generator `visible` roll), not documented in depths.md §8.1. | `plan.ts` | open | depthsdata |
| QD-15 | minor | combat | Attacks (both ways) are blocked by walls only, not by rocks/jars: you and monsters hit each other across a rock. Symmetric, so fair, but it looks wrong. | code read (`lineOfSight`) | open | combat |
| QD-16 | polish | UI | Boss bar touches the mail/journal buttons at 960×540; quest/mail toasts draw over the "Descend to…" picker. | `boss-10.png`, `m-picker.png` | open | glue2 |
| QD-17 | minor | combat | Prism mites (and the Fogwright's phase-2 shard mites' children) split 8 px sideways without a walkability check: mites inside walls on floor 40 (seed 1). | `bugs.test.ts` QD-17; descent seed 1 | **fixed** (`combat/mobs.ts`: fall back to the parent's tile) | qa-depths |
| QD-18 | minor | combat | Hollow stags seen standing inside wall tiles (floor 59 seed 16, five checks in a row through attack → idle; floor 58 seed 7). Not reproduced in isolation; charges move with world collision, so suspect a spawn on a wall face or a knockback edge case. | `runs/descent-16.json` violations | open | combat |
| QD-19 | polish | art | Ember Roots: basalt rocks (the things that hide the stairs) are almost the floor's colour; with the hint "Break rocks" on screen you cannot tell which shapes are rocks. | `look-45-hazard.png` (floor 47) | open | art-depths |

No damage without a telegraph was seen in any run: every melee strike wound up ≥ its telegraph (`rt.strikes`), every
other hit came from a projectile, a warned zone, a hazard in its warn/burst phase, or burn. No monster left the map,
stood inside a wall or stacked after QD-05; no entity leak (projectiles/zones clean up, left floors unload, the
descent ends); defeats always wake at the Lodge at 50 % with ≤ 5 stacks and never protected items.

## 2. The Stair, measured

**Full descents** (QA_LONG, 8 seeds of the planned 20 finished in the session — the other 12 were stopped for
time; seeds: 1, 2, 6, 7, 11, 12, 16, 17 · floors played: 646 · reached 60: 8/8 · dream calmed: 8/8). Each seed = six day-long descents from the highest lit waypoint with band gear, a
defeat ends the day. Run before the boss-HP tuning (boss rows include the echo fights of later days).

| Biome | floors | stairs found: median / p90 / max (s) | left floor median (s) | > 6 min | HP lost / floor median (% of max) | p90 % | defeats (energy / health) | timeouts |
|---|---|---|---|---|---|---|---|---|
| Root Cellars | 76 | 7.7 / 29.8 / 44.4 | 12.1 | 0 | 0.0 | 0.0 | 1 (1 / 0) | 0 |
| Drip Galleries | 86 | 5.7 / 34.4 / 43.9 | 16.1 | 0 | 0.0 | 5.7 | 4 (4 / 0) | 0 |
| Lantern Vaults | 112 | 14.4 / 42.2 / 83.3 | 20.3 | 0 | 0.0 | 7.3 | 11 (11 / 0) | 0 |
| Mistglass Seams | 92 | 11.7 / 31.7 / 58.2 | 15.4 | 0 | 0.0 | 0.0 | 6 (6 / 0) | 0 |
| Ember Roots | 97 | 12.1 / 43.4 / 91.5 | 19.0 | 0 | 1.7 | 11.8 | 10 (10 / 0) | 0 |
| Sleeping Deep | 85 | 10.5 / 30.3 / 53.1 | 17.3 | 0 | 0.0 | 8.6 | 4 (4 / 0) | 0 |

| Boss floor | fights | won | fight length median / min / max (s) | HP lost median |
|---|---|---|---|---|
| 10 | 16 | 16 | 38.6 / 13.5 / 47.2 | 36.0 |
| 20 | 23 | 23 | 47.0 / 44.7 / 71.2 | 63.0 |
| 30 | 17 | 17 | 68.6 / 28.5 / 186.1 | 49.0 |
| 40 | 19 | 19 | 39.0 / 33.4 / 74.4 | 22.0 |
| 50 | 15 | 15 | 32.4 / 19.2 / 68.0 | 33.0 |
| 60 | 8 | 8 | 52.1 / 47.5 / 54.6 | 185.0 |

Invariants over 646 floors: 1161 hits taken, **0** melee hits under their telegraph, **0** unexplained; 0 timeouts
(after QD-06), no floor left loaded after surfacing (max 60 entities on a floor, during boss adds), 36 defeats all at
the Lodge at 50 % with ≤ 5 stacks and nothing protected lost. Violations: prism mites in walls (QD-17, fixed after
these runs), hollow stags in walls (QD-18, 2 seeds), and seed 7 lost four days in a row on floor 47 to **energy**
(Ember rocks: 4 swings × 2 energy with the iron pick) — the only band that was not cleared on schedule.

**Notes.** Time-to-stairs is the bot's (it heads for the nearest rock); people who mine everything will take 2–4×
longer, still far from the 6-minute "effectively hidden" line. Defeats in long runs are almost all **energy
collapses** after 7–9 floors of mining (worn/copper picks cost 2 energy a swing), which matches depths.md's
"5–7 floors per visit", not monsters.

**Simulation cost** (whole game, every system, headless, 12 awake monsters + the floor's hazards, ms per simulated
second): floor 3 7.3 · 14 9.3 · 24 5.9 · 34 10.0 · 44 9.2 · 54 13.7 (`perf.json`) — 0.1–0.25 ms per 60 Hz step.

## 3. Combat and bosses

### 3.1 Telegraphs and hitboxes
Every regular's telegraph minus a 0.22 s reaction leaves ≥ 0.13 s (prism mite 0.40 s is the tightest): enough to
dodge (i-frames 0.14 s + 60 ms grace cover the strike) and 15–57 px of walking. Hit circles never exceed the drawn
body; coverage 0.50–0.90 of the sprite (Keeper fixed from 0.42). `.scratch/qa-depths/telegraphs.txt`, `hitboxes.json`.

### 3.2 Each regular, 1v1 with its biome's gear (`fairness.json`)
| Monster | competent: kill time (s) / HP lost | masher: kill time / HP lost / hits | evader 20 s: hits / dmg |
|---|---|---|---|
| mossling · wick moth · jar mimic · rootnose | 1.2 / 0 · 1.0 / 0 · 1.2 / 0 · 3.3 / 0 | 1.2 / 0 / 0 · 1.0 / 0 / 0 · 1.1 / 0 / 0 · 3.3 / 0 / 0 | 0 · 0 · 0 · 0 |
| drip-bat · glowsnail · stone crab · drip-eft | 1.0 / 0 · 2.9 / 0 · 4.2 / 0 · 3.0 / 0 | 1.0 / 0 / 0 · 2.9 / 5 / 1 · 3.3 / 6 / 1 · 2.0 / 0 / 0 | 1 / 6 · 0 · 1 / 6 · 0 |
| gloom wisp · tallow crawler · cairn sentinel · bell hermit | 1.2 / 0 · 2.4 / 0 · 4.5 / 0 · 2.4 / 0 | 1.4 / 0 / 0 · 2.2 / 0 / 0 · 3.4 / 12 / 1 · 2.5 / 7 / 1 | 0 · 0 · 0 · 4 / 28 (sound rings) |
| mist lurcher · prism mite · glasswing · seam eel | 3.4 / 0 · 3.1 / 0 · 2.2 / 0 · 7.0 / 0 | 2.9 / 0 / 0 · 3.0 / 0 / 0 · 2.0 / 0 / 0 · 6.9 / 0 / 0 | 0 · 0 · 0 · 0 |
| ember beetle · ash puff · slag spitter · kindling wyrm | 3.6 / 0 · 30 / 2 · 3.2 / 0 · 8.4 / 0 | 3.2 / 10 / 1 · 9.1 / 7 / 1 · 3.2 / 0 / 0 · 8.0 / 10 / 1 | 6 / 12 (ember trail burn) · 0 · 0 · 0 |
| hollow stag · lullmoth · vein knot · pale leveret | 4.8 / 0 · 3.0 / 0 · 4.9 / 11 · 1.7 / 0 | 3.8 / 12 / 1 · 2.4 / 9 / 1 · 2.9 / 11 / 1 · 1.7 / 0 / 0 | 0 · 0 · 0 · 0 |

Stun-lock: impossible by construction and confirmed — 0.8 s i-frames after every hit, no two hits inside it in any
run. The only things the evader could not fully avoid were bell-hermit sound rings (gap is fair, kiting in a 2-wide
room is not) and the ember beetle's trail; both are readable.

### 3.3 Bosses on their real floors (`bosses.json`, competent bot, expected gear)
| Boss | HP before → after | fight before → after (s) | HP lost | patterns seen | phase changes | chest · stairs · gate | echo (hp / fight / chest) | evader 60 s dmg (by attack) |
|---|---|---|---|---|---|---|---|---|
| Brine Crock | 260 → **340** | 44.6 → 59.1 | 72 | all 3 | 1 | ✓ ✓ ✓ | 204 / 37 s / none | 29 (spray 14, slam 11) |
| Old Gutterwhisker | 600 | 70.8 | 164 | all 3 | 1 | ✓ ✓ ✓ | 360 / 57 s / none | 43 (belly flop 27) |
| Unlit Keeper | 1000 (hitbox ↑) | 66–105 (two runs) | 101 | all 3 | 1 | ✓ ✓ ✓ | 600 / 58 s / none | 26 (pole sweep) |
| Fogwright | 1500 | 61.8 | 74 | all 3 | 1 | ✓ ✓ ✓ | 900 / 48 s / none | 8 |
| Old Kilnback | 2200 → **2500** | 48.9 → 58.7 | 69 | all 3 | 1 | ✓ ✓ ✓ | 1500 / 39 s / none | 4 |
| Delving Dream | 3200 → **3700** | 51.1 → 60.0 | 199 | all 3 | 1 | ✓ – ✓ (calmed, Wardens' Bed opens) | 2220 / 37 s / none | 46 (swell 28, rake 18) |

The bot never misses a punish window; people take ~1.3–2× as long, which puts every fight in the 60–150 s band. No
pattern is unavoidable (the evader's damage is small and spread). The Dream's Claw Rake is the heaviest hitter for a
fighter (135 of 199) — three 0.5 s sweeps in a row ask for two dodges; fair, but it is the wall most players will hit.

## 4. Proposed numbers for QD-09 (not applied: `balance` is tuning the same budgets this wave)
1. Restore biome `monsters` to 3/4/5/5/6/6 (data now 3/4/4/4/4/4) **and** give packs a reason to converge: aggro
   96 → 128 px for chase/charge archetypes in biomes 3–6 (quiet_step still ×0.6).
2. Late regulars get their second swing inside the fight: aiProps `cooldown` × 0.75 for biomes 4–6 (telegraphs
   unchanged, so fairness is untouched).
3. Re-measure with `QA_LONG=1 npx vitest run tests/qa/depths/masher.test.ts`: aim masher ≥ 30 % per floor from biome
   4, competent 10–25 %.

## 5. Fishing

**Tables** (`fishing-tables.json`): 24 waters on 16 maps (river, lake, tarn_deep, pond, spring, paddy, cave on 5
Depths floors) × 4 seasons × 6 time bands × possible weathers: **no empty table**, every one of the 48 fish can bite
somewhere, cave pools roll only cave fish, legends are skill-gated (6–9) and once per save. Rarest, expected casts
per catch at the best place and time (skill 0 / 5 / 10, no bait): Emberwhisker – / – / 43 · Lanternfall King 32 ·
Old Petalback 27 · Frostcrown 27 · Deepmother 21 · Mistglass Minnow – / 20 / 20 · Thunderhead Eel – / 13 / 13 ·
Whiskerjaw 9 · Echo Carp 8 · Needle Eel 8.

**Never soft-locks** (`fishing-flow.test.ts`): reel in while waiting and at the bite, give up mid-fight, walk away
mid-fight, a fight nobody finishes (times out), casting at dry ground and off the map edge, two anglers on one tile
(both land), a full bag (the fish is not lost), 01:59 with a fish on (line resets, angler unlocked).

**Tension-line win rates** (human-like anglers: novice 0.3 s reaction + noisy eyes, skill 0, worn rod · mid 0.24 s,
skill 5, iron rod · expert 0.18 s, skill 10, moonsteel rod + pattern tackle; 120 fights each; `fishing-winrates.json`)

| | before tuning | after tuning |
|---|---|---|
| easy fish (≤ 25) novice | 100 % | 98–100 % ✓ |
| novice at 40–50 | 100 % | 24–100 % (darters/leapers lose) |
| hard fish (55–75) mid | 100 % (every one) | 6–89 %, median ≈ 50 % (target 30–60 %) |
| legends expert | 100 % | Deepmother 48 % · Emberwhisker 80 % · Petalback 98 % · Lanternfall 96 % (target 10–30 %) |

Tuned (`src/systems/fishing/tension.ts` `TUNING`, all difficulty scaling now in one table): band narrows faster with
difficulty (0.12 → 0.46 per d, floor 0.3 → 0.14), snap budget 0.35 → 0.95 per d, strain recovers slower on hard fish,
reel 0.10 → 0.16 per d (hard fights last longer = more surges to survive), per-pattern weight (darter 1.1, diver
0.8, bulldog 0.9, phantom 0.85); leaper surges stronger (0.35–0.5 → 0.48–0.66) with a shorter tell. The fishing
system's own "a flawless angler still wins" test now asks ≥ 2/6 at d90 and ≥ 1/6 at d98 (was 5/6, 4/6).
Still open (QF-02/03): pattern balance. Suggested next step: make the leap bow window shrink with difficulty and let
`tackle.spinner` stop stacking with high-skill bands on darters; legends could ignore half the rod-tier band bonus.

**On the phone** (`m-fish-tell.png`): the arc is big, the fish glyph colour (blue/amber/red) reads well, holding the
right half works with a thumb; the stale "Hold to cast" hint during the fight is the only clutter.

## 6. In the browser (`.scratch/qa-depths/`)
- `look-<floor>-fight.png` (3, 13, 23, 33, 43, 53): walls, floor, rocks and telegraph markers read in every biome;
  Seams fog keeps a ~5-tile bright bubble; Galleries monsters are the least readable (QD-12).
- `look-23-lantern.png` / `look-23-weapon.png`: the lantern doubles the lit circle; with the sword it is 44 px (QD-13).
- `look-07-stairs.png`: stairs found but easy to miss (QD-10). `boss-10/40/50.png`: slam circle, Fog Breath cone
  through fog, Kilnback tell — all legible; boss bar crowds the top-right buttons (QD-16).
- `m-look-13-fight.png`, `m-look-43-fight.png`: the touch dodge button sits between Menu and Swing under the right
  thumb — reachable without leaving Swing; the left stick is clear of it; tap-to-walk did not trigger during the
  staged fight. The hint bubble covers a third of the right half (QD-11).

## 7. Is it fun?
The bones are good. Every floor loads and connects, stairs turn up in seconds-to-a-minute, the six bosses each
have a readable three-move kit with a real phase change, and nothing in 1–60 ever hit the bot without a tell. The
arenas are the best part: Gutterwhisker's pool, the Keeper's douse, the Fogwright's cone in the fog all look and
play like set pieces. The problem is the space between bosses: with the expected gear the Stair is a **walk**.
Regulars die before they act twice, there are few of them, and a competent player arrives at each boss untouched —
so the bosses, which are fair and fun, feel like a cliff rather than a climax, and food, defense and the dodge rarely
matter outside them. Make the middle of each biome bite (more monsters, packs that converge, quicker second swings
late on — §4), give the stairs a glow so the search is a pleasure rather than a squint, and let the lantern hang on
the belt so the dark biomes can actually be dark. Fishing is in better shape: the tables are complete and the
minigame now has a real curve for newcomers, but at high skill the pattern decides more than the difficulty number
— a legend should be a story you tell, and today a leaper legend lands nine times in ten.
