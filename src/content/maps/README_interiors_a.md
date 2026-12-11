# Interiors A — the village shops and halls (owner: map-interiors-a)

Twelve indoor maps, one file each (`int_<id>.ts`), built with the kit in `_lib/interiors_a/`. All are `kind: 'indoor'`,
≤ 24×18, surrounded by `void`, with the 2-row wall rule (cap row, two face rows, cap sides). Each has:
- spot `entry` (just inside, facing up) and a 2-wide `furn.entry_mat` on the bottom floor row carrying a `walk` warp
  back to `{ map: <host>, spot: 'door.<id>' }` (host = `kettlewick`, except `shrine_hall` → `shrine_ruins`,
  `lodge` → `hollow_stair`). The mat tiles also carry spot `exit`.
- every REQUIRED spot from docs/design/cast.md Appendix B (see `_lib/interiors_a/required.ts`).
- shops: a zone `shop.<shopId>` over the customer tiles in front of the counter, props `{ shop, counter: 'counter' }`.

## Spot conventions
- Seat spots (`table.1`, `hearth.chair`, `desk.1` …) sit ON the seat object (cushion, chair, stool, bench); bed spots
  ON the bed's lower tile. Cushions are walkable; chairs/stools/benches/beds are solid — the NPC system should path
  to an orthogonal neighbour and then take the seat. Every other spot is a walkable floor tile.
- Keeper spots (`counter`, `counter.2`, `post.counter`) are behind the counter facing it; customer spots
  (`counter.front*`) in front of it, facing up.

## Rooms
| map | purpose | notable |
|---|---|---|
| `int.pantry` | Quince Pantry + post counter. Zone `shop.pantry` | jar wall + scales behind a 7-piece counter; seed racks (state `season`) on the customer wall + winter display table; Maribel's noodle pot + bun steamers by `counter.front.3`; post counter + sorting desk + mail sacks by the door; storeroom of crates through the east arch (`storeroom.crates` is behind them); decorative `stairs_up` to the family rooms |
| `int.teahouse` | The Kettle & Crane. Zone `shop.teahouse` | tea wall + 6-piece `tasting_counter` with two kettle braziers; sunken kettle hearth (`kettle.hearth` / `.2` on cushions); Ysolde's grading table (`tea_table`, head + apprentice cushions); display alcove (mountain scroll, seasonal `vase_branches`, candle); three reed-mat platforms (tables 1–2 + a party table, screen); north window bay with `table.3`; back rooms through sliding doors: drying room, Ysolde's room + study desk, Wren's room + workbench |
| `int.smithy` | Hask Forge. Zone `shop.forge` | earth floor round the forge (always lit), bellows, quench trough, Hale's anvil, two warming benches (`hearth.bench.1–4`); Tobin's corner: his anvil and a bell in its frame (`struct.bell_frame`); tool racks behind the counter, ore bins by the door |
| `int.carpenter` | Brandt Carpentry. Zone `shop.carpentry` | three lumber stacks, the main bench + a half-built chair, masons' manuals, Ilka's drafting desk behind the counter, stone-cutting corner on flagstones |
| `int.inn` | Steamrest Inn. Zone `shop.inn` | open kitchen (stove, noodle pot, bun steamer, prep table) behind an 8-piece pass counter; back door (`kitchen.door`) and the bathhouse sliding door (`bath.door`, decorative, state `{ decorative, to }`); sunken hearth + guest stairs; four dining tables; stage corner (screen backdrop, rug, candelabra); Berto's screened bed nook |
| `int.apothecary` | Vey Apothecary + Doc Maren's surgery. Zone `shop.apothecary` | two drawer walls + remedy shelf behind the counter; customer remedy/jar shelves; herbs drying overhead (`drying.rack`); Sorrel's mortar bench/desk; Sorrel's room (east passage) and the surgery (desk, cot, screen) through curtained doorways |
| `int.archive` | Dorian's Archive (library + museum) | readable shelves; reading table; window; Dorian's cot hidden behind a freestanding shelf; museum hall of **30 empty `furn.display_case`s** in the six ARCHIVE_SETS runs, each headed by a label cabinet; Dorian's desk by the door = donation desk (`desk` / `desk.front`) |
| `int.school` | Kettlewick School | 9 desks + stools (`desk.1` Pim, `desk.2` Juno), blackboard, Linnet's desk, stove (kettle brazier), Warden drawings (scrolls), reading nook with readable shelves, sky globe at the east window |
| `int.fishmonger` | Orlo's Catch. Zone `shop.fishmonger` | fish on ice along the counter, the ice box, live tanks (`quench_trough`, state `tank`), bait shelves, tackle wall (`tool_rack`); back room with stove, kitchen table + guest chair, Thessaly's bed |
| `int.elder_hall` | Elder Hall | long council table (3 tables, 6 benches), low + high records shelves, rite calendar + painted nine-steps map (scrolls) on the north wall, wall bench, chess table, Oriel's screened office nook |
| `int.shrine_hall` | The Shrine Hall | nine recessed alcoves in the north wall, one per Warden in lantern order, each with a candle (`{ warden, alcove }`) and a token; altar with candelabras + offering table; the small bell; meditation mats; Yew's chess board; screened living corner |
| `int.lodge` | Delvers' Lodge. Zone `shop.lodge` | hearth with Garrick's chair + second chair, map of the Hollow Stair + tally board (blackboard) on the wall, gear/weapon racks behind the counter, two common tables, empty trophy shelf (`side_table` state `{ trophyShelf: true, trophies: [] }`), bunks |

