# src/content/forage — forage spawn rules (owner: wilddata)

`wild.ts` registers 37 `ForageDef` rules into `content.forage` covering 33 items (items live in
`src/content/items/wild_forage.ts` and `wild_trees.ts`). Field guide, budgets and respawn rules:
`docs/design/wilds.md` §3.

## Conventions
- Rule id = item id, or `item@suffix` when one item has several rules (`dewcap@glade`, `snowroot@paddies`).
- `where` = region ids (`farm`, `village`, `forest`, `lake`, `springs`, `ruins`, `pass`, `grove`, `pasture`,
  `paddies`) or a map id (`spirit_glade`). Match a map if its id OR its `MapDef.region` is listed.
- `object`: `forage.pickup` (default look), `forage.dig_spot` (roots, shoots), `forage.glow` (lit at night). Defined
  in `src/content/objects/wild_forage.ts`; the forage system stores the item id in `obj.state.item`.
- `when` uses standard `Condition`s: mist `{ weather: 'mist' }`, night `{ time: [1200, 1560] }`, after rain
  (`custom: 'rained_yesterday'`, to be registered by the conditions owner).

## Use
```ts
const rules = game.content.forage.filter((r) =>
  (r.where.includes(map.def.region ?? '') || r.where.includes(map.def.id)) && r.seasons.includes(season) &&
  (!r.when || game.conditions.test(r.when)));
```

## Verify
`npx vitest run tests/content/wild.test.ts`
