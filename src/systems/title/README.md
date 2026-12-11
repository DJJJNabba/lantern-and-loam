# systems/title — title screen, new game, load, co-op lobby, settings

System id `title` (deps `players`, `menu`, both optional). The kernel hands session start to this system when no
debug/session URL param is present (`?map=…`, `?scenario=…`, `?net=…` etc. still boot straight into a throwaway
session; quitting that session shows the title). Sessions start/end through `kernelOf(game).session`
(`startNew / continue / join / host / quitToTitle`), so a new session starts after quit-to-title without a reload.

Wave 4: Continue is focused only once the save list is fresh (after quit-to-title Enter used to start a NEW game);
in solo the `chat` key (T / Enter) no longer opens the emote wheel (only `emote` / Y does).

Final wave (fix-coop): QA-COOP-07 `farewell.ts` — a guest whose room ends lands on the title with a PERSISTENT card:
"The host closed the farm." (OK), or "Connection lost — trying to rejoin…" (retries the same room 3×, Cancel) then
"Could not rejoin" (Try again / Cancel); in game, while the net layer reconnects, a top banner says so. QA-COOP-08/10:
`f.panel` registers a blocking hit rect, so every custom widget draws its panel BEFORE `f.hit` (presets, host save
rows, load cards); `screens.test.ts` clicks them with the mouse. QA-COOP-16: only the `emote` binding (Y) or the
emote / "Chat…" buttons open the wheel — Enter (`chat`) never does. QA-COOP-14: toasts "Bo has joined the farm." /
"Bo went home." on every client. `opening.ts`: the waking toasts of a new game / a join are held while the arrival
(or the guest welcome) plays and folded into ONE line ("Welcome to … 2 letters wait in the mailbox. New: …").

## What it shows
- **Diorama** (`diorama.ts`, art in `src/art/title`): drawn with the real renderer far from every map while the
  session state is `title`/`starting`. Camera + atmosphere sources are wrapped (the previous sources resume in game).
  Its own 160 s day (`cycle.ts`): golden → dusk → night → dawn → morning; lamps on the switchback kindle bottom-up,
  windows light, fireflies, moon, shooting stars, chimney smoke, drifting mist/clouds, swaying paper lantern,
  pointer parallax (mouse only), slow pan (off with `reduceMotion`). Music `title`; HUD hidden.
- **Screens** (ids in `ctx.ts SCREENS`): `title.main` (logo ease-in + glow pulse, lacquer plaques, Continue card with
  portrait), `title.create` (name, farm + suggestions, pronouns, look editor, presets, Randomise, 4× walker + portrait),
  `title.letter` (Grandmother's letter, typewriter pages, Skip, fade, arrival), `title.load` (slot cards, delete with
  confirm, export/import files, damaged slots), `title.together` (Host: pick a save / new farm; Join: name, look, code
  + letter keypad, status/errors), `title.settings` (Sound + test blips, Display: quality / UI size / reduce motion /
  fullscreen / home-screen hint / language, Controls: rebinding with conflict detection, Touch, About/credits).
- **In game** (`coop.ts`): `title.coop` screen + menu tab `coop` ("Together": room code, invite link, LAN hint,
  players with portraits + ping, open/close room, leave), emote wheel `title.emotes` (input `emote` Y / `chat` T,
  touch button while connected) with 9 emotes + 8 quick-chat phrases, bubbles over avatars.

## API — `game.systems.get('title')`
```ts
const t = game.systems.get('title');
t.open('settings');            // full settings screen; works in game (e.g. from a pause menu)
t.emote('love'); t.say(2);     // emote / quick-chat phrase over the local player (action -> signal -> bubbles)
t.pronouns(playerId)           // { subj:'she', obj:'her', poss:'her', possPro:'hers', refl:'herself', label }
t.spriteOf(id) / t.portraitOf(id) // 'char.player.<id>' / 'portrait.player.<id>' baked from the player's look
t.openPanel(); await t.host(); // co-op page; open the running solo game to guests
t.showing; t.diorama.phase0 = 0.35; t.diorama.frozen = true;
t.notice; t.farewell.retry(); t.farewell.cancel(); // the guest's goodbye card (null when none)
```
Dialogue writers: pronoun tokens come from the public per-player store `profile` (`{ pronoun: 'they'|'she'|'he' }`).

## State, actions, signals (ARCHITECTURE §3)
- Action `title.profile {name, look, pronoun}` → caller's public `avatar` store (players provider) + `profile` store.
  Sent automatically when a session starts (new game: the creator's choice; join: the device profile in settings
  `player.name|farm|look|pronoun`, retried while a fresh guest connection settles).
- Action `title.emote {emote?|phrase?}` (rate-limited) → signal `title.emote` to players on the caller's map.
- Look sync is cosmetic and runs on every client: `avatar` look changes → `registerPlayerSprite` + `bakePortrait`;
  player entities' `sprite` is pointed at `char.player.<owner>` each frame.

## URL params (not session params, so the title still shows)
`titletime=golden|dusk|night|dawn|morning|0..1` start phase · `titlefreeze=1` stop the cycle.

## Files
`index.ts` system · `diorama.ts` scene · `cycle.ts` look keyframes · `ctx.ts` navigation/saves/profile · `session.ts`
session adapter · `coop.ts` co-op/emotes/look sync · `look-editor.ts` creator state · `preview.ts` live bakes ·
`format.ts` dates/cards/codes/pronouns · `keys.ts` rebinding · `letter-text.ts` the letter · `platform.ts` file
download/upload, clipboard, fullscreen (the only DOM access; guarded) · `ui-kit.ts` · `screens/*`.

## Verify
```
npx vitest run src/systems/title          # look editor, slot cards, codes, cycle, keys, letter pagination, mouse clicks, notices
npx vitest run tests/qa/coop/fixes.test.ts # host-quit / lost-connection notices, join toasts (loopback)
npm run shot -- --params "titletime=dusk&titlefreeze=1" --out .scratch/title/dusk.png
npm run shot -- --params "scenario=title-coop" --out .scratch/title/coop.png     # in-game co-op page (open=emotes|settings)
npx tsx tools/shot.ts --script .scratch/title/flow.ts [--mobile]   # title → creator → letter → game → quit → load/together/settings
npx tsx tools/shot.ts --script .scratch/title/host.ts               # host + guest in two pages, emotes
```
(`.scratch/title/*.ts` are the scripts used for the screenshots; copy them if `.scratch` was cleaned.)
