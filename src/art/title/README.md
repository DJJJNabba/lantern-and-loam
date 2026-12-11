# art/title — the title diorama

Large palette-indexed backdrop layers + props for the living title scene drawn by `src/systems/title/diorama.ts`.
Geometry shared with the system lives in `layout.ts` (pure data): both the art and the scene read the same ridge
functions, terrace contours, lamp positions, house list and window centres, so lights land exactly on the pixels.

## Sprites
| id | size | anchor | notes |
|---|---|---|---|
| `title.sky.dusk|night|dawn|day` | 64×320 | tl | tileable banded gradients (ordered dither); drawn UNLIT, cross-faded |
| `title.peaks.far` / `.near` | 704×150 / 704×110 | bc | the Grandmother's snow summit; near range in slate with a cedar fringe |
| `title.flank` | 704×150 | bc | terraced flank: stone risers, tea/moss fields, cedar upper slope, stream, switchback path, lamp posts |
| `title.village` | 704×96 | bc | Kettlewick on its stone ledge: slate roofs with upturned eaves, tea tower, glass windows (`windows.lit`) |
| `title.tea` | 704×64 | bc | five receding tea hedgerows |
| `title.wall` | 704×40 | bc | foreground dry-stone wall with a turf lip |
| `title.lantern` | 28×56 ×2 | [14,0] hang point | big paper lantern: frame 0 lit (emissive amber, ring-and-dot crest), 1 unlit; anims `lit`/`unlit` |
| `title.pole` | 36×236 | [30,236] | bamboo pole with an arm; the arm tip is the lantern's hang point |
| `title.lamp` | 5×5 ×4 | c | 0 lit / 1 unlit switchback lamp; 2 lit / 3 unlit village lantern head |
| `title.pane` | 2×2 | c | lit window pane (emissive) |
| `title.firefly`, `title.star` (×3), `title.moon` (×2: disc, halo), `title.streak` | small | c | night life (stars/moon/streak unlit) |
| `title.cloud.0..2`, `title.mist` (×2), `title.horizon`, `title.puff` | soft alpha | c / bc | drifting clouds, mist bands, horizon glow, chimney smoke |
| `title.tuft` (×3) | 18×22 | bc | foreground grass clumps + fern (`meta.sway`) |
| `title.halo` | 48×48 | c | soft amber halo for the UI logo glow pulse |

Layer specs (`LAYERS` in `layout.ts`): `base` = px of the layer bottom above the view bottom, `par` = parallax factor.
Every land layer is `LAND_W` (704) wide so the slow pan never shows an edge on views up to ~640 px wide.

## Rules followed
Palette names only; light from the upper-left; emissive ramps only on light sources (lantern paper, lamps, panes,
fireflies); haze toward distance by dithering into `mist`; soft alpha only for mist, clouds, smoke and halos.

## Verify
```
npx vite-node tools/art-preview.ts -- title. --out .scratch/title/sheet.png --scale 2 --bg dark
npm run shot -- --params "titletime=night&titlefreeze=1" --out .scratch/title/night.png   # the real composite
```
