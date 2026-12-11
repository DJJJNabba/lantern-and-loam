# src/net — co-op transport + replication (client side)

Makes host-authoritative co-op (up to 4 players) real **without any gameplay system knowing about sockets**.
`provider.ts` (order 95, after players) installs a `CoopTransport` with `kernelOf(game).net.setTransport(...)`.
Systems keep using stores, actions, signals and world mutators (ARCHITECTURE §3) — that is the whole API.

```
 HOST browser (authority)                     relay (server/relay.ts)            GUEST browser
 ┌────────────────────────────┐   ws JSON    ┌──────────────────────┐  ws JSON  ┌──────────────────────────┐
 │ systems ─ actions/stores   │──frames────▶ │ room ABCD            │ ────────▶ │ hub.applyRemote(patch)   │
 │ hub.onPatch ─┐             │              │  host ⇄ guest c2..c4 │           │ world.applyRemote(op)    │
 │ world.onOp ──┤ HostSession │◀─────────────│  targeted/broadcast  │ ◀──────── │ GuestSession             │
 │ audio/fx  ───┘ per-guest   │              │  join/leave, ping,   │           │  own motion 15 Hz ──────▶│
 │ invokeAsPlayer ◀─ act      │              │  rate + size limits  │           │  net.action → act/res    │
 └────────────────────────────┘              └──────────────────────┘           └──────────────────────────┘
```

## Public API (`@/net`)
- `game.net.host({ room?, name? })` → `{ room, url }`; `game.net.join(room, { name?, url? })`; `game.net.leave()`;
  `game.net.onStatus(s => …)` (`{ mode, connected, room?, error? }` with human-readable errors). Use these from UI.
- `netStats(game)` → `{ mode, room, connected, peers, ping, bytesInPerSec, bytesOutPerSec, msgsInPerSec, msgsOutPerSec, totals }`.
  In the page: `window.__game.net.getTransport().room` / `.stats()`. Debug command: `net [host|join CODE|leave|stats]`.
- Debug params (handled by boot through host/join): `net=host`, `net=join&room=ABCD`; extras read by this module:
  `relay=ws://host:port/relay` (relay URL override), `pid=<id>` (guest player id override), `name=`.
- Default relay URL: same origin `/relay` (mounted by the Vite plugin and by `npm run host`), or the relays built in
  with `VITE_RELAY_URL` (`relays.ts`: several relays, nearest for the host, the room code names its relay).
- Direct connections (`direct.ts`): `directConnector(relayConnector, webrtcFactory())` wraps any Connector. After a
  guest joins, host and guest open a WebRTC data channel (offer/answer carried on the relay as `{'~rtc': ...}`
  objects, which sessions ignore because they are not packets) and move the link onto it; `stats().direct` counts
  the links that made it. Off with the setting `net.direct` or `direct=0`. The header of `direct.ts` describes how
  a link changes path without losing or reordering a message.
- Tests: `createLoopback()` (in-memory relay) + `installCoop(game, { connect: () => loopback })`.

## What happens
- **Join**: guest sends `hello {v, id, name, look}` (id stable per device: settings `net.playerId`). Host checks the
  protocol version, `hub.addPlayer(id)` (the players service spawns the avatar on `state:player`), emits
  `player:join`, then sends `welcome` = seed + `hub.snapshot(id)` + slices (world slice without map deltas) + the
  snapshot of the map the guest's avatar is on. The guest calls `setMode('guest')` → `save.startFromSnapshot`; the
  `net` save slice (loaded right after the `world` slice, before systems start) hydrates that map.
- **Stores**: every `hub.onPatch` goes to: shared → all; per-player → owner only; `public` → all. Batched per frame.
- **World**: each guest is subscribed to the map its avatar is on. Ops (`encodeOp`) for that map only. When an
  avatar changes map (guest walked through a door, or the host teleported it) the host sends the new map's snapshot
  *before* any op for it. Entities crossing maps become `ent+`/`ent-` for guests who only see one side.
- **Motion**: owner entities (players) stream position/facing/anim at 15 Hz from their own client; the host relays
  to guests on that map. Authority entities (NPCs, animals, monsters) are sent by the host at 10 Hz (changed ones
  only). Receivers interpolate 100 ms in the past (`interp.ts`: clock-offset estimate, hold after silence, snap on
  teleports > 96 px, ≤ 50 ms extrapolation). A guest's own avatar is never overwritten.
- **Actions**: guest `net.action` → `act {n,id,a}` (sent right after a fresh position sample) → host
  `invokeAsPlayer` → `res`; refusals arrive as `ActionError` (same code + message); 10 s timeout. The state changes
  made by the action are delivered before the result.
