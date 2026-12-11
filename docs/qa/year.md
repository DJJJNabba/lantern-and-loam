# QA — the farm over a whole year (owner: qa-year)

A bot farmer played **113 consecutive days** (Mistbloom 1, Year 1 → Mistbloom 2, Year 2) headless on the real `farm`,
real content, every system, through the real actions — and the invariants were checked every night. Then targeted
edge cases (22 tests) and an in-browser storyboard per season. Code: `tests/qa/year/` (README there),
`tools/scenario/qa-year-field.ts`. Raw numbers: `.scratch/qa-year/year-report.json`, pictures `.scratch/qa-year/*.png`.

## What the bot did in the year
Cleared + tilled a 32-tile field by the house and 18 tiles along a 12-segment **flume line from the pond** (complete
day 16, 12/12 flowing); planted every season from Pantry stock ranked by profit/day (+ what the Lantern of Loam asks);
watered with the kettle-can (refilling at the well), skipped watering on rain days; harvested 777 crops; shipped every
evening (lifetime **45,038 chimes**); planted Posy's two tea cuttings (day 2), delivered the first leaves (day 38,
`posy_first_tea` done) and ran the **full tea chain** rack → table → basket → pan (21 batches, 8 finished teas);
crafted workbench, chest, scare-chime, 12 flumes and the four tea machines; upgraded hoe, axe, pickaxe and kettle-can at
Hale's forge (each ready on the promised morning, Fridays skipped); ordered **the coop** (day 72), bought 4 hens + feed,
collected 1→4 eggs a day; ordered and got **terrace 2** (`farm.terrace.2` set); offered 42 items at the Lantern of
Loam (2/5 sets); read 31 letters and took their parcels; completed 3 notice-board requests; reached Farming 6,
Teacraft 2. Ended the year with 5,369 chimes after paying for the coop, hens and terrace.

## Invariant results (QA_LONG run, 113 days)
| Invariant | Result |
|---|---|
| No exceptions / unhandled rejections / kernel errors | **0** (bot action errors 0; refusals are counted separately, all legitimate: closed shops, filled rite slots) |
| No NaN / Infinity; no negative money, qty, energy, price, timer (every store + every object state, morning and night) | **0 violations** |
| Item conservation across every night: census(after) = census(before) − `item:shipped` (bags, chests, machines, crate, ground, forge) | **0 violations** in 112 nights |
| Shipping pays exactly the crate value (`valueOf`) = Σ `item:shipped.value`; wallet only moves with `money:change` | **0 violations** |
| Crops vs the pure growth model (stage timing, water rule, mist bonus bounds, regrowth, dew luck ≤ 1/morning, death/dormancy on the 28th) | **0 violations** (all 4 season changes) |
| Machines: never ready early, never later than one 10-min tick after `doneAt` (incl. across nights) | **0 violations** |
| Night pipeline: `day:end` ×1 → summary → `day:start` ×1, exactly one day, wake at 06:00 | **112/112** |
| Forecast (`clock.tomorrow` at bedtime) = next day's weather | **112/112**; festival days all clear |
| Season/year rollover (dates, Year 2, season banner) | correct; banner pictures below |
| Save → load → deep-compare all stores + world (18 sampled days) | **18/18 identical** |
| Determinism: one save replayed 3× for 3 days (farm left alone) | **identical**; with the bot acting: see Y-03 |

Weather per season (one seed): spring clear 15 · rain 5 · mist 4 · cloudy 3 · wind 1 — summer clear 16 · rain 4 ·
mist 3 · cloudy 2 · wind 2 · storm 1 — autumn clear 11 · rain 7 · mist 5 · cloudy 3 · wind 2 — winter clear 15 · snow
6 · cloudy 3 · wind 3 · mist 1 (no rain in winter). Sane against the tables (+2 forced-clear festival days a season).

