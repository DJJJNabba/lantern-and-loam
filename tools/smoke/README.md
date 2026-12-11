# tools/smoke — smoke tests against a BUILT game (owner: release)

Headless Edge/Chrome flows run against the production build served by the real production host (`server/host.ts`,
relay included) on an ephemeral port, or against any running server (`--url`).

```bash
npm run build && npx tsx tools/smoke/run.ts --dist dist
npx tsx tools/smoke/run.ts --dist dist --flows boot,play --json .scratch/me/smoke.json --shots .scratch/me/smoke
npx tsx tools/smoke/run.ts --url http://127.0.0.1:8080 --flows maps --maps farm,int.teahouse,depths:1
```

| Flow | Asserts |
|---|---|
| `boot` | title reaches `window.__ready`; session `title`; no page exceptions, `window.__errors`, console errors, missing sprites, or requests leaving the origin; atlas source `prebaked` (soft); **load budget** (`LOAD_BUDGET`): ≤ 25 requests and ≤ 700 KB compressed JS before the title is interactive (resource timing up to the `boot:ready` mark); records cold boot ms and bytes per kind |
| `play` | New Game (`kernelOf(game).session.startNew`) reaches the farm; real key presses walk the player; Tab opens the menu, Escape closes it; save; quit to title; Continue loads the slot; no missing sprite/audio ids |
| `maps` | one `?seed=1&hud=0` session travels to every map except `dev.*` and the `depths` template, plus `depths:1`; per map: arrived, no new `window.__errors`, no new missing sprite / sfx / music ids |
| `coop` | `?net=host` page opens a room on `/relay`; `?net=join&room=CODE` page joins; host places an object with the world mutator; the guest sees it |

Arrival theatre (cutscenes, dialogue, screens) is cleared by `settle()` (cutscenes API `skip()`, E, Escape) before
input checks. A flow that never boots is retried once; every flow has its own time limit and the run a global one.
Exit code 0 / 1 (a flow failed) / 2 (harness: no browser, no build, timeout).

## Phone performance probe (`perf.ts`, fix-perf)
```bash
npx tsx tools/smoke/perf.ts --dist dist --part load --rates 1,4,6 --net fast3g --repeat 3        # cold loads
npx tsx tools/smoke/perf.ts --dist dist --part scenes --rates 4,6 --repeat 3 --shots .scratch/me # fps per scene
npx tsx tools/smoke/perf.ts --url http://127.0.0.1:5420 --part scenes --rates 4 --profile          # hot functions (dev)
```
iPhone 14 profile (844×390 @3, touch, iOS UA; also `--dev se,android`), CDP CPU throttling and Fast 3G. **load**: requests,
bytes and JS before `__ready` (split at the `boot:ready` mark), boot-screen / atlas / ready times, the kernel's
`boot:*` marks. **scenes** (`kettlewick` dusk, `farm` noon, `rain` night, `depths` floor 5 + 10 stone crabs, `title`):
rAF interval p50/p95 over 5 s after a 4 s warm-up at the rate, on `--quality auto|low|high`; `--gpu swiftshader` = a
software GPU (stand-in for a fill-rate-bound phone GPU), `--gputime` = per-pass GPU ms. `--budget` exits 1 when the
iPhone 14 misses 25 requests / 700 KB JS / 4 s at 4× / 15 s Fast 3G / 50 fps at 4×.

Files: `run.ts` CLI · `flows.ts` flows · `browser.ts` launch, per-page console/request capture, `waitForValue`,
`withTimeout`. Used by `tools/check.ts` (step `smoke`); see `tools/check/README.md`.
