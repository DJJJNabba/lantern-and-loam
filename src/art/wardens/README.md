# art/wardens — the nine Wardens (owner: rites)

Bodies of light (lore.md §4): large spirit animals, mostly the cool twins of the `spirit` ramp (`water.*`, drawn
UNLIT so they read as light at night) with emissive pockets in the core, emissive eyes and motes, soft per-pixel
alpha at the edges, mist wisps below, one accent each. Facing LEFT (flip for right); Vesper and Hush face the viewer.

| id | size | accent | notes |
|---|---|---|---|
| `warden.brumble` | 96×64 | earth-gold field blotches, seedlings | toad; throat pouch pulses, slow blink (frame 3) |
| `warden.pekoe` | 72×80 | red-gold face, tea leaves | macaque; fur lifting like steam |
| `warden.sill` | 56×96 | silver wing + beak, ink crest | heron; reed legs, still ring |
| `warden.russet` | 96×64 | rust brush tail | fox; tail sheds needles of light |
| `warden.oben` | 88×80 | honey body, pale crescent | bear; bees of light circle the head |
| `warden.dolm` | 88×56 | silver-white face blaze, quartz claws | badger; rock-strata fur |
| `warden.tuft` | 64×80 | cloud-white mane, indigo horns | serow; glowing hooves |
| `warden.vesper` | 96×72 | lantern-paper wings (amber, plum), window eye-spots | moth; wing flex |
| `warden.hush` | 96×96 | moon-white face, grey barring | owl; eyes close on frame 3 |
Every sheet: 4 frames, anim `idle` (3 fps), anchor bottom-centre, `meta.light` (suggested light), `meta.warden`.
Also `fx.cutscene.dots` (14×9 "…" bubble over a co-op player watching a scene).

Draw with `lit: false` and `shadow: 'none'` (the cutscene actor and night apparitions do). `spirit.ts` is the shared
painter: `glow(c, mask, opts)` (core-out fill, soft alpha, emissive pocket), `mist`, `motes`, `eye`, `capsule`,
`curve`, `line`. A whole body of emissive pixels blooms into a white blob — keep emissive inks to small areas.

## Verify
```
npx vite-node tools/art-preview.ts -- warden. --out .scratch/rites/wardens.png --scale 3 --bg dark [--anim]
npm run shot -- --params "scenario=rite-awaken&seed=1&warden=craft&at=17" --ready "window.__scenarioDone === true" --out x.png
```
The preview tool ignores per-pixel alpha; check alpha in the game (the first bake had transparent interiors).
