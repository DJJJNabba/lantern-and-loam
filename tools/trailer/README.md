# Trailer pipeline

A 2:30 trailer for Lantern & Loam, filmed from the real game. No video framework: the game is stepped under a virtual
clock (exactly 1/60 s per frame), filmed through our own WebGL post camera, and the frames go straight into ffmpeg.

```
tools/trailer/
  timeline.ts   tempo grid (100 BPM, beat = 36 frames, bar = 144), the edit (CUTS) and the title cards (TITLES)
  shot.ts       the Shot API, Look (post camera) fields, easing helpers
  shots/*.ts    one module per shot (staging + camera)
  runtime.ts    in-page runner: stage -> freeze clock -> step -> film -> stream
  post.ts       post camera: supersampled zoom/roll/drift, motion blur, tilt-shift, bloom, streaks, god rays, grade, grain
  titles.ts     title layer (the game's pixel fonts and logo)
  vclock.js     virtual clock injected before the page loads
  render.ts     Node driver (Vite + headless browser at 1920x1080 @2x -> ffmpeg)
  audio/        score, sound design and the offline mix
  assemble.ts   verify the cuts, encode the trailer, quality control (probe, fidelity, black/freeze scan, loudness, stills)
  catch-sync.sh films c8_catch until its name card pops on frame 108 (the fight is a live simulation; see below)
  thumbnail.ts  video thumbnail: three trailer frames, the logo and a line in the title font (thumbnail-page.ts, .html)
```

## Making the trailer from scratch

```
npx tsx tools/trailer/render.ts --final --all --jobs 3     # every cut, lossless -> <work>/cuts/ (about 12 min, 25 GB)
bash tools/trailer/catch-sync.sh                           # optional: re-film the catch until its card lands on the beat, then copy
                                                           #   work/sync/best_c8_catch.{mkv,json} over cuts/16_c8_catch.*
npx tsx tools/trailer/audio/render-audio.ts                # score + recorded game sound + ambience + design -> audio/trailer.wav
npx tsx tools/trailer/assemble.ts all                      # check -> lantern-and-loam-trailer.mp4 (+ -web.mp4) -> qc/ (stills, sheets, edit.txt)
```
Delete `cuts/` before a full re-film if the edit's cut order changed (file names carry the cut index).
The fishing fight in `c8_catch` is the game's real tension simulation and its landing can wander a frame or two
between takes; everything else films identically every time.

**Needs:** `ffmpeg` and `ffprobe` on the PATH, and an installed Edge or Chrome (driven through `playwright-core`).

**Disk:** everything the pipeline writes (previews, cuts, audio, temp files) goes to one work folder, `<work>` above:
the `TRAILER_DIR` environment variable, or `--work <dir>`, or `.trailer/` in the repo (git-ignored) when neither is
set. A full lossless film needs about 30 GB, so point it at a disk with room: `TRAILER_DIR=/big/disk/trailer`.

## Commands (Git Bash, from the repo root)

```
npx tsx tools/trailer/render.ts --shot c7_chop                  # preview take -> <work>/preview/c7_chop/{take.mp4,sheet.png,cues.json}
npx tsx tools/trailer/render.ts --shot c7_chop --frames 144     # same, exact length in frames
npx tsx tools/trailer/render.ts --shot c7_chop --stills 0,60,143   # full-resolution PNG stills f0000.png ...
npx tsx tools/trailer/render.ts --shot a,b,c --jobs 2           # several takes
npx tsx tools/trailer/render.ts --final --shot c7_chop          # as it appears in the edit (titles, transitions, letterbox), lossless
```
`sheet.png` is a 4x3 contact sheet of the take (12 evenly spaced frames). **Open it and the stills with your image
tool and look.** The driver prints the sounds the game played and any page errors.

## A shot

