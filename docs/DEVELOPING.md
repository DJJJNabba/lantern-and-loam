# Developing Lantern & Loam

Everything a contributor needs day to day: environment, commands, tools, how to add content, conventions and
troubleshooting. Design lives in [GDD.md](GDD.md) and [ART_BIBLE.md](ART_BIBLE.md); the code map in
[ARCHITECTURE.md](ARCHITECTURE.md) and [MODULES.md](MODULES.md); playing in [PLAYING.md](PLAYING.md); hosting in
[HOSTING.md](HOSTING.md). Current health: [STATUS.md](STATUS.md) (generated).

## 1. Environment

- **Node 22.12+** (Vite 8 accepts 20.19+, Vitest 5 needs 22.12+). `npm install` installs dev tooling only; the game
  itself has no runtime dependencies (the relay server uses `ws`).
- **Edge or Chrome** installed, for headless screenshots, the smoke test and the health check (`playwright-core`
  drives the installed browser; it does not download one).
- Developed on Windows 11 with Git Bash; everything also runs on macOS/Linux. Use forward slashes in paths.
- Editor: any TypeScript editor. `tsconfig.json` includes `src`, `tools`, `server`, `dev`, `tests`; `@/` = `src/`.

## 2. Commands

| Command | What |
|---|---|
| `npm run dev` | Vite dev server with HMR and the co-op relay at `/relay`. Prints Local + Network URLs. |
| `npm run build` | `npm run bake` (prebake the sprite atlas into `public/atlas/`) then `vite build` into `dist/` |
| `npm run preview` / `npm run host` | serve `dist/` (Vite preview, or the production host with the relay on one port) |
| `npm run typecheck` | `tsc --noEmit` over the whole project |
| `npm test` | every test (`vitest run`, about 2,280 tests, around 3 min). The `tests/qa` suites simulate whole fights and seasons against real timers: run them on an otherwise idle machine, or one file at a time |
| `npm run test:fast` | the same without `tests/qa` and `tests/integration` (about 2 min; what CI and the health check run) |
| `npm run check` | **the health check**: everything below + a smoke test of the built game, writes `docs/STATUS.md` |
| `npm run validate` | content / art / audio / world validator (`-- --strict` exits 1 on errors) |
| `npm run coverage` | art and content coverage dashboard |
| `npm run bake` / `npm run bake:check` | prebake the atlas / exit 1 if `public/atlas` is stale |
| `npm run shot -- …` | headless screenshots and scripted flows (below) |
| `npx tsx tools/smoke/run.ts` | smoke-test a build (`--dist dist`, or `--url` of a running server) |

### Test subsets
```bash
npx vitest run src/kernel                       # one module
npx vitest run src/systems/farming/farming.test.ts
npx vitest run -t "paddy"                       # tests whose name matches
npx vitest run --exclude "tests/qa/**" --exclude "tests/integration/**"   # fast set (what the check runs by default)
npx vitest run tests/content                    # content integrity: refs, recipes, story graph
npx vitest run server                           # relay on real sockets
```

### The health check
```bash
npx vite-node tools/check.ts                    # all steps (~4-6 min)
npx vite-node tools/check.ts -- --full          # all tests (default: the fast set)
npx vite-node tools/check.ts -- --only typecheck,tests,validate
npx vite-node tools/check.ts -- --skip smoke --no-status
```
Steps, each with a hard timeout: typecheck → tests → validate → art + coverage → `bake --check` → build (into
`.scratch/release/check/dist`, never `dist/`) → smoke (production host + headless browser: boot, play, every map,
co-op). Prints PASS/WARN/FAIL lines with owner hints; writes `docs/STATUS.md`; exit 1 if anything failed. Details:
[tools/check/README.md](../tools/check/README.md).

