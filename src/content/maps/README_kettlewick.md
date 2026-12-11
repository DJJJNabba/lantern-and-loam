# `kettlewick` — Kettlewick (owner: map-village)

104×84, `outdoor`, region `village`, ambience `stream`. Built by `kettlewick.ts` from helpers in `_lib/village/`:
`plan.ts` (single source of truth: river reaches, bridges, exits, building plots, streets), `kit.ts` (`Village`:
buildings + door warps, lanterns along streets, trees, benches, fences, crops-as-decor, shore search), `ground.ts`
(river, fitted bridges, terrace walls with stairs, banks), `square.ts`, `dressing.ts` (districts), `spots.ts`
(spots outside the square + zones). Deterministic: only `m.rng`.

```
npx vite-node tools/map-preview.ts -- kettlewick --out .scratch/map-village/kettlewick.png --spots [--season autumn]
npx vitest run src/content/maps/_lib/village          # required spots, doors, exits, A* reachability, determinism
npm run shot -- --params "map=kettlewick&spot=default&time=1915&hud=0&freeze=1" --out .scratch/<you>/dusk.png
```

## Layout (north is uphill; the Hushwater runs NE → SW)
```
 y0  shrine woods · Steamrest Inn · [N exit: shrine gate, Hundred Steps]      cedar/pine ·  river enters NE
 y11 ═══ shrine wall ════════════ stairs ═══════════════════════════════╗
     Wick terraces (old tea rows) · Archive · Thane house · mistblossom   ║ Kettle & Crane on its raised
     [W exit → high_pasture] — upper road ——— avenue ——— teahouse terrace ╟─ OLDBRIDGE ── courier loft
 y29 ═══ square wall ══ stairs ══ (lamp loft against it) ══ stairs ══════╝        ═══ east wall ═ stairs
     Quince lane · plum orchard · Pantry · Elder Hall ·  THE SQUARE (crane, Ninefold Ring)  ║ river bend
     washing green · school + yard ·                   boardwalk / washing steps            ║ (the Kettle)
     ruined mill · ducks' corner ── MILL BRIDGE    ~~~~~~ LANTERN BRIDGE ~~~~~  Kettle Row east road → carpentry
     Hask house · forge yard · Hask Forge · main street · Orlo's Catch (stall, jetty) · apothecary + herb garden
 y70 ════ south wall (jogs up at x75) ══ stairs ══ Maren's · Brandt house · [E exit → mirror_tarn]
     Wick lower tea plot · lane · commons gardens · persimmon orchard · woods      [S exit → terrace_road]
```

**Districts:** *Shrine Woods* (top band, inn, the Hundred Steps with 9 lantern posts and the mistblossom avenue) ·
*Upper Terrace* (Wick terraces, Archive, Thane house, Quince orchard, Kettle & Crane terrace and tea garden) ·
*The Square* (inside the Kettle bend) · *Quince Lane / West Green* (Quince house, plum orchard, washing green,
school, ruined mill, ducks' corner) · *Kettle Row* (south bank: forge, Orlo's Catch, apothecary, main street) ·
*East Bank* (carpentry timber yard, Brandt house, courier loft, reeds) · *Lower Commons* (gardens, orchard, S exit).

**Bridges** (cast `bridge.*` ↔ lore names): `upper` = **Oldbridge** (E–W, Hollen stone posts, nearest the teahouse,
keystone marker «Cross dry. Thank the stone.») · `middle` = **Lantern Bridge** (N–S, 3 wide, lantern posts at every
corner; Lanternfall launch) · `lower` = **Mill Bridge** (N–S, by the ruined rice mill).

## Exits (walk warps, 3 wide) and arrival spots
| side | to | warp area | arrival spot here |
|---|---|---|---|
| N | `shrine_ruins` | x55–57, y0 (shrine gate + stone lanterns) | `from.shrine_ruins` 56,2 |
| S | `terrace_road` | x40–42, y83 (Switchback head post) | `from.terrace_road` 41,81 |
| W | `high_pasture` | x0, y18–20 (upper road) | `from.high_pasture` 2,19 |
| E | `mirror_tarn` | x103, y37–39 (east road) | `from.mirror_tarn` 101,38 |
All target `{ map, spot: 'from.kettlewick' }`.

