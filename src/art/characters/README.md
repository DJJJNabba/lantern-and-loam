# Characters (`src/art/characters`)

Paper-doll character rig + every `char.*` sheet. Owner: `art-characters`.
![option swatches](swatches.png) — every option below, rendered (regenerate: `proof.ts -- swatches`).

## Public API
```ts
import { bakeCharacter, characterSource, validateLook, resolveLook } from '@/art/characters/rig';
import { CAST_LOOKS } from '@/art/characters/cast-looks';            // Record<npcId, CharacterLook> (authoritative)
import { PLAYER_LOOK, PLAYER_PRESETS } from '@/art/characters/player-looks';
import { registerPlayerSprite } from '@/art/characters/register';

bakeCharacter(look, 'char.x')         // BakedSprite: 24x32 frames, anchor [12,32], ~30 ms, 106 frames
registerPlayerSprite(game, playerId, look)   // -> 'char.player.<id>' added to game.sprites at runtime
validateLook(look)                    // { ok, issues: [{ field, value, used }] } (free text -> nearest option)
```
Sprites: `char.<npcId>` (28 villagers, `cast.art.ts`), `char.player` (default farmer), `char.preset.<id>` (terrace,
kettle, smith, reed, mist, orchard), `char.player.<playerId>` (runtime).

## Animations (ARCHITECTURE §9)
`<anim>.<dir>` for dir = down|up|left|right: `idle` 2f 2fps (breathing) · `walk` 4f 8fps (10 for `gait:'brisk'`;
contact/pass, 1-px bob, events `{0:'step',2:'step'}`) · `use` 4f 12fps no-loop, `{2:'impact'}` · `water` 2f · `cast` 3f
no-loop · `hold` 2f · `carry` 2f (hands above the head; the game draws the item) · `carrywalk` 4f · `sit` 2f.
Undirected: `sleep` 2f (in bed seen from above: head on the pillow at row ~10, indigo quilt + paper turn-down to row 30, 14 px wide so it stays inside a 1-tile bed; frame 1 = breath), `hurt` 2f no-loop, `cheer` 2f. Aliases `idle`, `walk` =
`.down`. The held tool is NOT baked: `meta.hand` gives an approximate hand point per facing. Right = mirrored left
geometry, re-shaded (light stays upper-left). Hand-held props (staffs, nets…) hide during use/carry/sit/sleep.

## CharacterLook vocabulary (`src/core/schema/npc.ts`)
Gear strings take colours: `'<option>[:<colour>[:<colour2>]]'`. Free text is matched by keyword (reported by
`validateLook`). `outfit.colors` = [top, top trim/under-layer, bottom, shoes, extra patch colours…].
- **body**: average, slim, broad, round, child (≈5 px shorter, big eyes), elder (stoops: head sinks, shorter).
  `height` −3..3 px · `posture` upright|stoop|hunch · `idle` still|arms_crossed|bounce|tremble|hands_behind|gesture ·
  `gait` normal|brisk|glide (no bob)|stride.
- **skin**: skin1 … skin5.
- **hair.style** (32): bald, balding, buzz, crop, crop_spiky, spiky, curls_short, curls, parted, floppy, undercut,
  swept, pompadour, shaggy, wild, bob, bob_short, long, waves, ponytail, ponytail_short, braid, braid_side, twin_braids,
  pigtails, bun, bun_messy, topknot, coil, puff, cloud, locs. Front/back/side each authored (volume, face window,
  fringe, hanging length, extras).
- **hair.color** (12): black, brown, chestnut, auburn, copper, blonde, ash, grey, white, silver, plum, indigo.
- **cloth colours**: indigo navy blue sky paper white vermilion clay plum blossom moss cedar tea bamboo straw autumn
  earth wood slate stone charcoal iron mist water copper silver black cloth (dyeable via `dye.*` rows); suffix `+`/`-`
  = one step lighter/darker; aliases cream, red, rust, green, teal, brown, grey, gold…
- **top** (28): shirt, shirt_high, shirt_billowy, tunic, sleeveless, smock, smock_child, pinafore, wrap_jacket,
  jacket_short, courier_jacket, quilted_jacket, vest_padded, vest_fleece, waistcoat, cardigan, coat_long, scholar_coat,
  shop_coat, oilskin_coat, patchwork_coat, delver_coat, mason_jacket, coat_hooded, robe, vestments, poncho, shawls.
- **bottom** (11): trousers, trousers_wide, trousers_rolled, trousers_tucked, trousers_baggy, shorts, leggings, skirt,
  skirt_long, skirt_wrap, none. **shoes**: boots, boots_tall, shoes, sandals, clogs, slippers, barefoot, felt_boots.
- **hat** (19): none, sunhat, sunhat_wide, sunhat_flower, paddy_hat (wide shallow disc, no cone), reeve_hat, brim_hat,
  felt_hat, cap, knit_cap, bandana, headscarf, headscarf_bow, headscarf_knot, headwrap_tall, hood, hood_peaked,
  delver_helmet (lit lamp), headband. Hats hide the hair they cover.
- **face**: eyes_round|narrow|sleepy|wide, lashes, eye_milky, brows_thin|thick|bushy, brow_scar, glasses,
  glasses_half, glasses_chain, freckles, rosy, sunburn, wrinkles, smile, grin, soot, flour, paint, scar, stubble, beard,
  beard_short, beard_long, beard_braid, beard_big, moustache, moustache_curled, earring, earrings, mask.
- **accessories** (46): aprons (apron, apron_long, apron_chef, apron_leather, apron_bib, apron_bells), sashes and belts
  (sash, courier_sash, office_cord, rope_sash, belt, tool_belt), neck (scarf, neckerchief, beads), sleeve_cords, hip
  (floats, keys, jar, satchel, mail_satchel, hammer, carpenter_square), ledger, gauntlet, back (basket, pack_frame,
  chart_tube, steamers), held props (staff_bell, crook, cane, branch_stick, broom, umbrella, bug_net, stick_sword, ladle,
  lantern_pole [lit], pick_cane), hair ornaments (flower, crane_pin, twig_pin, hairpin, pencil, chopsticks).

## Conventions
- `cast-looks.ts` is the source of truth for villager looks (each line notes the signature silhouette feature).
  `src/content/npcs/*.ts` keep their free-text looks; they still bake via keyword fallback.
- Adding an option = one table row (`TOP_SPECS`, `HAIR`, `HATS`, `ACC` …) plus the name in `options.ts` and the type
  union in `npc.ts`. Paint by palette name only; emissive ramps only for lights (lantern pole, helmet lamp, Sable's eyes).
- Rig layout: `rig/pose.ts` skeleton + pose table · `figure.ts` legs/torso/arms/clothes · `head.ts` face/hair/beards ·
  `gear.ts` hats/accessories/props · `frame.ts` ops, z-order, edge shading, outline · `bake.ts` composer.

## Verify
```
npx vitest run src/art/characters src/engine/sprites
npx vite-node src/art/characters/tools/proof.ts -- lineup [--dir left] [--scale 4]   # .scratch/art-characters/
npx vite-node src/art/characters/tools/proof.ts -- sheet <npcId|player|preset.id>     # full animation sheet
npx vite-node src/art/characters/tools/proof.ts -- anim <id> walk.down,walk.left      # big frames for cycles
npx vite-node src/art/characters/tools/proof.ts -- sheets | strip1x | square [--night] | swatches
```

## Story variants (`variants.art.ts`)
`char.sable.unmasked` — Sable's look with the carved mask off (Corra's face, hood up), same rig/frames/anims as
`char.sable`, for her final scenes (swap the actor's sprite in the cutscene).
