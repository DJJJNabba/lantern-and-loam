# content/terrains — terrain definitions

`base.ts` default-exports the base `TerrainDef[]` (owner: world agent). Map authors paint these ids with
`MapBuilder`; the world view picks art by `autotile`; sprite sheet = `terrain.<id>` (seasonal: `@<season>` variants).
Unknown ids at runtime are treated as plain walkable ground (logged once) — add a def instead.

Rules derived by the world: **solid** = `solid ?? kind in (water, wall, void)`; **water** (`isWater`, fishing,
can refill) = `kind === 'water' || water` set; **buildable** = `buildable ?? kind in (ground, floor)`.
Priority: higher overlaps lower at dual-grid borders (water < soils < grass < paths < floors < walls).

| id | kind | solid | autotile | prio | footstep | notes |
|---|---|---|---|---|---|---|
| void | void | yes | single | 0 | – | outside the world / pits |
| deep_water | water | yes | water | 1 | water | fish `lake`; darker water |
| water | water | yes | water | 2 | water | river, fish `river` |
| water_lake | water | yes | water | 2 | water | fish `lake` |
| water_pond | water | yes | water | 2 | water | fish `pond` |
| water_spring | water | **no** | water | 3 | water | hot spring, wade in (speed 0.6), fish `spring` |
| cave_water | water | yes | water | 2 | water | fish `cave` |
| paddy | ground | no | dual | 6 | water | flooded, tillable, speed 0.75, `water: 'paddy'`, not buildable |
| mud | ground | no | dual | 8 | dirt | speed 0.8 |
| dirt | ground | no | dual | 10 | dirt | tillable |
| cave_floor | ground | no | dual | 10 | stone | |
| sand | ground | no | dual | 12 | sand | speed 0.92 |
| gravel | ground | no | dual | 14 | stone | |
| grass | ground | no | dual | 20 | grass | tillable, seasonal |
| grass_lush | ground | no | dual | 22 | grass | tillable, seasonal (meadows, upper steps) |
| snow | ground | no | dual | 24 | snow | speed 0.88 |
| path_stone / path_cobble / path_plank | ground | no | dual | 30–32 | stone/stone/wood | laid paths |
| bridge_wood | ground | no | single | 40 | wood | walkable over water; not buildable |
| stairs_stone | ground | no | single | 40 | stone | steps through `terrace_wall`/`cliff`; not buildable |
| floor_earth / floor_wood / floor_mat / floor_stone | floor | no | single | 33–36 | dirt/wood/mat/stone | interiors |
| hedge | wall | yes | wall | 45 | grass | seasonal |
| terrace_wall | wall | yes | wall | 50 | stone | dry-stone retaining wall between farm steps |
| cliff / cave_wall | wall | yes | wall | 52 | stone | rock faces |
| wall_plaster / wall_wood / wall_stone | wall | yes | wall | 54 | stone/wood/stone | interior/building walls |

## Art notes (for terrain sprite agents)
- `dual`: 16 frames indexed by corner mask (TL=1, TR=2, BL=4, BR=8) where a corner is "this terrain"; lower-priority
  terrain shows through. `single`: random variants by position hash. `water`: animated by the water shader.
- `wall`: cap/face set — the view draws the wall cap on the top row of a wall run and the face below; walls are
  painted 2 tiles tall on terrace edges so the face reads as height (see `dev.sample`).

## Map-author conventions
- Terrace steps: a 2-row `terrace_wall` band with a 2-wide `stairs_stone` gap; `bridge_wood` across rivers.
- Paddies border water or flumes; hot springs are `water_spring` ringed with `gravel`/`path_stone`.
- Building exteriors: `wall_*` footprint with a `floor_wood` door tile carrying a `door` warp.
- Wall pieces (objects tagged `wall`: windows, scrolls, wall lanterns) are placed with `m.object` ON the lower face row
  of any `kind: 'wall'` terrain whose tile below is walkable floor; they are interactable from that floor tile.
- `paddy` art is drawn with the renderer's wet flag (watery pixels reflect sky/lanterns like water).
