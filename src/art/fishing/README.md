# art/fishing — fishing sprites (owner: fishing)

`fishing.art.ts`. Original designs; colours from the palette only.

| id | size | frames | used for |
|---|---|---|---|
| `fx.fishing.px` | 1×1 tl | 9: line, taut line, rod light, rod dark, rod metal, red (strain), foam, ripple, line shade | pixel-drawn rod and line curves (`PX` in src/systems/fishing/view.ts) |
| `fx.fishing.bobber` | 7×10, anchor waterline | 0 riding · 1 dipped · 2 pulled under | the Kesh-carved float: vermilion cap, cream band, ink quill |
| `fx.fishing.ripple` | 18×9 c | 5 expanding | rings round the float |
| `fx.fishing.shadow` | 24×9 c | small · medium · large/rare · legendary | fish-shadow tell (drawn with alpha) |
| `fx.fishing.alert` | 9×12 bc | 2 (ink / amber "!") | the bite emote |
| `fx.fishing.target` | 16×8 c | 0 water · 1 no water | cast landing ring while charging |
| `fx.fishing.glint` | 5×5 c | 1 | small sparkle |
| `ui.fishing.fish` | 17×8 tl | 0 rest (blue) · 1 telegraph (amber) · 2 surge (red) | tension-arc fish glyph |
| `obj.craft.fish_trap` | 18×18 bc | 0 empty · 1 baited · 2 catch inside | bamboo fish trap (behaviour `fish_trap`) |

Preview: `npx vite-node tools/art-preview.ts -- fx.fishing ui.fishing obj.craft.fish_trap --anim --scale 8 --bg grass --out .scratch/fishing/sheet.png`
