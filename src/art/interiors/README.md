# Interiors art (`src/art/interiors`) — owner: art-interiors

Interior terrain (floors, walls, void) and ~120 furniture / prop / fixture sprites, plus generated item icons. Data
lives in `src/content/objects/furn_*.ts` (ObjectDefs, one `FurnSpec` list per file) and
`src/content/items/furniture.ts` (placing ItemDefs). For the 24 map makers dressing `int.*` maps, this is the catalogue.

## Files
| file | sprites |
|---|---|
| `terrain.art.ts` | `terrain.floor_wood/mat/stone/earth` (single, 4/2/3/2 variants), `terrain.wall_plaster/wood/stone`, `terrain.void` |
| `stations.art.ts` `home.art.ts` `decor.art.ts` `light.art.ts` `shops.art.ts` `work.art.ts` `arch.art.ts` | `obj.furn.*` |
| `icons.art.ts` | `item.<itemId>` for every furniture item (auto-fitted from the object sprite; lit frame for lights) |
| `lib.ts` | shared drawing helpers (not an art module) |

## Conventions (read before placing)
- Object `furn.<name>` → sprite `obj.furn.<name>` → item `furn_<name>` (dots→underscores). Fixed station items:
  `chest`, `workbench`, `kitchen_stove` (object `furn.stove`), `tea_table`.
- `(tx, ty)` = top-left of the footprint; sprites stand on the footprint and rise above it (¾ view). Tall pieces
  (shelves, wardrobes, forge, bookshelf) go against the north wall on the **first floor row**; they overlap the wall face.
- **Wall pieces** (tag `wall`: scrolls, wall shelves, wall clock, round mirror, windows, wall lantern, blackboard) go
  ON the **lower row of the 2-row wall face** (the wall tile directly above the floor). They draw into the plaster band.
- **Floor layer** (rugs, entry mats, stairs down, beam shadow) is walkable and drawn under everything. One object per
  tile still applies, so a rug cannot share tiles with a table — put rugs in open floor.
- **Overhead** (hanging lanterns, drying herbs, doorway curtains, ceiling beam) is drawn above characters, non-solid.
  Hanging lanterns read best over open floor 1–2 tiles from walls.
- **Lights** (behaviour `light`): frame 0 unlit, anim `lit` (frames 1..3 flicker) when on. `light.on` = `'dark'` except
  hearth pit + forge (`'always'`). The stove has anim `lit` too but no `light` (the kitchen system may light it).
- **Connects** (`shop_counter`, `tasting_counter`, `ceiling_beam`): frame = N1|E2|S4|W8 mask of same-group neighbours;
  lay them in horizontal runs.
- **Doors**: `door_wood` / `door_sliding` sit on the floor tile of a 1-wide opening in a north wall (sprite 32 px tall
  fills the opening); anims `closed`/`open`. `entry_mat` / `entry_mat_small` (tag `exit`) mark exit-warp tiles.
- `chest`/`display_case`/`mailbox` anims: `closed|open`, `empty|filled`, `empty|full`. `cradle` `rock`, clocks `tick`.
- `vase_branches` is seasonal: `@spring` blossom, base = summer leaves, `@autumn` maple, `@winter` berries + snow.

## Wall terrain sheet (`terrain.wall_*`)
`meta.wall = { rows: 2, mids: 4, cols: [left, mid0..mid3, right, single], cap: 12 }`.
Frames 0–11: face, `row * 6 + col` (row 0 upper with ceiling beam, row 1 lower with wainscot/baseboard).
Frames 12–27: **cap** (wall top seen from above), `12 + mask`, mask bit set where the neighbour is NOT wall
(N=1 E=2 S=4 W=8). View rule used by the mock-ups (`.scratch/art-interiors/rooms.ts`): wall tile whose south neighbour
is floor → face row 1; wall tile two above floor → face row 0; everything else → cap. Face col: `left`/`right` where
the face run ends, `single` for a 1-wide run, else `mid(tx % 4)`. So a room is: 1 cap row, 2 face rows on the north,
1-wide cap columns on the sides and a cap row on the south. Floors are `single` (variant = position hash).

## Catalogue (id without `furn.` · footprint W×H · notes)
**Stations**: `bed` 1×2 bed · `bed_double` 2×2 bed · `chest` 1×1 chest, slots 36 · `workbench` 2×1 station workbench ·
`stove` 2×1 station kitchen, item kitchen_stove · `tea_table` 2×1 station tea_table · `shop_counter` 1×1 connects ·
`notice_board` 2×1 notice_board, no item · `bookshelf` 2×1 sign · `bookshelf_small` 1×1 sign · `mailbox` 1×1 outdoor
mailbox, no item

