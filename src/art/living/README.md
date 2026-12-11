# art/living — small sprites for the living-world system (owner: living)

`props.art.ts` (ASCII sprites, palette names only). Used by `src/systems/living`; free for anyone.

| id | size | frames | anchor | use |
|---|---|---|---|---|
| `living.px` | 1×1 | 1 | top-left | white pixel, tinted + scaled into lines (fishing line) |
| `living.float` | 5×6 | 2 (`idle` bob) | centre | fishing float |
| `living.broom` | 9×14 | 2 strokes | bottom-centre | sweeping |
| `living.book` | 8×6 | 2 (page turn) | centre | reading / study |
| `living.cup` | 5×5 | 1 | centre | tea (drink, serve, brew) |
| `living.bowl` | 7×5 | 1 | centre | noodles (eat, stir) |
| `living.can` | 9×7 | 2 (level, tipped) | centre | tending plants |
| `living.board` | 12×8 | 1 | bottom-centre | board game on a cloth |
| `living.paper` | 7×5 | 1 | centre | writing, letters, painting |
| `living.butterfly` | 7×5 | 4: white open/closed, amber open/closed (`white`, `amber`) | centre | farm life |
| `living.bee` | 4×3 | 2 (wing blur) | centre | bees |
| `living.crow` | 14×12 | 0 stand, 1 peck, 2 hop, 3 wings up, 4 wings down (faces right) | bottom-centre | dawn crow |
| `living.puddle` | 24×10 | 3 variants, `meta.layer: 'ground'` | centre | after-rain decals (drawn on `detail` with alpha) |

Verify: `npx vite-node tools/art-preview.ts -- living. --out .scratch/living/props.png --scale 8 --bg grass`
