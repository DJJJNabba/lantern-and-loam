# UI skin (`ui.*`) — "paper, ink and lacquer"

Every UI skin sprite from ARCHITECTURE §9 plus some HUD extras. Cream mulberry paper with faint fibre, dark lacquered
wood frames, brass corner plates, vermilion accents, and amber for selection. All sprites are anchored top-left unless
listed otherwise. Owner: art-ui.

Files: `panels.art.ts` (panels, boards, plaques), `widgets.art.ts` (slots, buttons, tabs, bars, small controls),
`icons.art.ts` (12×12 icons), `hud.art.ts` (clock, emotes, pad and tap glyphs, map pin, touch overlay), `logo.art.ts`,
`lib.ts` (helpers), and `proofs.ts` (a Node mock-up tool that the game does not load).

## Nine-slice rules (for the toolkit)
- `meta.slice = [l, t, r, b]`. The renderer **tiles** edge bands and the centre, so every band is uniform along its
  length and centre textures tile seamlessly. The proofs check this at 20×18 through 101×57.
- `meta.content` gives the padding from the sprite edge to where content goes. It is either a number or
  `[l, t, r, b]`.
- **Fixed-height** pieces keep one repeatable row so they still work when stretched, but they look as designed only
  at their natural height: `ui.nameplate` 14, `ui.choice*` 14 (multi-line choices just grow downwards), `ui.banner`
  20, `ui.coin.plaque` 16, `ui.divider` 5, and `ui.bar.*` fills 6.

| id | size | slice l,t,r,b | content | use |
|---|---|---|---|---|
| `ui.panel` | 32×32 | 7,7,7,7 | 7 | Default panel: paper in a lacquer frame with brass corners |
| `ui.panel.slim` (+) | 16×16 | 4,4,4,4 | 4 | HUD-weight panel (clock plaque, choice box, small pop-ups) |
| `ui.panel.paper` | 24×24 | 4,4,4,4 | 4 | Loose sheet with a folded corner (cards, shop rows, detail panes) |
| `ui.panel.wood` | 34×34 | 5,5,5,5 | 5 | Plank board (shops, storage, signboards) |
| `ui.panel.dark` | 16×16 | 4,4,4,4 | 4 | Translucent indigo (alpha ~0.72) for overlays; text `paper.4` |
| `ui.tooltip` | 30×18 | 10,7,4,4 | 10,4,4,3 | Paper tag with a see-through string hole at the top-left |
| `ui.dialogue` | 48×36 | 10,7,10,7 | 12,6,12,6 | Hand-scroll with rollers; place the portrait window inside it |
| `ui.dialogue.portrait` (+) | 54×54 | 3,3,3,3 | 3 | Frame for a 48×48 portrait; draw the portrait at +3,+3 (mist backdrop) |
| `ui.nameplate` | 32×14 | 5,6,5,3 | 5,3,5,2 | Speaker name; text `paper.4`; overlap the scroll top by about 5 px |
| `ui.choice` / `.selected` | 24×14 | 10,10,3,3 | 10,2,3,2 | Choice rows with a lantern bullet (unlit or lit); text starts at x+11 |
| `ui.toast` | 28×18 | 8,5,4,5 | 7,4,4,4 | Notification slip with a vermilion spine |
| `ui.prompt` | 24×18 | 9,5,5,8 | 4,3,4,6 | World prompt bubble; `meta.tail` = [5,17] is the tail tip (bottom-left) |
| `ui.input` | 24×14 | 3,3,3,3 | 3 | Text field |
| `ui.divider` (+) | 24×5 | 8,0,8,0 | – | Brush-stroke rule |
| `ui.banner` (+) | 48×20 | 13,9,13,10 | 13,3,13,5 | Item-get / achievement ribbon; text `paper.4`, shadow `vermilion.0` |
| `ui.summary.header` (+) | 40×24 | 10,9,10,4 | 6,6,6,3 | Hanging board for day-summary and shop titles (title font, `paper.4` + ink outline) |
| `ui.hotbar.frame` (+) | 24×24 | 5,5,5,5 | 4 | Lacquer tray behind the hotbar: size = n·pitch + 6, slots at +3 |
| `ui.coin.plaque` (+) | 40×16 | 16,13,4,2 | 17,4,4,3 | Chime counter with a coin in its cap; right-align numbers to w−5, y+4 |
| `ui.key` (+) | 12×13 | 3,3,3,5 | 2,2,2,4 | Key-cap blank; draw the key label on its top face |
| `ui.slot` | 18×18 | 4,4,4,4 | 1 | Inset paper well (draw at 20 on touch) |
| `ui.slot.selected` | 18×18 | 4,4,4,4 | 1 | Amber glow ring |
| `ui.slot.hotbar` | 20×20 | 5,5,5,5 | 2 | Sturdier hotbar slot |
| `ui.button` `.hover` `.down` `.disabled` | 32×18 | 4,4,4,6 | 4,3,4,4 | Vermilion lacquer plaque; label `paper.4`, shadow `vermilion.0`; on `.down` the label moves down by `meta.labelDy` = 1; disabled label `stone.2` |
| `ui.button.secondary` `.hover` `.down` `.disabled` | 32×18 | 4,4,4,6 | 4,3,4,4 | Paper plaque for Back / Cancel / Later (style guide §3.5): `f.button(id, r, 'Cancel', { style: 'button.secondary' })`; the toolkit draws an `ink.0` label on it |
| `ui.tab` / `.active` | 24×16 | 4,5,4,2 | 4,4/5,4,2 | Paper index tabs with an open bottom; overlap the panel top by 2–3 px; active tab ~2 px taller |
| `ui.bar.frame` | 16×10 | 3,3,3,3 | 2 | Bar well; draw the fill inset 2 px (height = frame h − 4) |
| `ui.bar.energy` / `.health` / `.fill` | 16×6 | 2,2,5,2 | – | Tea leaf with a pointed tip / vermilion / amber; draw at fill width ≥ 7 |
| `ui.scroll.track` / `.thumb` | 6×16 / 6×12 | 2,3,2,3 | – | Vertical scrollbar |
| `ui.slider.track` | 16×6 | 3,2,3,2 | – | Horizontal groove |

