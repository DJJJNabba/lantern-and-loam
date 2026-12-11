# systems/day — shipping, the night, the summary, the morning

System id `day` (deps: `players`). Implements `DayApi` (`src/core/apis.ts`, extended in `types.ts`), the `shipping`
object behaviour (`yard.shipping_crate`), the end-of-day summary gate, the morning presentation, bedtime UX and
time helpers. Everything works headless (no world/ui) for tests.

## Co-op design calls (fix-coop)
- **Take back (QA-COOP-11)**: a shipped stack goes back only to the player who shipped it. `day.unship` returns the
  caller's own most recent stack (others' newer stacks stay); with nothing of yours in the crate it refuses ("Only Bo
  can take that back."). Stacks shipped by nobody (`by: null`) can be taken by anyone. The crate screen greys other
  players' stacks and names the shipper in the tooltip.
- **Collapse fee (QA-COOP-12)**: the players provider still charges each collapsing player (10 % of the purse, ≤ 250,
  never below zero), but one night costs the SHARED purse at most 15 % of what it held at the first collapse (and never
  more than `NIGHT_COLLAPSE_CAP` = 250); the excess is refunded at once (`collapse_refund`), the morning note shows the net.
- **Bedtime (QA-COOP-14)**: when another player goes to bed while you are up: toast "Bo is ready for bed." (+ "The night
  starts when you turn in." when you are the last one up) and a small line under the top HUD "Bo is asleep — bed when
  you're ready". Deliberately no "wake everyone" button: the night waits for everyone (or 02:00).

## State (shared stores, saved + replicated)
| Store | Contents |
|---|---|
| `day.shipment` | `{ entries: [{ stack, by }], seq }` tonight's crate (one farm-wide crate, shared by co-op players) |
| `day.ledger` | `{ days: LedgerDay[] (last 28, oldest first), lifetime: { [itemId]: {qty, value} }, total, lastSold }` |
| `day.night` | `{ phase: 'day'\|'summary', report, dismissed: {pid}, dawnLevels, collapses: {pid: {dayIndex, map, lost, reason}} }` |

`LedgerDay = { dayIndex, date, total, cats: { farming, foraging, fishing, artisan, minerals, other } }` — the almanac
reads `day.ledger().lifetime` / `.days`. `lastSold` makes a night's sale idempotent (no double sale on re-emit/reload).

## API (`game.systems.get('day')`, guard with `game.systems.has('day')`)
```ts
const day = game.systems.get('day');
day.ship({ id: 'radish', qty: 5, quality: 1 }, ctx.player);   // (authority) straight into tonight's crate
day.valueOf(stack); day.valueFor(stack, playerId);            // unit × qty; floor(base × QUALITY_PRICE_MULT × mods)
day.canShip(stack);                                           // price > 0, not a tool/weapon/key
day.addValueModifier((stack, def, by) => def.tags?.includes('tea') && festival ? 1.2 : 1);  // returns Unsub
day.shipment(); day.ledger(); day.categoryOf('pickles');      // 'artisan'
day.isNight();                    // after 19:00 (summer 20:00, autumn 18:30, winter 18:00) or before 06:00
day.minutesUntil(1830);           // game minutes to 6:30 pm (0100 = 1 am tonight); negative if passed
await day.passTime(120, 'You soak until your fingers wrinkle.', { player: ctx.player.id });  // (authority)
```
Flavoured goods (`ItemDef.flavored` + `stack.meta.of`): base = `round(source.price × mult + add)`.
**Perk convention** for the skills system: a SkillDef level `perk` id `sell:<category>:<pct>` or
`sell:tag:<tag>:<pct>` (e.g. `sell:artisan:25`) raises matching items' value for a shipper who `hasPerk` it.
Categories: crop/seed/sapling/animal_product/feed/fertilizer/flower → farming; forage (+ non-stone resource) →
foraging; fish/bait → fishing; artisan/tea/cooked → artisan; ore/bar/mineral/gem/artifact (+ stone) → minerals.

## Actions / signals
| id | args | does (ctx.player) |
|---|---|---|
| `day.ship` | `{slot?, qty?, uid?}` | ships a bag slot (default held) — must be within 3 tiles of a crate (no world: allowed) |
| `day.unship` | `{}` | takes the LAST drop back into the caller's bag (any player; needs room) |
| `day.dismiss` | `{dayIndex}` | marks the caller done with the summary |
| signal `day.openCrate` | `{player, uid}` | opens the crate screen on that player's client |
| signal `day.pass` | `{text, minutes, player?}` | pass-time fade on clients |

Crate behaviour: **interact** opens the screen (bag grid + shared crate + running total + Take back; tap ships the
stack, long-press/right-click ships one, drag onto the crate works). **Use** with a shippable held item drops the
whole stack in (lid pops, item arcs in, coin "+value" tick) — cosmetics come from the crate's replicated state
(`seq/last/lastValue/fx/fy`) via `onStateChange`, so every client sees them.

## The night (authority)
`'day:end'` (priority −100, after other overnight handlers that may still ship): record collapses, total + sell the
crate → `wallet.add(total, 'shipping')`, emit `item:shipped` per stack, ledger the night, build the `report`
(lines by category, total, chimes before/after, tomorrow's forecast, level-ups vs. the dawn snapshot when `skills`
exists, a line of almanac wisdom from LoreDefs of kind `almanac`).
`'day:summary'`: `phase = 'summary'` → every client opens `day.summary`; the gate resolves when every connected player
dismissed, a player leaves (`state:player` / `player:leave`), or after `SUMMARY_TIMEOUT` (90 s). A headless authority
(no `game.ui`) auto-dismisses its local player; debug sessions (`?map=…`, scenarios, scripted runs) dismiss after 4 s
unless `?summary=hold` (the `day-summary` scenario keeps it). `day.presenting()` = morning banner / season card on
screen (quest fanfares wait for it). The crate screen's bag is the menu `itemGrid` (slot ids `bag:<i>`).

## Presentation (local, every client)
- `day.summary` screen: night sky, date board, categories tally one by one (item icons stream in, `day.tick`),
  total counts up → `day.flourish` + sparkles, "Chimes old → new", tomorrow + pride of the crate / level-ups +
  almanac line. First press hurries (×5), second finishes, third dismisses; co-op chips show who is done.
- Morning (`day:start`): season card on day 1 (`ui.icon.season.*`, poetic name, sentence), then the banner (weekday
  ribbon, "Mistbloom 13", weather stamp), festival / birthday toasts, the collapse note ("Posy found you out in the
  fields…": Hollis forest, Garrick Depths, Kesh water, else Posy), the autosave lantern (authority, until
  `save:written`). Guests get a soft fade (the host's clock does the authority's).
- Bed: replaces the players provider's `hooks.onBed` with a prompt showing tomorrow's forecast and who is already
  asleep, then calls `player.sleep`; co-op "Waiting for …" panel with **Get up** (`player.sleep {cancel:true}`).
- Nudges: 22:00 yawn toast, 00:00 warning, from 01:30 a pulsing screen-edge vignette. Collapse: wraps
  `hooks.onCollapse` (thud, shake, blackout until the summary). The players provider applies ALL collapse
  mechanics (−10 % chimes max 250, half energy); this system only shows them.
Sounds registered here unless content defines them: `day.tick day.flourish day.crate day.thud day.morning day.late`.

## Verify
```
npx vitest run src/systems/day      # valuation vs economy.md, crate/unship, 2-player sale + gate, disconnect,
                                    # timeout, 28-day roll-over, no double sale after reload, time helpers
npm run shot -- --params "scenario=day-summary&seed=1" --ready "window.__scenarioDone === true" --wait 4000 --out .scratch/day/s.png
#   stage=crate | summary (default) | morning | season | late | collapse ; add --mobile and touch=1 for phones
```
Debug commands: `ship <item> [qty] [quality]`, `summary` (end the day now), `passtime <min> [text]`.
