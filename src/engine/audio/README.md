# src/engine/audio: synthesised audio engine

Everything you hear is generated at runtime on WebAudio from data in `src/content/{sfx,music,ambience}`. There are no
sample files. The provider (`provider.ts`, order 30) installs `game.audio` (`IAudio` from `@/core/services`).

## Calling it
```ts
game.audio.sfx('tool.axe', { x, y, mapId });          // positional: pans + attenuates vs. the listener
game.audio.sfx('ui.click');                            // local UI sound
game.audio.sfx(`harvest.pop.${Math.min(7, streak)}`);  // rising 8-step harvest ladder
game.audio.sfx('step.' + terrain.footstep, { x, y, mapId, volume: 0.8 });
game.audio.ambience({ wind: 0.5, birds: 1, stream: 0.7 }, { fade: 3 });  // unlisted layers fade out
game.audio.listener(player.x, player.y, mapId);        // the players module calls this every frame
game.audio.volume('music', 0.5);                       // 0..1 slider, persisted in settings 'audio.<bus>'
game.audio.sting?.('sting.relit');                     // a cue OVER the music: songs duck (0.8) for its length
game.audio.sting?.('quest.done', { duck: 0.5 });       //   ... also takes an sfx id
import { audioExt } from '@/engine/audio';
const a = audioExt(game);
a?.layers({ lanterns_lit: 1 }, { fade: 4 });           // music dynamic layers
a?.pushMusic('boss', { key: 'boss', fade: 1.5 });      // override (cutscene, festival, boss, shop); null = silence
a?.popMusic('boss');                                   // back to whatever is below, finally the base track
```
**Music direction.** `music(id, { fade, rest })` sets the BASE track (the atmosphere director owns it; `rest: {min,
max}` = play one full pass, then that many seconds of silence, then again from the top). Everyone else pushes keyed
overrides (`cutscene` `festival` `boss` `heart` ...) so nobody fights the director; `currentMusic` is the top. Tracks
hand over with equal-power fades; clashing tempi (not within 12 % or 2:1) stagger so two pulses never overlap at full
level (`crossfadePlan`). `{ pick }` section variation draws from a seeded shuffle bag per section name (no back-to-back
repeats, every variant once per cycle). `stopAll()` also clears the override stack (quit to title). `a.tap = (kind,
id, opts) => ...` sees every sfx/music/sting/ambience call (mix tools; `soundscape tap` console command).
- `SfxOpts`: `volume`, `pitch` (rate multiplier), `vary` (+- random fraction), `x/y/mapId`, `throttle` (ms), `local`
  (`true` = never mirrored to other clients: use it for sounds played from replicated-state listeners).
- Unknown ids are a silent no-op, logged once (`debug.log('audio', ...)`). `audioExt(game).missing()` lists them.
- Audio unlocks on the first pointer/touch/key gesture (needed on mobile). Before that, sfx are dropped, while
  `music()` / `ambience()` requests are remembered and start on unlock. The context suspends while the tab is hidden.
- The provider auto-drives the music layers `night` (19:30-05:30) and `rain` (rain/storm) from `game.clock`.
- Multiplayer: `audioExt(game).onPositional = (id, opts) => ...` is called for every positional sfx without `local`,
  BEFORE the unlock/mute/unknown-id checks (a host that never touched the page still mirrors), throttled per id. The
  net layer mirrors world sounds with it (ARCHITECTURE section 3, rule 6). The engine itself does no networking.
- `game.audio.layers?.(levels, {fade})` is implemented (same as `audioExt(game).layers`); `audioExt(game).stopAll(fade)`
  silences music, ambience and every voice (the kernel calls it on quit to title).

## Id conventions and catalogue
**Every id with a one-line description: [CATALOGUE.md](CATALOGUE.md)** (generated: `npx vite-node dev/audio/catalogue.ts`).
361 sfx / 39 ambience beds by domain file in `src/content/sfx/` and `src/content/ambience/`. Families: `ui.*`
`coin.*` `shop.*` `item.get*` `toast.*` `quest.*` `mail.*` · `voice.<archetype>` · `step.<terrain>` · `tool.*` `tree.*`
`res.*` `harvest.pop.0..7` · doors, chests, lanterns, forge, kitchen, `machine.<start|done>.<family>` · `animal.*`
`fish.*` · `weapon.*` `hit.*` `player.*` `monster.<family>.<idle|alert|windup|attack|die>` `boss.*` `depths.*` ·
`rite.*` `warden.<id>` `festival.*` `day.*`. Who plays what: src/systems/soundscape/README.md.
Systems that `define()` fallback sfx at init (day, resources, combat, ranching, building, fishing) only add ids that
are missing; content loads first (kernel boot), so the content recipe of the same id always wins.
Ambience: weather `wind[.gentle|.strong]`
`rain.light|heavy|roof`; water `stream river waterfall lake hotspring`; life `birds[.spring|.summer|.autumn|.winter]`
`crickets frogs cicadas fireflies night.hush night.owl`; places `fire forge teahouse inn festival bamboo chimes
paddies pasture`; caves `cave` `cave.drips` `cave.<earthy|wet|stone|crystal|ember|deep>` (one per Depths biome).

## Writing content
Schemas with field-by-field docs and examples: `src/core/schema/audio.ts`. Files in `src/content/<kind>/` default-export
arrays; files starting with `_` are helpers (`src/content/sfx/_helpers.ts` has `arp()` and `semi()`).
- **SfxDef**: layers of `osc` (wave, sweep, FM, unison, vibrato), `noise` (white/pink/brown + filter), or `note`
  (any instrument). Each layer has `env` (a d s h r), `filter` (optionally swept), `drive`, `pan`, `at`, `chance`,
  `vary`. Def-level `vary`, `reverb`, `echo`, `sequence` (replays the stack at semitone steps), `duck` (music),
  `throttle`, `maxVoices`, `priority`.
