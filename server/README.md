# server — co-op relay + production host (Node)

The only server-side code in the game. It holds **no game state**: the host's browser is the authority; the relay
only forwards JSON frames inside rooms. Client side and protocol details: `src/net/README.md`.

## Files
- `relay.ts` — `attachRelay(httpServer, path = '/relay', opts?)` → `{ wss, rooms(), close() }`. Mounts a `ws`
  server on an existing HTTP server's `upgrade` event (other paths, e.g. Vite HMR, are left alone).
- `vite-plugin.ts` — `relayPlugin()` mounts the relay on the Vite dev and preview servers.
- `host.ts` — `npm run host`: serves `dist/` (SPA fallback) and the relay on one port; prints LAN URLs.

## Relay behaviour
- Rooms: 4-letter codes from `ABCDEFGHJKLMNPQRSTUVWXYZ` (no I/O), case-insensitive, one host + up to 3 guests.
- Frames (`src/net/relay-protocol.ts`): `host`, `join`, `send {to?, d}`, `ping` → `hosted`, `joined`, `msg`,
  `peer+`, `peer-`, `pong`, `error {code, message, fatal?}`, `closed {reason}`.
- Guest messages always go to the host; host messages go to one guest (`to`) or all guests.
- Host leaves → every guest gets `closed` ("The host closed the game." / "The host disconnected…") and the room is gone.
- Hardening (opts): `allowedOrigins` (list or predicate; `RELAY_ORIGINS=a,b` for `npm run host`), `requireOrigin`,
  `maxConnsPerIp` (16, HTTP 429), `roomIdleMs` (30 min without a `send` → room closed, guests told). Room codes never
  collide (taken codes refused; random codes retried).
- `npm run host`: gzip for text assets (cached per file version), `immutable` caching for hashed files, `nosniff`.
- Limits: 4 MB max frame (close 1009), token buckets (guest 120 msg/s, 1 MB/s; host ×4) — excess is dropped with a
  throttled `rate` error, a sustained flood closes the socket; 10 s handshake timeout; 10 s ws ping heartbeat reaps
  dead sockets; max 200 rooms. No persistence, no logging of payloads.

## Wiring (orchestrator-owned files)
```ts
// vite.config.ts
import { relayPlugin } from './server/vite-plugin';
export default defineConfig({ plugins: [relayPlugin()], /* … */ });
```
```jsonc
// package.json scripts
"host": "tsx server/host.ts"
```

## Verify
`npx vitest run server` (real sockets on an ephemeral port), then
`npm run build && PORT=8080 npm run host` and open the printed URL.
