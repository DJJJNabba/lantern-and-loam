# systems/festivals — the festival framework (system id `festivals`)

Owner: festivals-a (core/, index.ts, spring/, summer/) · festivals-b (autumn/, winter/ modules only). Contract types:
`core/types.ts`. Data: `src/content/festivals` (FestivalDef: date, hours, venue map, activity ids, stall shop).

## Writing a festival module
Drop `src/systems/festivals/<season>/<festivalId>/index.ts` default-exporting a `FestivalModule` (found by
`import.meta.glob`; or `game.systems.get('festivals').register(module)`). Put pure rules in `logic.ts` + tests.
```ts
import { defineActivity, defineFestival, h } from '../../core/types';
import { gather, giveKeepsake, placeFixtures } from '../../core/helpers';
const roll = defineActivity<{ seed: number; best: number; tries: number }>({
  id: 'chestnut_roll', title: 'Chestnut Roll', host: 'berto', seconds: 40, window: [h(15), h(16, 30)], rules: ['Flick…'],
  rivals: (ctx) => [{ npc: 'pim', score: ctx.rng.int(20, 40) }],
  begin: (ctx, player) => ({ seed: ctx.rng.int(1, 2 ** 30), best: 0, tries: 0 }),         // authority
  input: (ctx, player, run, input, t) => { run.tries++; run.best = Math.max(run.best, pure(run.seed, input)); },
  isDone: (run, t) => run.tries >= 3 || t >= 40,  score: (run) => run.best,  format: (s) => `${s} steps`,
  finish: (ctx, player, run, score) => { if (score > 60) ctx.reward(player, { items: [{ id: 'candied_chestnuts', qty: 3 }] }); },
  award: (ctx, rows) => { if (rows[0]?.player) giveKeepsake(ctx, rows[0].id, 'my_keepsake', { id: 'x', qty: 1 }); },
  client: { create: (view) => new RollGame(view) },   // screen minigame { update(dt), draw(f, area), hint(), status() }
});                                                    // or client.run(view): Promise (ui.ask / cutscene driven)
export default defineFestival({
  id: 'harvest_table', host: 'oriel', notice: 'Bring one cooked dish.', music: 'festival',  // or (game) => id | null
  setup(ctx) {
    ctx.decor.place('fest.judge_table', 52, 47);                  // world object, tracked, removed at the end
    ctx.decor.string([44, 36], [66, 36], 'bunting', { sag: 12 }); // cosmetic overhead string (bunting|lanterns|leaves|blossom|hooded)
    placeFixtures(ctx, [58, 43], [48, 48]);                       // the join board + the festival stall (shop festival_<id>)
    gather(ctx, { stellan: 'square.center', posy: ['ht.posy', 50, 46] }, { posy: 'sit' }); // spot or [festival spot, tx, ty]
  },
  timeline: [{ at: h(13), id: 'judging', run: (ctx) => ctx.announce('The judging begins!', { speaker: 'oriel', sfx: 'bell.hand' }) }],
  talk: { dorian: ['Store-bought. I said it before anyone else could.'] },  // + villagers' own festival-day lines, pulled automatically
  activities: [roll], tick(ctx, minutes) {}, init(game) {}, update(game, dt) {}, drawWorld(game) {}, reset(game) {},
});
```

## Day flow (authority; replicated through the shared store `festivals`)
1. **Two mornings before**: mail `festival_notice_<id>` (registered at init from `module.notice`, sent by the host).
2. **Festival morning** (`day:start`): a toast to every player ("First Flush today — Kettlewick square, 9:00 am…").
3. **`hours[0] − 60`** (setup): `setup(ctx)` dresses the venue; villagers walk over (override stops from that time).
4. **`hours[0]`**: phase `open` → flag `festival.<id>.held`, event `festival:start` (quests; shops open `festival_<id>`),
   banner, cheer. Every other shop is shut ("Gone to …"). Weather is already forced clear by atmosphere. Music while on
   the venue. Ambient `tick` barks and `timeline` beats.
