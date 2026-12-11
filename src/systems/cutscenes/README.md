# systems/cutscenes — local theatre (system id `cutscenes`)

A scene is a list of steps played on ONE client with local-only actor clones (ARCHITECTURE §3). Real NPC/player
entities shown by a clone are hidden locally for the duration. Outcomes (`give flag friendship quest mail money call`)
are queued and committed through ONE authority action, `cutscenes.commit` (handler uses `ctx.player`), at `commit`
steps and at the end — **skipping still commits** (the runner fast-forwards, choices take their `default`). While a
scene plays: input locked (`player.lock('cutscene')`), HUD hidden, letterbox bars slide in, hold confirm (E / use /
a finger anywhere) for 1 s to skip. Co-op: only the triggering player watches; others see them with a "…" bubble
(public per-player store `cutscenes.busy`). Scenes queue (never overlap).

`SceneDef.holdClock: true` holds the game clock while the scene plays (`clock.pause`, solo only; co-op time runs on) —
the opening arrival uses it. The "hold … to skip" hint stays visible the whole scene, worded for the device
(`skipHint`: the interact key, [A] on a pad, "hold a finger down" on touch).

## API (`game.systems.get('cutscenes')`, guard with `has('cutscenes')`)
```ts
cs.register({ id: 'wren.h2', when: { map: 'kettlewick', time: [600, 1200], cond: { hearts: { npc: 'wren', min: 2 } } }, steps: [...] });
await cs.play('wren.h2');            // or play(def) / playWith(def, { vars, noSeen })
cs.playing; cs.current; cs.seen('wren.h2'); cs.skip(); cs.check();
cs.defineStep('rite.theatre', (step, run, stage) => { ... });     // add a verb (other systems)
cs.registerCommitter('rite.relight', (ctx, args) => { ... });     // authority handler for { do: 'call', id }
```
Content files may also live in `src/content/cutscenes/*.ts` (default-export `SceneDef[]`; registry `cutscenes`).
Console: `cutscene list | <id> | skip | unsee <id>`.

## Triggers (`when`, all must hold for the LOCAL player)
`map` (id or ids) · `zone` (zone id on that map, checked twice a second) · `time` [from, to) minutes · `cond`
(any Condition: flags, hearts, season, weather …) · `once` (default true: per player, recorded on commit) ·
`delay` s after firing (default 0.4) · `priority`. Checked on `map:enter`, every `time:tick` and every 0.5 s;
never while a UI screen/dialogue blocks.

## Targets (where things are)
`'player'` · `'<actorId>'` · `'spot:<name>'` / `{ spot }` · `{ tx, ty }` (tile) · `{ x, y }` (px) · `{ actor }` ·
`{ object: '<type or behaviour>' }` (footprint bottom-centre) — all take `dx`, `dy` px offsets.

