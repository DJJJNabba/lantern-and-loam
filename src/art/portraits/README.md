# art/portraits — dialogue portraits

48×48 head-and-shoulders busts in ¾ view (facing slightly right, light from the upper-left), on a soft `paper` or
`mist` backdrop with a dithered vignette. Built by a layered **portrait rig** from a `PortraitLook`; every villager
is a look plus a small hand-tuning hook. Owner: `art-portraits`.

## Sprites
| id | frames | anims |
|---|---|---|
| `portrait.<npcId>` (28 villagers, `villagers.art.ts`) | 6 | `neutral` `happy` `sad` `angry` `surprised` `blush` (single-frame each, frame = emotion index) |
| `portrait.player` (`player.art.ts`) | 7 looks × 6 | `neutral`..`blush` = default farmer; `<preset>.<emotion>` for `terrace kettle smith reed mist orchard` (the creation presets of `src/art/characters/player-looks.ts`) |

Anchor top-left, fully opaque. Emotion order is `EMOTIONS` in `rig/types.ts`; dialogue `{e:happy}` → anim `happy`.

## Public API
```ts
import { bakePortrait } from '@/art/portraits/player';
const sprite = bakePortrait(player.look, 'portrait.player');  // CharacterLook (free text) or PortraitLook -> BakedSprite
import { drawPortrait, portraitSheet, type PortraitLook } from '@/art/portraits/rig';
drawPortrait(look, 'blush');            // PixelCanvas 48x48
portraitSheet('portrait.newbie', look); // SpriteSource for an *.art.ts module
```
`lookFromCharacter(cl)` maps CharacterLook words: hair `bob crop ponytail braid bun curl spiky long wav locs bald ...`
(or any rig style name), tops `wrap tunic smock coat vest jacket cardigan robe sleeveless apron`, hats
`sunhat:<ramp>:<trim> headband cap hood bandana cone`, face `freckles rosy beard beard_full moustache stubble glasses
brows_thick sleepy grin`. Unknown words fall back to the default farmer.

## Rig parameters (`rig/types.ts`)
- **face** (10): `oval round long square heart weathered child elder`(jowls)`broad narrow` — contour numbers in `geom.ts FACE`.
- **skin** `skin1..5`; **age** 0–3 (crow's feet, under-eye bags, nasolabial folds, forehead lines); **build** sets neck + shoulders.
- **eyes** (10): `almond round big narrow droopy upturned deepset bead heavy monolid` + `iris` ramp + optional `lash`.
  Templates in `features.ts EYES` (L lash, W opening, c crease, u lower lid); far eye is mirrored and 1 px narrower.
- **brows** (8): `thin thick arched heavy sparse straight bushy huge` (+ colour; light brows get a darker under-row).
- **nose** (10): `button small straight long hooked broad knuckle crooked pointed snub`. **mouth** `w`, `lip`, `gap`, `missing`.
- **ears**, **facialHair** (9: stubble, short/full/soft/long/braid beard, moustache, curled moustache, goatee),
  **marks** (freckles, mole, scar_brow, scar_chin, soot, sunburn, windburn, flour, chalk, paint, ink, scab, plaster,
  dark_circles, milky_eye, hook_nick, rosy, stubble_shadow), **glasses** `round | half`.
- **hair** — 31 styles (`hair.ts STYLES`: fringe kind, side locks, back mass, extras bun/knot/puff/coil/braid/ponytail/
  twin/pomp), 11 colours (`black brown chestnut auburn straw grey white silver copper ash plum`, 5-step sets in
  `colors.ts`), `streak: temples | lock | salt`, `tie` ramp; `shaved: 'far' | 'near'` for undercuts.
- **outfit** `collar` (18: high_neck wrap robe coat shop_coat cardigan jacket delver patchwork vest fleece quilted tee
  apron_bare pinafore oilskin shawl mason) + `main/under/trim/accent` ramps (use `cloth` for dyeable player clothes).
- **headwear** (15: bandana reed_hat scarf_bow reeve_hat straw_hat rolled_scarf felt_hat brim_hat wrap helmet hood
  hood_peak knit_cap cone_hat scale_scarf) + `dy` to pull it down; brims shade the skin under them.
- **accessories**: earring (hoop/stud/triple/hook), hairpin (scoop/crane/twig/pencil), pencil_ear, flower, chopsticks,
  glasses_chain, pipe.

## Expressions
`expressions.ts DEFAULT_EXPR` — each emotion is a parameter set: `browUp browTilt browNear browFar lid squint wide
closed gazeX gazeY mouth cheek blush headDY shrink`. Mouth kinds: `flat pressed soft smile half smirk grin laugh shout
frown wobble pout o gasp teeth`. Happy softens the eyes and lifts the cheeks; blush tints the cheeks and averts the
gaze. A look overrides per emotion with `expr: { sad: { gazeY: 1 } }`, and swaps look parts with
`vary: { sad: { headwear: undefined } }` (hat off, hood up, glasses pushed up).

## Adding a character
1. Add `L('<npcId>', { ...look })` to `cast.ts` (read the cast bible *Look* + *Portraits* notes).
2. Signature details the rig can't express go in `tunes.ts` (`tune` paints before the outline, `tuneTop` after the
   backdrop — e.g. Juno's lens, Sable's mask, Posy holding her hat). Helpers: `hand`, `neckScarf`, `sash`, `dots`.
3. Render and look: `npx vite-node src/art/portraits/proofs.ts -- <npcId>` → `.scratch/art-portraits/expr/<npcId>.png`.

Layer order (`compose.ts`): backdrop | back hair | neck | body | head | ear | lines, marks, cheeks | eyes, brows,
nose, mouth | facial hair | front hair + its 1 px cast shadow | headwear | accessories, glasses | tune | selective
coloured outline (lit edges one step lighter) | composite | tuneTop.

## Verify
```
npx vitest run src/art/portraits
npx vite-node src/art/portraits/proofs.ts     # cast walls (4x, 1x), expressions-all, expr/<id>, players, dialogue-mock
npx vite-node tools/art-preview.ts -- portrait. --out .scratch/art-portraits/all.png --scale 4 --bg paper --anim
```

## Story variants (`variants.art.ts`)
`portrait.sable.unmasked` — Sable without the mask (Corra), real expressions on the six standard frames.
