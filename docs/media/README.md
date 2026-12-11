# docs/media — pictures for the README and docs

Three kinds of picture live here:

- `postcard-*.png`: in-game screenshots (1920×1080, rendered by the game itself with `npm run shot`; no paint-over).
- `shot-*.jpg`, `banner.jpg`: frames of the trailer (960×540, cut from the lossless trailer cuts), so they carry the
  trailer camera's bloom, grain and tilt-shift. Letterboxed cuts are cropped to the picture (except `shot-phone.jpg`).
- `teaser.webp`: an animated 14-second montage of the trailer (720×405, 12.5 fps) for the top of the README.

## Postcards

| File | Shows |
|---|---|
| `postcard-farm-dawn-mist.png` | Ninth Step Farm at dawn in mist: the farmhouse, mailbox, shipping crate and the lower field |
| `postcard-kettlewick-dusk.png` | Kettlewick at dusk with the lanterns lit |
| `postcard-teahouse-lanterns.png` | Inside the teahouse: the counter, the hearth kettle, tatami rooms and paper lanterns |
| `postcard-vaults-relit-lantern.png` | The Lantern Vaults (Hollow Stair floor 25): a relit vault lantern opening a circle of light |
| `postcard-high-pasture-golden.png` | High Pasture's wildflower slope in the late spring sun, long tree shadows |
| `postcard-mirror-tarn-dawn-mist.png` | Mirror Tarn's reed shore at dawn in mist, light shafts through the pines |

Params used (refresh with these): farm `map=farm&time=0610&season=spring&weather=mist`; Kettlewick
`map=kettlewick&spot=teahouse.garden.2&time=2010&season=summer`; teahouse `map=int.teahouse&time=2045`; pasture
`map=high_pasture&spot=wildflower.slope&time=1800&season=spring`; tarn
`map=mirror_tarn&spot=shore.reeds&time=0650&season=summer&weather=mist`; vaults
`map=depths:25&cmd=tp depths:25 23 17` plus `--eval` that patches every `vault_lantern` with `{ litUntil: 1e9 }`.

To make a new one, frame it with URL params and a frozen clock, hide the HUD, and look at it before committing:
```bash
npm run shot -- --out docs/media/postcard-<place>-<time>.png --params "map=kettlewick&time=1900&season=autumn&weather=clear&freeze=1&hud=0&seed=1"
npm run shot -- --params "scenario=showcase-dusk&seed=1" --ready "window.__scenarioDone === true" --out docs/media/<name>.png
```
Keep each image under ~2 MB (PNG at 1920×1080 is ~1.4 MB) and describe it in this table.
