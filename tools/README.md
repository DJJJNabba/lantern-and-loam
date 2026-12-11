# tools/ — Node tools (screenshots, previews, validation, coverage)

All tools run from the repo root. `vite-node` gives them the `@/` alias and `import.meta.glob`, so they load content and
art exactly like the game. Put outputs in `.scratch/<your-agent>/` (git-ignored). Then **open the PNG and look at it**.

| Tool | Owner | What it does |
|---|---|---|
| `shot.ts` | orchestrator | Headless Edge/Chrome screenshots of the game or a dev page, `--eval`, `--script` flows |
| `art-preview.ts` | art lead | Contact sheets of sprites by id prefix, palette rows, night preview |
| `map-preview.ts` | world view | Whole-map PNG (terrain, decor, objects) with spots/warps/zones/grid overlays |
| `list-ids.ts` | orchestrator | List content ids of a registry (filter by file, id or category) |
| `validate.ts` + `validate/` | devtools | Content/art/audio/world validator: errors, warnings, coverage gaps |
| `coverage.ts` | devtools | Coverage dashboard: needed vs present per domain, with missing ids |
| `scenario/*.ts` | devtools + anyone | Screenshot scenarios run in the game with `?scenario=<id>` |
| `png.ts` | orchestrator | Tiny PNG encode/decode library used by the tools (no CLI) |

## shot — screenshots and automation
```bash
npm run shot -- --out .scratch/me/farm.png --params "map=farm&time=1830&season=autumn&weather=mist&hud=0"
npm run shot -- --mobile --out .scratch/me/m.png --params "map=farm&touch=1"          # phone landscape 844x390@3x
npm run shot -- --page dev/tools/sprites.html --out .scratch/me/sprites.png           # dev pages: no leading slash
npm run shot -- --out x.png --eval "({ready: window.__ready, errors: window.__errors})"  # print page state as JSON
npm run shot -- --script .scratch/me/flow.ts                                            # export default async (ctx) => {}
```
Options: `--size 1280x720`, `--dpr 2`, `--wait <ms>`, `--ready "<js>"`, `--timeout <ms>`, `--clip x,y,w,h`, `--url`.
Each run starts a private Vite server. Other agents' edits can trigger a full page reload mid-run: if state looks
reset, just run again.

## Scenarios — reproducible game states for screenshots
```bash
npm run shot -- --params "scenario=showcase-dusk&seed=1" --ready "window.__scenarioDone === true" --out .scratch/me/dusk.png
```
Shipped: `showcase-day`, `showcase-dusk`, `showcase-night` (best outdoor map, frozen clock, no HUD; add `map=<id>` to
choose), `all-items-inventory` (`&filter=fish&page=1`: 36 items per page into the backpack), `walk-loop` (`&side=1.2`).
Always add a session param such as `seed=1` (`scenario` alone does not skip a title screen). Write your own in
`tools/scenario/<id>.ts` (browser-safe, `_`-prefixed files are helpers):
```ts
import { defineScenario } from './_lib';
export default defineScenario({ id: 'tea-shed', params: { map: 'farm', spot: 'tea_shed', time: '0900', freeze: '1', hud: '0' },
  async run(game, h) { h.cmd('place machine.withering_rack'); await h.wait(0.5); } });
```
`params` use the URL param names (map, spot, time, season, day, weather, freeze, give, money, flags, hud, cmd); URL
params win. `h` = `{ cmd, wait, pickMap, travel, hud, log }`. In game: console command `scenario <id>`.
Details: `src/systems/devtools/README.md`.

## art-preview — contact sheets
```bash
npx vite-node tools/art-preview.ts -- item.tea crop. --out .scratch/me/sheet.png --scale 6 --bg grass
npx vite-node tools/art-preview.ts -- tree. --row season.winter --anim --out .scratch/me/trees.png
npx vite-node tools/art-preview.ts -- obj.lantern --night --out .scratch/me/night.png
npx vite-node tools/art-preview.ts -- --palette --out .scratch/me/palette.png
```
Interactive alternative: the sprite browser `dev/tools/sprites.html` (`npm run dev`, open `/dev/tools/sprites.html`):
search, palette rows, backgrounds, 1–8× zoom, animation playback, frame/anim/meta detail. URL keeps the state
(`?q=item.&row=season.autumn&bg=grass&zoom=4&sel=tree.maple`), so it is screenshot-able with `shot --page`.

