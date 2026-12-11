# Changelog

All notable changes to Lantern & Loam. Versions follow `package.json`.

## Unreleased

- Co-op from a static host: `relay-worker/` is the relay as a Cloudflare Worker (one Durable Object per room, free
  plan), and a build can be given a relay address (`VITE_RELAY_URL`), so the GitHub Pages copy can host and join
  games. A protocol conformance script runs against both relays.
- A quiet co-op link now pings the relay every 25 seconds, so a host waiting for friends is not dropped by a router
  or proxy, and a dead connection is noticed.
- Direct connections (`src/net/direct.ts`): once a room is open the host and each guest connect straight to each
  other with WebRTC, introduced through the relay, and fall back to it without losing a message. The co-op page
  shows which path is in use; *Play Together → Direct connection* turns it off.
- A build can be given several relays (`src/net/relays.ts`): hosts use the nearest, and a room code names its relay.
  `server/Dockerfile` packages the Node relay on its own; it answers `/health` and can read the player's address
  from a proxy header.
- `tools/trailer/thumbnail.ts` composes the video thumbnail from trailer frames, the logo and the title font.

## 0.1.0 (2026-12-11, first public release)

The first complete pass over every pillar of the design ([docs/GDD.md §2](docs/GDD.md#2-design-pillars)). Counts are
from the content registries at the time of writing; [docs/STATUS.md](docs/STATUS.md) has the live numbers.

### Every action feels good
- Custom WebGL2 renderer: palette-indexed sprite atlas with palette-row recolouring, albedo + emissive targets, smooth
  light map, projected sprite shadows, water shader, wind sway, cloud shadows, fog, bloom and colour grading.
- Tool feel tuned by measurement (docs/qa/feel.md): anticipation, impact frames, hit-stop, particles, floating text,
  screen shake, a rising harvest-note ladder; charged tool swings for bigger areas.
- 361 synthesised sound effects, footsteps per terrain, positional audio mirrored in co-op.

### The mountain is alive
- Day/night cycle (06:00–02:00), four seasons of 28 days with poetic names, seven weather types; mist changes
  crops, forage, fishing and which spirit paths are open.
- 44 music tracks built from one main theme ("Nine Steps Up") with night and rain layers; 39 ambience beds.
- 69 maps: the farm, Kettlewick, the Switchback, Cedarhush, Mirror Tarn, Reed's Commons, High Pasture,
  Whisperstalk, Steamrest, the Lantern Shrine, the Hollow Stair, Cloudgate, the hidden Spirit Glade, 36
  interiors, and the generated Depths floors (plus developer test maps).
- Wildlife, critters, birds, pets; resource regrowth; villagers walking their routines between maps.

### Small systems that interlock
- Farming: soil, watering, 53 crops (field, paddy, trellis, tea bush, mushroom log), bamboo-flume irrigation,
  paddies cut with a charged hoe beside water, scare-chimes, fruit and wild trees, terrace restoration.
- Tea-craft and artisan goods: 23 machines, 288 recipes (crafting, cooking, brewing), stations, chests.
- Ranching: 8 animals, buildings and upgrades from the carpenter, troughs and feed.
- Foraging (37 forage kinds, 37 node types) and fishing (48 fish, tension-line minigame, traps, records).
- The Hollow Stair: generated floors in six biomes, light action combat with dodge, 30 monsters incl. bosses,
  waypoints, hazards, defeat and recovery.
- Six skills with perks; shipping crate and nightly sale; day summary; 873 items; 21 shops with hours and keepers,
  forge upgrades; the Almanac collection log and Archive donations.

### People worth knowing
- 28 villagers with schedules, portraits with expressions, written dialogue for each, gift tastes, friendship,
  courtship scenes, birthdays.
- 106 quests (main line through all nine lanterns, village storylines, favours, notice-board requests), 87 letters,
  8 festivals with their own activities, cutscenes run as local theatre.
- The Nine Lanterns: offering rites, relighting scenes, Warden awakenings and boons that restore the valley.
- In-game Guide: contextual hints, a where-next lantern, a painted map, almanac notes.

### Play together or alone, on anything
- Host-authoritative co-op for up to 4 players through a small Node relay (`npm run host` serves the game and the
  relay on one port); 4-letter room codes and invite links; reconnect for guests.
- Touch controls (virtual stick, Use / Act / Menu, tap to walk, pinch zoom), gamepad, keyboard + mouse with
  rebinding; UI laid out for a 400×216 safe box; installable web app; landscape on phones.
- Saves in the browser (IndexedDB with a backup copy), autosave each morning, export/import to a file.

### Tooling
- Headless screenshot harness, scenarios, map and art previews, sprite browser, audio audition page, content
  validator, coverage dashboard, prebaked atlas baker, ~1.5k tests, and a one-command health check with a smoke test
  of the production build (`npx vite-node tools/check.ts`, writes docs/STATUS.md).

### Trailer
- A 2:30 trailer filmed from the running game with no video framework (`tools/trailer/`): a virtual clock steps the
  game one sixtieth of a second per frame, a WebGL post camera films it, and the soundtrack is the game's own audio
  engine rendered offline under an original score.

### Known issues
See [docs/STATUS.md](docs/STATUS.md) (generated) and the "Status and known limitations" section of the README.
