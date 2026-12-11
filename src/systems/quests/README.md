# systems/quests — quests, journal, mail, notice board

System id `quests` (implements `QuestsApi`, extended in `types.ts`). Owns behaviours `mailbox` and `notice_board`,
the entity kind `quests.standin` (dev map only), the conditions resolver `quest` and custom condition
`quests.deepest` (`{ custom: { id: 'quests.deepest', args: 1 } }` = someone reached Hollow Stair floor ≥ 1).
Content: `src/content/quests/*.ts` (QuestDef), `src/content/mail/*.ts` (MailDef). Starter set: `starter.ts` in both.

## State (ARCHITECTURE §3)
| Store | Kind | Contents |
|---|---|---|
| `quests` | shared | `q[id] = {state, progress[], started, done?, expires?, by{player:n}, last}`, `dyn` (generated request defs), `expired`, `met` (villagers anyone has talked to), `deepest` |
| `board` | shared | today's notes `{id, giver, kind, item/monster, qty, reward, taken?, quest?}` |
| `mail` | per player | `inbox[] {key, id, day, read, taken[], custom?}`, `got{mailId}` (one delivery per player) |
| `mailPost` | shared | broadcast letters `{id, day}` (late joiners still receive them) |
| `questsUi` | per player | `tracked` quest ('' = none, null = follow the main story) |

Actions: `quests.track {quest}`, `mail.read {key}`, `mail.take {key, index}`, `board.accept {id}` (all use `ctx.player`).
Signals: `quests.open` (mailbox/board → that player's screen), `quests.standin.say`.

## API
```ts
const q = game.systems.has('quests') ? game.systems.get('quests') : null;
q?.state('first_radishes');            // 'not_started' | 'active' | 'done'
q?.start('loam_lantern');              // (authority)
q?.sendMail('hale_upgrades');          // (authority) everyone, next morning; { now: true } = immediately
q?.wantsItem('odessa', 'hollow_leek'); // a deliver objective is waiting for this item now
q?.tryDeliver(ctx.player, 'odessa');   // (authority) hand over the held stack; true = consumed (skip gifting)
q?.mailTo(playerId, mailDef);          // (authority) inline letter into one box (reward overflow uses this)
q?.openJournal('first_radishes'); q?.openMail(key?); q?.openBoard(); q?.unread();
```
Events emitted: `quest:started`, `quest:completed` (authority; re-derived on guests), `quest:progress`,
`quest:expired`, `npc:met` (first talk to a villager farm-wide), `mail:read {player, mail}`.

## Objectives (all from `Objective` in src/core/schema/story.ts)
Objectives run in parallel; a quest completes when every one is full. Counted from standard events (authority):
`ship` ← `item:shipped` (`qty`, item or tag / `category:x`), `talk` ← `npc:talked`, `slay` ← `monster:slain`,
`craft` ← `item:crafted` (`qty`), `catch` ← `fish:caught`, `event` ← ANY event name, +1 per occurrence when the
shallow `match` fields equal (e.g. `{ event: 'crop:harvested', match: { crop: 'radish' } }`, `mail:read`, `npc:met`,
`rite:offered`). Live (polled every 0.5 s + on `item:gain`): `flag`, `collect` (most in any ONE bag), `reach`
(player on `map`, within 2.5 tiles of `spot` if given; latches). `deliver`: hold the item and interact with the
villager; only offered once every non-deliver objective is done; `collect` items are taken at that turn-in.
**Delivery vs gifts:** the npc system calls `quests.tryDeliver(player, npc)` first in its interact (before the shop
offer, gifts and talk). Entities without the npc system (stand-ins) go through a `world.onInteract` fallback here.

Late joiners get the morning post on `state:player`; the host's own join during session setup does not (it used
to double the "letters waiting" toast). The fanfare waits for the day system's morning banner (`day.presenting()`);
the tracker publishes its rect (`@/systems/menu/hud-slots`) so the touch item feed stacks under it.

Story sightings (`engine.ts` `SIGHTINGS`): walking within 3 tiles of `farm`/`lantern_loam` sets flag
`lantern.loam.found` (used by `loam_lantern`).

## Lifecycle
- Auto-start: `QuestDef.start` holds for any connected player — checked at session start, `day:start`, `flag:set`,
  `npc:hearts`, `player:map` and after every completion. `next` chains start on completion.
- Timed (`days`): expire on the morning of `started + days` with a kind toast ("…found what they needed elsewhere.
  No harm done."). Board requests are 2-day quests.
- Rewards: money → shared wallet; items → finisher (last contributor), overflow mailed as a parcel; friendship →
  `npc.addFriendship(finisher)`; recipe → `crafting.learn` for every player; flag; xp → `skill:xp`; mail → tomorrow.
- Mail: a MailDef with `when` arrives the first morning it holds, once per player (conditions use that player).
  `{player}` in a body = reader's name. Parcels (attachments) are taken one by one; items need bag room.
- Notice board (`board.ts`, pure + deterministic per day): 1–3 notes in the giver's voice (`voices.ts`), drawn from
  crops/forage/fish in season, ore + early monsters once `deepest ≥ 1`, default cooking recipes; reward ≈ 2–3× value
  + 150 friendship. Also pins festivals within 3 days and birthdays later this week. Max 3 open requests.

## UI
Menu tabs `quests` (Journal) and `mail` (Letters, badge = unread) when the menu system exists; otherwise the own
screen `quests.journal` (+ a HUD journal button). Screens `quests.mail`, `quests.board`. HUD `quests.tracker`
(top-left, tap → journal; ticks pulse when progress advances) and `quests.fanfare` (banner + `quest.done` jingle +
reward cards; waits while a menu is open; honours `reduceMotion`). Key `journal` opens the journal.

## Verify
```
npx vitest run src/systems/quests      # objectives, chains, expiry, rewards+overflow, mail, board, co-op
npm run shot -- --params "scenario=quest-ui&seed=1&view=journal" --ready "window.__scenarioDone === true" --out .scratch/quests/j.png
#   view = journal | letter | parcel | board | tracker | fanfare ; add --mobile and &touch=1 for phones
```
Debug: `quest <id> [start|done]`, `quests`, `mail [id]`, `board`. Map `dev.quests` has a mailbox, the notice
board, a shipping crate, the Lantern of Loam and Posy/Odessa stand-ins.