## Performance and growth
| Day | 1 | 28 | 56 | 84 | 112 |
|---|---|---|---|---|---|
| ms per bot-day (clean run, whole year 62 s) | 431 | 420 | 544 | 419 | 543 |
| ms per 60 Hz frame at noon (all loaded maps simulated) | 0.89* | 0.15 | 0.15 | 0.15 | 0.22 |
| save size (KB) | 536 | 801 | 804 | 807 | 819 |
*first frame warm-up. Later runs with ~20 agents on the machine took 2–7 min (CPU contention, not growth).
Flat. Save: `slice:world` is 95 % (whisperstalk 240 KB, cedarhush 141 KB, shrine_ruins 76 KB — untouched wild maps
saved in full once an NPC walked through them); after day 8 it grows ~0.3 KB/day. Stores bounded: `day.ledger` 5 KB
(28-day window), `npc` 20–23 KB flat, `shops` 3.6 KB, mail 31 letters (content-bounded), 18 quests known, farm objects
692 → 535 (debris cleared, regrowth stays under its caps), entities ≤ 8 per loaded map. 38 maps stay loaded all year
(auto-unload is off) at no measurable frame cost.

## Findings
| id | sev | area | finding | repro / test | status | owner |
|---|---|---|---|---|---|---|
| Y-01 | **major** | engine/players | Items on the ground are `persistent: false`: produce that fell out of a full bag, logs from a felled tree, a spilled chest — gone after save → Continue or quit-to-title | `edges.test.ts` › it.fails *items on the ground survive a save and reload* | open | glue3 |
| Y-02 | minor | engine/world (save) | 0.8 MB saves, 95 % full object lists of wild maps nobody changed (loaded by NPC travel). Save diffs against `MapDef.build`, or skip untouched maps | year-report `sizes` | open | glue3 |
| Y-03 | minor | kernel (clock/loop) | Replaying from a save is not bit-exact: the clock's sub-tick `acc` and the loop's fixed-step phase are neither saved nor reset on load, so identical inputs land up to one 10-min tick apart (NPC position, shop open…). World logic itself replays identically | README › Gotchas; `.scratch/qa-year/dbg5.ts` | open | glue3 |
| Y-04 | polish | engine/world | `world.nextEntity` +1 on every load (player respawn) — harmless id drift | round trips | open | glue3 |
| Y-05 | minor | tests/integration harness | `hold()` writes a fresh stack into slot 11 and `emptyHands()` deletes slot 10: creates/destroys items silently (the bot first "harvested" 16 radishes and kept 1) | `_bot.ts` `hold` comment | open (worked around) | glue |
| Y-06 | polish | farming | A seed that cannot ripen before the 28th (incl. sowing ON the 28th) is accepted silently and withers that night. A soft "won't ripen before the frost" hint would save new players a season | *a seed planted on the 28th…* | open | farming |
| Y-07 | minor | farming | Kettle-can drained 1 water per tile even on soil already wet (rain, flume, a second pass) | *the kettle-can spends no water on soil that is already wet* | **fixed** (`src/systems/farming/tools.ts`) | qa-year |
| Y-08 | polish/design | farming | Snow does not water: the winter field needed the most can-work of the year (882 tile-waterings vs 556 in autumn) | `.scratch/qa-year/dbg7.ts` | open (decide) | farming / design |
| Y-09 | minor | ranching | The coop hatch starts closed and hens eat only trough feed in winter; without feed all 4 hens fell to affection 0 and laid nothing (earlier run), with no nudge beyond the mood line | long-run-2 summary | open | ranching |
| Y-10 | minor | quests/content pacing | The signature tea chain unlocks at **day 38** at the earliest: `posy_first_tea` wants `tea_leaf` from a 28-day Kettlewick bush + Posy 2 hearts; the farm's own ripe old bushes give `tea_leaf_broad`, which does not count | year log `d38` | open | storydata |
| Y-11 | minor | content pacing | Summer 1–9 earned nothing: the whole spring field dies on the 28th (regrowers too) and the fastest summer crops take 6–7 days (buckwheat, cucumber), most 9–13; summer income 6.0k vs 11.3k / 12.5k / 12.8k (the bot's profit/day pick favours the long crops, a person might too) | analyze.cjs | open | farmdata |
| Y-12 | polish | art (crops) | Every withered crop is one shared sprite; trellis crops lose the trellis when dead | `summer-first.png`, `winter-first.png` | open | art-crops |
| Y-13 | polish | art (crops) | Tea bushes look identical dormant (winter) and in season | `winter-noon.png` vs `summer-noon.png` | open | art-crops |
| Y-14 | polish | engine/ui | The aim box is drawn with `hud=0` | every storyboard shot | open | engine/ui |
| Y-15 | polish | day (summary) | A positive nightly total is drawn in vermilion red, which reads as a loss | `summary-late.png` | open | day |
| Y-16 | polish | devtools | "dev" pill overlaps the summary title on phones (dev builds only) | `summary-m.png` | open | devtools |
| Y-17 | info | rites | The Lantern of Loam reached 2/5 sets in Year 1 for a crop-only farmer (needs snowroot forage, paddy rice of fine quality); story.md's "earliest relight early Stillsnow Y1" needs foraging + paddies too | year summary | — | storydata |

**Counts: blocker 0 · major 1 · minor 7 (1 fixed) · polish 8 · info 1.**

Edge cases (all pass, `npx vitest run tests/qa/year/edges.test.ts`): planting on the 28th · crop ripe on the 28th
(dies; buckwheat carries on) · bushes dormant not dead · rain waters all soil · flume cut → downstream dry next
morning, rejoined → flows (segments lift by hand only) · paddy fed by a flume floods, cut → no growth, rain → grows ·
full-bag harvest drops (no vanishing) · ship/unship and lifting a working machine conserve items · 200-stack crate sells
exactly once (also after reload) · full-chest transfers lose nothing · shops refuse tools; exact-money buy → 0, never
negative · machine done at midnight ready past 00:00, collects once · bed at 01:50 = one night, no collapse charge ·
02:00 collapse keeps every item, charges once · forge job across the season change · coop ordered before First Flush
finishes on time · save during the summary gate, no second sale · v1 save migrates · two slots don't bleed · quit to
title + Continue ×10: same state, one sale, one `day:start` · after Continue, a night slept indoors still grows the farm.

## In the browser (`.scratch/qa-year/`)
`{spring,summer,autumn,winter}-{dawn,noon,dusk}` + `spring-rain`, `summer-storm` (pond + flume rows), `spring-mist-tea`,
`autumn-mist`, `winter-snow`, `*-first` (previous season withered), `banner-*` (real night → season card),
`summary-late` (+ phone). Looked at every one. The palette shifts read beautifully (ochre autumn, snow-white winter,
mist that softens the house), lanterns and the firing pan glow at dusk, fireflies in summer. No floating crops, no
z-order faults beyond Y-12–Y-14; trellis rows hide a player standing on them (they are solid when grown, so that
cannot happen in play).

## How a year of farming feels (from the numbers and the pictures)
The spring is a good first month: the first radishes on day 5, a request on day 9, the flume on day 16 that takes the
watering off a third of the field, money doubling each week. But **day 1 is all chores** — clearing and tilling 50
tiles cost 205 of 270 energy — and the first four days pay nothing. **Summer is the trough**: the spring field
withers on the 28th, nothing ripens for nine days, and summer ends as the poorest season. **Autumn** is the reward
season (tea chain running, a coop, two big harvests). **Winter is not dead** — kale, turnip, leek, daikon and
moonpetal kept a full field and made the best income of the year, eggs came daily — but it is the most chore-heavy
season (snow never waters) and the most visually monotonous. Across the year the bot never went below 15 energy on a
working day and averaged 205 left at night: once the flume and the copper can are in, the farm leaves most of the
day free, and the game needs that time to be pulled elsewhere (festivals, the Depths, people). The signature tea
craft arrives late (day 38) for something the pitch leads with.

Suggestions: (1) give the first week a quicker loop — a few pre-tilled rows or a 3-day crop so day 1 ends with a
harvest in sight; (2) a fast summer starter (5–6 days) or let one spring crop carry into early summer, and show
"won't ripen before the frost" when sowing late (Y-06); (3) let mist/snow mornings water a little, or give winter a
"frost-hardy, no watering" crop, so winter's beauty isn't a can-run; (4) move `posy_first_tea` onto the farm's own
old bushes (accept any tea leaf) so the tea chain opens in the first fortnight; (5) Bram's first hen comes with 10
grain mash and a letter about the hatch (Y-09); (6) save deltas, not whole wild maps (Y-02) before co-op joins and
phones meet 1 MB snapshots; (7) make ground drops persistent (Y-01).

## Reproduce
```
npx vitest run tests/qa/year                              # edges + 10-day run (~1.5 min)
QA_LONG=1 npx vitest run tests/qa/year/year.test.ts       # the year (62 s clean, longer under load)
node .scratch/qa-year/analyze.cjs                         # season tables from the report (run inside .scratch/qa-year)
```
