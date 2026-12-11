<div align="center">

<img src="docs/media/banner.jpg" alt="Lantern &amp; Loam: a farming life on the Ninefold Terraces" width="100%">

### A cozy farming-life sim on misty mountain terraces.<br>It runs in your browser, on a computer, tablet or phone, alone or with friends.

**[▶ Play it in your browser](https://djjjnabba.github.io/lantern-and-loam/)** &nbsp;·&nbsp;
[How to play](docs/PLAYING.md) &nbsp;·&nbsp;
[Host a co-op farm](docs/HOSTING.md) &nbsp;·&nbsp;
[Design bible](docs/GDD.md)
<!-- trailer: once the video is public, add  ·  [Watch the trailer](https://youtu.be/VIDEO_ID)  to the line above -->

[![CI](https://github.com/DJJJNabba/lantern-and-loam/actions/workflows/ci.yml/badge.svg)](https://github.com/DJJJNabba/lantern-and-loam/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-e8b04a)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Renderer: WebGL2](https://img.shields.io/badge/renderer-WebGL2-a23e3e)
![Runtime dependencies: 0](https://img.shields.io/badge/runtime_dependencies-0-4c9a52)

<img src="docs/media/teaser.webp" alt="Fourteen seconds of the trailer: the farm at dawn, rice paddies, tea rows, autumn woods, fishing, the teahouse, the lantern festival, a boss fight, a Warden waking, the last lantern, and the title" width="720">

</div>

You inherit **Ninth Step Farm**, the lowest of the ancient Ninefold Terraces, below the lantern-lit tea village of
**Kettlewick**. The terraces are overgrown, the springs have gone cold, and the nine great stone lanterns have gone
dark one by one. Clear the fields. Run water down bamboo flumes. Grow tea in the mist and rice in the paddies. Get to
know the village. Descend the Hollow Stair. And, one offering at a time, relight the Nine Lanterns and wake the spirits
who keep the mountain.

Everything here was made for this project and is generated from the code in this repository: the pixel art, the
music, the sound effects, the maps, the characters and the writing. There are no sprite sheets and no audio files,
and the game has no runtime dependencies.

## Play

**In your browser:** <https://djjjnabba.github.io/lantern-and-loam/>. Nothing to install and no account. Your farm
is saved in your browser, and you can export it to a file from the Load screen.

**On a phone or tablet:** open the same link and turn the device sideways. *Add to Home Screen* makes it open
full-screen like an app.

**With friends:** on the title screen one of you picks **Play Together → Host** and gets a four-letter room code and an
invite link; up to three friends pick **Play Together → Join** and type the code, or just open the link. It works from
the same page, on any mix of computers, tablets and phones. A small free relay introduces you, and then the game
connects the players straight to each other where their networks allow, so the ping stays low wherever you are.
That lets the players of a room see each other's network address; untick **Direct connection** on the Play Together
screen to keep everything on the relay.

## What is in it

<table>
<tr>
<td width="50%" valign="top"><img src="docs/media/shot-paddies.jpg" alt="Rice paddies fed by a bamboo flume"><br>
<b>Farm the terraces.</b> More than fifty crops across four seasons, rice paddies cut beside water, bamboo flumes that
carry water downhill, fruit trees, and tea bushes that grow best in mist.</td>
<td width="50%" valign="top"><img src="docs/media/shot-teacraft.jpg" alt="Tea-craft machines in a workshop"><br>
<b>Practise tea-craft.</b> Wither, roll, oxidise and fire your own leaf. 23 machines and 288 recipes for crafting,
cooking and brewing.</td>
</tr>
<tr>
<td valign="top"><img src="docs/media/shot-kettlewick.jpg" alt="The market square of Kettlewick beside the river"><br>
<b>A village that keeps its own time.</b> Kettlewick's 28 villagers walk their daily routines between shops with
opening hours, a notice board and eight festivals.</td>
<td valign="top"><img src="docs/media/shot-dialogue.jpg" alt="Posy, an old woman in a straw hat, talking to the player"><br>
<b>People worth knowing.</b> Every villager has written dialogue, gift tastes and a friendship to earn, and some can
be courted. 106 quests and 87 letters carry their stories.</td>
</tr>
<tr>
<td valign="top"><img src="docs/media/shot-fishing.jpg" alt="Fishing from a lake shore with a tension gauge above the angler"><br>
<b>Fish, forage and ranch.</b> 48 fish and a tension-line fishing game, forage that changes with the season and the
weather, and eight kinds of farm animal with barns and coops.</td>
<td valign="top"><img src="docs/media/shot-boss.jpg" alt="A boss fight in a lava-lit chamber"><br>
<b>Descend the Hollow Stair.</b> Sixty generated floors in six biomes, light action combat with a dodge-step, 30
monsters, and a boss every ten floors.</td>
</tr>
<tr>
<td valign="top"><img src="docs/media/shot-warden.jpg" alt="A great pale toad spirit sitting beside a relit stone lantern"><br>
<b>Relight the Nine Lanterns.</b> Bring offerings to nine great stone lanterns. Each one you relight wakes its
Warden and gives part of the valley back.</td>
<td valign="top"><img src="docs/media/shot-phone.jpg" alt="The game running on a phone with touch controls"><br>
<b>Play together, play anywhere.</b> Co-op for up to four on one farm. Touch controls for phones and tablets,
keyboard and mouse, or a gamepad, with rebinding.</td>
</tr>
</table>

Also in there: day and night, seven kinds of weather (mist is a mechanic, not only a look), six skills with perks, an
Almanac to fill, a museum archive, pets and wildlife, and 361 sound effects and 44 music tracks built around one main
theme. The full design is in [docs/GDD.md](docs/GDD.md); the counts come from [docs/STATUS.md](docs/STATUS.md).

| ![Chopping wood in an autumn forest](docs/media/shot-autumn-woods.jpg) | ![The Lanternfall festival at night, lanterns on the river](docs/media/shot-lanternfall.jpg) | ![A crystal seam glowing in the Hollow Stair](docs/media/shot-crystal-seams.jpg) |
|---|---|---|
| ![The high pasture with goats, pigs and chickens](docs/media/shot-pasture.jpg) | ![Inside the teahouse](docs/media/shot-teahouse.jpg) | ![The whole village gathered around the last lantern with the nine Wardens](docs/media/shot-finale.jpg) |

The pictures above are frames from the trailer, which films the game through a virtual camera (bloom, grain,
tilt-shift). These two are the game exactly as the browser draws it:

| ![Ninth Step Farm at dawn, in mist](docs/media/postcard-farm-dawn-mist.png) | ![Mirror Tarn at dawn, light shafts through the pines](docs/media/postcard-mirror-tarn-dawn-mist.png) |
|---|---|

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/DJJJNabba/lantern-and-loam.git
cd lantern-and-loam
npm install
npm run dev
```

Open the `Local:` address it prints (`http://localhost:5173/`). To play on a phone or tablet on the same Wi-Fi, open
the `Network:` address instead.

For the faster production build, which also serves co-op on one port:

```bash
npm run build     # bakes the sprite atlas, then bundles into dist/
npm run host      # http://localhost:8080/
```

### Playing together

The hosted page already does co-op. To run your own, for a LAN party or your own server:

1. One person runs `npm run build && npm run host` and everyone opens the address it prints.
2. The host picks **Play Together → Host** and gets a four-letter room code.
3. Friends pick **Play Together → Join** and type the code.

The world, the money and the quests are shared; each player keeps their own backpack, energy, skills and friendships.
Playing over the internet, reverse proxies, Docker, limits, and the Cloudflare relay that serves the hosted page
([relay-worker/](relay-worker/README.md)) are covered in [docs/HOSTING.md](docs/HOSTING.md).

### Controls

| | Keyboard + mouse | Gamepad | Touch |
|---|---|---|---|
| Walk | WASD or arrow keys | left stick | drag on the left side, or tap the ground |
| Use the held tool | C or left click | X | **Use** button |
| Talk, open, pick up | E or right click | A | **Act** button, or tap the thing |
| Choose what you hold | 1–9, 0 or the mouse wheel | LB / RB | tap a hotbar slot |
| Menu book | Tab | Y | **Menu** button |
| Back | Esc | B | the red seal |

Every key can be changed in Settings. The full table, the first five minutes and tips are in
[docs/PLAYING.md](docs/PLAYING.md).

## Art and sound are code

<img src="src/art/reference/preview/reference-sheet.png" alt="A sheet of sprites: a farmer, a farmhouse, items, trees in several seasons, terrain tiles and UI panels" width="640">

**Art.** Every sprite is a TypeScript function that paints into an indexed pixel canvas with a small art kit (masks,
ramp shading, outlines, dual-grid terrain tilesets) and one master palette, so a palette row can recolour a sprite
for a season, for night or for a tool tier. The sheet above was drawn that way, as were the other 2,200 sprites. A
build bakes them into a compressed atlas; if the art has changed since, the browser bakes it live in workers.
To browse them, run `npm run dev` and open `/dev/tools/sprites.html`. The rules the art follows are in
[docs/ART_BIBLE.md](docs/ART_BIBLE.md).

**Sound.** Sound effects are layered synth recipes, music tracks are note patterns over named instruments, and
ambience beds are slowly modulated noise. A WebAudio engine renders all of it while you play. This is the start of
the title theme, from [src/content/music/title.ts](src/content/music/title.ts):

```ts
export default {
  id: 'title',
  title: 'Nine Steps Up',
  bpm: 76,
  meter: 4,
  key: 'F',
  scale: 'major',
  swing: 0.12,
  gain: 0.8,
  instruments: {
    gtr: P.gtr({ decay: 2 }),
    flute: P.flute({ gain: 0.32 }),
    bell: P.bell(),
    kal: P.kal({ bright: 0.45 }),
    pad: P.pad({ gain: 0.08 }),
    bass: P.bass(),
    hand: P.hand({ gain: 0.26 }),
  },
  // ...then the note patterns for each instrument
```

To hear every sound and track, run `npm run dev` and open `/dev/audio/index.html`.

## The trailer was filmed from the game

The 2:30 trailer uses no video editor and no video framework. [tools/trailer/](tools/trailer/README.md) steps the
real game under a virtual clock, exactly one sixtieth of a second per frame, renders it at 4K and films it down to 1080p through
its own WebGL camera (motion blur, tilt-shift, bloom, light rays, grain, colour grade). Each of the 47 cuts lands on a
beat of an original 100 BPM score, and the soundtrack is the game's own audio engine rendered offline, with every
in-game sound replayed at the frame where it happened.

```bash
npx tsx tools/trailer/render.ts --final --all --jobs 3   # film every cut, lossless
npx tsx tools/trailer/audio/render-audio.ts              # score, game sound, ambience and mix
npx tsx tools/trailer/assemble.ts all                    # check, encode, quality control
```

It needs `ffmpeg` on the PATH, Edge or Chrome, and about 30 GB of disk.

## How the project is laid out

```
src/core/       contracts and content schemas (the source of truth)
src/kernel/     events, stores, actions, clock, saves, input, boot, frame loop
src/engine/     WebGL2 renderer, sprite atlas, audio synth, world model and view, UI toolkit, effects, atmosphere
src/net/        co-op transport and replication (client)       server/   relay and production host (Node, ws)
relay-worker/   the same relay for Cloudflare Workers, which serves co-op for the hosted page
src/systems/    gameplay systems (farming, villagers, quests, rites, depths, fishing, ...), one folder each
src/content/    data: items, crops, maps, villagers, dialogue, quests, sound effects, music ...
src/art/        pixel art drawn in code (*.art.ts), the palette and the art kit
tools/          screenshots, validator, map and art previews, atlas baker, health check, smoke test, trailer
dev/            developer pages (sprite browser, audio audition, render, UI and effects sandboxes)
docs/           design bibles, architecture and guides          tests/   integration and QA suites
```

About 240,000 lines of TypeScript. Where to read next:

| | |
|---|---|
| [docs/PLAYING.md](docs/PLAYING.md) | controls, the first five minutes, co-op, phones, saves |
| [docs/HOSTING.md](docs/HOSTING.md) | LAN, internet, static hosting, where saves live, privacy |
| [docs/DEVELOPING.md](docs/DEVELOPING.md) | commands, tools, adding content, conventions |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/MODULES.md](docs/MODULES.md) | how the pieces fit, and every module's README |
| [docs/GDD.md](docs/GDD.md) · [docs/ART_BIBLE.md](docs/ART_BIBLE.md) | the game design and the art direction |
| [docs/design/](docs/design) | the long bibles: lore, the cast, the story, the economy, the depths, crafting |

## Status

This is version 0.1.0, the first public release. It is a large, playable game, and it has not yet had many hours
of people playing it, so expect rough edges.

What the health check verifies (`npm run check`, which writes [docs/STATUS.md](docs/STATUS.md)):

- The typecheck is clean and the test suite passes.
- A production build boots to the title with no console errors; a new game reaches the farm; walking, the menu,
  saving, quitting and continuing work; every shipped map loads without missing sprites or sounds; and a two-browser
  co-op session replicates what the host places.
- The game makes no network requests outside its own address until you host or join a co-op game, which uses the
  relay and, for direct connections, a STUN server ([docs/HOSTING.md §5](docs/HOSTING.md#5-privacy)). No analytics,
  no accounts, no ads.

Known limitations:

- Balance and pacing have been tested mostly by simulation. Open findings from the play-feel passes: too many
  pop-up notes on the first morning, an opening scene that runs long, and quick taps on chargeable tools feeling
  slow ([docs/qa/feel.md](docs/qa/feel.md), [docs/design/integration_report.md](docs/design/integration_report.md)).
- The `tests/qa` suites simulate whole fights and seasons against real timers and can fail on a busy machine; run
  them on their own.
- Co-op has no accounts or passwords: anyone with your room code can join, and with direct connections on (the
  default) the players of a room can see each other's network address. Direct connections have been tested between
  browsers on one machine and one network; how often two home networks connect directly, and what happens when
  they cannot, is only as good as WebRTC without a TURN server: those links stay on the relay.
- The hosted relay runs on a free plan with a daily limit, and answers some Australian connections from Singapore.
- Saves live only in the browser that made them. Export them to keep a copy.

Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## How it was made

Lantern & Loam was designed and built by a team of AI agents orchestrated by Claude, working in parallel in one
working tree and directed by the repository owner. [docs/AGENT_GUIDE.md](docs/AGENT_GUIDE.md) is the rulebook they
worked under, and the bibles in [docs/design/](docs/design) are what they wrote before and during the build. The
trailer was made the same way.

It is an original game. The places, people, stories, art and music were invented for it, and the agents' first
rule of content was to copy nothing from any existing game.

## Contributing

Issues and pull requests are welcome. [docs/DEVELOPING.md](docs/DEVELOPING.md) has the commands and conventions;
`npm run check` is the bar a change should clear.

## Licence

[MIT](LICENSE). It covers the code and everything generated from it: the art, the music, the maps and the writing.
Third-party tools used during development are listed in [CREDITS.md](CREDITS.md).