- **MusicDef**: `bpm`, `meter`, `key` + `scale`, named `instruments`, `tracks` holding named `patterns` in compact
  note strings (`'1 2 3:2 5\' | 6,:4 . -'`, chords `1+3+5`, percussion `dum sh tek clk tok rim tam`, `@vel`,
  `?prob`), `sections` (bars + which pattern each track plays, `{ pick: [...] , chance }` for variation),
  `arrangement` + `loop`, generative `vary` per track (drop, octave, neighbor, ghost, humanize, velocity) and
  dynamic `layers` (`track.layer` / `track.unless`). The three shipped songs are worked examples.
- **AmbienceDef**: looped noise `beds` (filters + LFOs on gain/freq/pan; stack unrelated LFO rates for gusts) and
  Poisson `events` (inline recipe or sfx id, `rate`, `gain/pitch/pan` ranges, `pick` from a pitch set, `phrase`
  bursts for bird songs, cricket trills, crackle clusters).
- Instruments: `pluck` (Karplus-Strong), `mallet` (kalimba), `flute` (breathy), `pad`, `bell` (FM), `bass`, `perc`,
  `wood` (pitched woodblock).

## Mixing guidelines (measured by the self-test, at volume 1, no limiter)
| kind | peak | RMS (audible part) |
|---|---|---|
| UI | -10 to -16 dBFS | -25 to -35 |
| footsteps | about -18 | -30 to -38 |
| tools / impacts | -5 to -9 | -27 to -33 |
| stingers (duck music) | -7 to -12 | -22 to -28 |
| music (whole mix) | about -9 to -12 | -23 to -27 |
| ambience layer alone | under -10 | -30 to -40 |
Measured and trimmed in the mix pass: per-id dB trims live in `src/content/sfx/_mix.ts` (content files wrap their
export in `mixSfx()` / `mixAmb()`); targets: commonest UI + footsteps -17..-19 dBFS peak, other UI ~-13, tools ~-8,
world ~-11, stingers ~-10, beds ~-36 dBFS RMS. 12 overlapping sfx peak at -2 dBFS with no limiter (no clipping).
Keep a soft attack (`a` >= 0.002) and a little reverb (0.05-0.3). Prefer pink/brown noise and sine/triangle over
square/saw. Saw only through a filter. Give every repeated sound `vary.pitch` of 0.5-2 semitones. The master has a
zero-latency soft limiter (unity below -3.7 dBFS), so content must not rely on it. Never author anything that clips.
Music runs at `MUSIC_HEADROOM` (0.6) times `MusicDef.gain`. Keep pads and bass quiet (gain 0.08-0.2): they sum.

## Performance notes
- Voice pool: 28 sfx voices on desktop, 16 on touch devices. Stealing takes the oldest voice with the lowest priority.
  Per id there are `maxVoices` voices (default 4) and a `throttle` (default: footsteps 60 ms, priority-0 sounds 50,
  else 35; `defaultThrottle()`). Quick repeats of one id within 120 ms get progressively quieter (`stackGain`: 1,
  0.74, 0.59 ...) so coin ticks or 4 players chopping never pile into a clip.
- Positional: inverse-square-ish rolloff (full within 48 px, -6 dB at ~160 px), a smooth fade to silence at 420 px,
  and distance muffling (a lowpass closing from 18 kHz to 2.4 kHz) so far sounds sit behind near ones.
- The music/ambience scheduler looks ahead 0.25 s (0.35 s on phones), runs on a 60 ms timer and the provider
  `update`, and skips ahead instead of bursting if the tab was throttled.
- Noise buffers (2.5 s per colour), Karplus-Strong strings (cached per quarter-tone), shaper curves and the reverb
  impulse (2.4 s, or 1.6 s on phones) are generated once per context. Nodes are fire-and-forget and disconnect themselves.

## Verify
```sh
npx vitest run src/engine/audio            # notes, scheduling, dsp, analysis, schema validation over shipped content
MSYS_NO_PATHCONV=1 npm run shot -- --page /dev/audio/index.html --params "selftest=1" --out .scratch/audio/selftest.png --timeout 200000 --eval "window.__audioReport.ok"
MSYS_NO_PATHCONV=1 npm run shot -- --page /dev/audio/index.html --script dev/audio/save-wavs.ts --size 1100x620
#   -> .scratch/audio/<id>.wav + wave-<id>.png (waveform + spectrogram) + report.json; AUDIO_IDS=a,b to pick ids
MSYS_NO_PATHCONV=1 npm run shot -- --page dev/audio/index.html --script dev/audio/mix-report.ts --size 1100x620 --timeout 900000
#   -> .scratch/sfx/loudness.md (peak, RMS, duration, centroid, % energy > 6 kHz, start-click ratio, DC per sfx/bed),
#      stress renders (12 sfx overlapping), audition WAVs + spectrogram PNGs (MIX=table|wavs, MIX_IDS=a,b)
```
`/dev/audio/index.html` (via `npm run dev`) is the audition page. It has buttons for every sound, track, layer and
ambience bed, plus volume sliders and a position slider for testing pan. `?render=<id>&kind=&seconds=&layers=`
renders a single item, `?stress=1&n=12&gap=0.005` renders overlapping sfx. The self-test (`&kinds=sfx,ambience`
to skip music) fails on silence, clipping, DC offset, abrupt voice cuts (clicks) or schema problems.
(`MSYS_NO_PATHCONV=1` stops Git Bash from rewriting `/dev/...` into a Windows path.)
