# art/monsters — Depths creatures, bosses and combat FX (owner: art-monsters)

Every `monster.<id>` for the 24 regular monsters and 6 bosses in `src/content/monsters`, plus `fx.proj.*`,
`fx.monster.*` and `fx.telegraph.*`. Original eerie-cute creatures of the tea mountain; defeat = a poof, never gore.

## Conventions (all sheets)
- **Anchor bottom-centre** `[w/2, h]`; the body's ground contact is the bottom row. `meta.shadow: 'blob'`, `meta.shadowW`
  (suggested blob width px). Flyers (`meta.flying`) are drawn sitting on the bottom row: lift them with `z`
  (`meta.hover` = suggested px).
- **Facing: canonical LEFT / down-left** (`meta.facing: 'left'`). Flip horizontally to face right. Front-view creatures
  (stone crab, moths, glasswing, drip-bat) are symmetric; everything else has a clear head side.
- **`meta.muzzle: [dx, dy]`** = projectile origin relative to the anchor for the LEFT facing (negate dx when flipped).
  `meta.projectile` names the suggested `fx.proj.*` sprite. `meta.light` = suggested light (radius/colour/intensity).
- Translucent sprites carry per-pixel alpha: gloom_wisp, glasswing (wings), mist_lurcher (rear fades), seam_eel (mist
  pool), lullmoth, pale_leveret (blink), unlit_keeper (intro), fogwright (fog), delving_dream (half-there).
- `windup` = the TELEGRAPH: `loop: false`, a short build then a 2-frame tremble repeated ~1.2–2 s, ending on a held
  frame — play it for the whole `aiProps.telegraph` time. `attack` events: `impact` (melee/charge contact), `fire`
  (spawn the projectile/cloud), `split`, `blink`, `summon`, `hook`, `kick`, `douse`, `submerge`, `roar`, `crack`.
- `die` (generated): pose → shrink → poof of the creature's material (leaves, dust, sparks, motes, shards, wax), 5 f
  @10 fps (bosses 6 f @7–8), ends empty. `hurt` 2 f once (the game adds its hit flash).

## Regular monsters (frame size · anims: frames @fps; extras)
Standard set on every sheet: `idle` 2–4 · `move` 4 · `windup` 11–15 (held) · `attack` 4 · `hurt` 2 · `die` 5.
| id | size | attack event | extra anims / notes |
|---|---|---|---|
| mossling | 16×16 | impact@2 | windup = deep squash + glare + dust |
| wick_moth | 16×16 fly | impact@1 | flare = wings thrown wide, amber eyespots |
| jar_mimic | 16×24 | impact@1 | `hide` 1 f (= storage jar node, `jar.ts`), `wake` 4 f; lid-rattle with amber eyes |
| rootnose | 16×16 | impact@1 | `burrow` 4, `under` 2 (mound), `emerge` 4 impact@1; windup = soil bulge + nose |
| drip_bat | 24×16 fly | impact@1 | `roost` 2 (hangs like dripstone), `drop` 4; windup = wings hoisted, drops fall up |
| glowsnail | 16×16 | impact@1 | `shell` 1 (withdrawn); shell pulse goes full spirit glow |
| stone_crab | 24×16 | impact@1 | front view; claws raised high in windup (`meta.armorFront`) |
| drip_eft | 16×16 | fire@1 | `flee` 4 + `drop_tail` 2 (tailless); muzzle [-6,-11] → `fx.proj.water_bead` |
| gloom_wisp | 16×24 fly | impact@1 | `fade` 4, `appear` 5 (alpha); tell = darkens, eyes blaze |
| tallow_crawler | 24×24 | impact@1 | `melt` 2 (slowed in light); wick flare tell |
| cairn_sentinel | 24×24 | impact@0 | `dormant` 1, `wake` 4, `roll` 4 loop (attack = roll), `stun` 2 |
| bell_hermit | 24×24 | fire@1 | `shell` 1 (hide, invulnerable); sway tell; muzzle [0,-8] → `fx.proj.sound_ring` |
| mist_lurcher | 32×24 | impact@1 | eye-glint tell; rear half thins into fog |
| prism_mite | 16×16 | impact@2 | `split` 2 (event split); `monster.prism_mite.small` = same anims, smaller |
| glasswing | 24×24 fly | impact@1 | windup = wings flash white (chime) |
| seam_eel | 32×24 | impact@1 | `under` 2 (fin + mist ripple), `emerge` 3, `burrow` 4, `move` = stranded flop |
| ember_beetle | 24×16 | impact@0 | shell cracks glow in windup; charge pose |
| ash_puff | 16×16 fly | impact@1 | swell tell; die = big ash poof (the game spawns the blinding cloud) |
| slag_spitter | 24×16 | fire@1 | cheek glow; muzzle [-10,-11] → `fx.proj.slag_glob` |
| kindling_wyrm | 32×24 | impact@1 | `under` 2 (glowing crack line), `emerge` 4 (breach arc), `burrow` 4, `move` 4 |
| hollow_stag | 32×32 | impact@0 | `sleep` 2, `wake` 3; antlers lowered + scrape in windup; inner lantern light |
| lullmoth | 32×24 fly | fire@1 (dust) | `fade` 4, `appear` 5; hush tell = wings folded upright |
| vein_knot | 24×24 | fire@1 (fan) | rooted (`move` = idle shimmer); veins light root→crown; muzzle [0,-20] → `fx.proj.ore_shard` |
| pale_leveret | 16×16 | impact@1 | `blink` 7 (event blink@3, vanishes in motes); ears-flatten tell |

