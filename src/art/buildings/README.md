# art/buildings — architecture, structures and lanterns

Owner: art-buildings. Kettlewick architecture (ART_BIBLE §5) generated in code: a parametric **building kit**, the
village and farm exteriors, valley structures, the Nine Great Lanterns and placeable lanterns.

## Conventions (all sprites here)
- Anchor = bottom-centre of the footprint (sprite may be wider/taller; eaves overhang ~5 px each side).
- **Frame 0 = day/unlit, frame 1 = lit night** (emissive lanterns, glass remapped to amber, glowing doorways).
  Window glass uses the `glass` ramp, so the `windows.lit` row also lights frame 0 at dusk with no behaviour.
- Every sprite also has an **`<id>@winter`** variant (snow on roofs/caps, same frames). Buildings are `seasonal`
  (moss + potted plants follow the season rows).
- `meta.light` (single) or `meta.lights[]` = suggested lights `{dx, dy, radius, color, flicker}` px from the anchor;
  `meta.smoke` = chimney mouths `[dx, dy]`; `meta.steam` (inn); `meta.door` = door tile `[dx, dy]` from footprint
  top-left; `meta.footprint` = `[w, h]` tiles.
- Content (`src/content/objects/build_*.ts`, `struct_*.ts`, `lantern_*.ts`) mirrors these: `props.door`,
  `props.litFrame: 1`, `light`. A behaviour shows `litFrame` while lit (dusk..dawn for 'building'/'light'; `state.lit`
  for 'rite_lantern' / 'rite_witness').

## Kit (`./kit`) — usage
```ts
import { building, compositeBuilding, structure } from './kit';
export default building({
  id: 'build.my_shop', size: [5, 4], wall: 'plaster', roof: { style: 'hip', mat: 'slate', ornament: 'curl' },
  door: { tile: 2, kind: 'curtain', cloth: 'indigo', crest: 'quince' }, windows: [{ x: 1 }, { x: 4, box: true }],
  lanterns: [{ x: 1.6 }], sign: { kind: 'hang', x: 4.5, symbol: 'herb' }, chimneys: [{ x: 4 }], veranda: [1, 3],
  storeys: 1, moss: 0.3, front: (c, g, o) => { /* props in sprite px; g.tx(t) = x of tile t; g.base = ground row */ },
});  // -> [build.my_shop, build.my_shop@winter], 2 frames each
```
- `wall`: plaster (timber-framed) · plank · stone · whitestone · log · bamboo · slat · screen; `upper` for storey 2.
- `roof.style`: hip · gable · gablefront (A-frame facing the street) · shed; `roof.mat`: slate · shingle · thatch ·
  bark · copper; `ornament`: curl · horn · plain · finial · crane · bell · flame · nine. Tile roofs get upturned corners.
- Doors (`door.kind`): screen (sliding paper) · plank · curtain (shop curtain + crest) · double · barn · round ·
  boarded · open. Height ≈ 26 px (characters are 32). Crests: ring, quince, crane, kettle, steam, leaf, fish, hammer,
  nine, spiral, book, star, pick, bell, saw, herb.
- Windows: lattice · round · shutter · slit · barred · tall (+ `box` flower box). Storey 2 adds a pent roof.
- `compositeBuilding({ id, size, parts: [{ spec, at }] })` joins blocks on one baseline (inn + bathhouse wing,
  farmhouse + kitchen wing). `structure({ id, w, h, frames?, litFrames?, draw(c, {lit, winter, frame}) })` wraps any
  custom painter with outline, lit-glass remap and the winter snow pass.
- Painters (`kit/paint.ts`): `roofFace`, `eaveEdge`, `ridgeCap`, `wall`, `footing`, `windowAt`, `door`,
  `hangLantern`, `hangingSign`, `nameBoard`, `chimney`, `awning`, `counter`, `railing`, `steam`, `shrineRope`,
  `bell`, `lacquerPost`, `firewood`, `pottedPlant`, `jar`, `barrel`, `crates`, `dryingRack`, `herbBundle`, `bench`,
  `moss`, `snowRoof`, `snowCaps`, `lightGlass`.

