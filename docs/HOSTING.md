# Hosting Lantern & Loam

How to run the game for other people: on your home network, over the internet, or as plain static files. For the
in-game side of co-op (Host, Join, room codes, what is shared), see [PLAYING.md §5](PLAYING.md#5-playing-together).

The game is a static web app. The only server-side code is the **co-op relay** (`server/relay.ts`, Node + `ws`), which
forwards messages between browsers inside a room. It stores nothing: the host's browser runs the game and holds the
save. Single-player needs no server at all once built.

| You want | Run | Needs |
|---|---|---|
| Play and test while developing (with co-op) | `npm run dev` | Node, the repo |
| Real hosting: built game + co-op on one port | `npm run build && npm run host` | Node, the repo (or `dist/` + `server/`) |
| Any web host, single-player | `npm run build`, upload `dist/` | any static file host |
| Any web host, with co-op | the same, plus the hosted relay in `relay-worker/` (§3) | a free Cloudflare account |

Requirements: Node 22.12 or newer (Node 20.19+ is enough to build and host; the test runner needs 22.12+).

## 1. On your LAN (same Wi-Fi)

### Quick: the dev server
```bash
npm install
npm run dev
```
Vite prints a `Local:` and one or more `Network:` URLs (`server.host` is on in `vite.config.ts`). Everyone opens the
`Network:` URL. The relay is mounted on the dev server at `/relay`, so co-op works. The dev server is slower to load
and reloads pages whenever a source file changes, so prefer the production host for an evening of play.

### Proper: the production host
```bash
npm run build            # bakes the sprite atlas, then bundles into dist/
npm run host             # serves dist/ + the relay on ONE port (default 8080)
```
`npm run host` prints `This computer: http://localhost:8080/` and one `On your LAN:` line per network card. Everyone
on the network opens a LAN URL. Environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8080` | HTTP + WebSocket port |
| `DIST` | `dist` | folder of the built game to serve |
| `RELAY_ORIGINS` | (any) | comma-separated page origins allowed to open co-op sockets, e.g. `https://farm.example` |

The server binds `0.0.0.0`, serves files with an SPA fallback to `index.html`, gzips text assets (cached in memory
per file version), sends `Cache-Control: no-cache` for HTML, `immutable` for hashed build files and one hour for the
rest, and upgrades WebSocket connections on `/relay` only.

**Firewall.** The first time, Windows asks whether Node may accept connections: allow it on *private* networks. On
macOS allow incoming connections for `node`; on Linux open the port (`sudo ufw allow 8080/tcp`). If phones cannot
connect, this is almost always the cause; check that `http://<LAN address>:8080/` loads in the phone's browser.

**Phones and tablets.** Open the LAN URL in the phone's browser and play in landscape. Installing to the home screen
needs HTTPS (or `localhost`); over plain LAN `http://` the game runs fine in the browser tab
([PLAYING.md §6](PLAYING.md#6-on-a-phone-install-to-the-home-screen)).

**Room codes.** The host chooses *Together → Host* on the title screen (or *Menu → Together → Open to friends* in a
running game) and gets a 4-letter code (letters `A–Z` without `I` and `O`, case-insensitive). Friends choose
*Together → Join* and type it, or open the invite link `http://<address>:8080/?net=join&room=ABCD`. One host + up to
3 guests per room; up to 200 rooms per relay. When the host leaves, the room closes and guests return to the title.

## 2. Over the internet

The game and the relay share one HTTP port, so you need to expose exactly one port that passes **WebSocket upgrades on
`/relay`**. Options:

- **Port forward**: forward TCP 8080 on your router to the host computer; share `http://<public IP>:8080/`.
- **Tunnel** (no router access): any HTTPS tunnel that supports WebSockets, pointed at `http://localhost:8080`.
  Share the tunnel's `https://` URL; the client switches to `wss://` automatically.
- **Reverse proxy on a server** (below). Pages served over `https://` connect to `wss://<same host>/relay`.

The relay URL is always `<same origin>/relay` (from the page's host, not its path). If you put the game under a
sub-path (`https://example.com/lantern/`), route `/relay` at the **root** of that host to the relay too, or players
must add `&relay=wss://example.com/lantern-relay` to links (the `relay=` URL param overrides the default).

Relay limits (from `server/README.md`): 4 MB max frame; per-socket token buckets (guest 120 msg/s and 1 MB/s, host
4x); 16 connections per IP; rooms idle for 30 min are closed; 10 s handshake timeout; 10 s heartbeat. Payloads are
never logged or stored. There is no authentication: anyone with the URL and a room code can join that room, so share
codes only with friends. On a public server set `RELAY_ORIGINS` to your site's origin so other sites cannot use your
relay.

### nginx
```nginx
server {
    listen 443 ssl;
    server_name lantern.example.com;
    # ssl_certificate ...; ssl_certificate_key ...;

    location /relay {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 1h;            # long-lived game sockets
    }
    location / {
        proxy_pass http://127.0.0.1:8080;
    }
}
```
Caddy does WebSocket upgrades by default: `lantern.example.com { reverse_proxy 127.0.0.1:8080 }`.

### Running the host without `tsx`
`npm run host` uses `tsx` (a dev dependency). On a server you can run the same file with Node's built-in type
stripping, which needs only the `ws` package at runtime (verified with Node 22.14):
```bash
node --experimental-strip-types server/host.ts      # Node 22.6+; on Node 23.6+ the flag is not needed
```
The files a server needs: `dist/`, `server/host.ts`, `server/relay.ts`, `src/net/relay-protocol.ts`, and
`node_modules/ws` (`npm install --omit=dev` installs only `ws`).

### Sample Dockerfile (untested: Docker was not available when this was written)
```dockerfile
# --- build stage: needs the dev dependencies (vite, vite-node) ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# --- runtime stage: the built game + the relay, only `ws` installed ---
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 DIST=/app/dist
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server/host.ts server/relay.ts ./server/
COPY src/net/relay-protocol.ts ./src/net/
EXPOSE 8080
CMD ["node", "--experimental-strip-types", "server/host.ts"]
```
`docker build -t lantern-loam . && docker run -p 8080:8080 lantern-loam`. Add a `.dockerignore` with
`node_modules`, `dist`, `.scratch` and `public/atlas` to keep the build context small (the atlas is re-baked).

### Sample systemd unit
```ini
# /etc/systemd/system/lantern-loam.service
[Unit]
Description=Lantern & Loam (game + co-op relay)
After=network.target

[Service]
WorkingDirectory=/srv/lantern-loam
Environment=PORT=8080
Environment=DIST=/srv/lantern-loam/dist
Environment=RELAY_ORIGINS=https://lantern.example.com
ExecStart=/usr/bin/node --experimental-strip-types server/host.ts
Restart=on-failure
User=lantern
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```
`sudo systemctl enable --now lantern-loam`. With PM2 instead:
`PORT=8080 pm2 start server/host.ts --name lantern-loam --node-args="--experimental-strip-types"` (untested).

## 3. Static hosting

`npm run build` writes a self-contained static site to `dist/` (about 8 MB): `index.html`, `assets/` (hashed JS),
`atlas/` (the prebaked sprite atlas), icons and the web manifest. Upload `dist/` to any static host (GitHub Pages, Netlify, an S3
bucket, a plain nginx `root`). Solo play, saving and export/import work fully. Co-op needs the relay, which a static
host cannot run: give the build the address of a hosted one (below), or the *Together* screens cannot connect. Serve
`.webmanifest` as `application/manifest+json` if your host lets you.

**Sub-path hosting (base path).** By default the build expects to live at the site root. For
`https://example.com/lantern/`, set `BASE` when building (`vite.config.ts` reads it):
```bash
BASE=/lantern/ npm run build
```
(in Git Bash on Windows prefix `MSYS_NO_PATHCONV=1`, or Git Bash rewrites `/lantern/` into a Windows path).
A sub-path build boots to the title with the prebaked atlas and loads maps with no requests outside its folder (the
atlas loader uses `import.meta.env.BASE_URL`; the manifest uses relative icon paths).

**GitHub Pages.** This repository deploys itself that way: `.github/workflows/pages.yml` builds with
`BASE=/<repository name>/` on every push to `main` and publishes `dist/`. A fork gets its own copy by enabling
*Settings → Pages → Source: GitHub Actions*.

### Co-op on a static host: the hosted relay

`relay-worker/` is the same relay as `server/relay.ts`, written for Cloudflare Workers: each room is one Durable
Object that forwards frames between a host and up to three guests. It stores nothing. The free Cloudflare plan runs
it, with no card. Setting it up takes three steps ([relay-worker/README.md](../relay-worker/README.md) has the detail):

1. In `relay-worker/wrangler.jsonc`, set `ALLOWED_ORIGINS` to the address of your site (`https://name.github.io`).
2. `cd relay-worker && npm install && npx wrangler login && npx wrangler deploy`. It prints the relay's address,
   `https://lantern-and-loam-relay.<your-subdomain>.workers.dev`.
3. Build the game with that address: `VITE_RELAY_URL=wss://lantern-and-loam-relay.<your-subdomain>.workers.dev/relay
   npm run build`. For GitHub Pages, set it once as the repository variable `RELAY_URL`
   (`gh variable set RELAY_URL --body wss://.../relay`) and re-run the Pages workflow.

A build with a relay address uses it for every co-op connection; without one it uses `<same origin>/relay`. The
`relay=` URL parameter overrides both.

**More than one relay.** `VITE_RELAY_URL` takes a comma-separated list. A host then opens its room on whichever
relay answers its `/health` fastest (falling back to the next if that one cannot be reached), and the first letter of
the room code says which relay the room is on, so a guest with only the four letters finds it (`src/net/relays.ts`).
The Node relay runs anywhere a container does: `server/Dockerfile` builds an image with nothing but the relay in
it (`docker build -f server/Dockerfile .` from the repository root, with `server/.dockerignore`). Behind a reverse
proxy set `RELAY_IP_HEADER` to the header that carries the player's address (`x-forwarded-for`, `fly-client-ip`),
or the per-address connection limit counts the proxy.

**Ping.** A relay adds the distance to it, twice. The hosted relay runs where Cloudflare's free plan answers a
player's connection, which for some Australian providers is Singapore (about 125 ms each way, measured). Direct
connections (§5) take the relay out of the path once a room is open, which is what the game does by default.

What the free plan covers: two players send about 35 messages a second between them (measured), and four players
about 130 (estimated from that, since the host sends to each guest). Cloudflare's pricing counts 20 incoming
messages as one request and allows 100,000 requests and 13,000 GB-seconds of running time a day. That comes to
roughly 15 hours of two-player rooms or 4 hours of four-player rooms a day, and never more than 28 hours of busy
rooms in total. A host waiting alone for friends costs nothing. Past a daily limit, new co-op connections fail until
00:00 UTC; single-player is not affected. The paid plan (5 USD a month) lifts the limits.

## 4. Where saves live

Everything is stored in the player's browser, per device and per site address (`http://192.168.0.5:8080` and
`http://localhost:8080` are different sites with different saves):

| What | Where |
|---|---|
| Save slots (+ one backup copy each) | IndexedDB database `lantern-loam` (falls back to `localStorage` keys `lantern-loam.save.*`) |
| Settings, key bindings, device player id | `localStorage` key `lantern-loam.settings` |
| Cache of a live-baked sprite atlas | IndexedDB database `lantern-loam-atlas` |

Export a farm to a `.json` file from *Load → the save icon on a farm card*; *Import file* on the same screen loads one
(details: [PLAYING.md §7](PLAYING.md#7-saving-exporting-importing)). Clearing site data deletes saves, so export first.
In co-op the farm lives in the host's save; guests store nothing but their settings.

## 5. Privacy

No analytics, no telemetry, no accounts, no ads, no third-party fonts or CDNs. All art, music and sound are
generated in the browser from code. Network traffic is limited to the game's own origin:

- `GET` of the game files and of `atlas/manifest.json` + `atlas/p*.bin` (the sprite atlas, `fetch` in
  `src/engine/sprites/prebaked.ts`);
- a WebSocket to the co-op relay, opened only when you host or join a co-op game (`src/net/ws-connector.ts`):
  `<same origin>/relay`, or the relay address the build was given (`VITE_RELAY_URL`, §3), or the address in a
  `relay=` URL parameter. The relay forwards game messages between the players of a room and stores none of them.
  A build with several relays also asks each one's `/health` once, when you host, to find the nearest.
- **direct connections** (`src/net/direct.ts`), also only when you host or join: the players of a room connect
  straight to each other with WebRTC, introduced through the relay, so their ping is the distance between them and
  not the distance to a relay. Two things follow, and the game says so where you switch it on: each player's
  browser asks a STUN server (`stun.cloudflare.com`, `stun.l.google.com`; no game data goes there) for its own
  public address, and **the players of a room can see each other's network address**, as in most peer-to-peer
  games. *Play Together → Direct connection* turns it off (setting `net.direct`; `direct=0` in the address does the
  same), and then everything goes through the relay as before. When two networks will not connect directly, or the
  connection drops, the link uses the relay and nothing is lost. `VITE_STUN_URLS` changes the STUN servers for a
  build (empty: none, which still connects players on the same network).

How this was verified (re-check with `npx vite-node tools/check.ts`, whose smoke test fails on any request that leaves
the page's origin):
- Source scan of `src/`, `server/`, `index.html`, `public/manifest.webmanifest` for `fetch(`, `XMLHttpRequest`,
  `WebSocket`, `sendBeacon`, `EventSource` and `http(s)://` URLs: only the two items above (plus `http://x` dummy
  bases used to parse request paths in `server/`).
- Built-bundle scan of `dist/` (`npm run privacy`): no external host is mentioned in any shipped file.
- The headless smoke test records every request the title screen, a full play session, every map and a co-op session
  make: none left the origin.
