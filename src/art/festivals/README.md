# art/festivals — festival props, string pieces, spring/summer keepsakes (owner: festivals-a)

`props.art.ts` default-exports SpriteSource[]:

| id | size | notes |
|---|---|---|
| `obj.fest.post` | 16×30 | festival board (join / guide), roofed, green ribbons |
| `obj.fest.tea_pot` | 16×20 | potted tea bush with pale shoots (First Flush) |
| `obj.fest.mat` | 32×32, 4 frames | 2×2 woven picnic mat, family-colour borders (vermilion, indigo, tea, plum) |
| `obj.fest.stake` | 10×22, 2 frames | bamboo lane stake with a pennant (Paddy Splash) |
| `obj.fest.judge_table` | 48×22 | 3×1 tasting table: cloth, nine cups, kettle |
| `obj.fest.hooded_lantern` | 12×26, 2 frames | stone post lantern under an indigo hood (Firefly Vigil) |
| `obj.fest.blossom_lantern` | 10×18, 2 frames | small paper lantern with a painted blossom, hung low |
| `obj.fest.duck_gate` | 16×20 | bamboo gate with a ribboned crossbar |
| `obj.fest.ribbon_post` | 10×24 | post with green picker's-knot ribbons |
| `fx.fest.cord` | 1×1 | string segment (stretched with scaleX + rot) |
| `fx.fest.pennant` | 6×7, 6 frames | red, straw, tea, blossom, paper, indigo |
| `fx.fest.lantern` | 5×8, 4 frames | amber, blossom, indigo (hooded), tea |
| `fx.fest.leaf` | 5×4, 2 frames | tea-leaf garland piece |
| `fx.fest.wish_lantern` | 10×13, 2 frames | sky lantern unlit / lit (amber is emissive) |
| `item.bud_saucer` `item.blossom_fan` `item.golden_seedling_pin` `item.captain_feather` `item.firefly_jar` | 16×16 | keepsake icons |

ObjectDefs for the props are registered at runtime by `src/systems/festivals/core/props.ts` (ids `fest.*`).
Strings are drawn by `src/systems/festivals/core/world-draw.ts` (`ctx.decor.string`).

Verify: `npx vite-node tools/art-preview.ts -- obj.fest. --out .scratch/festivals-a/props.png --scale 4`
