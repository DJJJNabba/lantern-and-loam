# relay-worker — the co-op relay on Cloudflare

The game's co-op relay ([server/relay.ts](../server/relay.ts)) as a Cloudflare Worker, for copies of the game served
from a static host such as GitHub Pages, which cannot run a WebSocket server beside the game. Same wire protocol
([src/net/relay-protocol.ts](../src/net/relay-protocol.ts)), same behaviour, same limits.

```
src/worker.ts     the Worker (picks the room) and RelayRoom, one Durable Object per room
wrangler.jsonc    name, the Durable Object binding, the pages allowed to connect
conformance.ts    protocol test that must pass on this relay and on the Node one
```

## How it works

The game adds what it wants to the socket address (`/relay?host=1` or `/relay?room=ABCD`). The Worker checks the
page's origin, picks a free four-letter code for a host, and hands the socket to the Durable Object named after the
code. That object holds one room: a host and up to three guests, and it forwards their frames. It stores nothing and
logs no payloads. The room is created near the host, and it closes when the host leaves.

Sockets use the hibernation API, and the game's keepalive (`{"t":"ping","n":0}`, every 25 seconds on a quiet link) is
answered by the runtime itself, so a host waiting for friends does not keep the object running.

## Deploy your own

You need a Cloudflare account. The free plan is enough and asks for no card.

```bash
cd relay-worker
npm install
npx wrangler login       # opens the browser once
npx wrangler deploy      # prints https://lantern-and-loam-relay.<your-subdomain>.workers.dev
```

Before deploying, set `ALLOWED_ORIGINS` in `wrangler.jsonc` to the address of the site that serves your game
(`https://name.github.io`; several are separated by commas; `*` allows any page to use your relay).

Then give the game the relay's address when building it:

```bash
VITE_RELAY_URL=wss://lantern-and-loam-relay.<your-subdomain>.workers.dev/relay npm run build
```

For the GitHub Pages workflow in this repository, set it once as a repository variable and re-run the workflow:

```bash
gh variable set RELAY_URL --body "wss://lantern-and-loam-relay.<your-subdomain>.workers.dev/relay"
gh workflow run pages.yml
```

`https://<the relay>/health` answers `{"ok":true,...}` when it is up.

## Limits and cost

The relay accepts frames up to 4 MB (a join snapshot of a new farm is about 0.1 MB), 120 messages and 1 MB a second
per guest and four times that for the host, and at most a host and three guests per room.

On the free plan Cloudflare allows 100,000 Durable Object requests a day, with 20 incoming WebSocket messages
counted as one in its pricing, and 13,000 GB-seconds of running time a day (one busy room uses 0.128 a second). Two
players send about 35 messages a second between them (measured) and four about 130 (estimated), so that is roughly 15
hours of two-player rooms or 4 hours of four-player rooms a day. A host waiting alone for friends uses none of it.
Past a limit, new connections fail until 00:00 UTC. The Workers Paid plan (5 USD a month) lifts the limits.

## Develop and test

```bash
npm run dev                                               # the relay on ws://127.0.0.1:8787/relay, any origin allowed
npx tsx relay-worker/conformance.ts ws://127.0.0.1:8787/relay --idle 45     # from the repository root
npx tsc -p relay-worker                                   # typecheck, from the repository root
```

`conformance.ts` takes any relay address, so the same run checks the Node relay (`npm run host`, then
`ws://127.0.0.1:8080/relay`). To play the game against the local Worker:

```bash
VITE_RELAY_URL=ws://127.0.0.1:8787/relay npm run build && npm run host
```
