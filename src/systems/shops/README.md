# systems/shops — shops, counters, forge services

System id `shops` (`game.systems.get('shops')`, API `ShopsApi` + members merged in `index.ts`). Reads `ShopDef`s
from `src/content/shops/**` (schema `src/core/schema/craft.ts`). Screen id `shop`.

## Reach (fix-coop, QA-COOP-01)
`shops.visit` needs the customer AT the shop (co-op): near a counter run / stall marked with the shop, a `shop.<id>` zone,
a counter spot of the hours table (≤ 4 tiles), beside the keeper or a substitute (talk → "Shop"), or on the venue of its
running festival (`core.atShop`). The client's `at` is only a hint. Every later action (`buy/sell/buyback/eat/upgrade/
collect/geode`) re-checks the visit: same map, ≤ 6 tiles from where it began, still open. API for other counters:
`shops.requireVisit(shop, player)` (throws a readable ActionError) and `shops.atShop(shop, player)` — `ranch.buy` uses it
for the pasture. Mouse fix: list rows / steppers draw their panels before `f.hit` (a panel's blocking rect swallowed clicks).

## State (all JSON stores, authority-mutated)
| Store | Kind | Contents |
|---|---|---|
| `shops` | shared | `day`, `salt` (today's roll seed), `sold[shop][item]` (reset every morning), `seen[shop][item]` (day first offered → "NEW" mark), `festivals[]` (active, from `festival:start/end`) |
| `shops.player` | per player, private | `visit {shop, day, map?, spot?, buyback[]}` (one counter visit; buy-back shelf), `forge` (tool at Hale's: `{tool, to, started, ready, shop, notified}`) |

## Actions (handlers use `ctx.player` and re-validate everything)
`shops.visit {shop, at?}` (open check incl. keeper at `at`; starts a visit — every other action needs one, today, on
the same map) · `shops.buy {shop, item, qty}` (offer exists for this player, daily stock, bag room → clamps qty,
shared wallet `spend` → no overspend; recipes `recipe:<id>` call `crafting.learn`) · `shops.sell {shop, slot, qty}`
(`buys.match`, quality × mult; goes to the buy-back shelf) · `shops.buyback {shop, index, qty?}` · `shops.eat
{shop, item}` (`eatHere` shops) · `shops.upgrade {shop, slot}` / `shops.collect {shop}` (service `upgrade`) ·
`shops.geode {shop, slot}` (service `geodes`). Errors are `ActionError`s with friendly text. Events: `item:bought`,
`item:sold`, `item:eaten`, `item:crafted` (collected upgrade). A visit stays valid 30 game minutes past closing
(`CLOSING_GRACE`) — shops close kindly; after that the screen shows "closed, come back tomorrow" + Leave.

## Opening rules
`status(shop, at?)` → `{ open, reason, line }`. Closed when: `ShopDef.closed` weekday, outside `ShopDef.hours`
(± `ShopExtras`: lunch `breaks`, per-weekday `days`, per-`seasons` hours), `openWhen` condition fails (night market
needs flag `lantern.craft`), a `festival_<fid>` shop outside its festival, an override says so, or the keeper (or a
`substitutes` villager) is not at the counter (`npc.isAt(keeper, map, spot)` or `spot.2`, or within 4 tiles of the
spot). Lenient: no `npc` system, unknown npc, or counter map not in content → staffed. Without `at`, the built-in
`counters` table (cast.md) is used. Built-in extras live in `hours.ts` (`SHOP_EXTRAS`); add more with
`registerHours(shop, extras)`.

**Stock**: each `ShopEntry.when` is evaluated per player; `chance` inside it is rewritten to a keyed roll
(`shops.roll`, hash of today's salt + entry) so rotating stock (Fen's cart, night market) is stable all day and
identical on every client. `stock` = units per day, shared by all players. Unknown item ids are skipped (logged).

## Map makers: marking a counter
```ts
m.object('furn.shop_counter', 3, 4, { shop: 'pantry', spot: 'counter' });   // any tile of a connected counter run
m.zone('shop.forge', { x: 10, y: 5, w: 5, h: 1 }, { spot: 'counter' });       // or a zone in front of the counter
m.spot('counter', 3, 3);                                                      // where the keeper stands (cast.md)
```
Interact on the counter (or in the zone) → the shop opens for that player (signal `shops.open`), or a polite line
with the hours is shown. `furn.shop_counter` / `furn.tasting_counter` carry `behavior: 'shop_counter'` (prompt "Shop"
when the run, or a `shop.<id>` zone on a customer tile next to it, names a shop) so taps on touch interact; a
`world.onInteract` tile handler covers zones without counters. The screen closes if the player leaves the map.
`offerFor(npc)` is non-null only when the shop is open AND that villager is the one at its counter. A keeper away on
a scheduled errand shows "Back at H:MM" (from `npc.planOf`), not "nobody is minding the counter".

## API
```ts
const shops = game.systems.get('shops');
shops.open('forge');                                   // visit + screen (polite line if closed)
await shops.openAt('forge', { map: 'int.smithy', spot: 'counter' }, { tab: 'Tools' });
shops.isOpenNow('fen_cart'); shops.status('pantry').line;
shops.offerFor('hale');                                // npc system: { shop, label: 'Shop' } when serving -> first choice
shops.registerService(['carpentry'], { id: 'build', label: 'Build', draw(f, ctx) { ... } });
shops.registerOverride((def) => def.id === 'festival_first_flush' ? { open: true, priceMult: 0.9 } : null);
shops.offers('pantry'); shops.sellPrice('pantry', stack); shops.forgeJob();
```
**Services (extension point).** A `ShopServiceTab` `{ id, label, order?, available?(ctx), draw(f, ctx) }` adds a tab
to the shop screen. `ctx.layout.list` (left panel), `.detail` (right card), `.action` (button slot); `ctx.call(action,
args)` (errors flashed), `ctx.say(line)` (keeper speech tag), `ctx.flash`, `ctx.fly(itemId, x, y)` (icon hops into the
bag), `ctx.row(...)` (themed list row), `ctx.state` (per-open scratch). Register your own action for the effect and
validate the shop offers the service there. Built-in: `upgrade` + `geodes` at `forge` (and `geodes` at `lodge`),
`bath` hook at `inn` (shows the cold-springs note), `tasting` hook at `teahouse`. Carpentry (buildings) and pasture
(livestock) are left for their agents.

## Wave 5 additions
- **Recipe cards**: every recipe with `unlock.shop: '<id>'` is appended to that shop as `recipe:<id>` at
  `RECIPE_CARD_PRICE` (content/shops/_recipe_cards.ts), stock 1/day, unless the ShopDef lists it.
- **Night Market stalls** (`night-market.ts`): with `lantern.craft`, on the market's trading weekdays the authority
  puts a `struct.stall_*` (state `shop: 'night_market'`) on each `night_market.pitch.<n>` zone of Kettlewick every
  morning and removes them on other days. A tap on a stall opens the market.
- **Prompt**: "Shop" for counters/zones goes through `players.registerPrompt` (priority 24); the old `update()`
  bubble is only a fallback without the players registry.
- **Sale perks** at counters: `core.sellUnit(def, stack, by)` × `skills.saleMultiplier(by, def)`; Tea Master gets
  ×1.2 over the crate for tea at the teahouse. The carpentry counter stays open while Ilka builds (building override).

## Forge
`TOOL_UPGRADES` (src/content/items/tools.ts): pick a tool in the bag → bars + chimes → the tool is taken; ready after
`days` mornings (toast "Your Copper Hoe is ready at the forge." on that morning / on join); collect at the counter.
One tool at a time per player. Stone eggs: `GEODE_TABLES` (depths_minerals.ts), 25 chimes each, hammer + reveal;
relic rolls reroll once flag `archive.donated.<relicId>` is set (almanac/archive agent: please set it on donation).

## Screen
Keeper portrait (`portrait.<keeper>` `neutral`/`happy`, lettered card fallback) + rotating `greet` line; Buy list
(icon, name, price — vermilion when unaffordable, `n left today`, NEW / season leaf / rotating star marks), detail
card (description, facts, "You own N"), stepper (hold to accelerate, ×5 ×10 Max), Buy (coin sfx, icon hops into the
bag); Sell grid (shop-bought items bright with their price, others dimmed), second tap to confirm ≥ 500 or superb+,
buy-back shelf; ticking wallet plaque; "Eat here" on the inn. Opening sfx `ShopExtras.openSfx` (Fen's bell).

## Verify
```
npx vitest run src/systems/shops                                 # pricing, hours, rolls, stock reset, 2-player wallet, bag, sell, forge, geodes
npm run shot -- --out .scratch/shops/buy.png --params "scenario=shop-buy" --wait 4000
npm run shot -- --mobile --out .scratch/shops/sell-m.png --params "scenario=shop-sell&touch=1" --wait 4000
npm run shot -- --out .scratch/shops/up.png --params "scenario=shop-upgrade&step=ready" --wait 4000   # also &tab=Eggs
```
Test room `dev.shop` (src/content/maps/dev_shop.ts) registers the test shops `dev_general` and `dev_forge`.
Debug: `shop <id> [tab]` visits a shop from anywhere (hours apply); `shop` lists ids.
