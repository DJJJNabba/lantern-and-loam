# tools/check — the project health check (owner: release)

One command that tells the orchestrator whether the game is healthy, and writes `docs/STATUS.md`.

```bash
npx vite-node tools/check.ts                     # proposed package.json script: "check": "vite-node tools/check.ts"
npx vite-node tools/check.ts -- --full           # every test (default: fast set without tests/qa, tests/integration)
npx vite-node tools/check.ts -- --only typecheck,tests --no-status
npx vite-node tools/check.ts -- --skip smoke --verbose
```

## Steps (in order; each a child process with a hard timeout; a crash is a FAIL, never a hang)
| id | runs | FAIL when | WARN when |
|---|---|---|---|
| `typecheck` | `tsc --noEmit` | any error | |
| `tests` | `vitest run --reporter=json` (fast set: excludes `tests/qa`, `tests/integration`; `--full` = all) | a test or suite fails | |
| `validate` | `tools/validate.ts --json` | validator errors > 0 | warnings > 0 |
| `art` | validator art domain + `tools/coverage.ts --json` | art errors > 0 | an expected sprite is missing |
| `bake` | `tools/bake-atlas.ts --check` | `public/atlas` is stale | |
| `build` | bake (only if stale) + `vite build --outDir .scratch/release/check/dist` | build error | the copied atlas does not match the art module list after one retry |
| `smoke` | `tools/smoke/run.ts` on that build (production host, headless Edge/Chrome) | any smoke check | soft checks (atlas not prebaked, console warnings) |

The build goes to a private folder, never `dist/`. `public/atlas` is shared and git-ignored: the build step re-bakes
it when stale (exactly what `npm run build` does) unless `--no-bake`. A concurrent bake by someone else is detected
(dist atlas vs art module list) and the build retried once. Children get `NODE_ENV` cleared (vite-node sets it to
`development`, which would make `vite build` produce a dev bundle). Global limit 40 min.

## Output
- Console: one `PASS/WARN/FAIL/SKIP <id> <seconds> <summary>` line per step, then up to 8 defect lines
  `file: error [owner hint]`, then `HEALTHY` / `UNHEALTHY: n failing (...)`. Exit 1 when any step failed.
- `docs/STATUS.md` (unless `--no-status`): checks table, tree snapshot (lines of code by area, tests, registry
  counts, sprites, maps, audio), bundle sizes, cold boot time, validator summary, every defect with an owner hint,
  files over 800 lines, TODO/FIXME count.
- `.scratch/release/check/`: `check.json` (all step results), `vitest.json`, `validate.{json,md}`,
  `coverage.{json,md}`, `smoke.json`, `smoke/*.png` screenshots, `dist/`.

Owner hints come from a file's header (`owner: <name>`, the project convention), else from its path
(`owners.ts`). They are hints; the orchestrator's assignments win.

## Files
`../check.ts` entry + orchestration · `steps.ts` one function per step (parsing, defects, metrics) ·
`run-step.ts` child process with hard timeout + tree kill (Windows `taskkill /T`) · `snapshot.ts` filesystem counts
(no git) · `status.ts` STATUS.md writer · `owners.ts` owner hints.

## Smoke test (`tools/smoke/`)
```bash
npx tsx tools/smoke/run.ts --dist dist                       # serve dist/ with server/host.ts on an ephemeral port
npx tsx tools/smoke/run.ts --url http://127.0.0.1:8080 --flows boot,coop
npx tsx tools/smoke/run.ts --dist dist --flows maps --maps farm,kettlewick,depths:1 --json .scratch/me/s.json
```
Flows (`flows.ts`): **boot** (title reaches `window.__ready`; no page exceptions, `window.__errors`, console errors,
external requests; cold boot ms; bytes per kind), **play** (New Game through `kernelOf(game).session.startNew` → farm
→ walk with real key presses → Tab opens the menu → save → quit to title → Continue; arrival cutscenes are skipped
through the `cutscenes` API), **maps** (one `?seed=1` session travels to every non-dev map + `depths:1`, asserting no
thrown errors and no missing sprite/sfx/music ids per map), **coop** (host page `?net=host` + guest page
`?net=join&room=CODE` through the same server's `/relay`; the host places an object, the guest must see it).
A flow whose page never boots is retried once. Exit 0 pass / 1 a flow failed / 2 harness failure.

## Verify
`npx tsc --noEmit` (no errors under `tools/check`, `tools/smoke`), then `npx vite-node tools/check.ts` and read
`docs/STATUS.md`; screenshots in `.scratch/release/check/smoke/`.
