# Wild maps A — Cedarhush, Mirror Tarn, Whisperstalk, Spirit Glade

Owner: map-wilds-a. Files: `cedarhush.ts`, `mirror_tarn.ts`, `whisperstalk.ts`, `spirit_glade.ts`, helpers in
`_lib/wilds_a/` (`grid` masks/noise/trails/layout rng · `flora` the ONE `tree()` helper, forests, thickets,
understory, nodes · `water` lakes with depth, streams, shore dressing · `spirit` veiled spirit paths · `bamboo` the
maze · `poi` exits, doors, great lanterns, signs, veils). Layout (shores, trails, clearings) uses a FIXED-seed rng
(`layoutBuilder(m, id)`) so landmarks and spots never move between worlds; trees, nodes and decor use `m.rng`.

## Maps
| map | size, region | exits (arrival spots) | character |
|---|---|---|---|
| `cedarhush` | 88×80 forest | E→farm, N→hollow_stair (cliff stairs), S→whisperstalk, hidden→spirit_glade | deep cedar wood; stream with log bridge + ford; cabin clearing; woodlot; owl tree; Listening Cedar ring |
| `mirror_tarn` | 96×72 lake | W→kettlewick, S→paddies | the tarn (`water_lake` → `tarn_deep` ≥7 tiles out); dock, ferry hut, boat shed; falls; Lip; far shore + Heron Isle by ferry |
| `whisperstalk` | 64×64 grove | N→cedarhush | Cutters' Path then a bamboo maze of 1-wide ways and small clearings; Moth's clearing at the heart |
| `spirit_glade` | 40×36 forest | S→cedarhush (`from.spirit_glade`); the way in `requires: 'rite.grove'` (veils too) | round misty hollow ringed by birch + mistblossom; nine Meeting Stones; Glade Pool |

Every exit is a 3-wide `walk` warp to `{ map, spot: 'from.<this>' }`; arrival spots `from.<other>` sit 2 tiles in.
Borders: cliff (Cedarhush N, Tarn N/E), checkerboard thickets of trees (impassable: diagonal gaps cannot be crossed),
water (streams leaving the map). Doors: `build.ranger_cabin` → `int.ranger_cabin` (spot `door.ranger_cabin`),
`build.ferry_hut` → `int.ferry_hut` (`door.ferry_hut`); interiors need spot `entry` and a mat warp back to these.

## Spots (REQUIRED from cast.md App. B + lore POIs)
- **cedarhush**: mushroom_logs, old_cedar(.2), owl_tree(.2/.3), ranger_cabin.porch(.2), ranger_cabin.steps,
  spirit_path.start(.2), spirit_path.end, stream.bend(.2), woodlot, woodlot.edge · lore: ranger_sign, lantern_grove,
  spiritpath_head, fernbowl, chop_stump · door.ranger_cabin, default (crossroads).
- **mirror_tarn**: boat.shed, ferry.dock, ferry.dock.end (over the drop-off), ferry_hut.bench, ferry_hut.porch(.2),
  ice.hole, shore.reeds(.2/.3), waterfall.ledge, waterfall.pool · lore: ferry_sign, lantern_stream, isle_cairn,
  float_shed, far_shore_ruin · ferry.near / ferry.far, far_shore.boathouse, lip, fish.rocky_point,
  fish.shallow_bay, fish.river_mouth, fish.plunge_pool, door.ferry_hut, default.
- **whisperstalk**: bamboo.clearing, grove.path, hush_hole, shoot.patch · lore: whisperstalk_sign, lantern_craft,
  painted_stalks, shoot_beds · shrine, hermit_hut, forage.shoot.*, default (junction).
- **spirit_glade**: sable.hollow, sable_seat · lore: meeting_stones, glade_pool, everbloom · inscription,
  forage.glow.*, default.
