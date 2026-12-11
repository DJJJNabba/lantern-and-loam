# engine/players — the player service

Installs `game.players` (`PlayersService`) and `game.player` (the LOCAL `Player`), the `player` + `drop` entity kinds,
the `player.*` actions, place/eat item handlers, the `bed` behaviour, look baking, poses, the PROMPT system, the aim
marker and the local controller. Provider `provider.ts` (order 90); lifecycle runs from the system
`src/systems/player-basics` (id `players`, API `game.systems.get('players')`). Entry: `@/engine/players`.
Also maintains the touch overlay `src/engine/ui/touch.ts`.

## Stores
| Store | Kind | Contents |
|---|---|---|
| `player` | per-player, private, saved | `slots[36]` (0–11 hotbar), `hotbar`, `energy/maxEnergy` (270), `health/maxHealth`, `buffs[]`, `stats{}`, `gear{hat,boots,charm,charm2}`, `asleep`, `collapsed`, `home`, `pos`, `kit` |
| `avatar` | per-player, PUBLIC, saved | `name`, `look`, `map`, `held`, `act {kind,item,facing,seq}`, `asleep`, `pose` (PoseState), `tired` (0/1/2), `vit` [energy, maxEnergy, health, maxHealth], `collapsed` |

On a GUEST, `IPlayer.energy/maxEnergy/health/maxHealth/asleep/collapsed/tiredness` of ANOTHER player read the public
`avatar` mirror (the private store never reaches them; authority syncs it ~2×/s and on collapse/morning, QA-COOP-04).
Drops (`spawnDrop`) are **persistent** entities: items on the ground are saved with their map and come back on
Continue, settled (no second scatter/hop) (Y-01).

Mutators (`give/take/consumeHeld/useEnergy/restore/damage/addBuff/count/notify`) are authority-only. With the skills
system: tool energy × `skills.modifier(p, 'energy.<kind>')`, `stat(key)` += `skills.statBonus(p, key)`. `notify` reaches
that player's client only (`player.notify` signal). Starter kit: host on new game, every guest on first join.
`Player` extras: `sprite`, `portrait` (`portrait.player.<id>` for UI), `pose`, `tiredness`, `stat(key)` (buffs + gear).

## Public API (`game.systems.get('players')` mirrors the service)
```ts
players.setPose(p, { anim: 'sit', dir: 'down', lock: true });  players.setPose(p, null);   // authority: anyone; guest: self
players.setPose(p, { anim: 'cheer', ms: 1200, emote: 'happy' });  // anim = §9 pose or any sheet anim; x/y/rot = draw point (bed)
api.registerPrompt((q) => q.object?.type === 'furn.shop_counter' ? { text: 'Shop', priority: 26 } : null);  // -> Unsub
api.registerUseCheck((q) => q.tool === 'hoe' && isPaddyEdge(q) ? true : null);   // marker / Use button "can act"
api.currentPrompt?.text  /  api.currentUse   // { text: 'Water', ok } for the held item on the aim tile
players.hasEffect(p, 'glow'); players.effectValue(p, 'magnet');   // gear effect / held item effect (hand_lantern = glow 80)
api.onCollapse((p, reason) => reason !== 'late' && onDepths(p) ? (defeat(p), true) : false);  // (authority) -> Unsub
// 02:00 on a `depths:*` floor: hooks are asked with 'late'; if none takes it, `depths.defeat(p, 'late')` runs (Lodge,
// toll), the player counts as passed out (half energy) and wakes where the defeat put them (QD-08).
api.checkPickup(map, obj, player) / api.pickUpObject(map, obj, player, { spill })  // §12 rules, see below
api.spriteOf(pid) / api.portraitOf(pid)
```
PROMPT order: entity kind `prompt()` (30) > registry (default 25) > object behaviour `prompt()` / `ObjectDef.prompt` /
'Check' / 'Pick up' (20) > door warps 'Enter' (15). The best interaction goes to `game.ui.prompt` every frame (the UI
picks the key cap / pad button / tap glyph); the touch Interact button shows its verb and hides when there is none.
Another player's avatar prompts **Give** while you hold a giftable stack (interact hands the stack over).

## Actions (handlers use `ctx.player`)
`player.use` / `player.interact` `{tx, ty, px?, py?, facing?, charge?, bx?, by?}` (reach 26 px from the body; `bx,by` =
the client's own feet, accepted within 40 px of the host's copy — co-op latency) · `player.hotbar {slot}` · `player.sort`
· `player.moveItem {from,to,source?,target?,qty?}` · `player.drop` / `player.trash` · `player.sleep {bed?, cancel?}` (bed
= lie in it: pose `sleep` at the bed) · `player.pickup {tx,ty,spill?}` · `player.pose {pose}` (own pose).
Errors: `ActionError` codes `reach tired asleep bad_args keep no_world protected in_use full confirm_spill`.

