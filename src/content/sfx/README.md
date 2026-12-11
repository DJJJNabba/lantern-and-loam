# content/sfx: every one-shot sound (synth recipes)

Owner: `sfx` (sound designer). Engine + schema guide: `src/engine/audio/README.md`; every id with a description:
`src/engine/audio/CATALOGUE.md`. Ambience beds live next door in `src/content/ambience/`.

## Files (by domain)
| file | ids |
|---|---|
| `ui.ts` | `ui.*` menus, drag/drop, dialogue box, toggles, slider, save |
| `feedback.ts` | money (`coin.*`, `shop.*`), item gets, toasts, banners, quests, mail, level/perk/recipe/almanac/achievement, hearts, energy, buffs, `day.*` |
| `voices.ts` | dialogue blips `voice.*`, `ui.voice` |
| `steps.ts` | `step.<footstep>` |
| `tools.ts` | `tool.*`, `tree.*` |
| `resources.ts` | `res.*`, `foliage.rustle` |
| `farm.ts` | harvest ladder, planting, crops, irrigation, paddies, scarecrows, crows |
| `world.ts` | items, doors/gates/chests, lanterns and fire, forge, kitchen, machines by family, building, bells/chimes, water |
| `creatures.ts` | livestock (`AnimalDef.sound`), pets, wildlife, `ranch.*` |
| `fishing.ts` | `fish.*` (+ old `tool.rod.cast|reel|bite`, aliases `fishing.*`) |
| `combat.ts` | weapons, hits, player body, monster families, projectiles, telegraphs, bosses, `combat.*`, `depths.*`, `hazard.*` |
| `story.ts` | `rite.*`, `warden.*`, spirit/mist/letter, festival |
| `_helpers.ts` | `note tone noise thump burst swish plip vox swell arp semi`, `PENTA`, `D5` |
| `_mix.ts` | per-id loudness trims (dB) from the mix pass + `mixSfx()` / `mixAmb()` |

## Conventions
- Pitched sounds sit in **D major pentatonic** (D E F# A B), the key of the day theme; errors and monsters may stray.
- Soft attacks (`a` >= 0.0015), short tails, `vary.pitch` 0.5-2 semitones on anything repeated, no white-noise
  hiss above 6 kHz (prefer pink noise through a band-pass), modest reverb. Tags: `ui` `stinger` `voice` `step`
  `tool` `combat` `world` `story` decide the mix class.
- Never rename an existing id. A system's runtime fallback of the same id is overridden by content automatically.
- Each file default-exports `mixSfx([...] satisfies SfxDef[])`. After changing a recipe, re-run the mix report and
  adjust (or delete) its trim in `_mix.ts`.

## Verify
```sh
npx vitest run src/engine/audio      # schema validation over every shipped def
MSYS_NO_PATHCONV=1 npm run shot -- --page dev/audio/index.html --script dev/audio/mix-report.ts --size 1100x620 --timeout 900000
npx vite-node dev/audio/catalogue.ts # regenerate the catalogue after adding ids
```
