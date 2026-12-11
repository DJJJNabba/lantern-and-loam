# tools/sim — the headless economy & balance simulator

Owner: `balance`. Plays scripted player archetypes through year one (and two) on the REAL content and the real
rule code where it is pure, and audits the economy for dominant strategies, dead content, exploits, grind walls and
pacing. Findings and the changelog live in `docs/design/balance.md`; the guard rails in `tests/content/balance.test.ts`.

```
npx vite-node tools/sim/run.ts                         # all archetypes + audits → .scratch/balance/report.md
npx vite-node tools/sim/run.ts -- --only farmer,casual --no-audit
npx vite-node tools/sim/run.ts -- --baseline           # replay with the pre-balance numbers (changelog.ts)
npx vite-node tools/sim/run.ts -- --pre-final          # replay the final wave's numbers backwards (changelog FINAL_WAVE)
SIM_GLASS=0 npx vite-node tools/sim/run.ts             # no glasshouse (measures the Loam boon)
npx vite-node tools/sim/run.ts -- --json .scratch/balance/after.json --out .scratch/balance/report-after.md
npx vitest run tests/content/balance.test.ts           # the guard rails (~5 s)
```

## Files
| File | What |
|---|---|
| `data.ts` | `loadData()` — every registry via `tools/validate/load.ts` (same discovery as the game) + the underscore tables (trap/junk, chests, geodes, smelting, tool upgrades, weather tables). Helpers: `unitValue` (mirrors day/value.ts), `shopPrice`, `testCond`, `weatherProb`, calendar. |
| `econ.ts` | Crop gold per tile per day (economy.md §2 method), tiers, machine routes (`routesFor` — first matching process wins, like the machine system) and value-add per machine-day. |
| `fishing.ts` | Plays the real tension minigame (`systems/fishing/tension.ts` + `quality.ts` modifiers) with `humanBot` (reaction drawn from N(0.27 s, 0.07) every half second + lapses; `casual` = N(0.34, 0.09)). `winRate`, `fishingHour`, `bestFishingHour`. `setModsHook` prototypes rule proposals. |
| `combat.ts` | Per-floor model of the Hollow Stair from biome gen, node and monster spawn weights, `_combat.ts` formulas: TTK, hits taken by an attentive player (`hitChance(telegraph)`), health/energy/time cost, loot, ore, xp. `EXPECTED_GEAR` per biome (depths.md §5.1). |
| `avail.ts` | `solveAvailability(D, timeline)` — fixed point over every source (shops + conditions, crops, trees, forage, fish incl. win-rate gates, traps, critters, wild/Depths nodes, monsters, chests, geodes, smelting, machines, recipes + unlocks + stations, animals, quest/mail/rite rewards). Rites are solved in the loop: set rewards and lantern boon flags feed back. |
| `archetypes.ts` | casual, farmer, angler, delver, tea-maker, rancher, completionist: minutes per activity by season, field size, crop policy, machines, buildings, animals, tea bushes, tool priority, friends, quest share, rite effort. |
| `year.ts` | `simulateYear` / `playArchetype` (3 passes so lantern boons and offering rewards feed back): energy (270 + food) and time budgets, plantings with real growth/yield/quality, flumes, machines with real processes, animals with the ranching constants, tea chain, forage, fishing hours, Depths visits floor by floor, xp from the real award rules, friendships (talk 20, gifts), tool upgrades, buildings, quest money. |
| `audit.ts` | Static audits (each returns rows + findings): crops, machines, recipes, shops (sale multipliers + perks + one machine step), loops (unlimited stock), energy per chime, animal payback (affection ramp), gifts per season, rites vs story.md §3 pacing, grind walls, Depths, fishing, buildings, xp. |
| `changelog.ts` | Every number the balance pass changed (`CHANGES`, `applyBaseline`) and the final wave's (`FINAL_WAVE`, `applyPreFinal`); `PROPOSED` is empty (applied). |
| `run.ts` | CLI and report. |

## Conventions
- Content stays the source of truth: the sim never hard-codes a price, growth time, drop, hp or reward; constants
  that are not in content (terrace job costs, field size per terrace, per-hour activity rates) are named at the top
  of `year.ts` / `combat.ts` and listed in balance.md §2 as model assumptions.
- Day index 0..111 = year one (`dateLabel` → "su 14"); 112+ = year two. `NEVER` (9999) = not within the horizon.
- The sim mutates nothing in content except under `--baseline/--proposed` (in-memory, its own process).

## Adding an archetype or an audit
Add an entry to `ARCHETYPES` (all fields are plain data) or a function to `audit.ts` returning `{ id, title, table,
findings }` and list it in `runAudits`; if it guards a design target, assert `findings` is empty in the balance test.
