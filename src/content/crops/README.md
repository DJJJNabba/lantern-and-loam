# content/crops — farm crops, tea cultivars, berry bushes

Owner: farmdata. Balance model: `docs/design/economy.md`.

## What is here
- `_data/` (ignored by the loader) — the **single source of truth**: one `CropRow` per crop =
  CropDef + seed ItemDef + produce ItemDef. Files: `rows-spring.ts`, `rows-summer.ts`, `rows-autumn-winter.ts`,
  `rows-special.ts` (glasshouse + rare), `rows-perennial.ts` (6 tea cultivars, 3 berry bushes), `row.ts` (builders).
- `annual.ts` — 44 annual CropDefs. `perennial.ts` — 9 `bush` CropDefs.
- Items are generated in `src/content/items/farm_crops.ts` from the same rows.

## Conventions others can rely on
- Seed id is always `<cropId>_seeds`; `seed.plants === cropId`. Produce id = crop id, except `lotus → lotus_root`,
  `goldthread_crocus → saffron`, and tea cultivars (`tea_* → tea_leaf*` grade items).
- `seasons: []` + crop tag `glasshouse_only` = grows only in the glasshouse (any season).
- Crop tag `needs_light` (Night Jasmine): grows only on tiles lit by a lantern at night.
- `bush` crops survive all seasons, grow in any season, but only ripen/regrow in their listed seasons. Never need water.
- `log` crops are planted into a placed `farm.mushroom_log` object (see objects/farm_equipment.ts), never need water.
- `mist` > 0 = benefits from mist days; Cloudmelon has −0.3.
- Seed sell price ≤ 40% of one produce (prevents a Seed Sorter money loop).

## Usage
```ts
import { ALL_CROP_ROWS, produceId, seedId } from '@/content/crops/_data';
const cabbage = game.content.crops.get('cabbage'); // CropDef
```

## Adding a crop
Add a row to the right `rows-*.ts` file (one-sentence descriptions with one sensory detail), then run
`npx vitest run tests/content/farm.test.ts` and `npx tsx .scratch/farmdata/econ.ts` (if present) to check its
g/tile/day lands in the right band (economy.md §1).