## Doors (`door` warp → `int.<id>` spot `entry`; spot `door.<id>` on the same tile, in front of the door)
| building | object | door spot (tile) | | building | object | door spot (tile) |
|---|---|---|---|---|---|---|
| Quince Pantry | build.pantry | `door.pantry` 39,37 | | Elder Hall | build.elder_hall | `door.elder_hall` 48,36 |
| Kettle & Crane | build.teahouse | `door.teahouse` 66,26 | | Lamp loft (Lune) | build.house_f | `door.lamp_loft` 61,35 |
| Hask Forge | build.forge | `door.smithy` 49,63 | | Archive | build.archive | `door.archive` 30,21 |
| Brandt Carpentry | build.carpentry | `door.carpenter` 81,45 | | Thane house | build.house_d | `door.thane_house` 42,22 |
| Vey Apothecary | build.apothecary | `door.apothecary` 61,67 | | Steamrest Inn | build.inn | `door.inn` 43,9 |
| Orlo's Catch | build.fishmonger | `door.fishmonger` 63,60 | | School | build.school | `door.school` 38,49 |
| Quince house | build.house_b | `door.quince_house` 27,41 | | Hask house | build.house_a | `door.hask_house` 35,68 |
| Maren's house | build.house_g | `door.maren_house` 74,65 | | Brandt house | build.house_c | `door.brandt_house` 89,54 |
| Courier loft | build.courier_loft (ferry-hut sprite, own name/interior/residents) | `door.courier_loft` 87,23 | | | | |
Posy's Wick cottage is **not** here: it stands on the Switchback (`terrace_road`, cast.md + int.wick_cottage host).

## Spots
- **All 51 REQUIRED SPOTS** of cast.md Appendix B `kettlewick` (checked by the test). Seats sit on their bench tiles
  (`square.bench.1` Long Bench at the crane's base, `.2`/`.2.b` under the Elder Hall eaves, `.3` gossip bench by the
  noodle cart, `.4` by the Elder Hall steps); `square.noodle_stall` is behind Maribel's cart (`struct.stall_festival`),
  stools 1–4 on the customer side; pairs are 1 tile apart, `bridge.*.2` 2 tiles, `square.center.2` 4 tiles.
- `lamp_loft.roof(.2)`: on the teahouse terrace edge right beside the loft's roof ridge (the loft is built against
  the square wall, so its roof is level with the terrace; an NPC *on* the roof tile would be drawn behind the roof).
- Lore POIs (lore.md §7.3): `crane`, `ninefold_ring`, `notice_board`, `oldbridge`, `pebble_board`; `default` (56,47).
- Lune's round: shrine gate lanterns → 9 posts down the Hundred Steps → `lantern.post.1` (Ring, south) → crane →
  `lantern.post.2` (Oldbridge) → Lantern/Mill bridges → `lantern.post.3` (Pantry) → lanes → Switchback head post.

## Zones
| zone | props | |
|---|---|---|
| `mist.kettle`, `mist.oldbridge`, `mist.millrace` | `{ mist: .3–.4, dawn: true }` | river mist (see GAPS: no time gate yet) |
| `ambience.kettle` / `.forge` / `.chimes` / `.ducks` / `.steps` | `{ ambience: { stream / fire (+clang) / chimes / frogs / bamboo+birds } }` | |
| `shop.pantry`, `shop.fishmonger.stall`, `shop.noodle_cart` | `{ shop }` (+ `spot: square.noodle_stall` on the cart; the cart object carries `shop: 'noodles'` too) | shop fronts |
| `market.pitch.1–2` | `{ stall: true }` | the two daily stalls (east side of the square) |
| `night_market.pitch.1–5` | `{ stall: true, flag: 'lantern.craft' }` | empty 3×2 cobble pitches, 1-tile margins |
| `festival.square` | `{ festivals: [first_flush, harvest_table, long_night_kindling] }` | whole square |
| `festival.first_flush.bushes`, `festival.harvest_table.tables` | `{ festival, pots/tables }` | |
| `festival.mistblossom_viewing` | Hundred Steps + avenue | `festival.lanternfall` (`launch` tile on Lantern Bridge) |
| `festival.firefly_vigil` | riverside walk | `festival.long_night_kindling.steps` (the Hundred Steps) |

## Conventions for others
- Village fixtures (lanterns, fences, benches, signs, props, trees) carry state `{ fixed: true }` (trees also
  `protected: true`). Until pickup/chopping honour it, players can pick up `remove:'hand'` lanterns and chop the
  village trees (see the map-village report REQUESTS).
- Change coordinates in `plan.ts`, not in the dressing; re-run the test and the preview.

**Festival spots** (final wave): every villager stand of the eight festivals is a real spot here (`ff.*`, `mb.*`,
`fv.*`, `festb.<festival>.<npc>`, Long Night `festb.long_night_kindling.post.<k>`), from `_lib/festival_spots.ts`
(also paddies `ps.*`, steamrest `festb.steam_snow_fair.*`); the festivals system then adds none at runtime.
