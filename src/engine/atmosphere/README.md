# engine/atmosphere — sky, weather and mood

Provider `atmosphere` (order 80). Every client: composes the `AtmosphereState` each frame (registered with
`kernelOf(game).setAtmosphereSource`), draws weather/ambient particles, directs ambience + music. Authority: picks
tomorrow's weather, remembers yesterday's, registers conditions and the `weather` command. Particle art:
`src/art/atmosphere/weather.art.ts` (`fx.weather.*`). Harness: `dev/atmosphere/`.

## Public API
```ts
import { atmosphere } from '@/engine/atmosphere';
atmosphere.darkness;                 // 0 day .. 1 night / dark interior (indoors >= 0.75). Lights `on: 'dark'`: > 0.5
atmosphere.override({ fogDensity: .9, ambient: [.4,.3,.6] });  // cutscenes/dev; merged every frame; null clears
atmosphere.snap();                   // skip the 20 s weather blend      atmosphere.strike(near?) // lightning now
atmosphere.state / .weather / .particles   // read-only debug views
atmosphere.setLampSource((view, out) => out.push(x, y));  // extra lit-lamp positions for moths
```
Conditions: `{ custom: { id: 'rained_yesterday' } }`, `{ custom: { id: 'misty' } }` (weather is mist; with
`args: { morning: true }` also true while dawn ground mist is up). Store `atmosphere.weather` = `{ yesterday, recent[] }`.
Debug: `weather <id> [tomorrow] [now]` (replaces the kernel's; `now` skips the blend), `atmo [snap|strike|off|set k:v,..]`.

## Weather as gameplay (authority)
- Day 1 is clear. On `day:start` (after the kernel's rng reseed) tomorrow is picked from `WEATHER_TABLES[season of
  tomorrow]` with `game.rng.stream('atmosphere.weather:<dayIndex+1>')` → `clock.setWeather(today, tomorrow)`, so the
  forecast (`clock.tomorrow`) is known all day and the clock makes it today at night. Today's weather gets ×1.4 weight
  (persistence; storms never repeat). Festival days (`content.festivals`, else GDD dates) are forced clear.
- Tables (relative weights): spring clear 34 / cloudy 16 / mist 22 / rain 20 / storm 2 / wind 6; summer 46/12/6/12/14/–/10;
  autumn 32/18/22/16/2/–/10; winter 34/20/10/–/–/snow 30/6.

## How the look is built (`compose.ts`)
`time keyframe(hour shifted by season) × season grade × blended weather grade (+ dawn mist, zone mist, lightning)`.

| Key | Ambient | Tint | Sat | Notes |
|---|---|---|---|---|
| 05:00 | pre-dawn `.46 .44 .66` | `1 1 1.03` | .86 | windows .9, ground mist |
| 06:00 | rose-gold `1 .83 .78` | `1.03 .99 .98` | 1.02 | shadows 2.4× west, rose fog `1 .86 .84`, windows .45 |
| 07:00 / 08:30 | warm `1 .93 .88` → cool `.98 1 1.04` | ≈1 | 1.02 | cloud shadows, mist burns off by ~9:00 |
| 12:00 | neutral `1.03 1.02 1` | `1 1 1` | 1.03 | short shadows (0.45) |
| 17:30 | amber `1.1 .95 .74` | `1.03 1 .95` | 1.05 | long shadows east, bloom .5 |
| 19:00 | peach-rose `.98 .8 .75` | `1.02 .99 .99` | .98 | rose fog `.92 .7 .72`, windows .6 |
| 20:15 | lavender dusk `.6 .52 .8` | `.99 1 1.03` | .9 | windows .95, lanterns on (darkness ≈ .62) |
| 21:30 / 24:00 | indigo `.32 .33 .66` / `.29 .31 .64` | `.98 1 1.04` | .8 / .78 | contrast .98, floor `NIGHT_FLOOR .24 .28 .5` |

### Why the numbers look like this (art direction)
The renderer computes `albedo × (ambient + lights)` and THEN multiplies by `tint` and applies saturation/contrast.
- **Mood lives in `ambient`; `tint` stays within ±5 % of neutral.** Tint also colours lantern pools and emissive
  pixels: the old night tint `.95 .89 1.17` turned every lamp-lit face pink and dusk lanterns red.
- **Never starve green.** The old 19:00 ambient `1.05 .62 .82` (G 40 % below R) turned cobbles and plaster magenta.
  Rule: G ≥ ~0.8 × max(R, B) by day, ≥ ~0.85 × R at dusk. Violet comes from a *blue* lift, not a green cut.
- **The sky colour goes in fog, water and bloom**: dawn rose and dusk violet show in mist and reflections while stone
  still reads as stone and greens deepen.
- **Night**: saturation ~0.8 (lower and amber pools go beige; higher and moonlit grass turns teal); contrast ≤ 1
  (it pivots at 0.5, so > 1 crushed the dark frame into mud).
- **Weather**: mist bloom .05 (fog already widens halos); weather fog ×0.7 after dark and time-bloom cut by up to 35 %
  in fog — a lantern-lined street in full mist used to become one white glare. Rain/storm tints near neutral.
- **Seasons**: the palette rows carry the season (autumn ochre, winter snow), so season grades stay gentle: summer
  sat 1.03, autumn `1.01 .99 .96` sat .98 (a warm autumn grade on top of the ochre row went mustard).
- **Indoors**: map ambient × `INDOOR_NIGHT .68 .62 .62` as the outdoor day fades (exactly the map ambient by day), so
  the lamps are the hero at night; saturation .97.

- Sun sweeps east→west 05:30–20:45, then the moon repeats it; shadow alpha fades to 0 around 20:45 so the swap is
  invisible. `|sunDir.y| >= 0.35` always.
- Seasons: grade + `eveningShift` (winter dusk 0.6 h earlier, summer 0.35 h later) + palette rows
  `season.X → season.next` eased over the last 4 days (`seasonMix` 0→1; day 1 of the next season starts at mix 0).
- Weather grades (`WEATHER_GRADES`) cross-fade over 20 s (`WEATHER_BLEND_SECONDS`). Mist fog 0.64 (×0.7 at night),
  rain 0.2, storm 0.26 + lightning every 5–19 s with delayed `weather.thunder`; clear/wind/cloudy have cloud shadows.
- Dawn ground mist on ~70 % of mornings (hash of dayIndex + world seed, same on every client).
- Indoor/cave (`MapDef.sky === false` or kind ≠ outdoor): `MapDef.ambient` (default warm `.97 .9 .82`, cave
  `.42 .44 .58`; indoors dimmed by `INDOOR_NIGHT` at night), no fog/clouds/wind/rain, windows follow the time,
  faint lightning indoors.
- Reduce motion: settings `reduceMotion` / `ui.reduceMotion` cut the flash to 30 %.

**Tuning:** edit `TIME_KEYS` (keyframes.ts), `SEASON_GRADES` (season.ts), `WEATHER_GRADES` (weather.ts), then render
the sheets below and look. Unit tests guard continuity, night readability, sun limits and table maths.

## What maps can configure
- `MapDef.sky`, `kind`, `ambient` (indoor colour), `music` (forced track), `ambience` (extra layer ids at 0.8).
- Zone props: `mist: 0..1` (extra fog around the camera, e.g. the upper farm; strongest on mist days),
  `ambience: { waterfall: 0.7 }` (extra layers while the camera is inside).
- Map lights / objects with `ObjectDef.light` attract moths at night. Light colour convention: warm lamps
  `[1, .64–.72, .3–.42]`, intensity ≤ 1; avoid stacking > 3 lights on one façade (they add, and plaster clips white).

## Particles (`particles.ts`) and sound (`sound.ts`)
Pools (max at density 1): rain 420 (+ splashes / puddle rings, rings on water), snow 280, mist wisps 14, wind streaks 26,
petals (spring) / leaves (autumn) 70, pollen 40, fireflies 36 (summer nights; late spring/early autumn fewer; emissive
+ ≤ 8 tiny lights), butterflies 3 (occasional, day), moths 2 per lamp (≤ 8 lamps). Culled to the camera; density ×0.6
on touch, ×0.6 when the renderer dropped bloom/fog, × setting `atmosphere.particles`.
Sound (`sound.ts`, owner audio-wiring; only while the session is `playing`): the score and the ambience beds by place,
phase (`dawn` 06:00-07:30 fair mornings, `dusk` = the lantern hour, `night`), weather and season; interiors by
`MapDef.music` or id pattern; `depths_*` + `cave.<family>` by biome; outdoors one pass then 30-90 s of silence. It sets
the BASE track only (`audioExt.music(id, { rest })`); overrides are pushed by others. Tables + tests: `sound.ts`,
`sound.test.ts`; full map→music table: src/systems/soundscape/README.md.

## Verify
```
npx vitest run src/engine/atmosphere
MSYS_NO_PATHCONV=1 npm run shot -- --script dev/atmosphere/shots.ts --timeout 180000   # all sheets -> .scratch/atmosphere/
ATMO_SHEETS=times-summer,weather-dusk ...                                              # pick sheets
```
Real-map review (6 outdoor scenes + the teahouse × 10 hours, per weather/season), against a private no-HMR server:
`SHEET_SEASON=autumn SHEET_WEATHERS=clear,mist bash .scratch/art-direction/run.sh <tag>` →
`.scratch/art-direction/sheets/<tag>-<weather>-<season>.png` (script `.scratch/art-direction/grade-sheet.ts`).
