# Village homes (map-interiors-b)

Twelve home interiors, one file each: `src/content/maps/int_<id>.ts`, built from pure-data `RoomSpec`s by the helpers
in `_lib/interiors_b/room.ts` (`defineRoom`, `buildRoom`, `note`, `lore`, `AMBIENT`). Owner: map-interiors-b.

## Conventions (all rooms)
- Void margin; 3-row north wall (cap + 2 face rows); 1-wide side walls; cap row in the south. Floor starts at row 4.
  Internal partitions are 1-wide vertical wall columns with a 1-tile doorway (often with `furn.door_curtain` over it).
- Exit: a 2×1 `furn.entry_mat` on the last floor row; a `walk` warp on the mat → `{ map: <host>, spot: 'door.<id>' }`.
  Spots `entry` (first spot, one tile north of the mat, facing up) and `default` (same tile).
- Wall pieces (windows, scrolls, wall shelves, wall lanterns, blackboard) are **decor** on the lower wall-face row
  (walls are not buildable for `m.object`); `furn.lantern_wall` decor is drawn lit (frame 1) with an `m.light`.
- Bed spots sit on the bed's lower tile; seat spots on the chair/stool/cushion tile; station spots (stove, counter,
  desk, shelf) on the free tile in front, facing it. Paired spots are 1 tile apart. Every spot is reachable from
  `entry` (tile or orthogonal neighbour).
- Readables: `furn.bookshelf(_small)`, `furn.reading_desk`, `yard.sign` carry `state.text` (written in the resident's
  voice / as found notes) and, where a LoreDef exists for the place, `state.lore` (+ `text` as a fallback).
- Item icons used as table-top props (`item.*` decor, layer overhead) are cosmetic; missing art is skipped.

## The homes
| map | residents | host · door spot | size | spots (Appendix B + entry/default) |
|---|---|---|---|---|
| `int.quince_house` | Odessa, Maribel, Pim | kettlewick · `door.quince_house` | 24×17 | kitchen.stove, kitchen.counter, ledger.desk, odessa.seat, maribel.seat, pim.seat, guest.seat, pim.bed, odessa.bed, maribel.bed |
| `int.thane_house` | Oriel, Juno | kettlewick · `door.thane_house` | 22×16 | study.desk, bug.shelf, oriel.seat, juno.seat, oriel.bed, juno.bed |
| `int.hask_house` | Hale, Tobin | kettlewick · `door.hask_house` | 18×14 | hale.seat, tobin.seat, tobin.workbench, hale.bed, tobin.bed |
| `int.brandt_house` | Ilka, Stellan | kettlewick · `door.brandt_house` | 20×15 | hearth.chair, ilka.chair, stellan.seat, ilka.seat, stellan.bed, ilka.bed |
| `int.wick_cottage` | Granny Posy | **terrace_road** · `door.wick_cottage` | 16×14 | posy.bed, posy.chair, window.seat, kitchen.stove, tea.table, guest.seat |
| `int.maren_house` | Doc Maren | kettlewick · `door.maren_house` | 14×14 | reading.chair, maren.bed, kitchen.table |
| `int.lamp_loft` | Lune | kettlewick · `door.lamp_loft` | 18×13 | paint.table, window.seat, oil.store, lune.bed |
| `int.courier_loft` | Nessa | kettlewick · `door.courier_loft` | 18×13 | map.wall, window, window.2, nessa.bed |
| `int.reed_farmstead` | Anselm, Linnet | paddies · `door.reed_farmstead` | 22×16 | kitchen.stove, kitchen.counter, lesson.desk, anselm.seat, linnet.seat, guest.seat, anselm.bed, linnet.bed, telescope.window |
| `int.ranger_cabin` | Hollis (Maren on Sundays) | cedarhush · `door.ranger_cabin` | 18×14 | kitchen.counter, owl.box, hearth, table, table.2, hollis.bed, maren.guest_bed |
| `int.pasture_hut` | Bram | high_pasture · `door.pasture_hut` | 16×13 | cheese.shelf, counter, hearth, bram.bed; zone `shop.pasture` (8,6 3×3) |
| `int.ferry_hut` | Kesh | mirror_tarn · `door.ferry_hut` | 14×12 | float.shelf, stove, carving.bench, kesh.bed |

`int.wick_cottage` is hosted by `terrace_road` (cast.md: the cottage is halfway down the Switchback and its door/garden
spots are on `terrace_road`). Change `host` in the spec if the cottage building ends up on another map.

## What each home says (readables)
- **Quince**: Maribel's recipe tins (the noodle-house card); Odessa's ledger ("ON ACCOUNT … Policy: they eat");
  Pim's museum (slingshot, the empty GENERAL jar); Maribel's shelf (the jar Pim borrows from, a cookery-school
  pamphlet). The table is mid-meal; the end chair is Tam's; umbrellas by the door.
- **Thane**: Hall records copied by Oriel; Ama's garden books with Juno's annexed bottom shelf; the unfinished letter
  and the 1188 minutes; Juno's catalogue (the glowing moth — a `spirit_lamp` by her bed).
- **Hask**: Hale's order book and the oilcloth casting book; Tobin's "TUNES — NOT FOR PLAYING"; chime wall
  (`yard.wind_chime`), bell models on the bench, the unfinished bell (`struct.bell_frame`).
- **Brandt**: Stellan's labelled stones (one turned to the wall); Ilka's sketchbook (a bird on every page); game table
  under the window, his and hers hearth chairs, Britt's camellia.
- **Wick**: the shrine shelf (First Flush 1139 sketch, "I won." / "You did not."); the Leaf keeper's notebook; two
  hearth chairs (one is Ottilie's), kettle always on, keeper's tool rack.
- **Maren**: the tagged thank-you shelf; the twice-bookmarked novel and the unanswered hospital letter; spare cot.
- **Lamp loft**: painting table (faces of people who left; Corra); oil cupboard → lore `lamplighters_primer`; song
  sheet → lore `song_lamplighters_round`; lit lanterns drying on the line; blackout screen by the bed.
- **Courier loft**: route desk (strings, step counts, the coast map, a kite frame); Ilka's six empty shelves and the
  worn letter in the satchel; packed bag by the door.
- **Reed**: the ribbon wall (eight wins, one reserved nail); Linnet's lesson plans (2 + ? = 5); star charts.
- **Ranger**: pressed leaves + logbook → lore `legend_russet_long_way`; board inside the door → lore
  `rhyme_spirit_path_rules`; owlet box (moss-lined cradle) by the hearth.
- **Pasture**: song book → lore `legend_tuft_and_the_lost_kid`; "NO GOATS INSIDE (Marigold…)" sign; the goat is decor
  `animal.goat` (appears when that art exists); cheese press and wool.
- **Ferry**: the shelf of two hundred named floats (the last has no name); floats on every surface; net loom.

## Verify
```
npx vite-node .scratch/map-interiors-b/check.ts        # placements fit, REQUIRED SPOTS, reachability, warps, size
sh .scratch/map-interiors-b/previews.sh                # map-preview --spots of all twelve
npm run shot -- --params "map=int.wick_cottage&spot=entry&time=1900&hud=0&seed=1" --out .scratch/x.png
```
