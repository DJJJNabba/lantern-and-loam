# art/depths — the Hollow Stair (owner: art-depths)

Cave terrain, nodes, fixtures, hazards, landmarks and set dressing for the 60 floors / six biomes
(docs/design/depths.md, lore.md §10). Palette names only; light from the upper-left; terrain has no outlines.

| file | sprites |
|---|---|
| `floors.art.ts` | `terrain.cave_floor`, `cave_floor_moss`, `vault_floor`, `cave_floor_crystal`, `cave_floor_ember`, `cave_floor_moonmilk` (dual, 6 variants), `terrain.cave_water` (water set, 4 variants) |
| `walls.art.ts` | `terrain.cave_wall`, `cave_wall_limestone`, `vault_wall`, `cave_wall_mistglass`, `cave_wall_basalt`, `cave_wall_heart` |
| `nodes.art.ts` | `obj.depths.<node>` for all 22 nodes in content/objects/depths_nodes.ts |
| `fixtures.art.ts` | `obj.depths.stairs_down`, `ladder_up`, `waypoint`, `lantern_rack`, `vault_lantern`, `chest`, `boss_chest`, `cave_pool` |
| `hazards.art.ts` | `obj.depths.loose_ceiling`, `drip_slick`, `mist_bank`, `steam_vent`, `ember_crack`, `dream_pool` |
| `landmarks.art.ts` | `obj.depths.gate_dolm`, `obj.depths.deep_door`, `obj.depths.firstflame` (**new ids, no content defs yet**) |
| `decor.art.ts` | `decor.depths.*` (below) |
| `lib.ts` | helpers: `caveTileset`, `caveWallSheet`/`capTile`, `rockBody`, `stamp`, `softBlob`, `anims` |

## Biome looks (one glance)
Cellars = warm brown packed earth, strata walls with blackened timber props, rock-cut shelves, roots.
Galleries = cool wet slate floor, pale flowstone-curtain walls with dripstone teeth, glow-moss (spirit flecks).
Vaults = big square floor flags (calm, soft joints — never the 8 px wall courses), coursed block walls with nine-dot, inward spiral, empty arched lantern niches.
Seams = pale lilac-grey grit with crystal chips, faceted lilac walls with mistglass prisms + faint moonsteel glints.
Embers = polygonal basalt column tops, columnar walls with a glowing root-cord (emissive `ember`), near-black caps.
Deep = milk-white moonmilk floor, indigo shell-curve walls with slow spirit veins.

## Floors (dual grid)
frame = `variant * 16 + mask` (TL1 TR2 BL4 BR8), `meta.variants = 6`. They blend with each other by priority and with
`void` (lit north lip, dark south rim, 3 px ledge face `lip` below south edges = a shelf over the dark).
`terrain.cave_water`: `meta.water`, near-black green body (shader underlay = `v*16+15`), wet-stone north bank.

## Walls — INTERIOR rule (`meta.wall.cap`), not the outdoor band rule
`meta.wall = { rows: 2, mids: 4, cols: [left, mid0..mid3, right, single], cap: 14 }`.
- frames 0–13: face, `row * 7 + col`. Row 0 = upper face with the lit **brow**; row 1 = lower face + **foot**
  (contact shade, rubble). Textures repeat every 64 px. `left` end = inner-corner shade, `right` = crease.
- frames 14–29: **cap** `14 + mask` (bit = neighbour NOT wall: N1 E2 S4 W8): the dark rock top seen from above, lit rims
  on N/W edges, shaded rim on E, a short face on S, small transparent bites on open edges (the floor shows through).
- Worldview rule: wall tile with floor directly south = face row 1, the one above = face row 0, everything else = cap.
  So any wall mass reads cap / face / foot. **Generator: keep ≥ 3 wall tiles above a room's north floor row** (1 cap +
  2 face) and ≥ 1 elsewhere; wall masses of any thickness are fine. 1-tall wall bands show only caps.
- Map-edge walls get rims against the edge (off-map = not wall); pad with extra wall rows if that matters.

## Nodes (`obj.depths.<id>`, 16×16 bc, jars 16×18)
Frames `0..n-1` = variants (`def.variants`). **Cracked state**: staged nodes add frames `n..2n-1` (same variants,
fissured + chipped); `meta.cracked = n` is the offset. Staged = every rock, vein, coal seam, gem and seam node
(hp 3–26: they take ≥ 2 pickaxe hits). The node behaviour's `view()` should return
`{ frame: variant + (hp < maxHp ? meta.cracked : 0) }`. Not staged: `glowmoss_clump` (2), `storage_jar` (3),
`supply_crate` (2). Ore colours: copper orange + verdigris, iron grey + rust, silver white, gold straw, moonsteel
pale blue (emissive), coal black glints. `vein_moonsteel`, `gem_deep`, `gem_seam`, `seam_mistglass`, `seam_ember`,
`glowmoss_clump` carry emissive pixels.

