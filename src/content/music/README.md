# src/content/music: the soundtrack

Every track is a `MusicDef` (schema: `src/core/schema/audio.ts`, engine guide: `src/engine/audio/README.md`),
synthesised at runtime. Files default-export one def or an array; `_lib.ts` (skipped by the loader) holds the main
theme, the instrument palette and the helpers that every track uses. 44 tracks.

## The main theme: "Nine Steps Up"
Eight bars, 4/4, eighth-note grid, written as scale degrees so it re-colours itself in any mode (`THEME` in `_lib.ts`).
Pentatonic (1 2 3 5 6) except for one chromatic note, **#4, the "lantern note"**, which always rises a semitone to 5.
In F major (the title key), durations in eighths:

| bar | degrees | notes (F major) | rhythm | role |
|---|---|---|---|---|
| 1 | 3 5 6 1' 6 | A C D F' D | 2 1 1 3 1 | **HEAD**, the climb (three terrace steps and a held top) |
| 2 | 5 3 2 | C A G | 2 2 4 | the answer |
| 3 | 3 5 6 2' 1' | A C D G' F' | 2 1 1 3 1 | the higher climb |
| 4 | 6 #4 5 | D **B** C | 2 2 4 | **TURN**, the lantern turn (over II then V) |
| 5 | 6 5 3 2 | D C A G | 3 1 2 2 | "Ottilie's half" begins (`THEME_B`) |
| 6 | 1 2 3 5 | F G A C | 2 1 1 4 | |
| 7 | 3 2 1 6, 2 | A G F D, G | 2 1 1 2 2 | |
| 8 | 1 | F | 6 + 2 rest | home |

Harmony: `I | V | vi | II-V | IV | I | vi-V | I` (`THEME_CHORDS`, `THEME_BASS`). Variants: `THEME_3` (triple time),
`CELL` in depths.ts (`1' 6 5 3`, the head walked back down the stair), `invert(THEME_A, 3)` (the mirrored theme,
whose turn becomes b2 -> 1). In lydian the 4th is already raised, so write `4` there (see `pass`).

## Tracks
| id | title | plays where | key / mode | bpm, meter | instruments | layers |
|---|---|---|---|---|---|---|
| `title` | Nine Steps Up | title screen | F major | 76, 4 | bell intro, flute theme, pluck, kalimba, pad, bass, drum | |
| `spring.day` | Terrace Morning | spring days | D major | 84, 4 | pluck, flute, kalimba (theme in C), pad, bass, drum | rain |
| `summer.day` | Paddy Haze | summer days | G major | 132 (eighths), 6/8 | pluck, flute, kalimba (theme in 6/8), drum | rain |
| `autumn.day` | Long Shadows | autumn days | A dorian | 72, 4 | kalimba falling lines, low flute (theme), pluck | rain |
| `winter.day` | Stillsnow | winter days | C major | 58, 4 | bells, piano-mallet, pad, sparse bass | rain |
| `night` | Lantern Hours | night (auto) | A minor | 66, 3 | pad, bells, flute (theme B in C), bass | lanterns_lit, rain |
| `dawn` | First Light | morning cue | Eb major | 66, 4 | bells climbing, flute, pluck, kalimba birds | |
| `dusk` | Lamplighter's Round | lantern-lighting hour | Bb major | 68, 4 | plucked theme, low-flute counter, walking pluck | lanterns_lit, rain |
| `rain` | Paper Screens | rainy days (standalone) | Ab major | 70, 4 | piano-mallet two hands, pad, drops | |
| `village` | Kettle Row | Kettlewick by day | C major | 104, 4 | pluck lead, woodblock, kalimba (theme), drum | rain |
| `teahouse` | Second Steeping | teahouse | D major | 60, 4 | koto-like pluck, breathy flute, open fifths | |
| `shop` | Open Shutters | shops | A major | 96, 4 | kalimba, off-beat pluck chords, flute, shaker | |
| `inn` | The Steamrest Supper | inn | Bb major | 132, 3 | waltz: flute, oom-pah pluck + bass, knocks | |
| `archive` | Dust and Ledgers | archive | D dorian | 88, 4 | tick-tock woodblock, kalimba, bells, pluck bass | |
| `school` | Slate and Chalk | school | G major | 100, 4 | kalimba "teacher", pluck "class" echoing | |
| `hall` | Elder Hall | elder hall | Eb major | 72, 4 | low flute processional, bells, pad, bass | |
| `shrine` | Hundred Steps | shrine hall | D major | 48, 4 | drone pad + bass, rare bells | |
| `lodge` | Tall Tales | delvers' lodge | G mixolydian | 92, 4 swung | walking bass, low flute, pluck chords | |
| `forest` | Cedarhush | forest maps | E minor | 60, 4 | low woodblock, low flute, dark pad | rain |
| `lake` | Mirror Tarn | lake | Ab major | 60, 4 | sus pads, kalimba ripples, bell (head + mirror) | rain |
| `pasture` | High Shelf | high pasture | A major | 104, 4 | whistle flute, open fifths, goat bells | rain |
| `springs` | Steamrest | hot springs | Db major | 66, 4 | kalimba triplet bubbles, flute, pad | |
| `pass` | Thin Air | high pass | E lydian | 54, 4 | high bells, pale pad, flute in B | |
| `depths_cellars` .. `depths_deep` | Root Cellars, Drip Galleries, Lantern Vaults, Mistglass Seams, Ember Roots, The Sleeping Deep | Hollow Stair strata | all on D: dorian, minor, minor, minor, dorian, major | 88, 76, 60, 66, 56, 46 | one idea (`CELL`) stripping down: pulse, echoes, chorale, shimmer, drone + ticks, inverted theme | |
| `boss` | Trial of the Stair | boss fights | E minor | 132, 4 | hand drums, low pluck ostinato, flute, kalimba | |
| `boss.victory` | Light Kept | after a boss (no loop) | E major | 112 | flute, bell, pluck fanfare | |
| `festival` | Flags on the Crane | day festivals | G major | 116, 2/4 | flute reel, kalimba theme as a dance, claps | |
| `festival.night` | Fireflies on the Water | Firefly Vigil, Lanternfall | Ab major | 58, 3 | flute, bells (theme in 3), kalimba fireflies | lanterns_lit |
| `festival.winter` | Long Night Kindling | Long Night Kindling | G major | 72, 4 | three-voice round, then the theme as a carol | |
| `warden` | The Warden Wakes | lantern awakenings | F major | 60, 4 | theme note by note over a drone, then blooming | |
| `letter` | Ottilie's Letter | grandmother's letters | F major | 58, 4 | solo pluck + flute, theme B | |
| `heart` | Two Cups | friendship scenes | A major | 70, 4 | kalimba + pluck in thirds | |
| `finale` | Cloudgate | the Moon Lantern | F -> G major | 72, 4 | dawn bells, stair cell, round, the full theme twice | |
| `credits` | Nine Lanterns | credits | F major | 80, 4 | medley | |
| `sting.dayend` `sting.morning` `sting.levelup` `sting.quest` `sting.relit` | | one-shot cues (no loop, 3-7 s) | | | | |

