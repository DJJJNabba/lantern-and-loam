# tests/qa/feel — game-feel probes (owner: qa-feel)

Measure-and-look harness for HOW IT FEELS: movement curves, camera, tool impact timing, reward pacing, the first day.
Not Vitest files: `*.shot.ts` scripts run through `tools/shot.ts` against a private no-HMR server. Findings, tables
and the beat sheet live in `docs/qa/feel.md`; outputs go to `.scratch/qa-feel/`.

```bash
npx tsx tests/qa/feel/serve.ts 5447 &            # private server, no HMR (restart it to pick up source edits)
S="npx tsx tools/shot.ts --url http://127.0.0.1:5447"
TAG=after $S --size 960x540 --params "map=farm&time=1000&freeze=1&seed=1" --script tests/qa/feel/movement.shot.ts
TAG=after $S --size 960x540 --params "map=farm&time=1000&freeze=1&seed=1" --script tests/qa/feel/tools.shot.ts  # ONLY=hoe,axe-tree
$S --size 960x540 --params "map=farm&time=1000&freeze=1&seed=1" --script tests/qa/feel/world.shot.ts
$S --size 1280x720 --script tests/qa/feel/day.shot.ts                                                         # ~2 min
```

| Script | Measures | Output |
|---|---|---|
| `movement.shot.ts` | t50/t90 to full speed, stop time + glide, diagonal speed, camera offset through a reversal, tap turns, screen jitter | `movement-<tag>.json` |
| `tools.shot.ts` | per tool: key-down -> swing start / impact / first sfx, every sfx/fx/pop/hitstop/shake after it, repeat cadence, charge cues; screencast strip | `tools-<tag>.json`, `strips/<tag>-<tool>.png` |
| `world.shot.ts` | footsteps per second + ids, dust, brush-past bends, rustles while walking | stdout |
| `day.shot.ts` | title -> creator -> letter -> opening scene -> mailbox -> clear -> till/plant/water -> first harvest -> menu -> dusk -> summary -> morning, with a timeline of every toast/banner/say/music | `day/NN-*.png`, `day/timeline.json`, `day/harvest-strip.png` |

## The probe (`_probe.ts`)
`install(page)` wraps `game.audio.sfx/music`, `game.fx.{emit,text,itemFly,pop,hitstop,shake,flash}`,
`camera.shake`, `ui.{toast,banner,say}` and key events into `window.__feel.taps` (ms since install), and logs one
row per animation frame while `rec(page, true)`: player x/y/vx/vy/facing/anim, camera smooth + pixel-locked centre,
swing phase (`wind`/`rec`/`charge`), live particles. `burst(page, n, dir)` grabs consecutive compositor frames via
CDP `Page.startScreencast`; `strip(files, out, crop, cols)` assembles them with `tools/png.ts`.

Caveats: headless Chrome runs rAF at ~240 Hz, so curves are near-continuous (the controller is frame-rate
independent since this pass, so 60 Hz matches); screencast frames arrive at the compositor's pace (not every
rendered frame) — use the strips to LOOK, the tap log to MEASURE.