## Pickup (§12)
Protected map fixtures (`map.canPlayerRemove`, else `state.fixed/protected`) are refused; objects another player is
using (`state.sit`, `state.user`, an open container in `menu.viewers`, a posed avatar on it) are refused; a non-empty
container throws `confirm_spill` — the client asks "Tip them out?" and retries with `spill: true` (contents drop and
magnet into the bag).

## Animation (`char.player.<id>` baked from `avatar.look` on EVERY client; else `char.player`, `ref.char.player`)
`idle walk use water cast hold carry carrywalk sit.<dir>`, `sleep hurt cheer`, fallback chains (`anim.ts poseChain`).
`use.<dir>` event `impact` times the action send; walk `step` events time footsteps. Held tools/weapons swing around
the hand pinned at the icon's GRIP (`meta.grip`, default [3,12]); other items are carried overhead with a bob; eating
shows the item at the mouth + crumbs; `hurt` on damage, `cheer` on legendary fish / relit lantern / floor 10s / heart
milestones / buildings; exhausted players droop and sweat; walking into someone squashes and slides round them.
Remote avatars: walk from position deltas, swings from `avatar.act`, poses from `avatar.pose`. `glow` = entity light.
Bodies draw through `worldview.drawCharacter` (target outline, `local.z`, silhouette, `local.hidden`).

## Local controller
Feel (qa-feel, docs/qa/feel.md): 90 % speed in ~100 ms, at rest ~90 ms after release (frame-rate independent);
tool swings play at `swingRate(kind)` (1.3: impact ~128 ms), repeat ≥ 0.30 s; walk cadence follows real speed.
Speed: `world.speedAt` × brisk on paths (+12 % after a moment) × tired 0.9 / exhausted 0.72 × `speed` stat (+5 %/pt).
Aim: tap/drag target > gamepad right stick (8-way adjacent) > mouse within 1.5 tiles > tile in front. Marker: warm
brackets = can act, small red cross = the held item does nothing there; charging shows the whole `CHARGE_AREAS` area.
Use: tool wind-up → impact → recover; hold to charge (0.5 s/level; a chargeable tool swings at once and becomes a
charge only after Use is held 0.1 s, so taps land in ~130 ms); **hold Use with a repeatable tool to keep working
the facing line while moving** (facing stays put, never re-hits the tile it just did). Pad: RB tap = next slot, hold =
radial quick-select, LT/RT (tab_prev/next) = prev/next slot. Eating asks first — unless a registered use-check claims
the food on the aim tile (`prompts.claims(q)`: a machine that loads it, a villager who takes it): then Use sends it
straight on. Walk warps travel (locked: lockedText). Sleeping while the last night still fades in re-checks the sleep
gate when that night's pipeline finishes (QA-COOP-02).

## Touch (`src/engine/ui/touch.ts`, fingers from `input.touches` + `input.claimTouch`, no DOM capture)
Buttons are claimed on landing; a finger in the stick zone becomes the stick once it drags/rests (a quick tap stays a
world tap). Tap (on release, < 0.4 s): interactable → interact (walk adjacent first); tile in reach with an item → use;
far tile → walk there (`touch.tapToMove`); with `touch.tapToUse` a far tile the tool can work = walk adjacent + use.
Drag a hotbar slot onto the world = select + use/place/plant there. Pinch zoom steps within `zoomBounds` (auto −1/+2):
the ratio accumulates while two free fingers stay down (resting frames do not reset it; lifting does) and the UI scale
setting (`ui.scale`, default 'auto') is passed through, never pinned (M-01).
`touch.stickSide: 'right'` mirrors the layout. Labels: Use = held verb (dim when it cannot act), Interact = prompt verb.

## Verify
```
npx vitest run src/engine/players     # players + features + co-op loopback + fixwave (drops, vitals, pinch, eat-claim)
npm run shot -- --size 960x540 --params "map=farm&time=1000&give=turnip:3,hoe_iron:1" --script .scratch/players2/desk.ts
npm run shot -- --mobile --params "map=farm&time=1000&touch=1" --script .scratch/players2/touch.ts   # CDP multi-touch
npm run shot -- --script .scratch/players2/coop.ts --size 960x540                                      # host + guest
```
Debug commands: `player`, `energy <n>`, `sleep`, `pose <anim|off> [ms]`.