## Bosses (every anim also exists as `p2.<name>` = phase-two look)
Common: `idle` · `move` · `intro` (once, event roar) · `phase` (once, the transformation; ends in the p2 look) · `hurt` ·
`die`. Per attack: `<attack>.windup` (held telegraph, ≥ 1.1 s of frames) then `<attack>` (events).
| id | size | attacks (anims) | phase two |
|---|---|---|---|
| brine_crock | 48×48 | `lid_slam` (impact@3, shockwave ring), `brine_spray` (loop, fire@0, tilted jet), `call_the_jars` (summon@1) | cracked lid + belly, brine pool, ember eyes |
| old_gutterwhisker | 64×48 | `whisker_sweep` (impact@1), `spit_volley` (fire@0,2,4), `belly_flop` (impact@1) + `belly_flop.stranded` loop; `swim` | drier, darker skin, glowing eyes (on land) |
| unlit_keeper | 64×64 | `pole_sweep` (impact@1), `hook_pull` (hook@0, kick@4; windup draws the line), `great_douse` (douse@0) | blue spirit fire in the cage, blue eyes, glowing hem |
| fogwright | 64×56 | `fog_breath` (loop, fire@0), `glass_spines` (fire@0), `shell_spin` (loop, impact@0) + `shell_spin.dizzy` | shell darkens, glowing cracks |
| old_kilnback | 64×56 | `kiln_belch` (fire@1), `stomp_quake` (impact@1), `shell_slide` (loop, impact@0) | glowing bricks, rear kiln door open & burning, dark smoke |
| delving_dream | 64×56 | `burrow_dive` (submerge@3) + `burrow_dive.erupt` (impact@0), `claw_rake`/`claw_rake2` (+ `.windup`/`.windup2`, alternate L-R-L), `dream_swell` (loop, fire@0) | votive lights orbit, stripes moonsteel, amber eyes; `calm` (= `die`, event calmed@5) |
Boss muzzles: crock [-14,-32] (spray), gutterwhisker [-24,-20], keeper [-28,-50] (cage), fogwright [-6,-46],
kilnback [-2,-50] (chimney). Game code: `anim = (phase2 && has('p2.'+name)) ? 'p2.'+name : name`.

## FX (`fx.art.ts`, anchor centre unless noted)
- Projectiles, 2-frame `fly` @10: `fx.proj.water_bead` 8, `spit_glob` 8, `slag_glob` 10 (emissive), `ember_coal` 10,
  `ember_spark` 6, `ore_shard` 10, `crystal_shard` 10, `mist_dart` 12, `wisp_bolt` 12 (keeper p2 homing flame).
- `fx.proj.sound_ring` 32×32 `grow` 6 f (r 4→15, 40° gap toward +x; rotate to aim) and `.seg` 8×8 arc pieces;
  `fx.proj.moon_ring.seg` (dream swell). `fx.proj.glass_spine` 16×24 bottom-anchored `erupt` 4 (impact@1).
  `fx.proj.dripstone` 16×24 `fall` 1 + `shatter` 2 (impact@0).
- `fx.monster.spawn` 24×24 `play` 5 (event spawn@2: show the monster), `fx.monster.poof` 24×24 5 f.
- Telegraphs (ember warning colour, alpha fill 56 / rim 170 — readable in dark caves):
  `fx.telegraph.circle` 148×148, frame k = radius `meta.radii[k]` (8…72 step 8) · `fx.telegraph.circle.slice`
  32×32 nine-slice (`meta.slice` 12) for other sizes · `fx.telegraph.line` 16×16 frames [start cap, mid (tile x),
  end arrow], anchor [0,8], band 12 px · `fx.telegraph.cone` 116×116 anchor = apex, frames 60°/90°/180°/270° pointing
  +x, radius 56 (rotate to aim).

## Files
`lib.ts` (pose → frame `monster()` builder, dedupes frames, generated `die`; shape/eye/poof helpers, `withP2`) ·
`jar.ts` (`drawStorageJar` — reuse it for `obj.depths.storage_jar` so the mimic matches) · `cellars|galleries|
vaults|seams|embers|deep.art.ts` · `bosses-a|b|c.art.ts` · `fx.art.ts` · `tools/proof.ts`.

## Verify
```
npx vite-node src/art/monsters/tools/proof.ts -- bestiary | lineup | bosses | cave | tells | fx [--night] | sheets
npx vite-node src/art/monsters/tools/proof.ts -- sheet <id> [--scale 4] [--match "^p2"] [--tag x]
npx vite-node tools/art-preview.ts -- monster. --out .scratch/art-monsters/all.png --scale 3 --bg dark --anim
```
Outputs go to `.scratch/art-monsters/`. The proof tool composites per-pixel alpha (art-preview does not).