## map-preview — whole maps
```bash
npx vite-node tools/map-preview.ts -- --list
npx vite-node tools/map-preview.ts -- farm --out .scratch/me/farm.png --spots --grid --season autumn --scale 2
```

## list-ids — content ids
```bash
npx vite-node tools/list-ids.ts -- items category:seed
npx vite-node tools/list-ids.ts -- objects farm_ --full
```

## validate — the quality gate
```bash
npx vite-node tools/validate.ts                         # everything; summary + .scratch/devtools/validate.md
npx vite-node tools/validate.ts -- --only refs,schema   # domains: load refs world schema art audio economy
npx vite-node tools/validate.ts -- --json .scratch/me/v.json --md .scratch/me/v.md
npx vite-node tools/validate.ts -- --strict              # exit 1 if there are errors (CI / pre-report)
npx vite-node tools/validate.ts -- --no-bake --no-maps   # ids only, fastest
```
Severities: **error** broken now (dangling id into a populated registry, duplicate id, load failure, impossible
data) · **warning** probably wrong (unreachable spot, value-losing process, wrong sprite size) · **gap** referenced but
not authored yet (map, shop, recipe, sprite, sfx — expected between waves) · **info** smells (orphan sprites, tags used
once, unused items). Findings are grouped by owning file, so grep the report for your paths.
What it checks: item ids everywhere (crops, trees, animals, machines, buildings, fish, forage, nodes, monsters, recipes,
shops, quests, mail, rites, gifts, conditions); tags/categories match items; machine ↔ object ids; NPC shops, homes,
schedule maps + spots; maps built headlessly through the world model (build errors, unknown terrain/object ids,
spots, warp targets landing on free tiles, reachability from the first spot, cast.md REQUIRED SPOTS); schema sanity
(duplicates, empty text, prices, stages, seasons, time windows, weights, birthdays vs festivals, id style, tag
typos); art (expected `item./crop./tree./obj./terrain./char./portrait./animal./monster./build./ui.*` ids, frame
counts, sizes, §9 anim names, nine-slice meta, palette range, orphans); audio (content + code `.sfx('x')` refs);
economy (buy < sell, losing processes, unobtainable and unused items). Runs in ~3 s. Unit-test gate:
`npx vitest run tests/content/integrity.test.ts` (load failures, duplicate ids, dangling item/tag refs).

## coverage — progress dashboard
```bash
npx vite-node tools/coverage.ts                 # table to stdout + .scratch/devtools/coverage.md
npx vite-node tools/coverage.ts -- --all --json .scratch/devtools/coverage.json
```
Rows: sprites per domain, maps referenced vs defined, REQUIRED SPOTS placed, shops, sfx/music/ambience referenced.

## check — the full gate before a report or a release
```bash
npm run typecheck && npx vitest run && npx vite-node tools/validate.ts -- --strict && npm run build
```
(Proposed script, orchestrator-owned package.json: `"check": "tsc --noEmit && vitest run && vite-node tools/validate.ts --strict && npm run build"`.)
Then boot the build: `npx vite preview` (or `npm run host`) and open it, or headless:
`npm run shot -- --url http://127.0.0.1:4173 --out .scratch/<you>/prod.png --eval "({ready: window.__ready, errors: window.__errors, perf: window.__perf()})"`.
`window.__perf(true)` switches on per-hook timings (call again later for the report). Co-op soak: `SOAK=1 npx vitest run src/net/soak.test.ts`.

## Writing a tool
Header comment with usage and options; never throw on someone else's broken module (record and continue); write to
`.scratch/<you>/`; add a row to this README.