## Interactable state (for system owners)
- **Readable shelves** (`furn.bookshelf`, `bookshelf_small`, `reading_desk`; behaviour `sign`) carry `state.lore = <LoreDef id>`
  (or `state.text` for flavour). The sign behaviour should prefer `state.lore` → `state.text` → `props.text`.
  Placed: survey_of_the_nine_steps, lamplighters_primer, legend_old_lantern_eye, inscription_keeping_words,
  letter_amberside_child, song_kindling_song (archive); kettle_crane_ledger, legend_pekoe_and_the_bitter_bush
  (teahouse); masons_manual_walls/_flumes (carpenter); herbal_of_the_green_step (apothecary); fishers_almanac_tarn
  (fishmonger); legend_oben_spare_bowl (inn); legend_dolm_sealing, delvers_guild_rules (lodge); almanac_village_proverbs,
  history_of_the_ropeway, rhyme_wardens_counting (school); almanac_village_proverbs, almanac_mist_sayings,
  lantern_ledger_last_pages (elder hall); legend_hush_first_kindling, lullaby_mist_on_the_step (shrine). Gated texts
  (tea_grading_notes, archivist_on_the_hollen_name) are NOT placed — their owners unlock them.
- **Display cases** (`int.archive`, behaviour `display_case`): `state = { set, relic, slot: 'relic.<1..30>' }`,
  generated from `ARCHIVE_SETS` + relic tags in `src/content/items/depths_relics.ts` (gallery order: lamplighters,
  tea_table, masons, waterworks, votives, reckonings). Label cabinets: `bookshelf_small` with `{ set, label: true, text }`.
- **Decorative doors/stairs** carry `{ decorative: true, to? }`; the door behaviour should do nothing for them.

## Kit (`_lib/interiors_a/kit.ts`)
```ts
plan(m, ROWS, TER.plaster, TER.wood, { x: 'floor_stone' });  // ASCII plan: '#' wall, '.' floor, m/s/e/w floors, ' ' void
const r = room(m);
r.put('shelf_seeds', 8, 3, { season: 'spring' });   // 'furn.' prefix implied; full ids pass through
r.counter(1, 6, 7);                                  // connected shop_counter run (or 'tasting_counter')
r.wall('scroll_crane', 9, 2); r.window(11, 2, 'window_wide'); r.wallLantern(7, 9);   // decor on the lower face row
r.seat('table.1', 'cushion_red', 13, 14, 'up');      // seat object + spot on it
r.shop('teahouse', 1, 13, 6, 1); r.exit(9, 16, { map: 'kettlewick', spot: 'door.teahouse' });
```
Wall pieces are **decor** because `MapBuilder.object` refuses wall terrain; they are view-only (no interaction).

## Verify
```
npx vitest run src/content/maps/_lib/interiors_a        # 13 tests: placement, entry/exit, spots reachable, shop zones
npx vite-node tools/map-preview.ts -- int.teahouse --spots --scale 3 --out .scratch/map-interiors-a/teahouse.png
npm run shot -- --params "map=int.teahouse&spot=entry&time=1100&freeze=1&hud=0&seed=1" --out .scratch/map-interiors-a/t.png
```
