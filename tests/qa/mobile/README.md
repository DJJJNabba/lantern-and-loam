# tests/qa/mobile — phones and tablets (owner: qa-mobile)

Touch-only playtest scripts for `tools/shot.ts --script`, a few unit tests, and the findings in `docs/qa/mobile.md`.
Screenshots and logs go to `.scratch/qa-mobile/` (git-ignored).

## Run
```bash
npx tsx tests/qa/mobile/serve.ts 5420 &                      # private no-HMR dev server (other agents' edits don't reload pages)
S="npx tsx tools/shot.ts --url http://127.0.0.1:5420 --wait 0 --timeout 200000 --script"
DEV=ip14,se $S tests/qa/mobile/flow-title.ts                 # A: title -> creator (types a name via the native input) -> letter -> farm
DEV=ip14,se $S tests/qa/mobile/flow-play.ts                  # B: stick, tap-walk, Use, tap-tile, charge, hotbar tap/swipe/drag, pinch, menu, app switch, rotate
DEV=se,ip14 $S tests/qa/mobile/flow-screens.ts               # C: shop stepper+buy, workbench, dialogue choice, day summary, fishing hold, depths
DEV=se,ip14,android,ipad,laptop $S tests/qa/mobile/audit.ts  # every qa-ui-atlas view: tap targets, off-screen, notch insets, overlap with controls
DEV=ip14 $S tests/qa/mobile/lifecycle.ts                     # rotate mid-menu/dialogue/fishing/cutscene/summary, DPR, safe-area, left-handed
DEV=se $S tests/qa/mobile/close-check.ts                     # close-button hit sizes per screen
DEV=ip14,se RATES=1,4,6 $S tests/qa/mobile/perf.ts           # PART=load,net,scenes,quality,idle; LOAD_URL=<vite preview of a build>
$S tests/qa/mobile/profile.ts                                # main-thread self time by module/function (SCENE=, CMD=)
npx vitest run tests/qa/mobile                               # touchTarget + touch layout with insets
```
`DEV` picks profiles from `lib.ts` `DEVICES`: `se` 667x375@2, `ip14` 844x390@3 (+ notch insets 47/47/0/21), `android`
915x412@2.625, `ipad` 1180x820@2, `tabp` 600x960@2 (portrait), `laptop` 1366x768@1 with `touch=1`.

## lib.ts
- `deviceContext(browser, DEVICES.ip14)` — viewport, DPR, `isMobile`, `hasTouch`, UA.
- `Touch.on(page)` — real multi-touch through CDP `Input.dispatchTouchEvent`: `tapUi(x, y, holdMs)` (UI virtual px),
  `tap(idOrRegex)` (centre of a widget from the UI runtime's hit list), `longPress`, `dragUi(..., keep)`, `pinch`,
  raw `down/move/up`; `geo()` = UI size, CSS px per UI px (`k`), UI/world scale; `hits()` / `find()`.
- `smallTargets(t, 18)`, `setSafeArea(cdp, insets)` (`Emulation.setSafeAreaInsetsOverride`, Chrome 136+), `ERRORS`.

## Conventions
- Drive the game by touch only; use `page.evaluate` only for set-up (teleport, clear dialogue) and for reading state.
- Widget keys look like `s:<screen>#n/<id>` and `h:<hud>/<id>`; match ids with a regex ending in `$`.
- The machine is shared by many agents: frame times are noisy; compare runs made back to back, never across hours.