Interiors are chosen by `MapDef.music` (shop, archive, hall, inn, lodge, school, shrine, teahouse, depths_*).
Outdoor wild-place tracks (`forest` `lake` `pasture` `springs` `pass`) and `village` play only where a map sets
`music`. Atmosphere plays `<season>.day` by day and `night` at night and drives the `night`, `rain`, `lanterns_lit`
layers; `dawn`, `dusk`, `rain` and the stingers need a caller (see the composer's requests in the report).

## Conventions (how to add a track)
1. Put it in the matching file (or a new `<name>.ts` default-exporting a def / array). Import from `./_lib`.
2. Use the palette `P.*` for instruments (pre-balanced); keep 2-4 voices, pads/bass quiet. `gain` 0.78-0.95.
3. Give it an A and a B section and a turnaround; quote the theme (HEAD, TURN, THEME_B, CELL...) somewhere.
4. Prefer explicit sections in the arrangement for form; use `{ pick }` only for small variety (the hash pick can
   repeat the same choice many passes in a row). Add `vary` (drop/ghost/humanize/velocity) to every melodic track.
5. Chords: write `1+3+5:4` tokens and run them through `voice(str, 1, 10)` for smooth voice-leading.
6. Avoid trailing spaces inside note strings when editing; every pattern must tile its section exactly.

## Verify
```sh
npx vite-node dev/audio/music-analyse.ts        # all tracks: bars, density, ranges, clashes, quotes, LENGTH errors
MUSIC_IDS=title npx vite-node dev/audio/music-analyse.ts      # -> .scratch/music/roll-title.png (piano roll)
MSYS_NO_PATHCONV=1 npm run shot -- --page /dev/audio/index.html --script dev/audio/music-wavs.ts --timeout 1400000
#   -> .scratch/music/<id>.wav + loudness.json   (MUSIC_IDS=..., MUSIC_SECONDS=90, MUSIC_LAYERS="night:lanterns_lit")
MSYS_NO_PATHCONV=1 npm run shot -- --page /dev/audio/index.html --params "selftest=1" --out .scratch/music/selftest.png --timeout 250000 --eval "window.__audioReport.ok"
```
Loudness target (music, whole mix): peak about -9 to -12 dBFS, RMS -23 to -27 dBFS.
