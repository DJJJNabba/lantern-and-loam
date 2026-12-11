# art/winter — generated snow caps (owner: art-polish)

`snowcaps.art.ts` adds `<id>@winter` for outdoor props that had no winter variant. The sprite store already picks
`@winter` ids in winter, so nothing else needs wiring.

How it works: the `@winter` source bakes the ORIGINAL sprite and runs `snowFrame()` on every frame — snow on each
upward-facing surface (pale `snow.0` rim above, `snow.3` body, `snow.2` at the shaded right end, a small mound on
runs ≥ 6 px, lone slope pixels included, lone spikes skipped). Emissive pixels (flames, lit paper) are never covered.
Size, frames, anchor, anims and meta are the original's.

## Covered ids (the `CAP` list)
fences + gates (`obj.fence.*`, `obj.gate.*`), yard furniture (`obj.yard.bench`, bird_bath, stone_basin, kennel,
rabbit_hutch, duck_house, nest_box, hay_rack, bee_skep_decor, owl_perch, brush_peg, milk_churn_stand, salt_lick),
outdoor machines (bee_hive, charcoal_kiln, furnace, mill, seed_maker, rice_polisher, withering_rack, drying_rack,
fermenting_cask, pickling_crock, miso_vat, vinegar_jar, stone_mill, oil_press), scare chimes, mushroom log,
props (cairn, firewood, ore_cart, tea_rack, telescope), rocks and stumps (`obj.node.*`), stone toad, plot stake,
rubble clearing, `build.mine_mouth`, `build.ropeway_station`.

## Conventions
- An id is skipped if its module already exports `<id>@winter`. If you hand-draw a winter variant for one of the
  ids above in its own module, **remove it from `CAP`** (otherwise the validator reports a duplicate id).
- Add an outdoor prop: put its id in `CAP` and its module in the import list.
- `snowFrame(frame)` is exported for reuse (e.g. a festival prop's own winter sprite).

## Verify
```
npx vite-node tools/art-preview.ts -- obj.fence obj.node --row season.winter --bg grass --out .scratch/<you>/snow.png
npx vite-node tools/validate.ts -- --only art      # no duplicate ids
```