### Screenshots (`npm run shot`)
```bash
npm run shot -- --out .scratch/me/farm.png --params "map=farm&time=1830&season=autumn&weather=mist&hud=0"
npm run shot -- --mobile --out .scratch/me/phone.png --params "map=kettlewick&touch=1"        # 844x390 @3x, touch
npm run shot -- --size 1280x720 --dpr 2 --out .scratch/me/hi.png --params "map=cedarhush"
npm run shot -- --out .scratch/me/x.png --eval "({ready: window.__ready, errors: window.__errors})"
npm run shot -- --script dev/net/two-players.ts --size 960x540                              # scripted flow
npm run shot -- --page dev/tools/sprites.html --params "q=crop.&bg=dirt&zoom=3" --out .scratch/me/crops.png
```
A `--script` module default-exports `async (ctx) => {}` with `ctx.page`, `ctx.url(params)`, `ctx.shot(name)`,
`ctx.newPage(opts)` (second player), `ctx.sleep(ms)`. Full option list: header of `tools/shot.ts` and
[tools/README.md](../tools/README.md). Always open the PNG and look at it.

### Previews and dev pages
| Tool | Command |
|---|---|
| Map preview | `npx vite-node tools/map-preview.ts -- farm --out .scratch/me/farm.png --spots --grid --season autumn` (`-- --list` lists maps) |
| Art contact sheet | `npx vite-node tools/art-preview.ts -- item.tea crop. --out .scratch/me/sheet.png --scale 6 --bg grass` (`--night`, `--anim`, `--palette`) |
| Content ids | `npx vite-node tools/list-ids.ts -- items category:seed` |
| Sprite browser | `npm run dev`, open `/dev/tools/sprites.html` (search, palette rows, zoom, anims; state in the URL) |
| Audio audition | `npm run dev`, open `/dev/audio/index.html` (a button per sfx / track / ambience bed, volumes, layers) |
| Other dev pages | `/dev/render/`, `/dev/ui/`, `/dev/fx/`, `/dev/atmosphere/` (`index.html` in each) |

### Debug URL params (work in dev and production builds)
Any of these skips the title and starts a throwaway solo session (ARCHITECTURE §7):

| Param | Effect |
|---|---|
| `map=<id>` + `spot=<name>` or `tx=&ty=` | start on a map at a spot / tile (`map=depths:12` for a Depths floor) |
| `time=1830` `day=12` `season=autumn` `year=2` `weather=mist` `freeze=1` | clock and weather |
| `give=id:qty,id:qty` `money=5000` `flags=a,b` | inventory, chimes, flags |
| `hud=0` `touch=1` `seed=123` | hide HUD, force touch UI, world seed |
| `cmd=<command;command>` | run console commands after start |
| `net=host` / `net=join&room=ABCD` (+ `relay=ws://…`, `name=`, `pid=`) | co-op |
| `scenario=<id>` (with e.g. `seed=1`) | run `tools/scenario/<id>.ts` (dev builds, or with `debug=1`) |
| `debug=1` | dev tools (F3 overlay, console) in a production build |
| Not session params: `log=sprites,net` or `log=*`, `atlas=live|bake|nocache`, `titletime=dusk`, `titlefreeze=1` | logging, atlas source, title look |

