# tests/qa/depths — the action side, played by bots (owner: qa-depths)

Headless QA of the Hollow Stair (floors 1–60, combat, bosses, hazards, defeat) and of fishing everywhere, through the
REAL systems and content (`tests/integration/_harness.ts`). Findings and measured tables: `docs/qa/depths.md`.

## Files
| File | What |
|---|---|
| `_delver.ts` | The delver bot. `new Delver(h, 'competent' \| 'masher' \| 'evader')`, `equip(h, BAND_LOADOUT[band])`, `bot.runFloor(limit)` → `FloorResult` (time to stairs, HP lost, kills, rocks, defeat, timeout + diagnosis), `bot.play(s, until)`, `bot.hurts` (every hit taken, attributed: melee strike + its wind-up, projectile, zone, hazard, burn). Moves with world collision at walking speed, mines with `player.use`, fights with `combat.swing`, dodges through the combat client's own dodge-step, eats with `player.use`, uses stairs/waypoints with `player.interact`. 0.22 s reaction to telegraphs. |
| `_descent.ts` | `runDescent(seed, { floors?, maxFloor?, policy?, log? })`: six day-long descents (one per biome, from the highest lit waypoint, retry next day after a defeat) with invariant monitors (monsters in bounds / out of walls / not stacked, player never in a wall, entity budget, spawn not on a monster). `surface(h)` ends a descent. |
| `_anglers.ts` | Human-like tension-line anglers (`NOVICE`, `MID`, `EXPERT`): the fishing system's `anglerBot` + reaction delay, noisy gauge reading, minimum hold, faint tells missed. `bestTackle(pattern)`. |
| `descent.test.ts` | Default: 18 sampled floors incl. all six bosses (~3 min). `QA_LONG=1 QA_SEEDS=1-20`: full 1→60 descents → `.scratch/qa-depths/runs/descent-<seed>.json`. |
| `fairness.test.ts` | Telegraph vs reaction + dodge window, hitbox vs sprite (baked art), each of the 24 regulars vs competent / masher / evader in `dev.arena` → `fairness.json`. |
| `bosses.test.ts` | Each boss on its real floor: all three patterns, one phase change, fight length, chest + stairs + gate, the echo on a new descent, evader damage per attack → `bosses.json`. |
| `floors.test.ts` | Deep gate (`rite.stone`), waypoints persist (descents, save/reload), 10 defeats in a row, energy collapse, 02:00 in the Depths, hazard/entity cleanup + unload, ms per simulated second with 12 monsters, co-op on different/same floors. |
| `fishing.test.ts` | Every map × water × season × time band × weather has a catch table; every fish catchable; rarest odds at skill 0/5/10; legend rules; tension win-rate bands (two bands are `it.fails` = OPEN findings). |
| `fishing-flow.test.ts` | Cast → bite → fight → catch never soft-locks (cancel each phase, walk away, timeout, dry/edge casts, two anglers on one tile, full bag, 01:59, cave pools). |
| `bugs.test.ts` | Regression tests for the bugs fixed (QD-01 … QD-06). |
| `masher.test.ts` | `QA_LONG=1` only: masher vs competent on the same 18 floors → `masher-*.json`. |

In-browser: `tools/scenario/qa-depths-look.ts` (`?scenario=qa-depths-look&floor=23&mode=fight|explore|stairs|boss&hold=lantern|weapon&touch=1`).

## Run
```
npx vitest run tests/qa/depths                     # ~10 min (descent sample, fairness sims, bosses, fishing)
QA_LONG=1 QA_SEEDS=1-5 QA_LOG=1 npx vitest run tests/qa/depths/descent.test.ts   # ~2.5 h per 5 seeds
node tests/qa/depths/summarize.cjs                 # tables for docs/qa/depths.md from the long runs
```