**Home**: `low_table` 2×1 · `side_table` 1×1 · `cushion_red|indigo|green|gold|plum` 1×1 seat, non-solid · `stool` 1×1
seat · `chair` 1×1 seat · `bench` 2×1 seat · `dresser` 2×1 · `wardrobe` 2×1 (tall) · `step_chest` 2×1 ·
`folding_screen` 2×1 · `desk` 2×1 · `toy_chest` 1×1 · `cradle` 2×1 · `basket` 1×1 · `umbrella_stand` 1×1 ·
`hat_stand` 1×1 · `mirror_stand` 1×1 · `clock_tall` 1×1

**Rugs** (floor): `rug_small` 2×1 · `rug_round` 2×2 · `rug_large` 3×2 · `rug_runner` 1×3 · `rug_woven` 3×2

**Plants & vases**: `plant_fern` · `plant_bamboo` (tall) · `plant_camellia` · `bonsai_pine` · `bonsai_maple` ·
`vase_branches` (seasonal) · `vase_tall` · `vase_round` — all 1×1

**Wall** (lower face row): `scroll_mountain|crane|brush|lantern` 1×1 · `wall_shelf` 1×1 · `wall_shelf_long` 2×1 ·
`clock_wall` 1×1 · `mirror_wall` 1×1 · `window` 1×1 · `window_wide` 2×1 · `window_round` 1×1 · `lantern_wall` 1×1 lit ·
`blackboard` 2×1

**Lights**: `lamp_paper` · `lamp_square` · `lantern_hanging` (overhead) · `lantern_hanging_red` (overhead) ·
`candle_stand` · `candelabra` · `lantern_table` · `spirit_lamp` (blue) — 1×1 · `hearth_pit` 2×2 sunken fire pit, always lit

**Shop goods**: `shelf_seeds|jars|teaware|cloth|remedies` 2×1 (tall) · `tool_rack` 2×1 · `fish_ice` 2×1 no item ·
`display_table` 2×1 · `scales` 1×1 · `tasting_counter` 1×1 connects · `hanging_herbs` 2×1 overhead ·
`display_case` 2×1 (empty/filled anims) · `display_case_filled` 2×1 no item · `apothecary_drawers` 2×1 (tall) ·
`mortar_table` 1×1 · `tea_chest` 1×1

**Containers**: `barrel` · `crate` · `crate_produce` · `crate_stack` · `sack` · `sack_rice` · `crock` — 1×1 · `sacks` 2×1

**Smithy / carpentry**: `forge` 2×2 always lit, no item · `anvil` 1×1 · `bellows` 1×1 · `quench_trough` 2×1 ·
`carpenter_bench` 2×1 · `lumber_stack` 2×1

**Kitchen / inn / school**: `kettle_brazier` · `noodle_pot` · `bun_steamer` (1×1 lit + steam) · `inn_table` 2×1 ·
`bath_bucket` 1×1 · `reading_desk` 2×1 sign · `school_desk` 1×1 · `globe` 1×1

**Architecture**: `door_wood` · `door_sliding` (1×1 door, no item) · `paper_screen` 2×1 door (partition) ·
`stairs_up` 2×1 door, no item · `stairs_down` 2×1 floor door, no item · `pillar` 1×1 (tall) no item ·
`ceiling_beam` 1×1 overhead connects · `beam_shadow` 1×1 floor (soft translucent band) · `entry_mat` 2×1 /
`entry_mat_small` 1×1 floor, exit marker · `door_curtain` / `door_curtain_red` 1×1 overhead (hang in a doorway)

## Suggested dressing
Teahouse: plaster walls, wood + mat floors, tasting counter run, teaware/jar shelves, tea table + cushions on mats,
hanging lanterns, scrolls, bonsai. Farmhouse: wood walls, bed, hearth pit on a mat square, stove + crock + barrel
corner, workbench, chests. Forge: stone walls, earth floor round the forge, anvil, bellows, quench trough, tool rack,
shop counter. Archive: display cases, bookshelves, reading desk, globe. Apothecary: drawers wall, remedy shelf,
mortar table, hanging herbs. School: school desks, blackboard, globe. Inn: inn tables, bun steamer, noodle pot.

## Verify
```
npx vite-node tools/art-preview.ts -- obj.furn --out .scratch/art-interiors/all.png --scale 4 --bg paper
npx vite-node tools/art-preview.ts -- obj.furn.lamp obj.furn.lantern --night --anim --bg dark --out .scratch/x.png
npx vite-node .scratch/art-interiors/rooms.ts -- all [--night]     # furnished mock rooms (teahouse, farmhouse, forge)
```