5. **Activities**: talk to the host villager (prompt "Join") or tap the festival board / the guide pill at the top of
   the HUD → host menu (rules, board, Join/Resume/Practice, Chat). `festivals.join` → `begin` → the player's client
   opens the play screen (3-2-1, timer, score, minigame, result card + board). Each decision = `festivals.input`
   (validated: client time clamped to the authority's elapsed + 1.5 s) → `isDone` → `score` → board → `finish`.
6. **`hours[1] − 30`** ceremony: open rounds are closed, each ranked board is announced and shown (results screen),
   `award(ctx, rows)` once per activity, flag `festival.<id>.won.<activity>` when a player tops it, history kept.
7. **`hours[1]`**: `teardown`, tracked decor/strings/spots removed, crowd overrides dropped (everyone walks home),
   `festival:end`; if anyone was on the venue and it is before 18:00, `day.passTime` jumps to 18:00.
Loading a save mid-festival keeps the store (spots re-applied); a festival left from another day is cleaned up.

## API (`game.systems.get('festivals')`)
| call | |
|---|---|
| `register(m)` `modules()` | add / list modules |
| `active()` `today()` `isOpen(id?)` | state |
| `board(fest, act)` | `BoardRow[]` (players' best + rivals, ranked) |
| `join(act)` `openHost(npc \| '')` | local player (action `festivals.join`) / host menu ('' = festival guide) |
| `open(id)` `close()` | (authority) jump to the date and open / run the end now (debug, tests) |
| `ctx(id)` | `FestivalCtx` for listeners in `init` (null unless that festival is active) |
| `talkLines(player, npc)` | the festival line that villager would say (for the npc hook, see GAPS) |
Actions `festivals.join|input|finish|host`; signals `festivals.banner|bark|say|play|host|results|shop|scene`.
Condition `{ custom: { id: 'festival', args: 'first_flush' } }` (or no args = any). Local event `festivals:round`.
`FestivalCtx`: `decor` (place/row/remove/spot/string/free), `crowd` (place/plan/release), `data`/`update` (module
scratch), `announce`, `bark`, `reward(player, { items, friendship, flags, buff, note })`, `players()`, `board`, `scene`.

## Props (ObjectDefs registered at init, art `src/art/festivals/props.art.ts`)
`fest.post` (join board) · `fest.stall` (3×2, opens the festival stall) · `fest.tea_pot` · `fest.mat` (2×2 floor, 4
variants) · `fest.stake` · `fest.judge_table` (3×1) · `fest.hooded_lantern` · `fest.blossom_lantern` · `fest.duck_gate` ·
`fest.ribbon_post`. String sprites `fx.fest.cord|pennant|lantern|leaf|wish_lantern`. Keepsake icons `item.<id>`.

## Spring & summer (this owner)
First Flush (flag picking, blind tasting, fastest flag, nose guess) · Mistblossom Viewing (gift exchange, petal catch,
picnic, blossom silence) · Paddy Splash (planting race, duck herding, mud tug, frog catch) · Firefly Vigil (vigil walk
scene, firefly count, names & wish-lanterns). Keepsakes: `src/content/items/festival_spring_summer.ts`.

## Rules for module writers
- Mutate only in setup/teardown/begin/input/finish/award/timeline/tick (authority). No module-level state; cosmetics
  may keep local caches in a `WeakMap<Game, …>`.
- Scores are pure functions of the run; the minigame renders the same pure logic from the run's seed.
- Minigames: draw inside `area` with `f.draw.*`, input via `f.hit`/`f.button` (≥ 18 px, no hover; focusable for keys);
  pointer position = `game.input.pointer.ui` when needed. Fit 400×216. Respect `reduceMotion`.
- Fonts lack `· ✓ ✗ ■ −`: use ASCII or `— × ★ ♥ •` (body font only).

## Debug
`festival` (status) · `festival list` · `festival <id> start|setup|activity <a>|ceremony|end`.
Scenario: `?scenario=festival-spring-summer&fest=<id>[&act=<a>][&menu=<npc>|guide][&at=tx,ty][&secs=n]`.

## Verify
```
npx vitest run src/systems/festivals            # framework day flow (2 players), real venues clean up, every rule set
bash .scratch/festivals-a/shots.sh "first_flush flag_picking 6 ff_pick"   # private no-HMR server + screenshot
```
Hooks (fix-story): `core/talk.ts` installs the host menu / festival lines through `npc.addInteractHook`; the
Mistblossom gift exchange registers `npc.addGiftExemption` (the drawn-name gift is outside the weekly limit); the
Firefly Vigil holds every dusk-scheduled street lamp on the venue dark (`state.on = false`, world-basics' rule) at
20:00 and releases it at teardown; `input` handlers run on a copy of the run outside any store update, so they may
call `ctx.update` / `ctx.reward` freely. FestivalDef `activities` match the modules' ids (tested in framework.test).
