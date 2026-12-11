# art/farmobjects — machines, irrigation, fences, paths, yard props

Owner: art-farmobjects. Sprites for every object in `content/objects/farm_machines.ts`, `farm_equipment.ts`,
`yard_fences.ts` and `yard_props.ts` (the last two, and `content/items/yard.ts`, are also owned here).
All sprites: palette-indexed, bottom-centre anchor at the footprint's bottom-centre, coloured outline, light from
the upper-left. `_lib.ts` holds shared helpers (not an art module).

| File | Sprites |
|---|---|
| `tea.art.ts` | withering_rack, rolling_table, oxidation_basket, firing_pan, stone_mill, tea_cellar_shelf |
| `artisan.art.ts` | pickling_crock, preserves_pot, fermenting_cask, vinegar_jar, miso_vat, cheese_press, churn, oil_press, loom, drying_rack |
| `utility.art.ts` | mill, rice_polisher, bee_hive, incense_roller, seed_maker, furnace, charcoal_kiln |
| `irrigation.art.ts` | farm.flume, farm.flume_gate, farm.drip_head, farm.paddy_sluice, farm.scare_chime, farm.bronze_scare_chime, farm.mushroom_log |
| `fences.art.ts` | fence.bamboo/wood/stone/rope, gate.bamboo/wood |
| `paths.art.ts` | path.stepping_stone/gravel/plank/flagstone/brick |
| `yard-work.art.ts`, `yard-decor.art.ts` | the 23 `yard.*` props |

## Machines — `obj.machine.<id>` (23 sprites, 6 frames each)
Frame layout is identical for every machine (and for `obj.yard.compost_bin`):

| anim | frames | fps | shows |
|---|---|---|---|
| `idle` | [0] | 1 | empty / cold |
| `working` | [1, 2, 3] | 2–6 | motion: steam, turning crank/handle, plunging dasher, bubbling, ember flicker, bees, smoke |
| `done` | [4, 5] | 2 | product visible (lid ajar, heap, bar, cloth bolt) + the **ready pennant** (small vermilion flag, flutters) |

Machine behaviour `view()` should return `{ anim: 'idle' | 'working' | 'done' }`. `meta.machine` repeats the layout.
Sizes: 16 wide (1×1) and 18–28 tall; `tea_cellar_shelf` and `loom` 32×30/32×26 (2×1); `mill` 32×40 (2×2).
Glowing machines draw embers with the emissive `ember` ramp in `working` (firing_pan, preserves_pot, furnace,
charcoal_kiln) and keep a dim glow in `done` where it makes sense; their `meta.light` suggests the LightCmd
(the ObjectDef `light` is authoritative). Products are drawn generically (one look per machine); for per-item
results draw the item icon as an `ObjectView.extras` bubble on top.

## Irrigation (connects group `flume`, frame = mask N=1 E=2 S=4 W=8)
| id | size | frames |
|---|---|---|
| `obj.farm.flume` | 16×16 (floor) | `0..15` DRY by mask · flowing `16 + phase*16 + mask` (phase 0..3) · anims `flow.<mask>` (4 f, 6 fps) |
| `obj.farm.paddy_sluice` | 16×16 (floor, stone-lined) | same layout as the flume |
| `obj.farm.flume_gate` | 16×16 (floor) | `0..15` open+dry · `16..31` CLOSED (`16+mask`) · `32 + phase*16 + mask` open+flowing · anims `flow.<mask>` |
| `obj.farm.drip_head` | 16×22 (object) | `0..15` dry · `16 + phase*16 + mask` flowing (droplet crown) · anims `flow.<mask>` |

Chosen convention (one sprite id, not a second id): the default `frame = mask` already shows the DRY state, so a
broken link needs no work; when a segment carries water the flume behaviour returns `{ anim: 'flow.' + mask }`
(gate closed: `{ frame: 16 + mask }`). `meta.flowBase` / `meta.closedBase` / `meta.flowPhases` give the offsets.
The bright water dashes travel east along rows and south along columns with a period of 8 px, so runs are seamless.
Supports: crossed sticks under E-W runs, side legs under N-S runs.

`obj.farm.scare_chime` / `obj.farm.bronze_scare_chime`: 16×32, 3 frames (0 rest, 1 swing left, 2 swing right),
anims `idle` [0] and `ring` [0,1,0,2]; `meta.sway: 1`; a glint on a shell/bell. `obj.farm.mushroom_log`: 16×14, one frame.

## Fences and gates (connects group `fence`)
`obj.fence.<bamboo|wood|stone|rope>`: 16×24, frame = mask. Fences and gates share the group so gates link any
material. Each piece draws its own W/E half-rails and its N rail; the S neighbour draws the rail up to it.
`fence.stone` is a low dry-stone wall (continuous body, mossy capstones).
`obj.gate.<bamboo|wood>`: 16×24, 32 frames: `mask` = closed, `16 + mask` = open. Orientation from the mask:
E or W neighbour (or none) → across an E-W run; only N/S → across a N-S run. Behaviour `gate`, state `{ open }`,
view `{ frame: mask + (open ? 16 : 0) }`, not solid while open.

## Paths (connects group `path`, layer floor)
`obj.path.<stepping_stone|gravel|plank|flagstone|brick>`: 16×16, frame = mask. Connected sides run to the tile
edge (textures repeat every 16 px); free sides get rounded corners and a soft dark south lip. No silhouette outline.
Planks lie across the direction of travel (N-S runs → horizontal boards).

## Yard props (`obj.yard.<id>`)
| id | footprint | sprite | frames / anims |
|---|---|---|---|
| shipping_crate | 2×1 | 32×24 | 0 closed · 1 ajar · 2 open; `idle`, `open` (0→2, no loop), `close`, `opened` |
| well | 2×2 | 32×40 | decorative (the real well is a building) |
| sign | 1×1 | 16×21 | — |
| scarecrow_post | 1×1 | 16×32 | `meta.sway` |
| hay_bale, barrel, crate_stack, wood_pile, tool_rack, kennel, bee_skep_decor, stone_basin | 1×1 | 16×13–24 | — |
| feed_trough | 2×1 | 32×16 | `empty` [0], `full` [1] |
| water_trough | 2×1 | 32×16 | `full` [0,1,2] shimmer, `empty` [3] |
| compost_bin | 1×1 | 16×20 | machine layout: `idle`, `working` (steam), `done` (+pennant) |
| cart, bench, trellis_arch | 2×1 | 32×24 / 32×16 / 32×40 | trellis: `seasonal`, `@autumn`, `@winter` variants |
| picnic_mat | 2×2 floor | 32×32 | — |
| flower_box | 1×1 | 16×14 | `seasonal` + `@autumn`, `@winter` variants |
| bird_bath | 1×1 | 16×18 | `idle` [0,1] water glint |
| campfire | 1×1 | 16×18 | `unlit`/`idle` [0], `lit` [1,2,3] 6 fps (amber/ember emissive), `meta.light` |
| wind_chime | 1×1 | 16×28 | `idle` [0], `ring` [0,1,0,2]; `meta.sway` |

## Verify
```
npx vite-node tools/art-preview.ts -- obj.machine. --anim --bg grass --scale 5 --out .scratch/art-farmobjects/m.png
npx vite-node tools/art-preview.ts -- obj.farm. obj.fence obj.gate obj.path obj.yard. --bg grass --out .scratch/art-farmobjects/f.png
npx vite-node .scratch/art-farmobjects/scene.ts -- day|night [phase=0..3] [--scale 3] [crop=x,y,w,h]   # proof farmyard
```
(the scene script lives in the git-ignored scratch folder; copy it if you need it.)
