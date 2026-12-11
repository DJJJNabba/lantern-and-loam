# art/props_extra — extra props for the map makers (owner: art-direction)

Sprites in `props.art.ts`; ObjectDefs in `src/content/objects/props_extra.ts` (all scenery: no item, `remove: 'none'`).
Bottom-centre anchor, light from the upper-left, coloured outlines; preview sheet: `.scratch/art-direction/props2.png`.

| Object id (sprite `obj.<id>`) | Size | Frames | Use |
|---|---|---|---|
| `prop.telescope` | 1×1 (16×30) | 1 | Linnet's loft; cast shadow |
| `prop.wall_nets` | 2×1 wall (32×22) | 1 | fishmonger / ferry hut: net on two pegs with cork floats |
| `prop.wall_floats` | 1×1 wall (16×22) | 1 | cord of three carved floats |
| `prop.wall_map` | 2×1 wall (32×20) | 1 | map of the Hollow Stair; `sign` behaviour (`props.text`) |
| `prop.rite_calendar` | 1×1 wall (16×24) | 1 | nine-lantern rite calendar; `sign` behaviour |
| `prop.weapon_rack` | 2×1 (32×30) | 1 | spear, staff, blade, bill; against a north wall |
| `prop.fish_tank` | 2×1 (32×26) | 4, anim `idle` 3 fps | drifting fish, swaying weed |
| `prop.trophy_shelf` | 2×1 (32×30) | 1 | mounted fish plaque, cup, rosette, float |
| `prop.cellar_stair` | 2×1 floor (32×16) | 1 | open hatch with steps down; decor only — give it `behavior: 'door'` + a warp if it should lead somewhere |
| `prop.laundry_line` | 3×1 (48×30) | 1 | sways (`sway 1.2`) |
| `prop.tea_rack` | 2×1 (32×28) | 1 | outdoor three-tier withering rack |
| `prop.firewood` | 1×1 (16×18) | 3 variants | low stack · tall stack · heap with axe |
| `prop.prayer_flags` | 3×1 (48×34), walkable | 1 | sways (`sway 1.4`) |
| `prop.cairn` | 1×1 (16×20) | 2 variants | trail cairn; v1 has moss + red ribbon |
| `prop.ore_cart` | 1×1 (18×20) | 1 | depths / Hollow Stair |
| `prop.rail` | 1×1 floor | 16 (`connects: 'rail'`) | straights, curves, crossings |

Wall pieces (tag `wall`) go on the LOWER row of a 2-row wall face (src/art/interiors/README.md).
Already exist elsewhere: village well on land = `struct.well` / `yard.well`; mossy stone toad = `struct.stone_toad`.
Also added: `ui.emote.sweat` (in src/art/ui/hud.art.ts, EMOTE_GLYPHS).

Verify: `npx vite-node tools/art-preview.ts -- obj.prop. --anim --out .scratch/<you>/p.png --scale 4 --bg dirt`
