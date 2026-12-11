# art/decor — scatterable decorations

Owner: art-terrain. Non-interactive `decor.*` sprites for `MapBuilder.decor` / `scatterDecor` (see `src/core/world.ts`).
Bottom-centre anchor. `meta.sway` = default wind sway; `meta.seasonal` = recoloured by the season rows;
`meta.layer: 'detail'` = a flat ground decal (pass `layer: 'detail'` so it is drawn under y-sorted sprites).

| id | size | notes |
|---|---|---|
| decor.tuft.a / .b / .c | 12×7, 16×6, 7×5 | grass tufts, seasonal, sway |
| decor.tall_grass (+@winter) | 16×18 | tall clump with seed plumes; winter = dry stalks, snow at the foot |
| decor.wildflowers.pink / yellow / white / violet / blue (+@autumn @winter) | 16×13 | spring/summer clumps; autumn seed heads; winter dry stalks with snow |
| decor.dandelions (+@autumn @winter) | 14×15 | two flowers + a seed clock |
| decor.clover | 18×8 | detail decal, one white clover flower |
| decor.moss_patch | 18×9 | detail decal, mossy cushions |
| decor.reeds | 16×22 | bamboo ramp, two tassels, sway 1.6 |
| decor.cattails | 16×24 | strap leaves + brown heads |
| decor.pebbles.a / .b / .c | 14–16 × 8–9 | outlined ¾ pebbles (b/c include a slate stone) |
| decor.fallen_leaves | 18×11 | detail decal (autumn colours, not seasonal) |
| decor.twigs | 16×9 | detail decal |
| decor.mushroom_ring | 32×22 | 7 mushrooms on a lusher ring of grass (seasonal grass) |
| decor.snow_drift | 24×13 | winter |
| decor.puddle | 24×12, 3 frames | rain; anim `ripple` (frames 0,0,1,2 @ 6 fps); detail decal |
| decor.lily_pads / decor.lily_pads.flower | 20×13 | on water, detail decal; one pink water-lily |
| decor.stepping_stones | 32×16 | three flat mossy stones on a diagonal (water or grass) |

`decor.fern` and the shrubs (`decor.shrub.*`, `decor.bamboo_shoots`) are provided by `src/art/flora/decor.art.ts`.
Seasonal advice for map makers: scatter flowers spring/summer only if you build per-season decor; otherwise the
`@autumn`/`@winter` variants keep them plausible all year.

Verify: `npx vite-node tools/art-preview.ts -- decor. --out .scratch/<you>/d.png --scale 6 --bg grass`