- **Signals**: host → guests matching `{ map | player | except }`. **Cosmetics**: positional sfx
  (`audio.onPositional`, skipped when `local: true`) and fx (`fxExt(game).onEmit` / `applyRemote`) → guests on that map.
- **Leave**: host emits `player:leave`, `hub.removePlayer(id)` (data kept for the save + rejoin), despawns leftover
  avatars, tells others. Host leaving ends the room; guests get `{mode:'solo', error:'The host closed the game.'}`.
  Guests that lose the network try to reconnect 3× (1/2/4 s) and resync without restarting systems.

## Authority reach checks (`@/net/reach`, fix-coop)
`near(game, player, places, tiles)` / `requireNear(..., message)` — "is this player within N tiles of a spot / zone /
object / rect on that map?" (feet tile → nearest tile of the target, Euclidean). Used by `shops.visit` (+ the visit
leash on every shop action), `depths.enter`, `rites.offer`, `ranch.buy`. **Enforced in co-op only** (`enforced(game)`:
host and guests alike); solo skips them (one client, nobody to cheat; scripted tests call actions directly). Players
without a position on a loaded map pass. Leaving: the guest ends with `HOST_CLOSED` when the host said `bye` (never a
reconnect loop), with `LOST_CONNECTION` after the 3 reconnects fail; the title turns those into its farewell card.

## Message catalogue (`protocol.ts`, one relay frame = an array of these)
| guest → host | host → guest |
|---|---|
| `hello {v,id,name,look,resume?}` | `welcome {v,id,host,seed,snap,slices,map,peers}` / `deny {code,message}` |
| `act {n,id,a}` | `res {n,ok,r}` / `res {n,ok:false,code,msg,refused}` |
| `mv {e,m,x,y,f,a,t}` (e=-1: "I look at map m") | `mv {s,e,m,x,y,f,a,t}` (other players), `ents {m,t,l:[id,x,y,f,a…]}` |
| `pi {n}` / `po {n}` | `p {p: StatePatch}`, `op {o: encodedOp}`, `map {s: MapSnapshot}` |
| `bye` | `sig {id,p}`, `sfx {id,o}`, `fx {m}`, `peers {l}`, `join {id,name}`, `leave {id}`, `pi`/`po`, `bye` |
Relay frames (`relay-protocol.ts`): `host/join/send/ping` ↔ `hosted/joined/msg/peer+/peer-/pong/error/closed`.

## What system authors must do
Nothing beyond the eight rules. Concretely, the mistakes that break co-op:
- State in module variables / class fields (guests never see it) — use stores or the world.
- Mutating on the client (`store.update` in UI code) — throws on guests; make it an action.
- `game.player` inside an action handler — it is the HOST's player; use `ctx.player`.
- Simulating only `world.current` — guests stand on other maps; loop over `world.loaded()`.
- Playing an fx/sfx from a replicated-change listener (`onChange`, `onStateChange`) **without** `local: true` — it
  already runs on every client, so the host's mirror makes guests hear/see it twice.
- Writing `entity.x/y` of a non-owner entity on a guest (the interpolator owns it) — only animate it.
- Avatars must carry `data.owner = playerId` (the players service does) so the net layer can find them.

## LAN play / deploying
- Dev: `npm run dev` (with the relay plugin in vite.config.ts), open the printed Network URL on every device. Host:
  `?net=host` (or the title menu), guests: `?net=join&room=ABCD`.
- Production: `npm run build && npm run host` → serves `dist/` + relay on `PORT` (default 8080), prints LAN URLs.
  Behind HTTPS the client uses `wss://<same host>/relay` automatically (proxy must pass WebSocket upgrades).

## Known limits
No host migration (room ends with the host). No client-side prediction for actions (round-trip latency is visible
on a slow link). No anti-cheat beyond host validation in actions (guest positions are trusted). Guests do not
unload maps they left (stale until re-subscribed, then replaced by a fresh snapshot). Join snapshot = all shared
stores, so very large saves make a large first message (relay limit 4 MB). The audio engine only calls
`onPositional` once it is unlocked, so a host that never touched the page mirrors no sfx.

## Soak (wave 5)
`SOAK=1 npx vitest run src/net/soak.test.ts` (`SOAK_ROUNDS=n`, default 30/day): host + 3 guests with the real content
and every system, joins on farm / `int.farmhouse` / `depths:3`, every registered action fuzzed for 3 days, replica
equality (stores + the guest's map) at checkpoints, frame-size cap, reconnect after `cut`, host quit. Channel stats
carry `maxOut` / `maxIn` (largest frame, bytes; `coopOf(game).channelStats()`).

## Verify
`npx vitest run src/net server` (loopback two/three-game tests, interpolation maths, real-relay e2e, relay sockets);
`npm run shot -- --script dev/net/two-players.ts --size 960x540` → `.scratch/net/{host,guest,side-by-side}.png`.