## Plain sprites
| id | size | notes |
|---|---|---|
| `ui.slider.knob` | 9×12 | `meta.center` [4,5] |
| `ui.check` / `ui.check.on` | 12×12 | Box at (0,3) 10×9; the brush tick overshoots the top-right |
| `ui.cursor` | 12×14 | Brush tip; **anchor = hotspot (0,0)** |
| `ui.cursor.hand` | 12×14 | Pointing hand; anchor/`meta.hotspot` (2,0) |
| `ui.arrow.next` | 9×8 ×2 | anim `bob` (3 fps) |
| `ui.arrow.left` / `.right` | 8×11 | |
| `ui.quality.1|2|3` | 7×7 | Copper leaf / silver leaf / gold lantern; draw at the slot's (x+1, y+h−8) |
| `ui.bond.empty|half|full` | 11×11 | Knotted red cord; space them 12–13 px apart |
| `ui.close` | 11×11 | Vermilion seal with an X |
| `ui.clock.dial` (+) | 44×44 ×3 | Frames 0 day, 1 dusk, 2 night. `meta.track` {cx:22, cy:24, r:12}: sun/moon at (cx + r·cosθ, cy − r·sinθ), θ 180°→0°; `meta.stamp` [16,26] is where the 12×12 weather stamp goes |
| `ui.clock.sun` / `.moon` (+) | 9×9 | Sun is emissive amber; `meta.center` [4,4] |
| `ui.emote.happy|sad|angry|love|question|exclaim|sleep|music|idea` (+) | 16×16 | Anchor [7,15] (tail tip), so draw at the point above a head |
| `ui.pad.a|b|x|y` (+) | 13×13 | Round blanks; a notch shows the button's position; draw the letter centred in `paper.4` |
| `ui.tap` (+) | 12×12 | "Tap" hint glyph |
| `ui.map.pin` (+) | 9×13 | Anchor [4,12] (the tip) |
| `ui.touch.stick.base` / `.knob` | 48×48 / 24×24 | Per-pixel alpha; `meta.center` |
| `ui.touch.btn` | 28×28 | Translucent round button (draw at scale 2 for the big Use button); overlays `.use` `.interact` `.menu` are 28×28, drawn at the same x,y |
| `ui.logo` | 200×64 | Title; the lantern in "Loam" is emissive amber (bloom-friendly) |
| `ui.logo.small` (+) | 96×28 | Corner and loading-screen mark |

## Icons `ui.icon.<name>` (12×12, outlined)
coin, energy, health, clock, sun, moon, bond, quest, mail, map, bag, craft, skills, almanac, social, settings, sort,
trash, lock, check, cross, plus, minus, info, star, gift, key, hammer, fish, leaf, sword, lantern, save, players,
chat, emote. Weather and season icons are seal **stamps**: `weather.clear|cloudy|mist|rain|storm|snow|wind`,
`season.spring|summer|autumn|winter`. All read on paper and on `ink`/`indigo` backgrounds, and inline with `{i:ui.icon.coin}`.

(+) = an extra beyond ARCHITECTURE §9.

## Text colours that work on this skin
Paper: `ink.0` body, `ink.1` secondary, `vermilion.1` emphasis or time, `straw.0` money. Lacquer and dark: `paper.4`.
Over the world: `paper.4` with `outline: 'ink.0'`. Stack counts: `small`, `paper.4`, outline `ink.0`.

## Verify
```
npx vite-node tools/art-preview.ts -- ui. --out .scratch/art-ui/sheet.png --scale 4
npx vite-node src/art/reference/mock-scene.ts -- dusk --out .scratch/art-ui/dusk-bg.png   # title backdrop
npx vite-node src/art/ui/proofs.ts      # proof-hud-day/night, inventory, dialogue, shop, touch (506x234), title, nine-stress
```
