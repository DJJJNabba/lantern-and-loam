# Wild maps B — Reed's Commons, High Pasture, Steamrest, Lantern Shrine, Hollow Stair, Cloudgate

Owner: map-wilds-b. Files: `paddies.ts`, `high_pasture.ts`, `steamrest.ts`, `shrine_ruins.ts`, `hollow_stair.ts`,
`cloudgate.ts`, helpers in `_lib/wilds_b/`: `grid` `flora` `water` `poi` (copied from `_lib/wilds_a`, same API:
masks/noise/trails, the ONE `tree()` helper, lakes/streams/shore dressing, `exit`/`building`/`sign`/`must`),
`kit.ts` (`Kit` = kept spots + open mask + `put/maybe/lamp`; `band`, `fenceLine`, `greatLanternAt`, `flagGate`,
`windGrass`, `flowerDrift`, `sprinkle`), `required.ts` (REQUIRED spots + world-graph EDGES), `wilds_b.test.ts`.
Layout uses a FIXED-seed rng (`Kit.L`, seeded by map id) so landmarks and spots never move; trees/nodes/decor use `m.rng`.

## Maps
| map | size, region | exits (arrival spot on this map) | identity |
|---|---|---|---|
| `paddies` Reed's Commons | 80×64 paddies | W x0 y50-52 → farm (`from.farm`), N x37-39 → mirror_tarn (`from.mirror_tarn`) | three tiers of flooded `paddy` stepping down N→S between dry-stone walls; one grid of grassy dykes (spines x6,16,26,38,50,60) with plank crossings; the Sharing Sluice (9 `farm.flume_gate`, flowing) feeding a head channel and feeders that spill through the walls; fallow paddies (mud, reeds); farmstead + duck ponds; Heron Stones islet; scare-chime line; rice-mill ruin on the river |
| `high_pasture` | 80×60 pasture | E x79 y28-30 → kettlewick, S x40-42 → hollow_stair | windswept meadow (tall grass/tufts/flower drifts, sway 1.6–1.8); Shepherd's Knuckle (rock fist, steps, Herd Lantern on top); Bram's hut + bench + dry-stone goat fold; fenced cattle meadow; Bellbrook with stepping stones, Amber Pool; Amberside House ruin; stargazing slab; singing rock; Wind Pines on the cliff edge over the lowland cloud; the UPPER MEADOW (NW pocket) |
| `steamrest` Steamrest Springs | 56×50 springs | W x0 y40-42 → shrine_ruins | 11 `water_spring` pools on four rock terraces stepping down from the source cave (NE); bamboo spouts at each wall foot; stone lanterns; Kettle Stone + Hearth Lantern; Egg Pool, Dye Rocks, Oben's shrine (skeps); the inn's boarded bathhouse (pocket) + plank terrace; pool nine; public footbath; maples and bamboo |
| `shrine_ruins` Lantern Shrine | 72×64 ruins | S x34-36 → kettlewick, E x71 y30-32 → steamrest, N x40-42 → cloudgate (`requires: 'cloudgate.open'`, lockedText) | the top flights of the Hundred Steps (stone lanterns, mistblossoms, shrine-gate decor); flagstone courtyard with `build.shrine_hall`, bell frame, ribbon tree, Kindling Brazier, Ledger lectern, chess table under a pine, the shrine plum; the roofless Hall of Keeping (NW); the overgrown processional way N with broken columns |
| `hollow_stair` | 56×52 depths | N x27-29 → high_pasture, S x27-29 → cedarhush | quarry cirque; `build.mine_mouth` cut into the N face (door → `depths:1` spot `entry`); Dolm's niche (Stone Lantern) and the Delvers' `depths.lantern_rack`; `build.lodge` with porch, Garrick's chair, writable tally board; plank tramway + ore carts; spoil heaps (rock nodes, a boulder); a quarry bench; brook turned into the Stair by the Hollen sluice |
| `cloudgate` Cloudgate Pass | 56×56 pass | S x26-28 → shrine_ruins | a tongue of bare rock in a sea of cloud (`snow` beyond cliff edges + mist 0.9–0.95 rim zones); switchbacks between rock bands; Tilly's Cairn at the last turn; the rock arch; Hushwell; the saddle platform with the Moon Lantern, Kindling Stone, Hush's snowbank, prayer flags (`struct.bunting`) and cairns |

Doors (ARCHITECTURE §10): `build.house_h` → `int.reed_farmstead` (`door.reed_farmstead`), `build.pasture_hut` →
`int.pasture_hut` (`door.pasture_hut`), `build.shrine_hall` → `int.shrine_hall` (`door.shrine_hall`), `build.lodge` →
`int.lodge` (`door.lodge`), `build.mine_mouth` → `depths:1@entry` (door warp on the tile in front; spot `mine.mouth`).