```ts
// tools/trailer/shots/c7_chop.ts
import { defineShot, ease, key, lerp } from '../shot';

export default defineShot({
  id: 'c7_chop',
  // debug URL params (docs/ARCHITECTURE.md §7). MUST be a plain string literal. Useful extras:
  //   hud=0 (no HUD/toasts)  marker=0 (no target-tile marker)  freeze=1 (clock stopped)  touch=1  scenario=<id>
  //   ready=boot (do not wait for a session: title-screen shots)
  params: 'map=dev.woods&time=1630&season=autumn&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,                 // plain number literal; the edit decides the final length
  worldScale: 8,                // 8 = normal view (480x270 world px), 6 = 640x360, 4 = wide (960x540), 2 = aerial
  ambience: { 'birds.autumn': 0.6, wind: 0.3 },   // beds for this shot's soundtrack (src/engine/audio/CATALOGUE.md)
  async setup(t) {              // real time: stage the scene (teleport, give items, place things, wait for loads)
    t.cmd('give axe_iron 1');
    await t.until(() => t.game.world.current.id === 'dev.woods');
    const p = t.game.player.entity;
    t.cam.hold(p.x, p.y - 20);  // detach the camera from the player; then set t.cam.x / t.cam.y every frame
  },
  preroll: 0.5,                 // virtual seconds simulated before filming starts
  frame(t, i, s) {              // before each filmed frame: drive input, camera, events
    if (i % 22 === 0) t.press('use');
    t.cam.x += 0.15;            // slow dolly, in world px per frame
  },
  look(t, i, s) {               // the post camera for this frame (merged over DEFAULT_LOOK in shot.ts)
    return { zoom: lerp(1.0, 1.1, ease.smooth(i / t.frames)), drift: 1, tilt: 0.4 };
  },
});
```
`t` (see `Ctx` in shot.ts): `t.game`, `t.kernel`, `t.cmd(line)` (debug console), `t.wait(sec)` / `t.until(fn)` (setup
only), `t.advance(sec)` (skip virtual time without filming), `t.cam`, `t.worldScale(n)`, `t.move(x, y)`, `t.press(a)`,
`t.hold(a, down)`, `t.speed` (game frames per filmed frame: time-lapse), `t.mark(name)`, `t.s` (your state).
Shot modules run in the page and may import game code (`@/...`), tools/scenario helpers, etc.

## Rules for shot authors

1. **The edit owns the frame.** Do not set `bars`, `fade`, `flash`, `device` (unless your brief says so) or draw text.
   You own staging, the world camera and the rest of `Look` (zoom, drift, tilt, rays, bloom, streak, grade tweaks).
2. **Every frame must be worth watching.** Motion starts on frame 0 (use `preroll`) and runs past the last frame; the
   editor may trim either end by a few frames. No dead air, no loading states, no pop-in.
3. **Clean picture.** No target marker, hint bubbles, toasts, debug text, placeholder (magenta) sprites, cursor or
   stray HUD unless the shot is a UI shot. For UI shots keep the game's real UI and frame it well.
4. **Cuts land on beats.** One beat = 36 frames. Put the key moment (impact, pop, reveal) on a beat (frame 0, 36,
   72, 108 ...) or half-beat (18, 54 ...) and `t.mark()` it. Report the marks.
5. **Real game, original content only.** Stage with the real systems (actions, debug commands, scenarios) so what is
   shown is what the game does. No mock-ups of features that do not exist. Do not edit game code under `src/` except a
   tiny guarded debug hook when there is no other way (report it).
6. **Deterministic and self-contained.** A take must render the same every time from a fresh page.
7. Camera craft: slow world dollies (0.1-0.6 px/frame), gentle push-ins (zoom 1.0 -> 1.15), `drift: 1` for breathing,
   `tilt` for miniature depth on wide shots, `rays` towards a light source, `worldScale: 4` for vistas. Sub-pixel
   everything is fine: the game is supersampled. Compose with thirds; lead the subject; hold on beauty.

Before you report: render the take at its edit length, look at the sheet and at least three full-res stills, fix what
you see, and repeat until you would put it in a trailer.