### Console commands
Open with **`** (Backquote) in a dev build (F3 = overlay). Kernel: `time day season year weather speed freeze endday
give money flag warp save errors systems log timescale hitstop hooks session help`. Dev tools: `spawn place tp maps
spots items sprite missing perf overlay shots scenario`. Systems add their own (`cutscene list|<id>|skip`, `net
[host|join CODE|leave|stats]`, …): type `help`. The same commands run from `cmd=` or `game.debug.run('…')`.

### Scenarios
Reproducible states for screenshots: `tools/scenario/<id>.ts` default-exports `defineScenario({ id, params, run })`.
`npm run shot -- --params "scenario=showcase-dusk&seed=1" --ready "window.__scenarioDone === true" --out …`.
Write your own: [src/systems/devtools/README.md](../src/systems/devtools/README.md#scenarios-toolsscenariots).

## 3. How it fits together (read, don't copy)

- Boot, frame loop, providers, systems: [ARCHITECTURE.md §2](ARCHITECTURE.md#2-boot-and-frame-loop).
- **State, actions and multiplayer (the eight rules)**: [ARCHITECTURE.md §3](ARCHITECTURE.md#3-state-authority-and-multiplayer-read-this-twice)
  and [src/kernel/README.md](../src/kernel/README.md) (stores, actions, signals, saves, testing with `createTestGame`).
- World model, maps, behaviours: [ARCHITECTURE.md §4](ARCHITECTURE.md#4-world-model-essentials),
  [src/engine/world/README.md](../src/engine/world/README.md).
- Every module and system README: [MODULES.md](MODULES.md).

Content, systems, providers and art are discovered by file convention (`import.meta.glob`): add a file in the right
folder and it is loaded; nobody edits a central list. Files and folders starting with `_` are helpers and are skipped.

## 4. Adding content (recipes)

Each recipe below was carried out on a scratch copy of the tree (files then removed) and passed
`npx vite-node tools/validate.ts` with no findings except the expected "sprite not drawn yet" gaps. After any of them:
`npm run validate`, `npx vitest run tests/content`, then look at it in game. Schemas with field docs: `src/core/schema/*.ts`.

**An item** — add to (or create) a file in `src/content/items/` that default-exports `ItemDef[]`:
```ts
import type { ItemDef } from '@/core/schema';
export default [
  { id: 'plum_jam', name: 'Plum Jam', description: 'Dark, sticky and a little too sweet.', category: 'cooked', price: 90, edible: { energy: 40 } },
] satisfies ItemDef[];
```
Ids are `snake_case` and permanent. Icon sprite `item.<id>` (16×16; see "a sprite"). Pick `category` and `tags` from
the conventions in `src/core/schema/item.ts`; prices follow docs/design/economy.md.

**A crop** — the seed and produce are items (`plants: '<cropId>'` on the seed); the crop itself goes in
`src/content/crops/` (`CropDef`):
```ts
export default { id: 'plum_berry', name: 'Plum Berry', seed: 'plum_berry_seeds', produce: 'plum_berry', seasons: ['spring'],
  stages: [1, 2, 2, 1], kind: 'field', water: 'daily', harvest: 'hand', xp: 8, yield: { min: 1, max: 2 } } satisfies CropDef;
```
Sprite sheet `crop.<id>`: 16×32 frames, one per stage + ripe (+ a picked frame if `regrowDays`); see src/art/crops/README.md.
Existing crops are table rows in `src/content/crops/_data/` (owner farmdata): add a row there to keep them together.

**A recipe** — `src/content/recipes/` (`RecipeDef`; `kind` craft | cook | brew):
```ts
{ id: 'plum_jam', kind: 'cook', output: { id: 'plum_jam' }, inputs: [{ id: 'plum_berry', qty: 3 }], station: 'kitchen',
  unlock: { default: true }, group: 'sweets' }
```
Inputs may use `{ tag: 'fruit', qty: 3 }`. `unlock` can be a skill level, hearts, a shop, a quest or a flag.

**A shop entry** — add a `ShopEntry` to the `stock` array of the shop in `src/content/shops/*.ts` (helpers `e()`,
`each()`, `season()`, `hearts()`, `flag()` in `shops/_lib.ts`):
```ts
{ item: 'plum_jam', price: 120, stock: 5, when: { season: 'spring' } }      // or e('plum_jam', { stock: 5, when: season('spring') })
```
Default price is `buyPrice ?? price × 2`; omit `stock` for unlimited. A new shop needs a counter (`furn.shop_counter`
with `shop` state, or a `shop.<id>` zone) and usually a `keeper` NPC.

**A villager line** — add a `DialogueLine` to `lines` in `src/content/dialogue/<npc>.ts`:
```ts
{ text: ['Jam? On a Tuesday? {player}, you spoil us.'], when: { hearts: { npc: 'posy', min: 2 } }, emotion: 'happy' }
```
One string per dialogue page; markup `{player}`, `{farm}`, `{c:amber}…{/c}`, `{e:happy}`. Higher `priority` wins;
`once: true` for one-time lines; `choices` branch. Each file's header states that villager's voice and priority
ladder (posy.ts documents the ladder). Write in the GDD §16 style.

**A quest** — `src/content/quests/*.ts` (`QuestDef`):
```ts
{ id: 'jam_for_posy', title: 'A Jar for the Teahouse', kind: 'side', giver: 'posy',
  description: 'Posy wants something sweet for the morning buns.', start: { quest: { id: 'grandmother_letter', state: 'done' } },
  objectives: [{ type: 'deliver', item: 'plum_jam', qty: 1, to: 'posy', text: 'Bring Posy a jar of Plum Jam' }],
  rewards: [{ type: 'money', amount: 120 }, { type: 'friendship', npc: 'posy', points: 60 }] }
```
Every quest must be reachable from the starter chain and any `story.*` flag listed in docs/design/story.md §8:
`npx vitest run tests/content/story.test.ts` checks both. Conventions: src/content/quests/README.md.

**A map** — `src/content/maps/<id>.ts` default-exports a `MapDef` with a deterministic `build(m)`:
```ts
export default { id: 'int.jam_hut', name: 'Jam Hut', kind: 'indoor', width: 10, height: 8, music: 'teahouse',
  build(m) {
    m.fill('void'); m.rect('wall_wood', 1, 0, 8, 2); m.rect('floor_wood', 1, 2, 8, 5);
    m.object('lantern.post', 2, 3); m.light(5, 3, { radius: 48, color: [1, 0.8, 0.5] });
    m.spot('entry', 4, 6, 'up');
    m.warp({ area: { x: 4, y: 7, w: 1, h: 1 }, to: { map: 'farm', spot: 'start' }, kind: 'walk' });
  } } satisfies MapDef;
```
Use only `m.rng` for randomness. Follow ARCHITECTURE §10 (arrival spots `from.<map>`, doors, 2-row interior walls,
≤ 24×18 interiors) and the interior kits in `src/content/maps/_lib/`. Preview: `npx vite-node tools/map-preview.ts --
int.jam_hut --out .scratch/me/hut.png --spots`; walk it with `?map=int.jam_hut`.

**A sprite** — a `*.art.ts` file under `src/art/<domain>/` default-exporting `SpriteSource[]`, drawn in code with the
art kit (palette colours by ramp name, never RGB):
```ts
import { Mask, icon, shadeBlob, type PixelCanvas } from '@/art/kit';
function jam(c: PixelCanvas): void {
  c.rect(5, 3, 6, 2, 'paper.3');
  shadeBlob(c, Mask.ellipse(16, 16, 8, 10, 4.5, 5), { ramp: ['plum.1', 'plum.2', 'plum.3', 'blossom.3'], ambient: 0.2 });
  c.set(6, 8, 'mist.0');
}
export default [icon({ id: 'item.plum_jam', draw: jam })];
```
`npx vite-node tools/art-preview.ts -- item.plum_jam --out .scratch/me/jam.png --scale 8` and look at it; then
`npm run bake` so everyone else boots from the prebaked atlas. Rules: ART_BIBLE.md, src/art/README.md, src/art/kit/README.md.

**A sound** — `src/content/sfx/<domain>.ts` (`SfxDef`, synthesised; helpers in `sfx/_helpers.ts`):
```ts
{ id: 'jar.pop', gain: 0.5, vary: { pitch: 1 }, reverb: 0.1, tags: ['world'], layers: [
  tone('sine', 880, { a: 0.002, d: 0.08 }, 0.6, { sweep: { to: 1320, time: 0.04 } }),
  noise('pink', { type: 'bandpass', freq: 2400, q: 1.2 }, { a: 0.001, d: 0.03 }, 0.15) ] }
```
Play it with `game.audio.sfx('jar.pop', { x, y, mapId })`. Audition at `/dev/audio/index.html`; conventions (D major
pentatonic, soft attacks, mix trims in `_mix.ts`) in src/content/sfx/README.md; `npx vitest run src/engine/audio`.

**A music track** — `src/content/music/*.ts` (`MusicDef`; patterns are note strings of scale degrees):
```ts
import { P } from './_lib';
export default { id: 'jam.waltz', title: 'Jam Jar Waltz', bpm: 96, meter: 3, key: 'G', scale: 'major',
  instruments: { flute: P.flute({ gain: 0.28 }), bass: P.bass({ gain: 0.14 }) },
  tracks: { flute: { inst: 'flute', octave: 5, grid: 1, patterns: { a: '1 3 5 | 6:2 5 | 3 2 1 | 2:3' } },
            bass: { inst: 'bass', octave: 2, grid: 1, patterns: { a: '1 . . | 4 . . | 1 . . | 5 . .' } } },
  sections: { A: { bars: 4, play: { flute: 'a', bass: 'a' } } }, arrangement: ['A'] } satisfies MusicDef;
```
Use it from a map (`music: 'jam.waltz'`) or `game.audio.music('jam.waltz')`. The main theme, instrument palette and
note-string syntax: src/content/music/README.md and `src/core/schema/audio.ts`.

## 5. Conventions

- Ownership is per directory (AGENT_GUIDE.md); shared files (`package.json`, `vite.config.ts`, `tsconfig.json`,
  `index.html`, `src/core/**`) belong to the orchestrator.
- Strict TypeScript, no `any` in public APIs, no runtime npm dependencies, no DOM outside kernel / render / audio / ui.
- Files kebab-case (content files mirror their ids in snake_case); one concept per file; aim for < 500 lines.
- Ids: items `snake_case`; objects, sprites, sfx, music dotted lowercase. Never rename an existing id.
- State in stores, mutation on the authority only, player intent through actions (ARCHITECTURE §3).
- Unknown sprite / sfx ids degrade to placeholders, never crash. Guard optional systems with `game.systems.has(id)`.
- Every owned directory has a README (≤ 120 lines). Pure logic gets unit tests; visual work gets screenshots you looked at.
- Dev-only code (devtools, scenarios, `@/kernel/testing`) must not be imported from shipped modules.

## 6. Troubleshooting

- **Pages reload by themselves / a scripted flow resets midway**: other people (or agents) are editing and Vite HMR
  reloads the page. Run long flows against a private server without HMR: `npx tsx tests/qa/ui/serve.ts 5620` then
  `npm run shot -- --url http://127.0.0.1:5620 …`, or test a build (`npx tsx tools/smoke/run.ts --dist dist`).
- **Git Bash rewrites paths that start with `/`**: `--page /dev/x.html` becomes `C:/Program Files/Git/dev/x.html`.
  Write `--page dev/x.html` (no leading slash), or prefix the command with `MSYS_NO_PATHCONV=1` (also needed for
  `vite build --base /sub/`).
- **WebGL in headless browsers**: the shot tool and the smoke test launch Edge/Chrome with
  `--ignore-gpu-blocklist --enable-webgl --enable-unsafe-swiftshader` (software WebGL2). If a headless page shows the
  "no renderer" fallback, check those flags and that Edge or Chrome is installed; boot is slower than on a GPU.
- **"prebaked atlas is stale: baking live"** in the console: art changed since the last bake. `npm run bake`.
  `npm run build` always bakes first. `?atlas=live` forces a live bake to compare.
- **Windows**: allow Node through the firewall (private networks) for phones on the LAN. A process that is still
  holding a port: `netstat -ano | findstr :8080` then `taskkill /PID <pid> /T /F`. Scripts run through `vite-node`
  inherit `NODE_ENV=development`; a child `vite build` started from such a script must clear it or it produces a dev
  bundle (tools/check does this).
- **Typecheck errors in files you did not touch**: the tree is shared; fix yours, report the rest with the owner hint
  from `docs/STATUS.md`.