## Catalogue
Village (`village.art.ts`, specs in `specs-village.ts`) — footprint, door [dx,dy]:
| id | fp | door | id | fp | door |
|---|---|---|---|---|---|
| build.pantry | 6×4 | 2,3 | build.teahouse (2 storeys, crane) | 8×5 | 3,4 |
| build.forge (open bay, ember glow) | 6×4 | 2,3 | build.carpentry | 6×4 | 1,3 |
| build.inn (+bathhouse wing, steam) | 10×5 | 2,4 | build.apothecary | 5×4 | 2,3 |
| build.archive | 7×5 | 3,4 | build.school | 6×4 | 3,3 |
| build.fishmonger | 5×4 | 4,3 | build.elder_hall | 8×5 | 3,4 |
| build.shrine_hall | 7×5 | 3,4 | build.lodge | 6×4 | 2,3 |
| build.ranger_cabin | 5×4 | 2,3 | build.ferry_hut | 4×3 | 1,2 |
| build.pasture_hut | 4×3 | 1,2 | build.ropeway_station (broken) | 6×4 | 1,3 |
| build.mine_mouth (Hollow Stair) | 5×4 | 2,3 | | | |

Homes: house_a Hask 5×4 (2,3) · house_b Quince 6×4 (2,3) · house_c Brandt 5×4 (1,3) · house_d Thane 6×4 (2,3) ·
house_e Wick cottage 4×3 (1,2) · house_f Tarrow lamp loft 4×4 (1,3) · house_g Maren 5×4 (3,3) · house_h Reed
farmstead 6×4 (3,3).

Farm (`farm.art.ts`, footprints from `content/buildings/farm.ts`): farmhouse 7×5 (3,4) · farmhouse_kitchen 7×5 (2,4)
· farmhouse_cellar 7×5 (2,4) · farmhouse_loft 8×5 (2,4) · coop / coop_large 6×3 (4,2) · barn 7×4 (3,3) · barn_large
7×4 (2,3) · silkhouse 5×3 (2,2) · tea_shed 6×4 (2,3) · storage_shed 5×3 (2,2) · hive_stand 3×2 · koi_pond 5×4 ·
well 3×3 · glasshouse 7×6 (3,5) · glasshouse_ruined 7×6 (1 frame).

Great lanterns (`lanterns-great.art.ts`): `obj.struct.lantern_{loam,leaf,stream,grove,hearth,stone,herd,craft,moon}`
(dark/lit; accent glow per Warden), `obj.struct.offering_stone` (lit = nine-dot glows),
`obj.struct.offering_stone_dots` (frames 0..9 = n dots lit), `obj.struct.ring_<warden>` Ninefold Ring (dark/lit).

Structures (`structures.art.ts`, `obj.struct.*`): shrine_gate*, bell_frame, ribbon_tree, bridge_post*,
bridge_post_wood*, crane_pole*, notice_board, well, stall_{produce,pottery,lanterns,tea,festival}*, fen_cart (frames
0-1 idle, 2-3 idle lit; anims `idle`, `idle_lit`), bench_stone, bench_wood, signpost, marker_nine, waystone (frames
0..8 = 1..9 dots), ruin_{column,column_broken,lantern,stairs,wall}, ferry_boat*, ropeway_pylon, spring_rocks,
bamboo_spout (4-frame `idle`), bunting (connects: frame = mask), lantern_string (connects: frame = mask, +16 lit).
`*` = has a lit frame 1.

Placeable lanterns (`lanterns.art.ts`): `obj.lantern.{paper_amber,paper_red,paper_blue,paper_green,paper_pink,
stone_small,stone_tall,post,hanging_pole,floor_lamp,candle_cluster,floating,string_post}` (unlit/lit) and icons
`item.lantern_<kind>`. `lantern.post` panes are NOT glass, so posts stay dark until the lamplighter lights them.

## Verify
```
npx vite-node tools/art-preview.ts -- build. --out .scratch/art-buildings/b.png --scale 2 [--anim] [--night]
npx vite-node src/art/buildings/preview-street.ts -- street|lanterns|farmhouse [night] [winter]
```
Proofs: `.scratch/art-buildings/street*.png`, `lanterns-night.png`, `farmhouse.png`. If you change a spec's size or
door, re-check the matching ObjectDef in `src/content/objects/build_*.ts`.
