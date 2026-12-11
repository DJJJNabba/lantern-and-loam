# systems/npc — villagers: schedules, talk, gifts, friendship, Social page

System id `npc`, implements `NpcApi` (src/core/apis.ts) + extras (declared in index.ts). Owner: npc.
Files: `agents.ts` simulation · `schedule.ts` plan picking · `bonds.ts` + `friendship.ts` friendship · `talk.ts`
talk/gift actions + client dialogue · `tastes.ts` gift tastes · `dialogue.ts` line picking · `anims.ts` doing→anim ·
`overlay.ts` name tags/emotes/barks/knot · `social.ts` Social page · `debug.ts` console. Fallback voice:
`src/content/dialogue/_fallback.ts`. Test map: `src/content/maps/dev_village.ts`.

## How villagers live
- **Morning (authority, `day:start`)**: every villager's plan = override for today (festival hook) or the highest
  priority `ScheduleDef` whose `when` holds (`game.conditions.test`). Stops are sorted; villagers start at `home`.
- **Agents**: always simulated (all 28, any map, loaded or not) on the authority's fixed step. A stop's time = when
  they *leave*. Route = `world.findRoute` (warps, BFS) + `world.findPath` (A*) per map, walked at 28 px per game
  minute (scales with clock speed; frozen clock = frozen villagers), ×`UNSEEN_PACE` (4) on maps with no player so
  cross-valley errands keep the schedule (tests/qa/town/pace.test.ts). Clock jumps / skipped stops snap them to place.
- **Materialised** as an entity (kind `npc`, sprite `NpcDef.sprite ?? char.<id>`, solid 10×6) only on maps with a
  player; despawned otherwise while the agent keeps walking. Entity data `{ npc, act, mv, z }` drives animation on
  every client (`walk` / `idle` / `sit` / `sleep` / `use` / `water` / `hold` / `cheer` / `cast`, unknown → idle).
- **Spots**: a stop tile with a seat object → they sit on it (pairs `x`/`x.2` share benches); a bed → sleep on it;
  any other solid thing (counter, stall) → they stand next to it facing it.
- **Missing maps/spots** (maps are still being built): they wait at their previous stop, logged once to the
  `npc` debug channel. Unroutable trips retry every 10 game minutes; if nobody is watching they jump there.
- **Doors**: through door warps with `door.open` sfx when a player is within 6 tiles. **Offstage** (`map:
  'offstage'`): absent all day, never spawned.
- **Crowds**: wait when someone is in the way, sidestep after 0.5–1.5 s, pass through after 2.5 s (NPC) / 4 s
  (player) — no deadlock. Idle villagers face players within ~2 tiles; a player pressing into one for 1.5 s makes them
  step aside (they return later).
- Note: path-finding instantiates the maps villagers walk through (on the authority only).

Wave 5: **Use** with a held non-tool item on a villager = the same offer as interact (quest hand-over > shop > gift),
never "eat" (entity `onUse` + a players use-check). Second chats use `DialogueDef.again` when present, else the
fallback voice. `npc.voiceOf(id)` = the dialogue voice blip (soundscape families table, `voice.soft` default).
Debug `npc say <id> <index|intro|again|text>` previews a line on this client exactly as talk shows it. Friendship gains
are × `skills.modifier(player, 'friendship')` (calm buff).

