# systems/soundscape — who plays which sound (system id `soundscape`, owner audio-wiring)

Event-driven audio glue. Runs on EVERY client, holds no gameplay state (per-client cosmetic `Local` in a WeakMap).
It reacts to gameplay events, `world.onChange` ops and the local player, plays catalogue sounds
(src/engine/audio/CATALOGUE.md), pushes music overrides and plays stingers over the music. Authority-only events at a
world position play positional sfx (the engine mirrors them to guests); everything else is `local: true`.
Music direction (the BASE track: place × phase × weather) lives in src/engine/atmosphere/sound.ts.

## API
```ts
import { voiceFor, monsterFamily, hitSfx, machineSfx, weaponSwing, animalCall, coinSfx } from '@/systems/soundscape/families';
ui.say({ speaker, text, voice: voiceFor(npcDef) });          // npc/talk.ts does this for all 28 villagers
game.audio.sfx(machineSfx(obj.type, 'start'), { x, y, mapId });
const s = game.systems.get('soundscape'); s.tap(true); s.tapper?.rates();   // record every audio call (mix tools)
```
Console: `soundscape [tap|stop|rates|spam|stack|stats]`. URL `?audiotap=1` starts the tap at boot.
Music override keys in use (`audioExt(game).pushMusic(id, { key })`): `cutscene` (cutscenes stage), `festival`,
`boss`, `heart`. Push your own key; never call `music()` from gameplay code (that is the director's base track).

## What this system plays
| source | sound |
|---|---|
| quest:started / progress / completed | `quest.start` · `quest.progress` (pitch climbs) · stinger `sting.quest` |
| `skills.fan.seq` of the local player (replicated store: guests too) / skill:perk | stinger `sting.levelup` (the mirrored `level.up` stays) · `perk.choose` |
| guests: a letter turns `read` in the replicated `mail` store | re-emits `mail:read` locally, so the story's letter beat (`letter` music) and guide targets fire on guests |
| before 11:00, a ripe crop within ~2 tiles (once per crop per day) | `fx` sparkle + one soft `crop.ready` per poll |
| animals near you whose ranching mood is lonely / hungry / cold | `animal.sad` instead of their call (60 %) |
| almanac:new / milestone 100 % · lore:found · save:written (manual) | `almanac.entry` · `achievement` · `ui.unfold` · `ui.save` |
| money:change > 0 (no screen open) | `coin.small|medium|large` by amount |
| item:gain (local) | `item.get.key` (key items) · `item.get.rare` (gems, artifacts) · `item.get` (quest/mail/gift rewards) |
| item:eaten · item:crafted cook / brew | `energy.restore` · `cook.chop sizzle stir lid steam done` · `kettle.boil` + `tea.pour` |
| crop:harvested quality > 0 · crop dies (obj~ dead) | `harvest.quality` (positional) · `crop.wither` |
| animal:product · animals near you · npc:gifted dislike/hate | species call · calls / `animal.eat` · `heart.down` |
| monsters (ent~ st/mk, every client) | `monster.<family>.alert|windup|attack|idle`, `telegraph.tick` ×3 for lobbed shots, `projectile.impact` |
| bosses | st `intro` → push `boss` music · `phase` → `boss.phase` · `windup` → `telegraph.warn` · gone → pop + `boss.victory` |
| local player | `player.heartbeat` under 25 % health · `energy.low` / `energy.empty` · `buff.gain` / `buff.end` · `player.faint` |
| letters (quests `unread()`) | `mail.arrive` · `mail.open` |
| festival:start / end (+ calendar check) | push `festival` / `festival.night` / `festival.winter` on the venue, `festival.cheer` + `bell.hand`, claps |
| heart scenes (`*.h2`, `romance.*`) without music | push `heart` |
| map:enter | `mine.enter` (into the Stair) · `mist.part` (Spirit Glade) · `banner.in/out` (outdoor areas) |
| day:end · 06:00 | stinger `sting.dayend` · `bell.shrine` down the mountain |
| rite:relit | stinger `sting.relit` |
| running flumes · working machines near you | `flume.tick` · `machine.start.<family>` (soft) |
| world sprinkles (`sprinkles.ts`) | birds, heron, owl, cicada, fireflies, frogs, hot-spring bubbles, ferry creak, spirit motes, cave drips, Tobin's chimes, the well winch, crows |

Call sites changed elsewhere (one line each): see the audio-wiring report; families are imported by combat (hits,
deaths), crafting (machine families), npc (voices).

## Villager voices (`families.ts`)
| voice | villagers |
|---|---|
| `voice.child` / `voice.high` | juno / pim |
| `voice.elder` | oriel, posy, stellan |
| `voice.gruff` | bram, garrick, hale |
| `voice.low` | dorian, hollis, kesh |
| `voice.calm` | anselm, maren, ysolde |
| `voice.warm` | berto, maribel, odessa, tobin |
| `voice.bright` | fen, ilka, nessa, thessaly, wren |
| `voice.soft` | linnet, lune, sorrel |
| `voice.mysterious` | sable, yew |

## Map → music (atmosphere `sound.ts`; outdoors: one pass, then 30-90 s of ambience only)
| where | dawn (06:00-07:30 fair) | day | dusk (lantern hour) | night | rain (day) |
|---|---|---|---|---|---|
| farm, terrace_road, paddies, other outdoor | `dawn` | `<season>.day` | `dusk` + `lanterns_lit` | `night` | `rain` (standalone) |
| kettlewick | `dawn` | `village` | `dusk` | `night` | `village` + rain layer |
| cedarhush, whisperstalk, spirit_glade, hollow_stair | `dawn` | `forest` | `dusk` | `night` | `forest` + rain |
| mirror_tarn / high_pasture / steamrest / cloudgate, shrine_ruins | `dawn` | `lake` / `pasture` / `springs` / `pass` | `dusk` | `night` | own track |
| interiors with `MapDef.music` | that track, all day, no rests | | | | |
| (director) | reads the clock live, applies a change only after it holds for two ticks (~0.5 s), lifts ambience ×1.18 during rests | | | | |
| interiors by id: teahouse, inn, archive, school, elder_hall, shrine, lodge, smithy/carpenter/apothecary/pantry/fishmonger (`shop`), ferry_hut (`lake`), pasture_hut (`pasture`), ranger_cabin (`forest`), lamp_loft (`dusk`) | | | | | |
| homes, farm buildings | outdoor score continues inside, no rests; `rain` on rainy days | | | | |
| `depths:<n>` | `depths_cellars galleries vaults seams embers deep` by biome (rests 15-40 s) | | | | |
Overrides: `festival*`, `boss`/`boss.victory`, `warden` (awakenings), `heart`, `letter`/`credits`/`dusk`... (story
cutscenes), `title` (title screen). Ambience: `birds.<season>`, crickets/frogs/owls by night and place, `rain.roof`
indoors, `cave.<family>` by biome, `lake`/`hotspring`/`stream` by water, wind by weather and altitude, `teahouse`/`inn`
murmur with the villagers in the room, `festival` crowd on the venue.

## Verify
```sh
npx vitest run src/systems/soundscape src/engine/audio src/engine/atmosphere
npx vite-node dev/audio/wiring-coverage.ts -- --list          # referenced vs unreferenced sfx ids
MSYS_NO_PATHCONV=1 npm run shot -- --page dev/audio/wiring.html --script dev/audio/wiring-mix.ts --timeout 900000
MSYS_NO_PATHCONV=1 npm run shot -- --script dev/audio/wiring-play.ts --timeout 1500000   # PLAY=depths|week
```
Outputs in `.scratch/audio-wiring/`: scene WAVs (+ `.stem.wav` = songs only), `mix-report.md`, `play-*.md` rate tables.