Great lanterns: `lantern_grove` (cedarhush), `lantern_stream` (mirror_tarn), `lantern_craft` (whisperstalk) — the spot
is in front of each `struct.offering_stone` (state `{ lantern: <kind> }`).

## Zones and flags
- Mist: `mist.deepwood` 0.55, `mist.glade_way` 0.85, `mist.fernbowl` 0.35 (cedarhush); `mist.tarn` 0.25; `mist.grove`
  0.4; spirit_glade `mist` 0.7 (`always: true`).
- **Spirit paths** (cedarhush): zones `spiritpath.a`, `spiritpath.b` with `{ mist: true, veil: [x,y], mouth: [x,y] }`.
  Each mouth is blocked by a **mist veil** = `node.bramble` with state `{ veil: true, path: <zone id> }`. Walls either
  side are 2-deep checkerboard thickets; the Spirit Glade warp (a 3×2 walk warp in the gate hollow) is reachable
  ONLY through a veil (tested). Systems: make veils passable and uncuttable on mist days (and after `rite.grove`
  if you want the lore gate); `spirit_path.start` is the arch mouth of path A, `spirit_path.end` the mouth of path B.
- **Ferry** (mirror_tarn): `door` warps on the moored `struct.ferry_boat` (→ `ferry.far`) and on the water off the far
  jetty's mooring post (→ `ferry.near`), both `requires: 'rite.stream'` with lockedText about the sunken ferry. Zones
  `far_shore` and `heron_isle` carry `{ flag: 'rite.stream' }`; the far shore is cut off by a cliff spur and the lake.
- Fishing: `fernbowl` `{ fish: 'river' }`, `fish.tarn` lake, `fish.deep` tarn_deep, `glade_pool` pond (terrain decides).
- Forage (resources spawns only inside `forage*` zones): `forage` per map, `forage.far_shore` (rare),
  `forage.shoots` (Quince bed, `owner: 'quince'`) + `forage.shoots.wild`, `forage.glow` (glade, mist only).
- Ambience: map layers (birds/wind/bamboo/night.hush) + zones `ambience.stream`, `ambience.falls` (waterfall),
  `ambience.outflow`, `ambience.reeds` (frogs), `ambience.chimes` (shrine), `hush_hole` `{ silence: true }`.

## Lore markers (sign-behaviour objects: `state.text`, `state.lore` = LoreDef id)
Ranger's board, owlet post, owl tree board, chopping stump, Fernbowl warning, spirit-path head (`rhyme_spirit_path_rules`),
an old way-stone; ferry board (`song_ferry_song`), float shed (`legend_old_lantern_eye`), the Lip mark
(`legend_sill_and_the_middle`), Heron Isle cairn, far-shore hearthstone and boathouse board; Whisperstalk board,
Quince shoots, Painted Stalks tag, shrine stone, hermit's door-board; glade centre stone (`rhyme_wardens_counting`) and
inscription (`legend_russet_long_way`). Offering stones carry the lore.md inscriptions as `text`.

## Conventions for other agents
- Trees: ONLY via `tree(m, id, x, y, stage?)` → `m.object('tree', x, y, { tree, stage })`.
- Placed lanterns / chimes / props carry `{ fixed: true }` (please make them non-pickable on wild maps); the
  Whisperstalk stone lanterns are `{ on: false }` (dark until someone tends them).
- Meeting Stones: 9 `struct.bench_stone` with `{ warden, dots: 1..9 }`.

## Verify
```
npx vitest run src/content/maps/_lib/wilds_a        # build, required spots, reachability (7 world seeds), veils, ferry
npx vite-node tools/map-preview.ts -- cedarhush --spots --out .scratch/map-wilds-a/cedarhush.png
npx vite-node tools/validate.ts -- --only world      # only far-shore spots should warn (ferry-only)
npm run shot -- --params "map=mirror_tarn&spot=ferry.dock&time=1900&hud=0" --out .scratch/map-wilds-a/x.png
```
