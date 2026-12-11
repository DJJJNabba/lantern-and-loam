# Boot screen (`src/engine/boot-screen`)

DOM/CSS loading screen shown before WebGL is ready, cross-faded away once the game presented its first frame.
Owner: bootperf. Dark indigo backdrop with drifting mist, the `ui.logo` art, a paper lantern (`title.lantern`
unlit/lit frames) that fills from the bottom and glows brighter as loading advances, a status line, rotating tips
(`tips.ts`, 20 lines, every 5 s), "Tap to begin" on touch devices (the tap also unlocks audio), and a plain-language
message when WebGL2 is missing or the renderer failed (`game.renderer.error`); on error the screen stays up.

## API
```ts
import { bootScreen, bootProgress } from '@/engine/boot-screen';
bootScreen.progress('atlas', 0.4);       // stage, 0..1 (monotonic per stage)
bootScreen.error('Something broke');     // fatal: screen stays, status hidden
bootScreen.done();                       // finish (normally automatic: polled window.__ready === true)
bootScreen.value / bootScreen.visible
const h = bootScreen.hold('Reading the almanac'); h.progress(0.5); h.done();   // after the title: a short wait overlay
// code that must not import engine modules (the kernel):
(globalThis as { __bootScreen?: { progress(s: string, f: number): void } }).__bootScreen?.progress('content', 1);
```
Stages and weights (`progress.ts`): `boot` .04, `content` .14, `providers` .14, `atlas` .5 (sprites provider),
`systems` .10, `session` .08; `ready` completes. Overall = weighted sum, never decreases, capped at 99 % until
ready. Unknown stage ids are ignored, so reporting can never break boot.

Importing the module installs the screen (idempotent, also as `window.__bootScreen`); in Node it is a no-op object.
It removes itself when `window.__ready === true`. The tap gate is skipped for automation (`navigator.webdriver`),
for debug sessions (`__kernel.debug.hasSessionParams`, e.g. `?map=farm`) and on mouse devices; `?touch=1` forces
touch. Under `navigator.webdriver` the screen is removed instantly so `npm run shot` never captures the fade.
Layout: integer pixel scale 1..3 from the viewport (phone landscape 844x390 -> 2x), safe-area insets respected,
`prefers-reduced-motion` stops the flicker/mist/pulse animations.

## Hold overlay (wave 6)
The title is interactive before the rest of the game has loaded (src/kernel/boot.ts: two-phase boot). If a session
starts (New / Continue / Join) before that late phase finished, the kernel shows `hold(label)`: a dim full-screen
veil with the label and a percentage (appears after 150 ms, so quick waits never flash; blocks taps meanwhile).

## Generated art
`images.generated.ts` is written by `tools/bake-atlas.ts` (logo + cropped lit/unlit lantern as 1x PNG data URIs,
~4 KB). Without it (or when the sprites are missing) the screen falls back to a text title and a CSS lantern.

## Wiring (orchestrator / kernel)
- Show it as early as possible: first line of `src/main.ts`: `import './engine/boot-screen';` (until then it appears
  when providers are imported, after content loading).
- Kernel stage reports: see the bootperf report (one-liners in `src/kernel/boot.ts`).

## Verify
```
npx vitest run src/engine/boot-screen
npm run shot -- --page .scratch/bootperf/boot.html --params "p=0.6" --ready "!!window.__bootScreen" --out .scratch/x.png
```
(`.scratch/bootperf/boot.html` is a harness: `p` = atlas fraction, `err=1` error state, `done=1` finish/tap gate.)