## Step vocabulary (`{ do: '<verb>', ... }`)
| verb | fields | notes |
|---|---|---|
| `wait` | `s` | frame clock; instant when skipping |
| `fade` | `to: black\|clear\|white`, `s` | screen fade (restored if a scene ends black) |
| `letterbox` | `on`, `wait` | bars are on by default (`SceneDef.letterbox: false` to start without) |
| `camera` | `pan: Target, s, lift?, wait?` · `follow: actorId\|'player'\|null` · `shake, s` · `zoom: n\|'reset'` · `reset` | pans are clamped to the map; camera returns to the player at the end |
| `actor` | `id`, `npc` \| `player: true` \| `sheet`, `at`, `facing`, `anim`, `alpha`, `z`, `scale`, `flip`, `lit`, `layer`, `shadow`, `bob`, `frame`, `light: {radius,color,intensity,dy}`, `hideReal`, `remove`, `s`, `ease` | first call spawns (fades in over `s`); later calls tween `at/alpha/z/scale` over `s`, or change sheet/anim/facing |
| `object` | same as `actor` | a local prop sprite (`frame` fixes a frame) |
| `move` | `actor`, `to` \| `path: Target[]`, `pace: slow\|walk\|brisk\|run\|px/s`, `anim`, `then`, `facing`, `find`, `wait` | straight lines through waypoints; `find: true` A*-paths to the end; `wait: false` runs on |
| `face` | `actor`, `dir` \| `toward: Target` | |
| `anim` | `actor`, `anim`, `s` \| `wait`, `then` | hold `s` seconds (or the anim length) then `then` (default idle) |
| `emote` | `actor`, `emote` (happy sad angry love question exclaim sleep music idea), `s`, `wait` | `ui.emote.*` bubble over the head |
| `say` | `npc` \| `speaker`+`portrait`, `emotion`, `text` (string or pages), `choices`, `set` (var, default `choice`), `default`, `voice`, `actor`+`emote` | the shared dialogue box (`ui.say`) |
| `whisper` | `text` (pages, ≤ 2 lines each, `\n`), `s`, `speaker` | spirit speech: glowing lower-third text, no box; advances on confirm or after `s` |
| `card` | `title`, `text`, `icon`, `s` | vignette card (e.g. something happening on another map) |
| `set` | `var`, `value` \| `add` | scene variables (`run.vars`) |
| `branch` | `var` + `eq/ne/gt/lt/gte/lte` (or truthy), `flag`, `notFlag`, `cond: Condition`; `then`, `else` = label or step list | |
| `label` / `goto` | `name` / `label` | labels resolve in the current list, then outer lists |
| `together` | `steps: (step \| step[])[]` | run in parallel; an array is a sequence |
| `seq` | `steps` | a nested sequence |
| `sfx` | `id` (or id list: first that exists), `at`, `volume`, `pitch` | always local |
| `music` / `ambience` | `id\|null, fade` / `layers, fade` | music is restored at the end; ambience is not (see gaps) |
| `atmosphere` | `preset: dusk\|night\|hush\|dawn\|still\|memory` and/or `set: Partial<AtmosphereState>`, `s`, `wait` · `clear: true, s` | blended over the live sky via `atmosphere.override`; cleared at the end |
| `fx` | `preset`, `at`, `count`, `color`, `scale`, `z`, `speed`, `spread`, `angle`, `repeat`, `every` | local particles (`game.fx.emit`, `local: true`) |
| `light` | `id`, `at`, `radius`, `color`, `intensity`, `flicker`, `s`, `ease`, `wait` · `off: true, s` | named local light, tweened |
| `travel` | `map`, `spot` \| `tx,ty`, `facing` | really moves the local player (fade) |
| `hideOthers` | `on` (default true) | hide every real villager on the map for the rest of the scene (walk-ins too); see Staging |
| `give` `flag` `friendship` `quest` `mail` `money` | `item qty quality` · `flag value` · `npc points` · `id` · `id now` · `amount` | queued outcomes |
| `call` | `id`, `args` | queued custom outcome for a committer (`registerCommitter`) |
| `commit` | — | flush the queue now (still applies if the scene is later skipped) |
| `end` | — | stop here (the queue still commits) |
Unknown verbs are logged and skipped; a failing step never stops the scene.

## Staging (`staging.ts`, fix-story)
Real villagers not cast in a scene keep walking their schedules. Rule `autoHideOthers(def)`: a scene with ≥ 2 actors
(villager clones and/or the player clone), not set only in the player's farmhouse, hides every real villager on the
map while it plays (cast members are clones, so nobody in the scene is lost). Repeatable vignettes (`when.once:
false`) keep the village around them. Force either way with `SceneDef.hideOthers: true|false`.

## Worked examples
`demo.ts` (debug builds, map `dev.rite`): `dev.walk` (walk-and-talk, trigger zone `path_west`), `dev.choice`
(choice → branch → different gifts/friendship/flag), `dev.apparition` (night spirit, trigger zone `field` 21:00+).
The awakening of a Warden (`src/systems/rites/awakening.ts`) is the largest real scene.

## Files
`index.ts` system, triggers, actions, drawing hooks · `runner.ts` pure control flow (`Run`) · `stage.ts` local
theatre (actors, lights, tweens, letterbox, whisper, card) · `steps.ts` visual verbs · `atmo.ts` looks · `hide.ts`
local entity hiding (the world's `entity.local.hidden` flag: view, collisions and local dispatch skip it) ·
`types.ts` · `demo.ts`.

## Verify
```
npx vitest run src/systems/cutscenes        # runner order/parallel/branch/skip, system commit-on-skip, actAs, once-triggers, queue
npm run shot -- --params "scenario=rite-scene&seed=1&scene=dev.walk&at=3.5" --ready "window.__scenarioDone === true" --out .scratch/x.png
```

## Gaps
Hold-to-skip reads raw input state (the UI consumes actions during dialogue) and dismissing the dialogue on skip uses
the UI runtime's internal `dialogue.clear()` — both want a public UI hook. Worldview has no per-entity "hidden" flag:
kinds with `draw` get a wrapper, default-drawn kinds have `sprite` blanked locally. `ambience` overrides persist until
the atmosphere director's next change.
