# tests/qa/year — a whole farming year, headless (owner: qa-year)

Long-run QA of time, seasons, weather, crops, irrigation, machines, shipping and saves on the REAL `farm` with the
real content and every system (built on `tests/integration/_harness.ts`). Report: `docs/qa/year.md`.

| File | What it does |
|---|---|
| `_bot.ts` | `FarmBot`: a farmer that plays through the real actions (`player.use/interact`, `shops.*`, `crafting.craft`, `day.ship`, `player.sleep`, `building.order`, `ranch.buy`, `rites.offer`, `board.accept`, `mail.*`). Teleports between places (no pathing). |
| `_census.ts` | item census (bags, chests, machine inputs, crate, ground drops, forge job), NaN/negative scan of every store + object state, canonical save snapshots + deep diff, save size breakdown (per store / per map) |
| `year.test.ts` | THE YEAR RUN: N consecutive days with the invariants checked every night and morning, sampled save round trips, a determinism replay, save sizes and timings → `.scratch/qa-year/year-report[-short].json` |
| `edges.test.ts` | targeted edge cases (season change, water, flumes, paddies, full bag, crate ×200, chests, shops, midnight machines, 01:50 bed, 02:00 collapse, forge over a season change, building over a festival, saves mid-night, v1 migration, two slots, quit/continue ×10). Known bugs outside qa-year's lanes are `it.fails`. |
| `tools/scenario/qa-year-field.ts` | browser scenario: a season's working corner on the real farm (mixed field at every stage, flume rows, tea bushes, the tea machines in a row, chest, scare-chime, loaded crate). Params `dead=1`, `view=field|tea|pond`. |

## The bot's day (`FarmBot.playDay`)
morning checks (forecast = weather, woke 06:00, numbers) → mail (+ parcels) → plant Posy's tea cuttings → harvest →
clear dead → plant (season seeds that can still ripen) → water (kettle-can, refills at the well; skipped on rain) →
projects (workbench, chest, scare-chime, 12-segment flume line from the pond) → pick tea bushes → tea chain (rack →
table → basket → pan) → coop chores (eggs, petting, trough) → gather debris for materials → errands (Pantry seeds
ranked by profit/day + what the Lantern of Loam wants, carpentry materials, Hale's forge, Ilka's coop then terrace 2,
Bram's hens + feed) → notice board request → Posy (talk, tea delivery, gifts) → 18:00 harvest/tea/rite offers/ship →
bed at 22:00. Fields: A 8×4 by the house (kettle-can), B two 9-tile rows either side of the flume line.

## Invariants checked every night (a violation is an `issue` in the report)
- the night runs `day:end` and `day:start` exactly once and advances exactly one day; wake at 06:00
- items: census(after) == census(before) − what `item:shipped` sold (no duplication/loss across the night)
- money: `shipping` payout == crate value (`day.valueOf`) == Σ `item:shipped.value`; wallet moves only with events
- crops: every crop vs the pure model (`growNight` bounds with rand 0/0.999, dew luck ≤ 1 crop a morning, season
  death/dormancy on the 28th, nothing vanishes but crow-eaten fresh seeds)
- machines: `ready` never early, never later than one 10-minute tick after `doneAt`
- numbers: no NaN/Infinity anywhere; no negative money/qty/energy/price/timers
- every 4th/6th day: save → load → deep-equal stores + world slices; once: the same save replayed 3× is identical

## Run
```
npx vitest run tests/qa/year                            # edges + a 10-day year run (~1.5 min)
QA_LONG=1 npx vitest run tests/qa/year/year.test.ts     # 113 days: the whole year + Year 2 (~1-7 min, CPU bound)
QA_DAYS=40 QA_DET_AT=20 npx vitest run tests/qa/year/year.test.ts
```
Browser storyboard (private no-HMR server, see tests/integration/README.md):
```
npx tsx tests/integration/serve.ts 5719 &
npx tsx tools/shot.ts --url http://127.0.0.1:5719 --params "scenario=qa-year-field&seed=1&season=autumn&day=20&time=1830&weather=mist&hud=0" \
  --ready "window.__scenarioDone === true" --wait 1500 --out .scratch/qa-year/x.png
```

## Gotchas found while building this (use them)
- `Harness.hold()` writes a FRESH stack into slot 11 and `emptyHands()` clears slot 10: both create/destroy items.
  Use `FarmBot.hold/emptyHands` (moves stacks, never creates) in anything that counts items.
- `save.save(slot)` makes that slot current, so the next morning's autosave overwrites it. Keep `exportSlot()` text
  and `importSlot()` it when you need to go back to a moment.
- Replaying the bot from a save is not bit-exact: the clock's sub-tick accumulator and the loop's fixed-step phase
  are not saved, so actions land up to one 10-minute tick apart. A farm left alone replays identically.
