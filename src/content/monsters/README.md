# content/monsters: Hollow Stair creatures

Owner: `depthsdata`. Full design: `docs/design/depths.md` §4–5 and §10.

## Files
- `depths_upper.ts`: 12 regulars for floors 1–30 (Root Cellars, Drip Galleries, Lantern Vaults).
- `depths_lower.ts`: 12 regulars for floors 31–60 (Mistglass Seams, Ember Roots, Sleeping Deep).
- `depths_bosses.ts`: 6 bosses (`ai: 'boss'`), plus the named export `BOSS_SCRIPTS` with arena, three attacks
  (windup/active/recover/cooldown), phase change, adds, reward and flag.
- `_combat.ts`: not loaded as content. `COMBAT` constants, `damageDealt`, `damageTaken`, `expectedDps`.

## Usage
```ts
import { COMBAT, damageTaken } from '@/content/monsters/_combat';
import { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
const m = game.content.monsters.get('stone_crab');
const hurt = damageTaken(m.damage, playerDefense);
const script = BOSS_SCRIPTS[String(game.content.monsters.get('fogwright').aiProps?.script)];
```

## Conventions
- `ai` is one of `wander | chase | hop | ranged | burrow | swoop | charge | haunt | boss`. The `aiProps` each one
  reads are listed in depths.md §10.1. Every regular has `telegraph` ≥ `COMBAT.minTelegraph` (0.35 s).
- `spawn` entries use `biome` ids from `content/biomes` and/or `floors`. Bosses spawn on `[10,10]` … `[60,60]`.
- Every drop references an item from `content/items/depths_*.ts` or a wild-agent id
  (`stone`, `coal`, `clay`, `fiber`, `wood`, …).
- Monster sprite ids default to `monster.<id>`.

## Verify
`npx vitest run tests/content/depths.test.ts`
