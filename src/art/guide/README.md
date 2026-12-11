# art/guide — the painted valley map, input glyphs, the where-next lantern

Owner: onboarding. Used by `src/systems/guide`. All sprites anchored top-left.

| id | size | notes |
|---|---|---|
| `guide.map.valley` | 248×156 | ink-and-wash map of the Grandmother's shoulder on worn paper; places at `layout.ts` nodes, roads per ARCHITECTURE §10, no labels |
| `guide.map.glade` | 50×32 | Spirit Glade + its mist path; draw at `GLADE_AT` once found |
| `guide.map.fog` | 34×20 | soft cloud (per-pixel alpha) over places not yet visited |
| `guide.map.ring` | 11×11 | selected-place ring |
| `guide.marker.lantern` | 11×15 ×2 | where-next paper lantern (anim `flicker`) |
| `guide.marker.arrow` | 9×9 | bobbing arrow over an on-screen target |
| `guide.glow` | 32×14 | soft amber ellipse (alpha) under the target |
| `guide.glyph.mouse_l|mouse_r|wheel|stick` | 12×12 | input glyphs |
| `guide.glyph.hold|drag|pinch|swipe` | 12×12 | touch gestures (`ui.tap` is the plain tap) |
| `guide.glyph.btn_use|btn_act|btn_menu|btn_dodge|btn_emote` | 13×13 | mini touch buttons matching `ui.touch.btn.*` |

`layout.ts` (not an art module): `MAP_W/H`, `MAP_NODES` (id, x, y, label side, `hidden`), `MAP_EDGES`, `GLADE_AT`,
`nodeOf(id)`. Move a node there and both the painting and the Map tab follow.

Verify: `npx vite-node tools/art-preview.ts -- guide. --out .scratch/onboarding/art.png --scale 3`
