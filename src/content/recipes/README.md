# content/recipes — cooking, brewing and crafting

Owner: craftdata. Design, full tables, unlock curve, buff catalogue: `docs/design/crafting.md`.

## Files
- `cooking.ts` (kind `cook`, station `kitchen` or `campfire`), `brewing.ts` (kind `brew`, station `tea_table`) — built
  from `_data/kitchen.ts` and `_data/teapot.ts`, where each row is BOTH the ItemDef (via `items/food_*.ts`) and its
  RecipeDef. Add a dish by adding one row.
- `crafting_farm.ts` (machines, irrigation, scare, tappers, fish trap, fertilizer), `crafting_home.ts` (stations,
  storage, fences, paths, lanterns, yard decor, furniture), `crafting_supplies.ts` (paper, bait, tackle, recycling,
  fuel, remedies, Depths gear, charms, festival crafts).
- `_data/lib.ts` — `U` unlock shorthands, `ing()`, `craft()`, `foodItem()`, `foodRecipes()`.

## Contract for the crafting system
- Recipe id = output item id; alternates are `<output>_<variant>` (e.g. `rich_loam_ash`).
- `unlock`: fields are **alternatives — any one teaches it**. `default` known at start; `skill` on level-up (also listed
  in the SkillDef); `hearts` on reaching the bond; `shop` = recipe card sold there (price `shops/_recipe_cards.ts`);
  `flag` when the shared flag is set; `quest` on completion.
- `station` omitted = hand-craft anywhere. `campfire` recipes can also be made at a kitchen.
- Tag ingredients (`{ tag, qty }`) accept any item with that tag; prefer the cheapest stack, let the player swap.
- Output has no quality. Emit `item:crafted` (`kind` craft|cook|brew). Only brewing gives xp (Teacraft 3 per brew).
- Food buffs: one food set + one drink set active at a time (a new one replaces the old of the same kind).

## Usage
```ts
const r = game.content.recipes.get('kettle_buns'); // { kind: 'cook', station: 'kitchen', output: { id, qty: 4 }, ... }
game.systems.get('crafting').knows(player, r.id);
```

## Verify
`npx vitest run tests/content/craft.test.ts` (ids resolve, stations/unlocks valid, every craftable has a source,
cooking never loses money, skills match recipe unlocks).
