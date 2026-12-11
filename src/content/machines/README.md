# content/machines — tea-craft and artisan machines

Owner: farmdata. Chains and prices: `docs/design/economy.md` §5 (tea) and §7 (artisan).

## What is here
- `_data/row.ts` — `MachineRow` (MachineDef + ObjectDef + placing ItemDef), `proc()` helper, and the
  **process selection contract** (read it if you implement the machine system).
- `_data/tea.ts` — withering rack, rolling table, oxidation basket, firing pan, stone tea mill, tea cellar shelf.
- `_data/artisan.ts` — pickling crock, preserves pot, fermenting cask, vinegar jar, miso vat, cheese press, churn,
  oil press, loom, drying rack, grain mill, rice polisher, bee hive (producer), incense roller, seed sorter,
  furnace, charcoal kiln.
- `tea.ts`, `artisan.ts` — MachineDefs. ObjectDefs: `objects/farm_machines.ts`; items: `items/farm_machines.ts`.

## Ids
Object/machine id `machine.<item>`; placing item `<item>` (category `craftable`, `places: 'machine.<item>'`).

## Contract for the machine system (summary)
1. Try processes in array order; first match on input (id or tag, qty), extras in bag, and `when` wins.
2. `keepQuality` copies the input quality. `flavor` sets `meta.of` = input id (name/price from `ItemDef.flavored`).
3. `props.pick === 'elapsed'` (oxidation basket): start the longest process; on collect give the longest one whose
   `minutes` ≤ elapsed (none → return input).
4. `props.producer` (bee hive): input-less timed output, honey flavoured by the nearest grown `flower` crop.
5. `fuel` is consumed once per process (firing pan: 1 wood; furnace: 1 coal).

## Verify
`npx vitest run tests/content/farm.test.ts` — checks every input/extra/output id resolves.
