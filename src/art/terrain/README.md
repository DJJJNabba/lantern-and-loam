# art/terrain — outdoor terrain sets

Owner: art-terrain. Sprites `terrain.<terrainId>` for every outdoor terrain in `src/content/terrains`. Map makers paint
terrain ids; the worldview (`src/engine/worldview/autotile.ts`) picks frames. Decor to scatter on top: `src/art/decor`.

| File | Sprites |
|---|---|
| `ground.art.ts` | grass, grass_lush, dirt |
| `soils.art.ts` | mud, sand, gravel, snow |
| `paths.art.ts` | path_stone (flagstones), path_cobble, path_plank (boardwalk) |
| `water.art.ts` | water, water_lake, water_pond, water_spring, deep_water, tarn_deep, paddy |
| `walls.art.ts` | terrace_wall, cliff, hedge |
| `crossings.art.ts` | stairs_stone, bridge_wood, bridge_wood.ns |
| `shared.ts` | `richTileset` (dual set + edge `deco` hook), `dryStone` (2-axis tiling stones), `stampAt` |

## Frame layouts
**Dual-grid sets** (`meta.autotile = 'dual'`, `meta.variants = n`): frame = `variant * 16 + mask`, corner mask
TL=1 TR=2 BL=4 BR=8. Every variant joins every other variant and every mask (details stay ≥ 1–3 px off the border;
edges come from the shared corner field). Pick the variant by position hash for every mask.

| id | variants | seasonal | season variants | notes |
|---|---|---|---|---|
| terrain.grass | 8 | yes | @spring @autumn @winter | calm meadow: tufts, clover, flower specks, sunlit/shade clumps, long blades; blade tips spill over lower terrain, turf lip below south edges |
| terrain.grass_lush | 8 | yes | @autumn @winter | one step deeper, denser tufts; taller spill |
| terrain.dirt | 6 | yes | @autumn @winter | clods, stone, root, crack; leaf litter / snow patches |
| terrain.mud | 6 | – | – | wet sheen, puddle, footprints |
| terrain.sand | 5 | – | – | wind ripples, shell, grains |
| terrain.gravel | 6 | – | – | fine pebbles; loose stones spill past the edge |
| terrain.snow | 6 | – | – | wind drifts, dry stalks, a buried stone |
| terrain.path_stone / path_cobble / path_plank | 6 | yes | @autumn @winter | pebbles/chips shed past the edge; moss in joints (seasonal); leaf litter; snow in joints + small piles |
| terrain.paddy | 4 | yes | @autumn (stubble) @winter (iced) | shallow water with faint planting ridges; sunken: dark rim on north edge |

**Water sets** (water, water_lake, water_pond, water_spring, deep_water, tarn_deep; 4 variants, dual layout,
`meta.water`): the view draws `variant * 16 + 15` as the water-shader underlay. Open water is deliberately flat:
body tone + sparse caustic flecks (spring: milky turquoise with mineral swirls/bubbles; tarn: near-black with glints).
Edge frames (mask 1–14) carry the shore — earth bank face + dark waterline on north shores, foam line + lighter
shallows elsewhere, pebbles — for an overlay pass over the land (not drawn by the current view; see GAPS).

**Wall sets** (kit `wallSet`, `meta.wall = { rows, mids: 4, cols }`): frame = `row * 7 + col`, cols
`[left, mid0..mid3, right, single]`; pick mid `tx % 4`. Textures repeat every 64 px across and 16 px down, so any
band height joins (worldview `wallRow`: top row 0, last row = foot, middle rows repeat row 1).

| id | rows | content |
|---|---|---|
| terrain.terrace_wall (+@winter) | 3: cap, face, foot | mossy dry-stone, overhanging grass lip with hanging blades, quoin blocks at ends, weeds/ferns/pebbles at the foot; winter: snow on stone shoulders |
| terrain.cliff (+@winter) | 3: cap, face, foot | big chiselled blocks (lit/shaded planes), damp moss, ragged grass rim, scree at foot |
| terrain.hedge (+@winter) | 2: top, face | clipped leafy hedge (leaf ramp → autumn red); winter = evergreen under snow |

Paint walls **at least 2 tiles tall** (1-tall bands show only the cap row). Wall frames are opaque except rounded end
corners, where the ground under shows.

**Crossings** (`single` terrains): frames `0..3` are plain variants (`meta.variants = 4`) that tile in any
arrangement — what the current view draws. Frames `4..18` are an edge-aware layout `meta.grid = { offset: 4, rows: 3,
mids: 2, cols: [left, mid0, mid1, right, single] }`, frame = `4 + row * 5 + col` (same row/col rules as walls): stairs get a turf overhang on the top step, contact shade at the foot,
mossy outer edges and worn centres; bridges get rails, posts, fascia beam and stone sills.
- `terrain.stairs_stone` (+@winter): 8 px steps climbing north (tread, nosing, riser). Use a 2-wide gap through a wall band.
- `terrain.bridge_wood` (+@winter): east–west crossing (boards run N–S; rails on the N/S rows).
- `terrain.bridge_wood.ns` (+@winter): north–south crossing (boards run E–W; rails on the W/E columns). Needs a
  terrain whose `sprite` is this id (see REQUESTS in the art-terrain report).

## Conventions
- Palette names only; no outlines on terrain; light from the upper-left; no baked cast shadows.
- Never add per-tile noise patches to fills (any 16-px-periodic blotch shows the grid — learned on water/paddy/mud).
  Variation comes from clusters placed away from the border, and a minority of variants carrying them.
- Dense textures (gravel, flagstones, cobbles) share one wrapped base across variants; variants only recolour/accent
  away from the border.

## Verify
```
npx vite-node tools/art-preview.ts -- terrain. --out .scratch/<you>/t.png --row season.winter
npx vite-node .scratch/art-terrain/scene.ts -- hill grid [season=autumn] [night] [edges]   # proof scene (art-terrain scratch)
```
