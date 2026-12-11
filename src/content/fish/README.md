# src/content/fish — fish data (owner: wilddata)

Registers 48 `FishDef`s into `content.fish`. Full field guide: `docs/design/wilds.md`.

| File | Loaded? | What |
|---|---|---|
| `_roster.ts` | no (imported) | `FISH_ROSTER`: one row per fish = FishDef + name/price/description/regions/lore. `fishItem(row)`, `fishDef(row)`, `fishTags(row)`. Time-window presets `T`. |
| `_tables.ts` | no (imported) | `TRAP_TABLE` (8 bamboo-trap catches) and `JUNK_TABLE` (6 junk), each row `{ id, waters, weight, ... }`. |
| `roster.ts` | yes | default export: `FISH_ROSTER.map(fishDef)`. |

Items for all rows are registered by `src/content/items/wild_fish.ts`, so a fish's item and FishDef can never drift.

## Use (fishing system)
```ts
import { TRAP_TABLE, JUNK_TABLE } from '@/content/fish/_tables';
const candidates = game.content.fish.filter((f) =>
  f.waters.includes(water) && (!f.maps || f.maps.includes(mapId.split(':')[0])) &&
  (f.seasons === 'all' || f.seasons.includes(season)) &&
  (!f.time || f.time.some(([a, b]) => now >= a && now < b)) &&
  (!f.weather || f.weather.includes(weather)) && level >= (f.minSkill ?? 0));
```
Water kinds: `river`, `lake`, `pond`, `spring` (hot spring), `paddy`, `cave`, `tarn_deep`. Patterns: `steady`,
`darter`, `diver`, `leaper`, `bulldog`, `phantom`. Bait/tackle effect ids: wilds.md §2.4.

## Conventions
- Fish id = item id, snake_case, stable. Add a fish by adding one row to `_roster.ts`.
- Descriptions: one sentence, one sensory detail. Legendary rows carry `lore`.

## Verify
`npx vitest run tests/content/wild.test.ts`
