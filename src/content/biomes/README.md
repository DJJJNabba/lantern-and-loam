# content/biomes: Hollow Stair biomes

Owner: `depthsdata`. Full design: `docs/design/depths.md` §1, §8 and §9.

## Files
- `depths.ts`: six `BiomeDef`s covering floors 1–60, ten each: `root_cellars`, `drip_galleries`, `lantern_vaults`,
  `mistglass_seams`, `ember_roots`, `sleeping_deep`. `gen` holds the generator tuning; its keys are documented in
  the file header.
- `_loot.ts`: not loaded as content. `CHEST_TABLES` (per biome), `STAIR_RULES`, `WAYPOINT_RULES`, `DEFEAT_RULES`.

## Usage
```ts
import { CHEST_TABLES, STAIR_RULES } from '@/content/biomes/_loot';
const biome = game.content.biomes.all().find((b) => floor >= b.floors[0] && floor <= b.floors[1]);
const hazards = String(biome.gen?.hazards ?? '').split(',').filter(Boolean); // object ids
const sealed = biome.gen?.sealedUntil && !game.flags.has(String(biome.gen.sealedUntil));
```

## Conventions
- `floor` and `wall` are terrain ids. The new ones the Depths need are listed in depths.md §10.6.
- `gen.hazards` lists object ids defined in `content/objects/depths_features.ts`.
- Floor 10·k is a boss floor. Waypoints are on every multiple of 5. Floors 31+ require `rite.stone`.

## Verify
`npx vitest run tests/content/depths.test.ts`