## Fixtures / hazards / landmarks — anims
| id | size | frames / anims |
|---|---|---|
| stairs_down | 16×16, floor | `idle` [0] carved stairwell (3 steps), `reveal` [1,2,3,0] once (dust settles), `sealed` [4] stone slab with Dolm's paw print (floor 30 until `rite.stone`) |
| ladder_up | 16×48 | `idle`/`idle_lit` 3 frames: bamboo ladder in a shaft of daylight (emissive, per-pixel alpha), drifting motes |
| waypoint | 16×30 | `unlit` [0], `lit` [1..3]: Hollen shrine lantern on a nine-dot plinth; dots fill with light when lit |
| vault_lantern | 16×32 | `unlit` [0] dead (soot, cobweb), `lit` [1..3] |
| lantern_rack | 32×32 | `unlit` [0], `lit` [1..3] (always lit per def) |
| chest / boss_chest | 16×16 / 32×24 | `closed`, `open` (lid lifts, once), `opened` |
| cave_pool | 16×16, floor | `idle`: mooring stone carved with the open hand, ripple |
| loose_ceiling | 16×32, floor | `idle` [0], `warn` [1,2], `fall` [3..6] once (ends on rubble) |
| drip_slick | 32×32, floor | `idle` drip ring (alpha sheen) |
| mist_bank | 48×48, overhead | `idle` 4-frame churn, per-pixel alpha fog |
| steam_vent | 16×32, floor | `idle`/`idle_lit` [0,1], `warn` [2,3], `burst` [4,5,6,5] (steam column, alpha) |
| ember_crack | 32×20, floor | `idle`/`idle_lit` [0..3] pulse, `warn` [4,5], `burst` [6,7] |
| dream_pool | 32×32, floor | `idle`/`idle_lit` slow spirit shimmer |
| gate_dolm | 48×48, 3×1 | `closed`, `open` [0..3] once, `opened` (leaves slide into the jambs, stair beyond) |
| deep_door | 48×48, 3×1 | `closed` (nine hollow dots), `awake` (dots glow), `open` once (disc rolls aside), `opened` |
| firstflame | 16×28, 1×1 | `idle`/`lit` steady flame; `meta.light` radius 56 |

## Decor for the generator (`decor.depths.*`, bottom-centre; `detail` = pass `layer: 'detail'`)
| id | size | where |
|---|---|---|
| stalagmite.s / .m / .l | 8×12, 12×20, 16×30 | Galleries (limestone), sparse in Seams/Deep; l = 2 tiles tall |
| stalagmite_earth.s / .m | 8×12, 12×20 | Cellars: earth-brown dripstone with clay bands (**new; dress.ts root_cellars should list them**) |
| stalactite_shadow.a / .b | 18×10 detail | under ceilings in Galleries/Cellars (alpha shadow + drip spot) |
| puddle | 20×8 detail | Galleries near pools |
| glowmoss_patch.a / .b | 16×9, 12×7 detail | Galleries, Deep (emissive) |
| root_tangle | 19×16 detail | Cellars |
| jar_broken.a / .b | 18×13, 16×13 | Cellars, Vaults store-rooms |
| old_tools | 16×19 | Cellars, Seams (abandoned workings) |
| tally_cords | 16×16 | on the floor row under a north wall face with `dy: -12`; Cellars/Vaults |
| mushrooms_bone.a / .b | 16×13, 16×12 | Cellars, Galleries, Deep |
| crystal_shards.a / .b | 16×14, 14×14 | Seams (a), Deep (b, violet) |
| basalt_column | 16×30 | Embers (2 tiles tall; mark the tile solid if used as an obstacle) |
| ember_roots | 23×11 detail | Embers (emissive) |
| carved_pillar | 16×40 | Vaults halls (2–3 tiles tall; the generator should block its tile) |
| inscription_slab.a / .b | 16×22 | Vaults, Deep |
| fallen_lantern | 18×13 | Vaults |
| rubble.a / .b | 16×10 | anywhere (a grey, b basalt) |

## Verify
```
npx vite-node tools/art-preview.ts -- terrain.cave terrain.vault obj.depths decor.depths --out .scratch/<you>/d.png --bg dark --anim
npx vite-node .scratch/art-depths/scene.ts -- all|cellars|drip|vaults|seams|embers|deep   # real worldview, lit | dark
```
art-preview ignores per-pixel alpha (fog, steam, sheen, shafts look opaque there); the scene script shows them right.