## Spots
All cast.md Appendix B spots + lore POIs + arrival/door spots — the list is `_lib/wilds_b/required.ts` (tested).
- paddies: duck_pond(.2), dyke.path(.2 = road out toward the tarn/Kettlewick, .3 = slumped dyke), farmstead.gate/porch,
  farmstead.roof(.2) (Linnet's plank roof-deck on the tier above the house, with `furn.globe`), paddy.north/south ·
  lore commons_sign, sharing_sluice, heron_stones, rice_mill, duck_roll.
- high_pasture: cattle.meadow, goat.fold, pasture_hut.bench/porch(.2), singing.rock(.2), stargazing.rock(.2/.3),
  wildflower.slope · lore pasture_sign, lantern_herd, amberside_house, wind_pines, cloudwall · knuckle.top,
  upper_meadow.gate (inside) / upper_meadow.out, boon.herd (in the upper meadow).
- steamrest: bathhouse.terrace, footbath(.2), inn.door (the inn's bath door; the inn itself stands in Kettlewick),
  springs.edge · lore inn_sign, lantern_hearth, egg_pool, bathhouse_door, pool_nine · kettle_stone, oben_shrine,
  dye_rocks, bathhouse.inside, boon.hearth.
- shrine_ruins: courtyard(.gate), inscription.wall(.2), ruins.hall, shrine.bell, shrine.steps(.2 top, .3 bottom),
  stone_table(.2) · lore shrine_gate, keepers_wall, panel_kindling, ledger, shrine_plum · kindling_brazier,
  almanac_board, processional_way.
- hollow_stair: lodge.door/porch/porch.chair, mine.mouth (door tile), mine.mouth.edge · lore lodge_sign, stair_arch,
  lantern_stone, tally_board, stair_sluice · lantern_rack, lodge_bed (depths DEFEAT_RULES wake spot — see GAPS), boon.stone.
- cloudgate: kindling_stone, lantern_moon, hushwell, tilly_cairn, cloud_sea, cloud_arch, hush.sleep, boon.moon.
Great lanterns: `lantern_herd`, `lantern_hearth`, `lantern_stone`, `lantern_moon` — the spot is where the player stands
in front of the `struct.offering_stone` (state `{ lantern: <kind> }`). No great lantern at the shrine (Leaf is on the Switchback).

## Finale staging (cloudgate, lore.md §10.6)
Moon Lantern 3×2 at (27,7), Kindling Stone (27-28,10), `lantern_moon` (28,11), `kindling_stone` (27,11).
`finale.1..12` inner arc and `finale.13..28` outer arc south of the stone, numbered west→east, all facing up.
`warden.brumble … warden.hush` (Kindling Song order) on an arc behind the lantern, west→east, facing down.
`hush.sleep` (33,8): the snowbank against the lantern's east side. Zone `finale` = the saddle. `cloud_sea` (44,12) = view.

## Zones and flags
- **Pockets** (`{ flag, pocket: true }`, entered only by same-map walk warps that `requires` the flag, lockedText given):
  `upper_meadow` (`rite.herd`; gate warps at the broken gate x18-19 y17/19), `bathhouse` (`steamrest.bathhouse`; warps
  at its boarded door x21/23 y30). Systems need do nothing: the warps open with the flag.
- `springs` (steamrest) `{ flag: 'rite.hearth', hot, restores: 'energy' }` over every pool: cold/still until lit.
- Cloudgate: shrine_ruins N exit `requires: 'cloudgate.open'`.
- Mist: `mist.basin` .3, `mist.upper_meadow` .9, `mist.edge` .5, `mist.steam` .35, `mist.ruins` .4,
  `mist.summit_path` .7, `mist.bowl` .25, `mist.cloud_sea.*` .9–.95, `mist.switchbacks` .5.
- Ambience: map layers (birds/frogs/wind/stream/night.hush) + zones `ambience.frogs|stream|wind|chimes|springs|stair`.
- Forage/regrow (`forage*`, `regrow*`): banks only on paddies; open ground elsewhere. Fish: terrain decides
  (`paddy`, `water_pond` duck ponds/Amber Pool/Hushwell, `water` river/brooks, `water_spring`); zones `duck_ponds`,
  `amber_pool` `{ fish: 'pond' }`. Pasture zones `pasture.goat_fold` / `pasture.cattle_meadow` `{ pasture }` for ranching.

## Lore markers (sign objects: `state.text`, `state.lore`)
song_planting_call (duck house), legend_tuft_and_the_lost_kid (Knuckle), inscription_amberside_doorpost,
legend_oben_spare_bowl (Oben's shrine), inscription_keepers_wall, inscription_kindling_panel,
lantern_ledger_last_pages (`furn.reading_desk`), almanac_mist_sayings (almanac board), delvers_guild_rules (lodge
sign), note_moon_lantern (Tilly's Cairn), inscription_hushwell, song_kindling_song (plinth). Plus text-only boards and
stones for every gazetteer inscription. Relic dig spots (`forage.dig_spot` with `state.item` = relic id) in the Hall of Keeping.

## Conventions
- Gates on fences are open gaps or `{ open: true }` gates: NPC paths and the test world treat any gate object as solid.
- Props/lanterns placed here carry `{ fixed: true }`; map-built objects are protected anyway (§12).

## Verify
```
npx vitest run src/content/maps/_lib/wilds_b      # builds, required spots, reachability ×5 seeds, pockets sealed, warps/edges, neighbours
npx vite-node tools/map-preview.ts -- paddies --spots --warps --out .scratch/map-wilds-b/final_paddies.png
npx vite-node tools/validate.ts -- --only world   # expected warnings: the pocket spots (warp-only)
npm run shot -- --wait 6000 --params "map=cloudgate&spot=finale.20&time=2300&hud=0" --out .scratch/map-wilds-b/x.png
```
