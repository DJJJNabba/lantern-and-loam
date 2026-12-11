# content/shops — every shop and festival stall

Owner: craftdata. Tables and reasoning: `docs/design/crafting.md` §6. Hours: `docs/design/cast.md` "Shop hours".

## Files
- `village.ts` — `pantry`, `forge`, `carpentry` (furniture catalogue rotates in three weekday sets), `teahouse`,
  `fishmonger`, `apothecary`, `noodles` (Maribel's cart under the crane, 09:30–20:00, shut Wed; counter = the cart
  `struct.stall_festival` at kettlewick 48,44 + zone `shop.noodle_cart`, keeper spot `square.noodle_stall`).
- `outskirts.ts` — `pasture`, `lodge`, `inn` (dish of the day), `fen_cart` (Tue/Sat, daily-chance rarities),
  `night_market` (Fri 18–24 after `lantern.craft`).
- `festivals.ts` — `festival_<id>` for the eight festivals (set `FestivalDef.shop` to these ids).
- `_lib.ts` — helpers + the conventions below. `_recipe_cards.ts` — `RECIPE_CARD_PRICE`. `_forge.ts` —
  `FORGE_COMMISSIONS`, `GEODE_CRACK_PRICE`.

## Conventions the shop system must follow
- `hours` in minutes since midnight; `closed` weekdays 0 = Mon … 6 = Sun. Keeper must also be at the counter
  (`npc.isAt`) — that covers lunch breaks and short days the single window cannot express.
- `ShopEntry.when` is evaluated once per day at restock on the authority (`chance` = daily rotation); `hearts` /
  `skill` are checked for the browsing player. `stock` = units per day, shared by co-op players.
- Price = `entry.price ?? item.buyPrice ?? item.price * 2`. No entry sells below the item's ship price (tested).
- `buys.match` selectors (`category:x`, `tag:x`, item id) × `mult` × quality-adjusted sell price.
- Recipe cards: list every recipe whose `unlock.shop === shop.id` at `RECIPE_CARD_PRICE[recipe.id]`; buying calls
  `crafting.learn(buyer, id)`; hide once known.
- Services (not stock): forge tool upgrades (`TOOL_UPGRADES`, items/tools.ts), forge commissions (`_forge.ts`), geode
  cracking at forge and Lodge, buildings at the carpenter (BuildingDef), livestock at the pasture (AnimalDef).
- Custom condition `depths.deepest_at_least` (args = floor) gates Lodge weapons; the delving system registers it.

## Verify
`npx vitest run tests/content/craft.test.ts`
