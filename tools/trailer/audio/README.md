# Trailer soundtrack

The 2:30 trailer's complete soundtrack: an original score built on the game's main theme, the game sounds recorded
while filming, the shots' ambience and the trailer's own sound design, all rendered OFFLINE through the game's real
audio engine (graph, sequencer, instruments, sfx and ambience players) and mixed to -14 LUFS / -1 dBTP.

```
score.ts         the score: 7 MusicDef segments (A-G), 62 bars at 100 BPM + ring-out, segment automation, HITS list
defs.ts          trailer-only synth recipes (whoosh, bloom, crash, riser, reverse, sub-drop, boom, tail, breath, night wind)
design.ts        sound design placed FROM timeline.ts CUTS / TITLES (transitions, risers, sub-drops, thunder, lanterns)
render-audio.ts  the driver: plan -> headless pages -> stems -> mix -> loudness -> WAVs -> verification -> report
mix-page.ts      in-page renderer (mix.html); plan.ts the JSON plan between the two
dsp.ts           BS.1770 loudness, 4x true peak, true-peak limiter, onsets, 24-bit WAV, spectrograms; roll.ts piano roll
```

## Re-render (Git Bash, repo root)

```
npx tsx tools/trailer/audio/render-audio.ts              # final cue files (cuts/NN_shot.json), preview cues where not filmed
npx tsx tools/trailer/audio/render-audio.ts --preview    # preview cue files only (preview/<shot>/cues.json)
  --remix          re-mix the last rendered stems (seconds; use after changing levels in render-audio.ts only)
  --synthetic      stand-in game cues for shots that recorded none (testing)
  --determinism    render the plan twice and report the difference
  --no-pics        skip spectrograms;  --work <dir>  (default: $TRAILER_DIR, else .trailer/ in the repo)
```
About a minute on this machine (8 pages render ~100 windows; the slowest window is a score segment, ~12 s). Exit
code 0 = sample count, loudness, true peak and the silent tail all pass; 2 = a check failed (see the report).
**After the edit changes** nothing needs editing here: design cues, ambience cross-fades and cue placement are computed
from `CUTS` / `TITLES`. The score is locked to the bar grid; if SECTIONS move, move the bars in `score.ts`.
**After re-filming** just re-run: final cue files win over previews (`g0 + f`), cues past a cut's length are dropped,
missing shots are silent, `toast.*` cues are dropped (the picture hides the HUD), unknown ambience ids are aliased
(`cave.cellars` -> `cave.earthy`, ...) or reported.

Outputs in `<work>/audio/`: `trailer.wav` + stems `music.wav game.wav ambience.wav design.wav`
(48 kHz, 24-bit, exactly 7,200,000 samples), `mix-report.md` (all measurements), `spec-*.png`, `score-roll.png`.

## How levels are set

1. Every sound is rendered at the engine's own levels (score `MusicDef.gain` x engine music headroom, sfx recipes with
   the game's mix trims and the recorded `volume`, positional gain/pan/muffle from (x - lx, y - ly) with the engine's
   `positional()`, throttle, pile-up gain and voice caps; ambience beds at the shot's gains).
2. Bus trims (`BUS_DB` in render-audio.ts): music 0, game -1, ambience -2, design -4 dB.
3. Ducking: music dips up to 3 dB under dense game sound (300 ms game RMS above -33 dBFS, 0.5 dB/dB, 60 ms attack,
   450 ms release) and 2.5 dB under the captions; ambience steps back up to 6 dB as the music rises, plus the design's
   ambience automation (cold open -6 dB, bar 47 -9 dB, logo -4 dB).
4. Game and design go through bus true-peak limiters 2.5 dB under the master ceiling (big hits do not pull the music).
5. Master: one static gain, then a look-ahead (5 ms) linked true-peak limiter at -1.3 dBTP, iterated until the LIMITED
   master measures -14.0 LUFS integrated; fade 8940-8985, digital zero to 9000. Stems are written with trims, ducking and
   the master gain (pre master-limiter), so they sum to the master within the limiter's reduction.

Determinism: windows render one at a time per page (concurrent contexts in one page are not reproducible) and are
summed in a fixed order; two renders of the same plan differ by at most a few 24-bit LSBs (about -130 dBFS).