Final wave (fix-town): **villager props** (`props.ts`, `VILLAGER_PROPS`): after every plan (day start, override,
load, and hourly retry) the authority puts a prop up while its owner's plan today has a stop at one of its spots and
takes it down otherwise — Fen's `struct.fen_cart` at `terrace_road/fen.cart.pos` on clear Tue/Sat (`state.shop:
'fen_cart'`, spot `fen.cart`: a tap on the cart opens the shop); wet days the cart is under the ropeway roof (sell by
talking to Fen). **`isAt` indoors**: on an `int.*` map the whole room counts (keeper at the stove/stage/workbench is
minding the counter), never while asleep (QT-S4).

## Talk, gifts, friendship (all per player, store `npc.friends`)
- Interact with a villager (entity `onInteract`, or action `npc.talk {npc}`): first meeting = `intro`; first chat of
  the day = a line from `content.dialogue[npc]` (falls back to `_fallback.ts`) by priority, `when`, `once` per
  player, avoiding the last 4 lines; +20 points; later chats that day = short "again" lines. Emits `npc:talked`.
  Pages go to that player via signal `npc.dialogue` → `ui.say` with name, `portrait.<id>`, `{e:emotion}`, voice blip.
  Choices → action `npc.choose {npc,key,index}` (friendship points + optional flag, once) → reply → `npc.endTalk`.
- **Interact order** (wave 4): held quest item → `quests.tryDeliver` (handed over, no chat) > a keeper serving at
  their counter → "Shop / Give / Talk / Not now" (`shops.offerFor`; prompt says "Shop") > giftable held item →
  "Give the X to Y?" > talk. Prompt shows "Hand over" / "Shop" / "Give" / "Talk" accordingly.
- Holding something giftable → "Give the X to Y?" (`ui.ask`) → action `npc.gift {npc}` (uses the held stack).
  Tastes: `NpcDef.gifts` selectors (ids > `tag:` > `category:`). Points love 80 / like 45 / neutral 20 / dislike −20 /
  hate −40, quality ×1.1/1.25/1.5 on positive tastes, birthday ×8 (negatives ×2). Limits 1/day, 2/week (birthday
  gifts don't count toward the week). Emote bubble (love hearts, like happy, dislike sweat drop, hate angry), reaction
  from `DialogueDef.gift` or fallback, `npc:gifted`. Discovered tastes are remembered for the Social page.
- **PROVISIONAL TASTES**: no villager file has `gifts` yet. Until they do, `tastes.ts PROVISIONAL` (a rough reading of
  cast.md *Gifts* onto today's item tags) + `UNIVERSAL` rules (gems love; cooked/tea/artisan/flowers/sweet like;
  resources/ore/seeds/bait/furniture dislike; `junk` hate) decide. Fill `NpcDef.gifts` and it wins automatically.
- **Bonds**: 250 points each, 0..10; romanceable villagers cap at 8 until courting. `npc:hearts` on every bond change,
  plus a knot-tying flourish (hearts fx + `heart.up`) for the player who gained it. Decay: −2/day only after 7 days
  without talking/gifting (never for partners). Status: stranger → acquainted (met) → friend (2+ bonds) → courting
  (item `bouquet` at 8 bonds) → partner (item `keepsake` at 10 while courting; one partner per player).
  A partnered player's bouquet to anyone else is taken "in one hand" (kindly, not yet): the bouquet is used, no
  courtship starts, and the client plays that villager's `romance.<npc>.bouquet` scene (its `taken` branch) when it
  exists (payload `scene`), else two fallback pages. The keepsake is refused while partnered elsewhere.
- Co-op: two players can talk to two villagers at once; a villager already talking gives others a short "busy" bark.

## API (`game.systems.get('npc')`, guard with `game.systems.has('npc')`)
```ts
npc.hearts(player, 'wren'); npc.status(player, 'wren');           // 0..10, 'stranger'|'acquainted'|'friend'|'courting'|'partner'
npc.addFriendship(ctx.player, 'wren', 50, 'quest');               // (authority) points
npc.whereIs('wren'); npc.isAt('odessa', 'int.pantry', 'counter'); // works on guests (store), null when offstage
npc.entity('wren'); npc.hold('wren', 'cutscene'); npc.release('wren', 'cutscene');
npc.overrideSchedule('wren', stops | null, { sticky? });          // (authority) festival/cutscene plans for today
npc.onMilestone((e) => { /* e.kind 'hearts' (2/4/6/8/10, once per player) | 'status' */ });
npc.setStatus(player, 'wren', 'courting' | 'partner' | null);    // (authority) for courtship scenes
npc.discovered(player, 'wren'); npc.planOf('wren'); npc.talk('wren'); npc.openSocial();
npc.addInteractHook({ interact(p, npc, stack, e) { return false; }, prompt(p, npc, e) { return null; } }); // festivals
npc.addGiftExemption((p, npc) => boolean);                       // (authority) outside the 2-per-week limit
```
Conditions: resolver `hearts`; custom `npc.status {npc, status}` and `npc.met {npc}`. Events: `npc:talked`,
`npc:gifted`, `npc:hearts`. Stores: shared `npc` (plans + agent positions), per-player `npc.friends`.

## Dialogue writers
`src/content/dialogue/<npc>.ts` → `DialogueDef`. Lines use `when` (any Condition, evaluated for the talking player,
e.g. `{ hearts: { npc: 'wren', min: 6 } }`), `priority`, `once`, `emotion`, `{e:happy}` inline, `{player}`, `{name}`,
`choices: [{ text, reply, friendship (points), flag }]`. `intro` = first meeting; `gift.love|like|…|birthday` with
`{item}`. Missing anything → the fallback voice fills in.

## Social page
Menu tab `social` (if the `menu` system exists) else screen `npc.social`; `social` console command. Met villagers
sorted by friendship: portrait, name, role, knotted cord, talked/gifted-today marks; detail with birthday, where they
usually are (their longest 09–18 stop today), discovered tastes and (2+ bonds) the bio. Scrolls by drag/wheel.

## Debug
`npc` (all) · `npc <id>` (where, doing, next stop, route, bonds) · `npc tp <id> <map> <spot>` · `npc hearts <id> <n>` ·
`npc devday [off]` (DEV_VILLAGE_SCHEDULES for wren, tobin, maribel, pim, juno, stellan, sticky) ·
`npc talk <id> [quiet]` · `npc gift <id> <item> [quiet]` · `social`.

## Verify
```
npx vitest run src/systems/npc        # + props.test.ts (Fen's cart days, tap-to-shop); 26 tests: 28 real NpcDefs × 196 day combos, routes, doors, materialise,
                                       # lane deadlock, snap/hold, talk/once/choices, gifts + limits, courtship, co-op, save
npm run shot -- --params "scenario=npc-timelapse&seed=1&secs=8" --ready "window.__scenarioDone === true" --out .scratch/npc/day.png
npm run shot -- --params "scenario=npc-talk&seed=1"   --ready "window.__scenarioDone === true" --out .scratch/npc/talk.png
npm run shot -- --params "scenario=npc-gift&seed=1"   --ready "window.__scenarioDone === true" --out .scratch/npc/gift.png
npm run shot -- --params "scenario=npc-social&seed=1&settle=6" --ready "window.__scenarioDone === true" --timeout 60000 --out .scratch/npc/social.png  (+ --mobile)
?map=dev.village&cmd=npc devday;speed 20      # watch the test square live
```
