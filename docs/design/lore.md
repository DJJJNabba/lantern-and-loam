# Lantern & Loam — World Bible

> Owner: `lore`. This is the reference for everyone who writes, maps, draws or designs anything set on the Grandmother.
> It expands GDD §3.4. Where this file and the GDD disagree, the GDD wins and this file should be fixed.
> Everything here is original to this project. In-game texts written from this bible live in `src/content/lore/`.

## Contents

0. [How to use this file](#0-how-to-use-this-file) and [Canon at a glance](#canon-at-a-glance)
1. [The Grandmother](#1-the-grandmother) — the mountain, the nine steps, climate, mist, the Hushwater, how terraces hold water
2. [The Hollen, the terrace-builders](#2-the-hollen-the-terrace-builders) — life, craft, symbols, fate
3. [Timeline](#3-timeline) — from the First Cutting to the year the game begins
4. [The Wardens and the Nine Lanterns](#4-the-wardens-and-the-nine-lanterns)
5. [Mist](#5-mist) — folk belief, spirit paths, mistmotes, the mist-readers
6. [Kettlewick](#6-kettlewick) — founding, families, trades, customs, food, tea, games, sayings, superstitions, dusk
7. [Gazetteer](#7-gazetteer) — every place, with named landmarks and points of interest
8. [The calendar](#8-the-calendar) — seasons and the eight festivals
9. [Flora and fauna](#9-flora-and-fauna) — plants, fish and their stories, creatures of the Depths
10. [The Hollow Stair](#10-the-hollow-stair) — what each biome was for, the truth at the bottom, the finale
11. [Ottilie Lark, your grandmother](#11-ottilie-lark-your-grandmother) — her life, her farm, Posy, her letters
12. [Open mysteries and quest hooks](#12-open-mysteries-and-quest-hooks)
13. [Naming guide](#13-naming-guide)
14. [Glossary](#14-glossary)
15. [Index of in-game lore texts](#15-index-of-in-game-lore-texts)

---

## 0. How to use this file

- **Map makers:** §1 (where things are relative to each other), §7 (landmarks with sign text), §10 (Depths dressing).
- **Dialogue writers:** §6 (sayings, manners, gossip material), §4 (what villagers say of each Warden), §11.
- **Quest designers:** §12 (hooks), §4 (awakening scenes and boons), §8 (festival rituals).
- **Artists:** §4 (Warden looks and lantern designs), §2 (Hollen marks), §7 (landmarks).
- **Item writers:** §9 (plants, fish), §6.8 (tea), §6.7 (food), §13 (naming).

Rules of thumb for the whole world:
1. **Nobody is a villain.** The lanterns went dark because people left and people aged, not because of a curse,
   a cult or a crime. The Wardens are not angry. *They are waiting.* That line is the heart of the game.
2. **Old, not ancient-evil.** The Hollen were ordinary people who were very good at walls. Their ruins are kitchens,
   cisterns and stairs, not temples to dark gods.
3. **Specific beats grand.** A named well with a chipped lip is better than "an ancient well of power".
4. **Magic is quiet.** Spirits glow, mist remembers, a lantern lit is a promise kept. No fireballs, no prophecies,
   no chosen one. The player is simply the person who came back.

### Canon at a glance

| Fact | Canon |
|---|---|
| Mountain | **The Grandmother.** Old Hollen name: *Amaru* ("the one who holds"). |
| Year the game starts | **Year 1204 of the Stair** (years counted from the First Cutting). Villagers rarely say the number. |
| The terrace-builders | **The Hollen.** Villagers mostly say "the builders" or "the old hands". Not vanished: their descendants *are* Kettlewick. |
| Why "Hollow Stair" | Folk-corruption of **Hollen Stair**. Dorian is the first in generations to notice. |
| The river | **The Hushwater**, from the Hushwell under Cloudgate down to the lowlands. |
| Lowland city | **Ostry**, four days down-river by cart, one by the old ropeway when it ran. |
| Steps | Nine broad steps, **counted from the top**: First Step = Cloudgate summit, Ninth Step = the farm. |
| Lanterns | Nine, **numbered by the verse order of the Kindling Song**, not by height (Loam is first, Moon is ninth). |
| "The Ninth Lantern" | The **Moon Lantern** on Cloudgate. By custom it is kept by whoever farms the Ninth Step: *"the lowest step keeps the highest light."* |
| Grandmother | **Ottilie Lark**, "Tilly" to Posy. Died in Stillsnow 1203, aged 81. Kept the Loam and Moon lanterns. |
| Order lanterns went dark | Herd 1163 · Stone 1171 · Hearth 1176 · Stream 1180 · Grove 1184 · Craft 1188 · Leaf 1191 · Loam 1196 · Moon 1199 |
| What lanterns burn | **Tea-seed oil** on a wick of twisted mistgrass, behind panes of mistglass. Fed at each new moon. |
| The Ninefold Ring | Nine knee-high **witness lanterns** around the crane in Kettlewick square, one per Warden. Each kindles itself when its great lantern is relit. The village's visible progress bar. |
| The Firstflame | The ember of the very first kindling, kept burning in the Sleeping Deep. It is needed to light the Moon Lantern. |
| Mist | The Grandmother's breath. Gentle when the Wardens are awake, heavy and cold when they sleep. |
| Currency | **Chimes**: pierced brass discs on cord. A cord of a hundred is a "string". |

---

## 1. The Grandmother

### 1.1 Shape and silhouette

The Grandmother is a broad, old, rounded mountain, not a jagged one. From the lowlands she looks like a woman sitting
with her knees drawn up and a shawl over her shoulders: the long eastern ridge is the shawl, the Cloudgate saddle is the
bowed head, and the terraces are the folds of her skirt spilling down to the river. Children in Ostry are told
"the Grandmother is sitting up tonight" when cloud hangs on the summit.

- **Aspect:** the terraces face **south-south-west**. Mornings are misty and shaded; afternoons are warm and gold.
- **Height:** roughly a day's steady climb from the farm to the summit for a fit walker; Kettlewick is an hour up the
  Switchback from the farm.
- **Rock:** a grey-violet granite (the `stone` ramp) with seams of slate, shot through lower down with soft
  limestone, which is why the Hollow Stair is full of water.
- **Soil:** dark, crumbly, almost black on the lower steps (centuries of Hollen compost), thinning to stony brown
  above Mirror Tarn and to turf and lichen on the high steps.

### 1.2 The nine steps

"Step" means two things: the small terraces of any field, and the **nine great steps** of the mountain itself —
broad shelves where the slope eases and the Hollen built. The nine are counted **from the top down**, the way water
falls. ("Steps are counted as water goes; lanterns are counted as people sing.")

| Step | Name (village) | Places on it | Lantern | Character |
|---|---|---|---|---|
| 1st | **The Crown** | Cloudgate Pass | Moon (Hush) | Above the clouds. Snow nine months a year. Thin air, enormous sky, utter quiet. |
| 2nd | **The High Shelf** | High Pasture, the upper meadow | Herd (Tuft) | Windy turf, wildflowers, boulders, goat-bells. Treeless but for wind-bent pines. |
| 3rd | **The Warm Step** | Steamrest Springs and the Inn | Hearth (Oben) | Hot pools in black rock, sulphur-sweet air, snow that melts as it lands near the water. |
| 4th | **Stonebrow** | Hollow Stair mouth, Delvers' Lodge | Stone (Dolm) | Cliffs, scree, spoil heaps, iron-stained streams. The mountain's workshop. |
| 5th | **The Tarn Step** | Mirror Tarn, its island and far shore | Stream (Sill) | A wide still lake in a bowl, ringed by birch and reeds. The Long Pour falls from its lip. |
| 6th | **The Green Step** | Cedarhush, the Spirit Glade | Grove (Russet) | Deep cedar forest, moss, ferns. Dim even at noon. Spirit paths in mist. |
| 7th | **The Kettle Step** | Kettlewick, Lantern Shrine, Whisperstalk Grove | Craft (Vesper) | The village at the river's bend; shrine above; bamboo grove to the east. |
| 8th | **The Long Step** | The Switchback, Reed's Commons | Leaf (Pekoe) | The steepest drop, tamed by the zig-zag road; wild tea; river flats and paddies at its foot. |
| 9th | **The Ninth Step** | Ninth Step Farm | Loam (Brumble) | Lowest and widest. The first step ever cut. Sunny below, misty above. |

Below the Ninth Step the mountain becomes foothills — "the Skirts" — and then the lowland plain and the road to Ostry.

### 1.3 Climate and mist

- **Mistbloom (spring):** cool, wet, the mistiest season. Fog lies in the paddies at dawn and lifts by mid-morning.
  Late frosts are the farmer's fear. Mistblossom flowers on the 3rd–6th steps in the second half of the month.
- **Highsun (summer):** warm and humid below, mild above. Afternoon thunderstorms roll down from Cloudgate and are gone
  in an hour. Fireflies in the paddies. The upper farm step stays cool and misty in the mornings: the tea loves it.
- **Lanternfall (autumn):** clear, crisp days and cold nights. The clearest views of the year: from the farm you can
  see Ostry's smoke on the horizon. Maples on the Green Step go red; persimmons hang on bare branches.
- **Stillsnow (winter):** snow on every step above Mirror Tarn all season, and on the lower steps most of it. The
  Hushwater runs under ice at the tarn. Days are short and blue. Steam from Steamrest can be seen from the village.

**Mist** comes in three kinds, and villagers name them:
- **Valley mist** (*low-lie*): rises from the river and paddies at dawn, sits in the lower steps. Harmless, wet.
- **Mountain mist** (*the Grandmother's breath*): rolls *down* from Cloudgate, thick and silver, sometimes for a whole
  day. This is the mist that opens spirit paths and brings mistmotes. Tea loves it.
- **Cold mist** (*the grey*): heavy, still, chilling mist that has become more common since the lanterns went dark.
  It scalds tender leaves and makes people irritable. Waking the Wardens gradually turns the grey back into breath.

### 1.4 The Hushwater

The Hushwater is the spine of the valley. Follow it from the top:

1. **The Hushwell** — a spring in a cleft just below the Cloudgate saddle, rimmed with ice even in summer. The Hollen
   cut a basin for it shaped like a cupped hand. The water is so cold it "rings" in a cup.
2. **The Bellbrook** — the young stream crossing High Pasture, loud over stones. Bram's goats drink here; their bells
   and the brook are the sound of the Second Step.
3. **The Warm Join** — below Steamrest, a hot side-spring (the *Kettle Vein*) joins the Bellbrook. For a hundred paces
   the water steams in winter. Old women soak sore feet here.
4. **The Drop at Stonebrow** — the stream runs past the Hollow Stair mouth; a Hollen sluice once diverted part of it
   into the Stair to fill the Drip Galleries' cisterns. The sluice gate is rusted half-open.
5. **Mirror Tarn** — the stream fills the tarn. The water is still enough to reflect Cloudgate perfectly on windless
   mornings, which is where the name comes from.
6. **The Long Pour** — the tarn spills over a granite lip and falls in three stages through Cedarhush.
7. **The Kettle** — at Kettlewick the river swings in a tight round bend (the Kettle) around the village square. Three
   bridges cross it here.
8. **The Ladder Rapids** — beside the Switchback the river descends in short white steps; the Hollen lined the banks
   with stone so it could not eat the road.
9. **The Flats** — at the foot of the Long Step the river slows and spreads; the Hollen channelled it into Reed's
   Commons' paddies. Herons fish here.
10. **Past the Ninth Step** — the river runs along the farm's western edge (the farm's own water is the **Ninth
    Spring**, which rises on the farm's middle step and joins the river below the pond).
11. **The Skirts and the lowlands** — wide, brown, slow, joining the great lowland river that runs past Ostry.

### 1.5 How the terraces hold water

This matters to the farm's flume mechanic and to every wall Ilka builds.

- **The wall:** every terrace is held by a **dry-stone retaining wall** — no mortar — that leans slightly back into the
  hill (*the batter*: "a hand's width back for every arm's length up"). Big stones at the bottom (*footers*), long stones
  set deep into the bank every so often (*throughs*), small stones packed behind (*hearting*), flat stones on top
  (*copes*). Water drains *through* a dry wall, which is why it doesn't burst.
- **The bed:** behind the wall, layers: rubble at the bottom for drainage, then clay (*the puddle*) to hold water on paddy
  steps, then the dark topsoil.
- **The flow:** water enters at the top of a step, travels along it, and leaves through a **notch** in the wall to the
  step below. Each step's water is the next step's water. A Hollen saying: *"Every field drinks from the one above and
  waters the one below."*
- **Flumes:** where a spring is in the wrong place, water is carried in split-bamboo **flumes** on forked stakes, or in
  stone **runnels** cut into the tops of walls. The Hollen ran flumes like threads across the whole mountain.
- **Paddies** need a clay puddle and a level floor; **tea** wants the opposite — a sloping, well-drained step in mist.
  That is why the Ninth Step Farm has paddies on its middle step (spring-fed) and tea on its upper step (misty).
- **When walls fail:** a bulge (*a belly*) appears first, then the wall slumps and the soil behind slides out. Unkept
  walls fail in about one human lifetime. Most of the walls on the upper farm steps fell in the last thirty years.

---

## 2. The Hollen, the terrace-builders

### 2.1 Who they were

The Hollen came up the river from the lowlands about twelve hundred years ago, a few hundred people fleeing floods
on the plain. They were farmers who had learned the hard way that low ground drowns. They climbed until the land stopped
flooding and started cutting steps. Their name for themselves, *Hollen*, means roughly "those who hold" — the same root
as their name for the mountain, *Amaru*, "the one who holds". Hollen held walls; the mountain held them.

They are not a lost race. Over centuries their speech softened into the village dialect, their craft became the trades
of Kettlewick, and their families took the surnames we know. Stellan Brandt is as much a Hollen as anyone who ever lived;
he just doesn't say "Amaru" when he means the mountain. When villagers say "the builders" they mean their own
great-great-many-times-grandparents, and they say it with the fond exasperation people use for ancestors who left them
a great deal of work.

### 2.2 How they lived

- **Houses:** long, low **step-houses** built against the back wall of a terrace so the hill is the house's north wall.
  Thick stone, deep thatch or slate roofs, a single long hearth down the middle, sleeping platforms above the animals.
  Ruins of step-houses are on the farm's upper step, in the Lantern Shrine grounds, and on the Tarn's far shore.
- **Work:** everyone walled. A child's first job was carrying hearting stones in a basket; an elder's last job was
  choosing copes, because choosing a good cope takes a lifetime of looking.
- **Food:** rice, millet, beans, greens, pickles, mushrooms, river fish, goat milk, honey, and tea, which they drank
  thick and salted with butter in winter and thin and green in spring.
- **Counting:** in threes and nines. Three walls make a step's "hand"; nine hands make a field. Things that came in nines
  were lucky; things that came in eights were "waiting for one more".
- **Governance:** a council of keepers (one per lantern) met at the Kindling each year. The keeper of the Moon Lantern
  spoke last and broke ties. The village reeve (Elder Oriel's office) descends from the council's speaker.
- **Death:** the Hollen dried the bones of their dead and laid them in **step-niches** in the walls they had built, so
  that every old wall holds someone who built it. This is spoken of fondly, not fearfully — "Granddad's in the wall,
  mind your boots" — and it is why villagers pat old walls when they pass. (Keep this offscreen and gentle: niches are
  sealed with a flat stone carved with a single dot. Never show bones.)

### 2.3 Their craft

**Dry-stone walling.** The Hollen believed a wall is a conversation between stones: each stone must touch at least
three others, and no joint should run straight up through two courses ("one over two, two over one"). Their best walls
are still standing after a thousand years. Their masons' marks are small spirals chiselled on through-stones.

**Flumes and runnels.** Bamboo flumes for temporary water, stone runnels for permanent. They cut **runnel-stones** —
long granite troughs with a carved lip at each end so they lock together. Some runnel-stones are carved with a heron
at the head, to show which way water should go.

**Lanterns.** The Nine Lanterns are stone: a base (*the foot*), a shaft (*the stem*), a fire-box with mistglass panes
(*the heart*), and a roof (*the hat*). Each Warden's lantern has a distinct hat and foot (see §4). Lanterns burned
**tea-seed oil** — the Hollen pressed oil from camellia seed, so tea gave both the drink and the light — on wicks of
twisted mistgrass. A full fire-box burns a month. Oil is added at each new moon; the offering stone below the lantern
receives the season's gifts.

**Mistglass.** Pale, cloudy crystal found in the Mistglass Seams. It glows faintly by itself in mist and diffuses
flame into a soft, wide halo that carries far through fog. A lantern with mistglass panes "can be seen by spirits".

**Wickcraft.** The Hollen word for making things that give light: lanterns, candles, wicks, rush-lights, oil. Lune
Tarrow is the last trained wickwright on the mountain.

### 2.4 Their symbols

| Mark | Look | Meaning |
|---|---|---|
| **The nine-dot** | Three rows of three dots | The Nine Lanterns; the bargain; "we are here". A filled dot = a lit lantern, a ring = a dark one. Keepers scratched the current state on doorposts. |
| **The spiral** | A line coiling inward or outward | Water and time. **Inward** (clockwise in): going down, into the Stair, into the past. **Outward**: rising, mist, the future, growth. |
| **Dot-in-spiral** | A single dot at the heart of a spiral | "A light in the mist" — keep going, someone is waiting. Found at turns of spirit paths and above doors. |
| **The step** | A zig-zag of three or nine teeth | A terrace; a field; a family's land. Boundary stones carry a step-mark with notches showing which family. |
| **The open hand** | A cupped hand, palm up | Water source. Carved above springs and wells. The Hushwell basin is shaped like one. |
| **The bent line** | A short line bent like a knee | "Rest here." Benches, shelters, waystones. |
| **The nine-ring** | Nine dots in a circle | The Kindling; a gathering; Long Night. Carved on the Ninefold Ring and the Kindling Stone. |

Hollen **inscriptions** are written in rows of these marks plus a few dozen syllable signs (*knotmarks*), read
left-to-right then right-to-left alternately ("as you plough"). Dorian reads them slowly; Sister Yew reads the common
ones by heart; Stellan can read only masons' marks and pretends otherwise.

### 2.5 What happened to them

Nothing happened to them. They became Kettlewick. What faded was the *scale*: at their height (around the 500s of the
Stair) perhaps four thousand people lived on the nine steps, and every lantern had a keeper's family. As the lowland
plain was drained and Ostry grew, the young went down to the city, generation after generation, a few at a time.
Kettlewick today has fewer than a hundred souls. The lanterns did not need many people — but they needed *someone*,
every month, forever, and in the end there was no one young enough at the top of the mountain.

### 2.6 What they left in the Hollow Stair

The Hollen dug the Stair as a cellar and kept digging for nearly five hundred years. It is their attic, their larder, their
cistern, their quarry, their forge, their archive, and at the bottom, their promise. See §10.

---

## 3. Timeline

Dates are **years of the Stair** (Y.S.), counted from the First Cutting. Before the 900s dates are approximate,
reconstructed by Dorian and earlier archivists from inscriptions and the Lantern Ledger.

| Year | Event |
|---|---|
| before | The Grandmother is wild. Mist, forest, and nine great animal spirits who keep the mountain's water, soil and air in balance without anyone noticing. |
| **0** | **The First Cutting.** Hollen refugees from the drowned plain cut the first wall on the Ninth Step beside a spring (the Ninth Spring). The first stone, the **Footstone**, still sits in the farm's lowest wall, marked with a single deep spiral. |
| 3 | A hard winter. The Hollen meet **Brumble** when the Loam Toad surfaces from the frozen ground beside their dying seed beds and sits on them until they thaw. The first bargain: soil kept sweet in return for the **ninth furrow** left fallow. |
| 5–40 | **The Meetings.** Climbing higher, the Hollen meet each Warden in turn (stories in `src/content/lore` and §4). Each bargain is sealed with a lantern. |
| 41 | **The First Kindling.** All nine lanterns are lit on the longest night. Hush the Snow Owl comes down from Cloudgate for the only time anyone records. The first keeper of the Moon Lantern is the Ninth Step's farmer — hence the custom. The **Firstflame** is taken down into the new cellar. |
| 60 | The cellar under Stonebrow becomes a stair. The **Root Cellars** are dug. |
| c. 90 | **Kettlewick founded** at the Kettle bend; the first teahouse is a single kettle hung over a fire at the crossing for travellers. The Lantern Shrine hall is built above it. |
| c. 150 | The Switchback road cut. Wild tea from the Mother Bushes planted along it. |
| c. 200 | The **Drip Galleries** cisterns built; the Stonebrow sluice. |
| c. 280 | The **Lantern Vaults** carved. The Hall of Keepers' Names begun. |
| c. 400 | Mistglass discovered; the **Mistglass Seams** worked. Lantern panes replaced with mistglass. |
| c. 500 | The height of the Hollen: about four thousand people on the nine steps. The **Ember Roots** forges lit. Steamrest's bathhouse terraces built. |
| c. 520 | **The Sealing.** A delve breaks into the Sleeping Deep and the lowest galleries flood. Dolm, the Delving Badger, closes the Sleeping Deep (floors 51–60) behind the **Deep Door**, which opens only for "one who has woken me". As long as his lantern never goes out, no one can — and it does not go out for 650 years. The Firstflame lies beyond. Separately, **Dolm's Gates** at floor 31 stand open only while the Stone Lantern burns. |
| c. 610 | The **Year of Two Floods**: the lowland plain floods twice; refugees climb the mountain as the Hollen once did and are taken in. Many lowland names (Finch, Pike) date from this. |
| c. 700 | Lowland road and trade. Kettlewick tea first sold in Ostry. The plain is slowly drained. |
| c. 850 | The Hollen speech is now spoken only in rites. Families take trade-names: Hask, Brandt, Wick, Crane, Tarrow, Quince, Orlo, Thane. |
| 912 | **The Kettle & Crane** teahouse founded by Ysembre Crane. The tea grading words (kitchen, guest, festival, lantern) date from her ledgers. |
| c. 1000 | The plain fully drained; Ostry becomes a city. The Leaving begins as a trickle. |
| 1068 | **The ropeway** built from the Switchback station to the Skirts, carrying tea chests down and salt, iron and letters up. Its golden age is the next hundred years. |
| 1120 | The Delvers' Guild at its height: thirty delvers at the Lodge. |
| 1122 | **Ottilie Lark** born on Ninth Step Farm. |
| 1124 | Posy Wick born in Kettlewick. |
| 1139 | Ottilie and Posy, aged 17 and 15, tie for first place at First Flush. Neither has ever agreed who really won. |
| 1146 | Ottilie becomes keeper of the Loam and Moon lanterns when her father's lungs fail him on the climb. |
| 1150s | The Leaving quickens. Schools in Ostry, wages in Ostry, mill chimneys on the plain (seen from the farm on clear days as threads of smoke). |
| 1163 | **The Herd Lantern goes dark** — the last high-herding family, the Ambersides, sell their flock and move to Ostry. Within three winters the upper meadow is lost in cloud. |
| 1171 | **The Splitting Winter.** A storm snaps the ropeway cable. The Delvers' Guild dissolves. Garrick Stonehand, last keeper of the **Stone Lantern**, has kept it alone for years; that winter a fall in the Drip Galleries breaks his knee. **The Stone Lantern goes dark**; Dolm's Gates at floor 31 grind shut. |
| 1176 | **The Hearth Lantern goes dark.** Steamrest cools over two winters. The bathhouse closes. The inn nearly does. |
| 1180 | **The Stream Lantern goes dark** after its keeper, old Corwin Orlo, moves down to his daughter in Ostry. That autumn the tarn grows a slow current that was never there before, and the ferry, holed on a rock it had passed a thousand times, sinks at the dock. |
| 1184 | **The Grove Lantern goes dark.** Its keepers, the Marrow rangers, are down to one; Hollis's predecessor fails to find heirs. Spirit paths close. |
| 1188 | **The Craft Lantern goes dark** when Amsel Tarrow, lamplighter and great-aunt of Lune, dies at ninety. Lune is a child. The paper of the Moth's lantern is never renewed. The Night Market ends. |
| 1191 | **The Leaf Lantern goes dark.** Posy Wick, its keeper, breaks her hip on the Switchback and cannot climb to the Mother Bushes. She has never forgiven herself. |
| 1196 | **The Loam Lantern goes dark.** Ottilie, now 74, chooses to spend her strength on the Moon Lantern. The glasshouse roof falls the next winter. |
| 1199 | **The Moon Lantern goes dark.** Ottilie, 77, climbs to Cloudgate for the Long Night Kindling and cannot finish the last switchback. Hollis carries her down. Every lantern is now out. The grey mist begins. |
| 1199–1203 | Ottilie writes letters; plants; teaches Wren to pick; walks to the Ninefold Ring every evening and touches each cold lantern. |
| 1203, Stillsnow | **Ottilie Lark dies** in her sleep at Ninth Step Farm, aged 81. Posy finds her with the kettle still warm. |
| **1204, Mistbloom 1** | **The game begins.** Her grandchild arrives up the Skirts road with her letter. |

---
## 4. The Wardens and the Nine Lanterns

### 4.1 What the Wardens are

The Wardens are the mountain's oldest residents: nine great animal spirits who were keeping the Grandmother's water,
soil and air in balance long before anyone was there to notice. They are not gods and nobody worships them. Villagers
speak of them the way you speak of a much-loved, slightly alarming great-aunt: with respect, with jokes, and with a
place set at the table on feast days.

- **Bodies of light.** Awake, a Warden appears as a large luminous animal drawn in the `spirit` emissive ramp (teal,
  cyan, pale mint) with one accent colour of its own. They are two to four times the size of the real animal. Edges
  soften into mist; the inside of the body holds slow drifting motes. Eyes are the brightest point.
- **They speak**, rarely, in short sentences, in a voice "heard more in the chest than the ear". Text: no quotation
  marks, small caps or italics in-game, never more than two lines at a time. They do not explain themselves.
- **The bargain** with each was the same shape: *the people keep a light burning and a small courtesy observed; the
  Warden keeps one part of the mountain well.* The light is the important half. A lit lantern says "we are awake, you
  are not alone, you may rest your watch for the night". When the light stops, the Warden keeps watch alone, grows
  weary, and lies down to wait. Their sleep is not punishment. It is exhaustion and loneliness.
- **Where they sleep.** Eight of the Wardens' bodies of light lie in the **Wardens' Bed** (Hush sleeps on Cloudgate
  instead — a finale reveal), nine hollows around a round chamber
  in the Sleeping Deep (§10). When a lantern is relit, its Warden rises from its hollow and comes up through the stone to
  its lantern. Delvers in the lower Stair sometimes hear breathing.
- **The order of the lanterns** (1 Loam … 9 Moon) is the order of the verses of the **Kindling Song**, sung at the
  First Kindling, Loam first because the bargain began with soil, Moon last because Hush answers only when the others
  have sung. It is not an order of height or importance.

**The awakening sequence (for all nine — cutscene beats):**
1. The last offering is placed. The offering stone's carved nine-dot glows one dot (the matching position).
2. Silence: wind drops, ambient sound thins, mist thickens slightly around the lantern.
3. The lantern's heart catches by itself — a tiny flame that grows, then the mistglass panes bloom into a big halo.
4. The Warden's **arrival** (unique, below).
5. The Warden **regards the player** for a long beat. One or two lines.
6. The **boon** happens (camera pans to it where possible).
7. In Kettlewick square, the matching **witness lantern** in the Ninefold Ring kindles. A villager notices aloud the
   next day.

### 4.2 The Nine

---

#### 1. Brumble, the Loam Toad — Lantern of Loam

- **Look:** a vast, low, rounded toad the size of a hay cart, with a broad smiling mouth and heavy-lidded eyes. Its
  back is mossy, crusted with tiny luminous seedlings, and patterned with glowing blotches that look exactly like a
  map of fields seen from above. Accent: **warm earth-gold** (`earth.5`/`straw.3`) glowing up from beneath the teal.
- **Temperament:** slow, patient, deeply amused. Brumble tells jokes whose punchlines arrive a season later. Never
  hurries, never worries, fond of worms, mud and anyone who kneels in a field.
- **Domain:** soil, compost, worms, seed-sleep, the thaw, the turning of rot into richness.
- **The bargain:** Brumble keeps the soil sweet and lifts the frost on time; the people leave **the ninth furrow**
  (one row in nine) unplanted each year, "for Brumble to sleep in", and return to the field what the field gave
  (straw, peelings, ash). Old farmers still leave a scrap of ground unplanted in a corner and call it "the toad's bed".
- **Lantern:** squat and wide, barely waist-high, on a round **foot carved as a coiled toad**. Its **hat** is a broad
  flat disc like a lily pad, slightly tilted, with a frog-mouth notch. Location: **Ninth Step Farm**, at the head of the
  middle step beside the **Ninth Spring** source, in a ring of flat stones (`farm` spot `lantern_loam`).
- **Sound:** a low, slow hum like the lowest string of a big instrument heard through a floor; then a wet, pleased
  *glomp*. Footfalls (if it moves) are soft thuds that make nearby plants bounce.
- **Awakening:** the soil of the whole farm steams faintly as if breathing out. Earthworms surface in neat lines. The
  ground in front of the lantern bulges, splits like rising bread, and Brumble pushes up out of the earth, shedding
  glowing soil. It yawns enormously. It looks at the player, then at the ruined glasshouse, and blinks slowly.
  *"Ah. Tilly's one. ... You've her knees, I think. Good for kneeling."* Vines of light race to the glasshouse and the
  frame straightens; panes fill in one by one like ice forming.
- **What its sleep cost:** the soil grew tired — crops smaller, weeds bolder. Frosts came late and left early but
  struck hard in between. The glasshouse roof fell (1197). Worms grew scarce; fishermen complained of the bait.
- **Saying:** *"Brumble's in no hurry, and neither is spring."* (Said to impatient people and seed-planters.)

---

#### 2. Pekoe, the Tea Macaque — Lantern of Leaf

- **Look:** a big, lanky macaque spirit with long silver-gold fur that streams like steam, a round face the deep red
  of a fired tea leaf, bright amber eyes, and a curled tail. Small luminous tea leaves drift off its shoulders. Accent:
  **tea green and red-gold** (`tea.4`, `autumn.4`).
- **Temperament:** curious, picky, mischievous, a connoisseur. Pekoe is the only Warden who steals things (hats,
  cups, a single bun) and always returns them in a slightly better state (the hat with a flower in it, the cup
  rinsed). Insults bad tea openly. Loves children.
- **Domain:** tea, the leaf, taste, the gentle mist on the tea steps, the first flush of spring.
- **The bargain:** Pekoe keeps the tea-mist gentle and the leaves sweet; the people leave **the monkey's share** — the
  first bud plucked at every First Flush is set on the lantern's offering stone, and the first cup of every new tea is
  poured on the ground. (At the teahouse, Madam Ysolde still tips the first pour of each new batch into the drain.
  Wren thinks this is wasteful and does it anyway.)
- **Lantern:** tall and slender, its **hat** shaped like a single curled tea leaf, its **stem** wrapped in carved
  vines, its **foot** carved with three sitting monkeys holding cups. Location: **the Switchback**, on the high bend
  among the **Mother Bushes** — the oldest, wildest tea bushes on the mountain (`terrace_road` spot `lantern_leaf`).
- **Sound:** soft chattering like a pleased crowd far off; the clink of a porcelain lid; a quick inhaled *hoo* of
  appreciation.
- **Awakening:** every bush on the Switchback shivers; the leaves turn their pale undersides up all at once in a
  silver wave. Pekoe drops out of the mist from above, upside down, hanging by its tail from nothing, nose to nose
  with the player. It plucks a leaf, sniffs it, chews, considers. *"Better. Not good. Better."* Then it steals the
  player's cup or hat (cosmetic), and reappears on the lantern hat wearing it, delighted.
- **What its sleep cost:** tea grew harsh and thin; the grey mist scorched tender leaves on the upper steps;
  three cultivars were lost; the First Flush contest dwindled to four entrants.
- **Saying:** *"Leave Pekoe's leaf, or drink your tea sour."*

---

#### 3. Sill, the Grey Heron — Lantern of Stream

- **Look:** an immensely tall, narrow heron made of grey-blue mist and light, legs like reeds, a long dagger beak that
  glints silver, a black crest that trails like ink in water. Stands perfectly still. When it walks the water does not
  ripple. Accent: **cold silver** (`mist.4`, `sky.3`).
- **Temperament:** patient, severe, sparing with words, kind to the young and the clumsy. Sill disapproves of waste and
  of hurry. It has never been seen to eat.
- **Domain:** running and still water, fish, the river's path, rain-to-river, the ferry crossing.
- **The bargain:** Sill keeps the waters clear and the fish returning; the people never net **the middle of the
  river** ("leave the middle open"), and return the **first fish of each season** to the water. Kesh still slips his
  first catch back without a word.
- **Lantern:** a tall, narrow pillar of grey stone on a **foot like a heron's splayed toes**, with a **hat** shaped like
  a folded wing and a crest-stone on top. It stands on the **Lip** of Mirror Tarn, the granite sill where the tarn
  spills into the Long Pour, at the end of a short causeway of stepping stones (`mirror_tarn` spot `lantern_stream`).
- **Sound:** long silence; water dripping from a great height; a single harsh, carrying *kraak* that echoes off the
  tarn walls.
- **Awakening:** the tarn goes utterly still, still enough that the reflected sky looks deeper than the real one. In
  the reflection — not on the surface — a heron is standing beside the player. The player looks up: it is really there.
  It lifts one foot, sets it down, and a single ring spreads across the whole tarn. *"The middle is open again. Good."*
  The current that sank the ferry stills; the sunken ferry's lantern glows under the water.
- **What its sleep cost:** fewer fish, smaller fish, fish in the wrong places; the river silted at the Flats; the tarn
  grew its strange current and the ferry sank (1180), cutting off the far shore and the island.
- **Saying:** *"Stand like Sill and the fish come to you."* (To fidgety children and impatient anglers.)

---

#### 4. Russet, the Cedar Fox — Lantern of Grove

- **Look:** a large, lean fox with a narrow clever face and an enormous single brush of a tail that glows like a torch
  of autumn leaves; as it moves the tail sheds drifting points of light like falling needles. Accent: **rust-orange**
  (`autumn.3`) against the teal.
- **Temperament:** playful, curious, a guide who loves to get you a little bit lost first. Russet never lies but loves
  a riddle and answers questions with better questions. Fond of anyone who walks slowly in the woods.
- **Domain:** forest, forage, mushrooms, paths and the finding and losing of them, spirit paths.
- **The bargain:** Russet keeps the woods generous and the paths open; the people **take one of three** (leave two
  mushrooms for every one picked, two berries for every one eaten) and **walk the spirit paths** in mist at least once
  a season so they do not close.
- **Lantern:** half-swallowed by the roots of **the Listening Cedar**, the eldest tree in Cedarhush, so that the
  stone stem leans and roots grip the **foot**. Its **hat** is ridged like a pinecone. Moss covers the fox carved on the
  foot except for its eyes, which someone keeps cleaning (Hollis) (`cedarhush` spot `lantern_grove`).
- **Sound:** a yip like a kettle just starting to whistle; a quick rustle that comes from the wrong side of you.
- **Awakening:** the mist under the cedars begins to glow in lines, as if someone were drawing paths with a lit stick.
  A fox's laugh comes from behind the player, then from above, then from the lantern itself — Russet is sitting on the
  hat with its tail curled round the stem, which is impossible. *"You came the long way. Everyone worth knowing does."*
  It leaps down and runs off through the trees, and where it runs, the spirit paths light and stay lit.
- **What its sleep cost:** spirit paths closed (1184); the Spirit Glade lost; mushrooms sparse and wormy; people
  got lost in Cedarhush who had walked it all their lives, including Hollis, once, for a whole night.
- **Saying:** *"Russet takes the long way, and gets there first."*

---

#### 5. Oben, the Honey Bear — Lantern of Hearth

- **Look:** a vast, soft, round bear, glowing amber as honey held to the light, with a pale crescent on its chest and
  little bees of light circling its head. Moves like someone who has just eaten well. Accent: **honey amber**
  (`amber.3`), the warmest Warden.
- **Temperament:** generous, sleepy, sociable, greedy in the nicest way. Oben loves food, company, baths and naps.
  Hates eating alone and hates a cold kitchen. The only Warden who has ever been heard to laugh out loud.
- **Domain:** warmth, hearths, hot springs, honey, bees, the shared meal, rest.
- **The bargain:** Oben keeps the springs hot and the hearths drawing well; the people **set a spare bowl** at every
  feast ("Oben's bowl") and never turn a hungry traveller from the door. Berto keeps a spare bowl at every inn table.
- **Lantern:** wide and round, its **heart** set in a stone body shaped like a **beehive skep** with bands carved
  round it; its **hat** is a smooth dome with a little bear curled asleep on top. It sits above the highest hot pool at
  Steamrest, on the **Kettle Stone** (`steamrest` spot `lantern_hearth`).
- **Sound:** a deep contented hum, bees, and the bubble of a pot coming to the boil; a huge, warm sigh.
- **Awakening:** the cold pools begin to smoke, then steam, then bubble. Snow on the rocks slides off in soft wet
  slabs. Oben rises out of the largest pool, streaming light like water, shakes itself (a spray of glowing droplets),
  and sniffs at the player's bag. *"You've been cooking. Good. Sit, sit."* It settles into the water up to its chin with
  a groan of pure comfort.
- **What its sleep cost:** Steamrest cooled (1176–78); the bathhouse closed; bees left the upper steps; hearths smoked
  and drew badly in winter; winters felt longer; people ate alone more.
- **Saying:** *"Oben never eats alone."* (Said when inviting someone to stay for a meal; refusing is rude.)

---

#### 6. Dolm, the Delving Badger — Lantern of Stone

- **Look:** a heavy, broad, low badger, its striped face glowing bright silver-white and the rest of it a deep
  slate-teal, with claws of clear quartz and small, sharp, kind eyes. Its fur looks like layered rock strata. Accent:
  **silver-white** (`silver`, `snow.3`).
- **Temperament:** gruff, blunt, honest, tireless, secretly sentimental about anyone who works hard. Dolm hates waste,
  boasting and greed. Counts things. Approves of good walls.
- **Domain:** stone, ore, gems, the Stair, the mountain's bones, holding the mountain up.
- **The bargain:** Dolm keeps the Stair from falling in and the walls from slumping; delvers **leave a stone for every
  ore taken** ("Dolm's change"), and **never dig upward into a spring**. Old delvers still drop a pebble from their pocket
  at the Stair mouth on the way in. Garrick does it with a flourish and lies about why.
- **Lantern:** cut directly into the cliff face beside the Stair mouth: a deep niche with a carved stone **hat** like
  a jutting brow, a squared **heart**, and a **foot** of three stacked stones that are not carved, but chosen. Iron rings
  are set beside it for delvers to hang their own lanterns (`hollow_stair` spot `lantern_stone`).
- **Sound:** grinding, like a millstone turning slowly; a gruff chuff; pebbles trickling.
- **Awakening:** the ground thumps three times from far below. A seam in the cliff glows, widens, and Dolm shoulders out
  of the solid rock as though it were a curtain, shaking off grit. It sniffs the offering, then the player's hands.
  *"Callused. Good."* From deep inside the Stair comes the grinding of great doors opening (lower Stair unsealed).
- **What its sleep cost:** the lower Stair sealed (1171); rockfalls on the Switchback; walls everywhere slumping faster
  than they should (the farm's upper walls); ore veins thinning near the surface.
- **Saying:** *"Dolm counts every stone you take."* (And its reply: *"...and every one you give back."*)

---

#### 7. Tuft, the Cliff Serow — Lantern of Herd

- **Look:** a compact, deep-chested mountain goat-antelope with short back-curved horns, huge ears, and a thick white
  mane like a cloud caught on a crag. It stands on impossible ledges. Its hooves leave glowing prints that fade slowly.
  Accent: **pale cloud white with indigo** (`snow.2`, `indigo.4`).
- **Temperament:** shy, brave, watchful, solitary, fiercely protective of the young of every herd. Tuft speaks least of
  all the Wardens (except Hush).
- **Domain:** herds, high places, wind, wool and milk, sure footing, the weather on the heights.
- **The bargain:** Tuft keeps the herds healthy and the wind honest; the people **never graze the upper meadow in
  Mistbloom** (so its flowers can seed), and hang **a bell on every lead animal**, so Tuft can count them by ear.
- **Lantern:** tall, thin and slightly tilted on top of **Shepherd's Knuckle**, a fist of rock above High Pasture.
  Its **hat** is a pair of swept-back horns; inside the heart hangs a small bronze **wind-bell** that rings when the
  lantern is lit and the wind blows (`high_pasture` spot `lantern_herd`).
- **Sound:** many distant bells; a sharp whistling snort; wind.
- **Awakening:** the wind drops dead. Every goat on the pasture stops chewing and looks up. A bell rings from the
  cliff above — then glowing hoofprints appear one after another, leaping from crag to crag, straight up into the cloud
  over the upper meadow. Tuft stands on the very top of the Knuckle. It does not speak. It stamps once; the cloud over
  the upper meadow tears open like wool pulled apart, and sunlight pours through.
- **What its sleep cost:** the upper meadow vanished into cold cloud (1163–66); herds dwindled; the wind turned
  wild and sudden, tearing thatch; silk moths would no longer spin on the mountain.
- **Saying:** *"Tuft doesn't look down."* (Encouragement before something frightening.)

---

#### 8. Vesper, the Lantern Moth — Lantern of Craft

- **Look:** a huge soft moth, wings broad as a sail, its wings patterned exactly like painted lantern paper — panels,
  brushstrokes, and two great eye-spots that glow like lit windows at dusk. Feathered antennae, a furry body that sheds
  faint gold dust. Accent: **lantern amber and plum** (`amber.2`, `plum.4`).
- **Temperament:** dreamy, artistic, distractible, delighted by anything handmade, especially things made slightly
  wrong. Vesper's speech wanders and drifts and lands, eventually, on something true.
- **Domain:** craft and makers, the made light, dusk, lamplighters, painters, artisan work, the Night Market.
- **The bargain:** Vesper keeps hands deft and made things lasting, and keeps the dusk gentle; makers **leave one stroke
  unfinished** on everything they make ("Vesper's stroke": a gap in a painted line, a stitch left loose, one bead missing)
  so that the thing can keep growing. Lune leaves a gap in every lantern she paints.
- **Lantern:** the only Warden lantern that **hangs** rather than stands: a tall paper-and-bamboo lantern suspended from
  a stone arch in a clearing deep in **Whisperstalk Grove**. The paper is meant to be renewed and re-painted every year by
  the lamplighter; it has not been since 1188 and hangs in tatters (`whisperstalk` spot `lantern_craft`).
- **Sound:** rustling like pages turned in another room; a tiny glass chime; the whisper of the bamboo, which seems to
  be saying something just too quiet to catch.
- **Awakening:** the torn paper of the lantern mends itself, fibre by fibre, and paints itself with a design no one has
  seen before (it should look like the player's own crafted goods). A thousand tiny moths glow in the bamboo all at once.
  Vesper unfolds from the dark above the arch, wings opening like a lantern being lit from inside. *"Oh — you made
  these. With your hands. How lovely. How crooked. Lovely."*
- **What its sleep cost:** the Night Market ended (1188); lanterns made on the mountain burn out fast; craft skills
  thinned (Lune is the last wickwright); dusk turned quick and cold instead of slow and gold.
- **Saying:** *"Vesper loves a crooked lantern."* (Said kindly about any handmade thing with a flaw.)

---

#### 9. Hush, the Snow Owl — Lantern of Moon

- **Look:** an owl as big as a house, utterly white, with faint grey barring like snow-shadow, a face like a full moon,
  and eyes of pale moonlight with no pupil. When it opens its wings they fill the sky over Cloudgate. It makes no sound
  at all. Accent: **moon-white and the palest lilac** (`moonsteel` ramp, `snow.3`).
- **Temperament:** the eldest and quietest. Wise without being solemn — it has a dry, deep kindness. Hush remembers
  everything ever said on the mountain, every promise and every name. It is the Warden of endings and beginnings, and so
  of the turn of the year.
- **Domain:** night, snow, sleep and waking, memory, the year's turning, the mountain mist itself (the Grandmother's
  breath passes through Hush's wings).
- **The bargain:** Hush keeps the mist gentle and the long nights safe; the people **light the Moon Lantern on the Long
  Night** each year, from the Firstflame's line, and **say the names** of everyone who died on the mountain that year.
  The keeper is always the farmer of the Ninth Step.
- **Lantern:** the tallest of the nine, nine-sided, of pale near-white granite, on the very saddle of Cloudgate Pass.
  Its **heart** is a single carved block of mistglass the size of a barrel; its **hat** is wide and flared like an
  owl's spread wings; its **foot** is a nine-stepped plinth with the nine-dot carved on each step. The Kindling Stone
  lies before it (`cloudgate` spot `lantern_moon`).
- **Sound:** nothing; then the sound of snow falling, which is a sound if you are high enough; then every bell, chime and
  lantern-wind-bell on the mountain ringing once, far below.
- **Awakening (finale):** see §10.6.
- **What its sleep cost:** the grey mist (cold, heavy, still); Cloudgate lost in cloud; the other Wardens can wake but
  not stay fully *settled* — they doze in the day (flavour). Long nights felt longer. People forgot things — names,
  recipes, songs. This is why the in-game lore texts matter: they are the remembering.
- **Saying:** *"Hush hears what you don't say."* (Said to someone holding a grudge or a secret, gently.)

### 4.3 Quick reference

| # | Lantern | Warden | Map / spot | Accent | Courtesy (the small half of the bargain) | Village saying |
|---|---|---|---|---|---|---|
| 1 | Loam | Brumble | `farm` / `lantern_loam` | earth-gold | leave the ninth furrow | Brumble's in no hurry, and neither is spring. |
| 2 | Leaf | Pekoe | `terrace_road` / `lantern_leaf` | tea green, red-gold | the monkey's share | Leave Pekoe's leaf, or drink your tea sour. |
| 3 | Stream | Sill | `mirror_tarn` / `lantern_stream` | silver | leave the middle open | Stand like Sill and the fish come to you. |
| 4 | Grove | Russet | `cedarhush` / `lantern_grove` | rust | take one of three | Russet takes the long way, and gets there first. |
| 5 | Hearth | Oben | `steamrest` / `lantern_hearth` | honey | Oben's bowl | Oben never eats alone. |
| 6 | Stone | Dolm | `hollow_stair` / `lantern_stone` | silver-white | Dolm's change | Dolm counts every stone you take. |
| 7 | Herd | Tuft | `high_pasture` / `lantern_herd` | cloud white | bells on the leaders | Tuft doesn't look down. |
| 8 | Craft | Vesper | `whisperstalk` / `lantern_craft` | amber, plum | Vesper's stroke | Vesper loves a crooked lantern. |
| 9 | Moon | Hush | `cloudgate` / `lantern_moon` | moon-white | the Long Night names | Hush hears what you don't say. |

---

## 5. Mist

### 5.1 Folk beliefs

- Mist is **the Grandmother's breath**. On mist mornings, villagers say "she's breathing out" and speak a little more
  quietly.
- Mist **remembers**. Things said in mist are said to drift up the mountain to Hush. Lovers' promises are made in mist
  on purpose. So, sometimes, are apologies too hard to make face to face.
- Mist **carries sound wrong**. A voice from the left may come from the right. Never follow a voice in mist; follow a
  light.
- Tea picked in mist is "breath tea" and tastes sweeter. This is true (see `CropDef.mist`).
- The **grey** (cold mist) is mist that has forgotten what it is for. It came when the lanterns went out. Old people
  say "the grey's in" and close their shutters.
- **Never sweep mist out of a house.** (Children do; they get scolded; nobody remembers why. Sister Yew says it is
  because you would be sweeping out the Grandmother's breath, which is rude.)

### 5.2 Spirit paths

Spirit paths are old Hollen ways that exist only when the mountain mist is thick. In clear weather they are just moss,
roots, a few flat stones in a line and an occasional dot-in-spiral carving. In mist the stones glow faintly and the gaps
between them fill with light. After the Grove Lantern is lit, they appear in Cedarhush on every mist day and lead,
among other places, to the Spirit Glade.

**The rules** (every Kettlewick child knows them as a rhyme — see lore text `rhyme_spirit_path_rules`):
1. Walk only in mist, and only on the stones.
2. Carry a light. (In game: carrying the hand lantern makes the path glow further ahead.)
3. Don't run.
4. Don't look back for the start; it won't be there. (In game: paths are one-way until you reach their end.)
5. If you hear your name, don't answer with your name. Answer with something you love.
6. Bring something to leave at the end.
7. When the mist lifts, you will be wherever the path was taking you. Don't argue with it.

### 5.3 Mistmotes

Mistmotes are tiny luminous specks — blue-white, the `spirit` ramp's lightest step — that drift in mountain mist like
slow snow going the wrong way (upward). They are harmless and cannot be caught by hand (the bug net catches one in
twenty, and it fades in a day unless kept in mistglass).

- **Folk belief:** mistmotes are sparks from lanterns that went out, still looking for home. They gather round any lit
  lantern, round people carrying lights, and round the sleeping Wardens' offering stones.
- **Practical:** they drift *toward* hidden things (spirit-path stones, buried relics, rare forage) and cluster on
  **mistmote lichen** (forage), which glows on old Hollen walls in mist.
- **As lanterns relight**, more mistmotes appear on mist days. With all nine lit, mist mornings sparkle.

### 5.4 The mist-readers

Mist-reading is a craft older than Kettlewick: reading the shapes, movements and colours of mist at dawn to tell the
weather, the health of the mountain, and the moods of the Wardens. It was never a village trade. Mist-readers are
wanderers who belong to no step, passing the craft from one reader to one apprentice. There have been perhaps one or
two on the mountain at any time.

- **The mask.** Readers wear masks of lacquered paper or thin wood, plain and pale, with no mouth. The belief: the
  mist knows faces and changes when watched by someone it knows. A masked reader is no one, so the mist shows itself
  honestly. Readers do not take their masks off in mist. What they do in clear weather is their own business.
- **The reading.** At dawn on a mist day the reader stands on a high place, breathes slowly, and watches. Readings are
  spoken in a set form: *"The breath goes down. It is heavy on the Tarn. The Fox is dreaming of a path."*
- **The tokens.** Readers carry a small bundle of **mistglass slivers** on a cord and a **reed flute** with one hole,
  used to "call the mist" (actually: to check how sound carries, which tells them the mist's density).
- **Payment.** A reader is never paid in chimes. You give tea, a meal, or a true answer to one question.
- **Sable** is the mountain's only current reader. Villagers are polite, a little wary, and glad of the forecasts.
  Sister Yew and Sable respect each other and disagree about almost everything. Sable knows more about the Wardens than
  anyone living, and gives it out a little at a time, in mist, to people who have earned it.

---
## 6. Kettlewick

### 6.1 Founding and name

Kettlewick grew around a crossing. Around year 90 a Hollen family on the Seventh Step hung a kettle over a fire at the
ford where the river bends — the round bend everybody already called **the Kettle** — and gave tea to anyone crossing.
"Wick" is the old word for a settled place (and, because the village likes a pun, a lantern wick). A shrine hall went up
on the slope above; a stone bridge replaced the ford; houses crowded the bend. The village has never had more than a
few hundred people and now has fewer than a hundred.

The village sits on the inside of the Kettle bend: the river wraps the square on three sides. Houses step up the slope
behind in narrow terraces linked by stone stairs. The shrine is above, Whisperstalk Grove to the east, the Switchback
road leaves from the south-west corner down to the farm, and the Cedarhush path leaves north-west, up toward the Long Pour.

**Look:** whitewashed stone ground floors, dark timber upper storeys, deep eaves, roofs of grey slate (the older houses)
or thatch (a few), paper-screened windows that glow at dusk, and lantern posts *everywhere* — at every door, every stair,
every bridge. Most are dark or burn feebly at game start and come back as the Wardens wake.

### 6.2 The families

Every old Kettlewick name is a trade-name taken in the 800s. Below is the family history; individual characters are
defined in the cast bible, which wins on any personal detail.

| Family | Trade-name from | History and character | Today |
|---|---|---|---|
| **Hask** | *hasp*, an iron fastening | Smiths since the Ember Roots forges. Loud, warm, short-tempered, quick to forgive. A Hask made the weather-cock crane (in 1031) and every Hask apprentice must repair it once. | Hale (smith), Tobin (his son) |
| **Quince** | the orchard they planted on the Seventh Step | Shopkeepers and cooks. They ran the village granary, then the Pantry. They know everyone's business because everyone's business passes their counter. The Quince orchard's three oldest trees are behind the Pantry. | Odessa (Pantry), Maribel (cook), Pim |
| **Brandt** | the *brand*, the mason's mark | Masons and carpenters. Brandts rebuilt the shrine hall twice. Their mark, a spiral with a notch, is on half the walls in the village. Proud, practical, terrible at sitting still. | Stellan (retired mason), Ilka (carpenter-mason) |
| **Orlo** | old word for a fish-weir | Fishers and ferrymen of Mirror Tarn and the Kettle. Quiet people who whittle. Keepers of the Stream Lantern for six hundred years. | Thessaly (fishmonger), Kesh (ferryman); Corwin Orlo (last keeper, moved to Ostry) |
| **Thane** | the council's *thane*, the speaker | Reeves and rite-keepers. Thanes hold the Lantern Ledger's village copy and the keys to the elder hall. Dignified in public, silly at home. | Oriel (reeve), Juno |
| **Wick** | lantern wicks, which they twisted | Originally wickwrights, then tea growers on the Wick terraces just above the village (now mostly overgrown). Keepers of the Leaf Lantern. | Posy (retired tea grower, last Leaf keeper) |
| **Crane** | the crane on the teahouse sign | Tea masters since Ysembre Crane founded the Kettle & Crane in 912. Exacting, proud, with very good handwriting. | Ysolde (tea master) |
| **Tarrow** | a lamplighter's hooked pole (*tarrow*) | Lamplighters, lantern painters, keepers of the Craft Lantern. Night people. Always smell faintly of oil and ink. | Lune (lamplighter); Amsel Tarrow (great-aunt, d. 1188) |
| **Marrow** | the *marrow* of the wood (heartwood) | Rangers of Cedarhush and keepers of the Grove Lantern. Few in number; they marry late and rarely. | Hollis (ranger) |
| **Calloway** | *call-away*, a herding cry | Herders of the High Shelf. Not keepers (that was the Ambersides) but the only herding family that stayed. | Bram (goatherd) |
| **Reed** | the paddy reeds | Rice farmers of the Flats. Rivals with the Larks of the Ninth Step for generations, about everything, cheerfully. | Anselm (paddy farmer) |
| **Vey** | old word for a herb-path | Herb-gatherers and remedy-makers. | Sorrel (apothecary) |
| **Lark** | a bird, a joke, a family | The Ninth Step farmers. Keepers of the Loam and Moon lanterns since the First Kindling (the name came later; the job did not). | Ottilie (d. 1203); the player |
| **Amberside** | their farm by the amber-coloured Bellbrook pool | High herders and keepers of the Herd Lantern. Left in 1163. Their step-house still stands at High Pasture. | none on the mountain |
| **Stonehand** | a delvers' nickname that stuck | Not an old family: Garrick's grandfather was a lowland delver who came for the silver and stayed. | Garrick |

**Incomers** (names from the Year of Two Floods or later): Finch (innkeepers at Steamrest for four generations),
Pike (couriers), Aldermoor (lower-valley tea pickers), Solace, Farrow and Ashgrove (recent arrivals from Ostry), Lorre
(travelling merchants, not settled anywhere). Being an incomer lasts about three generations.

### 6.3 Trades and the village day

- **Dawn (06:00):** the bakers' fire at the Quince kitchen; Anselm's ducks; Bram's bells far up the mountain; Sister
  Yew's morning reading at the shrine steps (weather, and a sentence of the Ledger).
- **Morning:** Pantry and Forge open at 9; the Kettle & Crane opens at 8 for "first pot", a ritual cup for regulars.
- **Noon:** the **noon gong** at the elder hall (a bronze disc struck twelve times by whichever child Oriel catches).
  Shops close for an hour; everyone eats noodles or buns from Maribel's stall.
- **Afternoon:** work; gossip on the square benches round Stellan; the courier comes up the Switchback twice a week.
- **Dusk:** see §6.6.
- **Night:** the teahouse closes at 9, the inn at Steamrest stays open late; Lune paints; Linnet stargazes from the
  school roof; Hollis walks Cedarhush.

### 6.4 Customs and etiquette

- **Greetings.** Morning: *"Light kept?"* answered *"Light kept."* (meaning "did you sleep well, is all well at home").
  Evening: *"Good dusk."* Leaving: *"Walk lit."* To someone grieving: *"I'll say the name."*
- **Patting walls.** People touch old walls as they pass — a quick pat with the flat of the hand. Ancestors are in
  them (§2.2). Kicking a wall is the worst manners there is.
- **Doorsteps.** A cup of water on a doorstep at dusk means "come in, the kettle is on". An upturned cup means "not
  tonight". A sprig of green means someone has died, and that you should bring food, not words.
- **Gifts.** Given with both hands, received with both hands. You refuse once, politely, then accept. Wrapping in
  paper is for festivals; everyday gifts come in a cloth that you return later, washed, with something small in it.
- **Oben's bowl.** At every feast a spare bowl is set. Any guest who arrives late is given it, and it is lucky to be
  the one who does.
- **Debts.** Small favours are never paid back in chimes. You pay in kind, later, unasked: a basket of greens, a mended
  fence. Keeping score aloud is rude; keeping score silently is universal.
- **The square bench.** The long stone bench under the crane belongs to the old. Young people may sit on it only if
  invited, and then must listen to at least one story.
- **Names.** Elders are "Elder", "Granny", "Old" or "Master/Madam" + name. Children call every adult by first name
  with an honorific in front (Juno calls Hale "Master Hale" and Posy "Granny Posy").
- **Tea at the door.** No visitor stays on the doorstep. Even a courier is offered a cup, and must at least hold it.

### 6.5 Food culture

Mountain food: rice and noodles, broths, pickles, steamed things, grilled fish, greens, mushrooms, beans, a little goat
cheese, honey, nuts and fruit. Food is seasonal and frugal and nothing is wasted.

- **Staples:** short-grain paddy rice from the Flats; buckwheat and wheat noodles; millet porridge; soy (miso, soy
  sauce); pickles of every kind (the *crock-shelf* is a house's pride).
- **Dishes with names** (suggestions for the recipe writer — all original):
  - *Switchback noodles* — buckwheat noodles in mushroom broth with wild greens, zig-zag cut seaweed on top.
  - *Kettle buns* — steamed buns stuffed with miso pork and leek, Maribel's specialty; folded with nine pleats.
  - *Ninth-furrow porridge* — rice porridge with whatever's in the garden; what the Larks ate every morning.
  - *Heron's share* — grilled river fish with salt and sour plum, eaten on the dock with fingers.
  - *Mistblossom dumplings* — pale pink rice dumplings dyed with blossom, only at the Viewing.
  - *Delver's loaf* — dense black bread with nuts and dried fruit that keeps for a month in a pocket.
  - *Steamrest eggs* — eggs slow-cooked in the hot spring in a net bag; restore energy; Berto sells them.
  - *Oben's pot* — honey-glazed root vegetables and chestnut stew, served at Harvest Table.
  - *Butter tea* — strong black tea churned with goat butter and salt; drunk on the High Shelf in winter.
  - *Long Night soup* — nine-ingredient soup, one from each domain; every family's is different.
- **Marginalia culture.** Recipes are written in family books, and every generation writes in the margins. A recipe
  is only trusted once it has three hands' writing on it.
- **Mealtimes:** small breakfast, noodles at noon, the main meal at dusk *after* the lanterns are lit — eating before
  lighting is "eating in the dark" (bad luck, and a common teasing phrase for impatience).

### 6.6 Dusk and the lamplighter's round

Dusk is the village's daily ceremony.

1. **The first bell.** When the sun touches the Skirts' ridge, Sister Yew strikes the shrine's small bell three times.
2. **Water on the step.** Households set out (or upturn) their doorstep cup.
3. **The lamplighter's round.** Lune leaves the shrine steps with her pole (the *tarrow*, a hooked brass-tipped
   pole with a little oil-cup and a covered flame), a satchel of wicks and an oil can. Her round, always the same:
   - Shrine gate lanterns (two) → the Hundred Steps down to the village (nine posts) →
   - the **Ninefold Ring** in the square: she touches each witness lantern with her pole, lit or not, and says its
     Warden's name under her breath →
   - the **weather-cock crane** lantern → the three bridges (Oldbridge, Lantern Bridge, Mill Bridge) →
   - the shop doors along Kettle Row → the lane of family houses → the Switchback head post (last).
   - With more Wardens awake, her round gets longer and she hums.
4. **"Light kept."** As each lantern catches, anyone nearby says it softly. Children compete to say it first.
5. **Supper,** windows warm up, the river reflects lights, the teahouse glows.

### 6.7 Tea culture

Tea is the village's wealth, its manners and its argument. Kettlewick drinks tea all day and talks about it more than
the weather.

**Cultivars** (proposals for the tea agent; six in GDD scope plus lost ones for quests):

| Cultivar | Character | Story |
|---|---|---|
| **Mothermist** | Small dark leaves, deep sweet, a long finish. The village's standard. | Cuttings of the Mother Bushes on the Switchback. Every bush on the mountain is in some sense its child. |
| **Kettle Green** | Bright, grassy, quick-growing, forgiving. The beginner's bush. | Bred by the Quinces for the kitchen in the 900s. |
| **Crane's Neck** | Long narrow leaves that roll into elegant twists. Floral. | The Crane family's cultivar. Ysolde sells cuttings only to people she likes. |
| **Embertip** | Red-tipped leaves; best as black or oolong; malty. | From bushes near the warm vents at Steamrest. Loves heat. |
| **Snowbud** | Furry silver buds; makes white tea. Slow. | Grows on the highest tea step; the buds are picked in the last frost. |
| **Lark's Ribbon** | Long, wavy-edged leaves; peach and honey notes. Rare. | Bred by Ottilie Lark over forty years. Thought lost; one bush survives on the farm's overgrown upper step (quest). |
| *Hollen Old Leaf* | Lost. Bitter, camphor, "tastes like a wall in the rain". | The builders' tea. Seeds may survive in the Root Cellars' seed jars. |
| *Ysembre's Gold* | Lost. | The teahouse founder's private cultivar. A pressed leaf is in the Kettle & Crane's founding ledger. |

**Plucking grades** (how leaves are picked, judged in the field):
- **Bud** — a single unopened bud. White tea, the finest greens.
- **Flag** — a bud and one leaf. The best pluck for most teas. ("A flag on every stem" is a compliment.)
- **Pair** — a bud and two leaves. Good everyday tea.
- **Coarse** — three leaves or more, or old leaves. Brick tea, butter tea, kitchen tea.

**Finished tea grades** (Ysembre Crane's words, used by Madam Ysolde; they map to game qualities):

| Game quality | Teahouse grade | Meaning |
|---|---|---|
| plain | **Kitchen** | Fine for the pot on the stove. No shame in it. |
| fine | **Guest** | You'd serve it to a visitor without apology. |
| superb | **Festival** | Worthy of a feast day; served in the good cups. |
| radiant | **Lantern** | Worthy of an offering stone. Ysolde has said this word aloud six times in thirty years. |

Graders judge four things, always in this order, and write them in four columns: **Leaf** (the dry leaf: shape,
colour, evenness), **Liquor** (the colour and clarity in a white cup), **Nose** (aroma, judged from the lid), and
**Return** (the aftertaste that "comes back up the throat" a minute later). The Return matters most. "Good tea comes
back to visit."

**Teahouse manners** (Kettle & Crane):
- Never pour your own first cup. The host pours.
- To thank the pourer, **turn your cup a quarter-turn** on the table with your fingertips.
- To ask for more hot water, **leave the pot lid ajar** — never call out.
- Hold the cup with two hands in winter, one hand in summer.
- Don't stir tea. Don't blow on it. Wait.
- The last pour from a pot — "the tail" — is offered to the eldest at the table; if you are the eldest, to the youngest.
- If tea is bad, you say "it's honest". Everyone knows what this means.
- First pour of any new batch is tipped away for Pekoe (see §4).

### 6.8 Children's games

- **Lanterns and Wardens** — tag. One child is the Dark; the others are lanterns who are "lit" while touching a post.
  Tagged lanterns must stand still with hands over eyes until a free lantern "kindles" them with a touch and "Light
  kept!"
- **Nine Steps** — a hopping game on nine chalked squares in a zig-zag; throw a pebble, hop up and down. Square nine is
  the farm and you must clap there. Square one is Cloudgate and you must stand on one foot "like Hush in the snow".
- **Still Heron** — everyone stands on one leg; the caller tries to make them laugh; the last standing is Sill.
- **Fox in the Fog** — hide and seek, but the seeker must walk, never run, and the hiders may move whenever the seeker
  says "Russet?" aloud. Played best in actual mist, which parents forbid.
- **Pekoe's Leaf** — a circle game: one child walks round the outside with a leaf and drops it behind someone, who must
  chase them round before they sit in the gap. If you're caught three times, you must sing.
- **Dolm's Change** — a pebble-counting game played on a board scratched into the square's flagstones: two rows of nine
  hollows. It is very old; the hollows were worn by Hollen children.
- **Stair-bets** — older children dare each other to go a few steps into the Hollow Stair. Garrick catches them
  and tells them a story so frightening they never try again, then gives them a sweet.

### 6.9 Sayings and proverbs

1. Steps are counted as water goes; lanterns are counted as people sing.
2. Every field drinks from the one above and waters the one below.
3. The lowest step keeps the highest light.
4. A wall is only as old as its newest stone.
5. One over two, two over one. *(masons' rule; also: be fair)*
6. Don't eat in the dark. *(be patient)*
7. Good tea comes back to visit.
8. It's honest. *(polite: it's bad)*
9. Brumble's in no hurry, and neither is spring.
10. Leave Pekoe's leaf, or drink your tea sour.
11. Stand like Sill and the fish come to you.
12. Russet takes the long way, and gets there first.
13. Oben never eats alone.
14. Dolm counts every stone you take — and every one you give back.
15. Tuft doesn't look down.
16. Vesper loves a crooked lantern.
17. Hush hears what you don't say.
18. Mist on the Tarn, rain by the noon gong.
19. If the crane faces the Pass, bring your washing in.
20. Ice in the Hushwell, snow in the Kettle. *(the high spring freezes a week before the village sees snow)*
21. Even the Grandmother had to sit down sometime. *(it's fine to rest)*
22. A light kept is a promise kept.
23. A flume with one crack is a dry field.
24. The kettle doesn't boil faster for being watched, but it boils.
25. Walk lit.
26. No one carries a lantern up the mountain alone. *(ask for help)*
27. Old walls, warm hands. *(respect the old)*
28. Better a crooked wall than a straight landslide.
29. Pick the flag, leave the pair, burn the coarse. *(take the best, but don't be greedy)*
30. What the mist hears, the owl keeps.
31. Plant in the wet, pick in the mist, drink in the dry.
32. A string of chimes rings loudest when it's short. *(the poor make the most noise about money)*
33. You can't hurry a heron.
34. Every bench was a wall once. *(the old were young; things change use)*
35. Three walls make a hand; nine hands make a field.
36. Come back in the dark and you'll find the door open. *(you are always welcome home)*

### 6.10 Superstitions

- Don't whistle in the Hollow Stair — "Dolm thinks you're calling the stones."
- A moth landing on your hand means you'll make something you're proud of soon.
- Never count the lanterns on the square aloud after dark if any are unlit. (Counting what's missing invites it to stay
  missing.)
- If your tea leaves sink in a spiral, someone is thinking of you; inward, an old friend; outward, a new one.
- Spill salt in a kitchen and you must toss a pinch out the door "for Oben's road".
- Hear a single goat bell when there are no goats: Tuft is counting you. Stand still and let it.
- Don't plant the ninth row. (Most farmers still don't.)
- A heron on your roof means a letter is coming. (Nessa claims credit.)
- Never give a knife as a gift without asking for a chime in return; give a lantern instead.
- Dreaming of the sea (which no one on the mountain has seen) means a journey; dreaming of the mountain means you're home.
- If the weather-cock crane spins all the way round, something lost will be found by nightfall.
- Mistmotes caught in a jar must be let go by sunrise, or you'll lose your way the next time it's foggy.

### 6.11 Village day-names (optional flavour)

The seven days of the week, if the UI wants them, take the first seven verses of the Kindling Song: **Loamday,
Leafday, Streamday, Groveday, Hearthday, Stoneday, Restday** (the herd day, Tuft's day, was always a rest day for
herders, and the name stuck). Vesper and Hush have no days: "the moth has every dusk and the owl has every night".
Market and courier days: Leafday and Hearthday (when Fen's cart and Nessa come up the Switchback).

---
## 7. Gazetteer

For each place: a short history, its named landmarks, what is found there, and **points of interest** (POIs) with a
suggested spot id and sign/inscription text. Sign text in "quotes" is painted wood; text in *«guillemets»* is carved
Hollen marks as translated by Dorian (show the marks; the translation appears in the lore popup). Map makers may place
POIs wherever the layout wants; keep the *relationships* stated here (what's uphill of what).

### 7.1 Ninth Step Farm (`farm`)

**History.** The first step ever cut (Year 0) and the home of the Lark family and their predecessors ever since. Three
farm steps: the **lower field** (wide, sunny, the best ordinary soil on the mountain), the **middle step** (the Ninth
Spring rises here; paddies), the **upper step** (misty, cool; Hollen step-house ruins; tea; overgrown since the 1170s).
Ottilie worked the lower field and a corner of the upper step until her last year.

**Landmarks.**
- **The Footstone** — the first stone of the first wall, in the lowest wall by the farm gate: a grey boulder with one
  deep spiral. Locals pat it for luck on the way in.
- **The farmhouse** — a Hollen step-house rebuilt in timber above a stone ground floor; slate roof; deep porch with
  Ottilie's bench. A **stone toad** squats by the door (the tea-chest key is hidden inside it; see §11).
- **The Ninth Spring** — rises in a cupped-hand basin carved by the Hollen at the head of the middle step.
- **The old glasshouse** — built by Ottilie's grandfather in 1089 with lowland glass hauled up the ropeway. Iron frame,
  roof fallen in 1197. Restored by Brumble.
- **Lark's Bench** — a plank on two stones at the edge of the upper step with the best view on the mountain.
- **The pond** — a round Hollen cistern pond below the middle step; koi went feral in it decades ago.

**Found here:** wild tea seedlings, brambles, boulders, old flume stakes, Hollen pottery shards, mistmote lichen on the
upper walls, the Lark's Ribbon bush (hidden, upper step).

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Farm gate sign | `farm_sign` | Weathered board on two posts | "NINTH STEP FARM · Lark · Mind the Footstone" |
| The Footstone | `footstone` | Spiral boulder in the lowest wall | *«Here the first hand held.»* |
| Spring basin | `spring_basin` | Carved open-hand basin | *«Open hand. Drink, then pass it on.»* |
| Loam Lantern | `lantern_loam` | See §4 | Offering stone: *«Sleep in the ninth furrow. Wake when we call.»* |
| Lark's Bench | `lark_bench` | View point; sitting here at dusk triggers a short reflective line | Carved on the plank: "T.L. sat here. Sit longer." |

### 7.2 The Switchback (`terrace_road`)

**History.** The road cut c. 150 to join the farm to the village, zig-zagging nine times up the Long Step. Lined with
dry-stone walls on the downhill side and wild tea on the uphill. The **ropeway station** at the top bend (1068) once
sent tea chests down a cable to the Skirts; the cable snapped in 1171 and the cabin car still hangs, rusted, a hundred
paces out over the drop.

**Landmarks.**
- **The Nine Bends** — each bend has a waystone numbered with dots (one at the top, nine at the bottom).
- **The Mother Bushes** — a thicket of ancient tea bushes, taller than a person, on the sixth bend; the Leaf Lantern
  stands among them.
- **The Tired Shrine** — a tiny roadside shrine with a bench (bent-line mark) at the fourth bend; people leave a pebble
  for a safe climb. Nicknamed because everyone stops there to catch their breath.
- **The ropeway station** — a stone platform and timber wheel-house; the great bull-wheel; the hanging car.
- **Fen's stop** — a flat place by the third bend with a hitching rail and a trough, where Fen's yak Butter waits.

**Found here:** wild tea leaves, spring greens, roadside herbs, ropeway relics (bolts, a brass bell), the occasional
dropped letter.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Ropeway station | `ropeway_station` | Broken wheel-house, notice inside | "KETTLEWICK ROPEWAY · Chests Down, Salt Up · No Passengers · (Passengers Anyway: 2 Chimes)" |
| Tired Shrine | `tired_shrine` | Bench + pebble pile | "Sit. The mountain will still be here." |
| Mother Bushes / Leaf Lantern | `lantern_leaf` | See §4 | Offering stone: *«The first leaf is not yours.»* |
| Fen's stop | `fen_stop` | Rail, trough, chalk board | "CART DAYS: LEAFDAY & HEARTHDAY · No Haggling (Haggling Welcome)" |
| Ninth waystone | `waystone_9` | Bottom waystone with nine dots | *«Nine bends down. Water goes first; follow it.»* |

### 7.3 Kettlewick (`kettlewick`)

**History.** See §6. The square has been paved since 400-something; the crane since 1031.

**Landmarks.**
- **The Weather-cock Crane** — a tall bronze crane on a stone column in the square, turning with the wind, beak pointing
  where tomorrow's weather comes from (forecast). It has a lantern hanging from its beak. Made by Bertolf Hask, 1031.
- **The Ninefold Ring** — nine knee-high witness lanterns in a circle round the crane's column, each carved with its
  Warden. Dark at game start; each kindles itself when its great lantern is relit.
- **The three bridges** across the Kettle: **Oldbridge** (Hollen stone, hump-backed, worn smooth — upstream),
  **Lantern Bridge** (timber on stone piers, with lantern posts on every post — the middle one, used for Lanternfall),
  and **Mill Bridge** (downstream, by the ruined rice mill; one plank is always loose).
- **The notice board** — beside the crane, under a little roof; requests are posted here.
- **The Long Bench** — stone bench round the crane's base; Stellan's throne.
- **The Quince orchard** — three ancient quince trees behind the Pantry; the oldest has a crutch of stone under one limb.
- **Kettle Row** — the street of shops facing the river: Pantry, Forge, Carpentry, Kettle & Crane, Apothecary.
- **The Hundred Steps** — stone stairs from the square up to the Lantern Shrine (there are ninety-one; "a hundred"
  is a Kettlewick number).

**Found here:** river fish, dropped chimes in the fountain basin, gossip.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Weather-cock crane | `crane` | Forecast interaction | Plaque on column: "Made by B. Hask in the year 1031 · She points to tomorrow · Mended by every Hask since" |
| Ninefold Ring | `ninefold_ring` | 9 witness lanterns; interact to see which are lit | *«Nine for the nine. When one wakes, we see it here.»* |
| Notice board | `notice_board` | Requests | Header board: "KETTLEWICK NOTICES · Post Kindly · No Complaints About Ducks (A. Reed Please Note)" |
| Oldbridge | `oldbridge` | Hollen bridge; keystone mark | *«Cross dry. Thank the stone.»* |
| Dolm's Change board | `pebble_board` | Two rows of 9 hollows worn in a flagstone | (no text; Juno's chalk beside it: "PIM CHEATS") |

### 7.4 Cedarhush (`cedarhush`)

**History.** Old-growth cedar on the Green Step, never cut by the Hollen except for windfalls (they believed the forest
held the mountain's rain). Rangers since the 300s: the Marrows. Logging was limited to "one tree for nine years" and
still is, by Hollis's rule.

**Landmarks.**
- **The Listening Cedar** — the eldest, widest tree, hollow at the base, the Grove Lantern half-swallowed by its roots.
  Its name: if you press your ear to the trunk on a wet day you hear water moving up inside.
- **The Ranger's Cabin** — Hollis's cabin, with an owlet hutch and a drying rack for mushrooms.
- **The Mushroom Logs** — a stacked row of oak logs that rangers have inoculated for a hundred years.
- **The Long Pour** — the three-stage waterfall from Mirror Tarn falls through the north of the forest; the lowest
  pool is **Fernbowl**.
- **Spirit-path heads** — mossy flat stones with a dot-in-spiral; glowing in mist once the Grove Lantern is lit.
- **The Woodcutters' Clearing** — the one place cutting is allowed; a chopping stump scarred by centuries of axes.

**Found here:** mushrooms (cedar ear, dewcap in mist), fiddleheads, resin, cedar wood, owl pellets, ranger's lost
items, Hollen path stones.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Ranger's notice | `ranger_sign` | Board by the cabin | "CEDARHUSH · Take one of three · Fires on the stones only · Do not feed the owlets (H.M.)" |
| Listening Cedar / Grove Lantern | `lantern_grove` | See §4 | Offering stone: *«Leave two for the fox. Walk the misty way.»* |
| Spirit-path head | `spiritpath_head` | Start of the mist paths | *«Light in the mist. Keep going.»* |
| Fernbowl | `fernbowl` | Pool at the foot of the Long Pour; fishing | "Deep. Cold. Do not swim. (Swimmers: you were warned.)" |
| Chopping stump | `chop_stump` | Woodcutters' clearing | Carved on stump: "One tree in nine years. Ask the cabin." |

### 7.5 Mirror Tarn (`mirror_tarn`)

**History.** The Fifth Step's lake, fed by the Bellbrook, drained by the Long Pour. The Orlos built the ferry in the
600s to reach the **far shore** (Hollen step-house ruins, old orchards gone wild) and **Heron Isle** (a small rocky island
with a single pine and a Hollen cairn). The ferry sank at the dock in 1180.

**Landmarks.**
- **The Lip** — the granite sill where the tarn spills over; the Stream Lantern at the end of its stepping-stone causeway.
- **Orlo Dock** — a timber jetty with the sunken ferry's mast poking out of the water beside it.
- **Kesh's float shed** — a lean-to full of carved floats hanging on strings like wind chimes.
- **Heron Isle** — the island; reachable after Stream boon; a cairn of nine flat stones.
- **The Far Shore** — wild plum and pear trees, step-house ruins, reed beds; good forage.

**Found here:** lake fish, reeds, waterlilies, birch, driftwood, sunk relics near the dock.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Ferry board | `ferry_sign` | At Orlo Dock | "ORLO FERRY · Far Shore & Heron Isle · Closed (Sunk) · Ask Kesh Anyway" |
| The Lip / Stream Lantern | `lantern_stream` | See §4 | Offering stone: *«Leave the middle open. Return the first.»* |
| Heron Isle cairn | `isle_cairn` | Nine-stone cairn | *«We crossed. The water let us.»* |
| Float shed | `float_shed` | Kesh's carved floats | "FLOATS · Not for sale · (Some for sale)" |
| Far shore step-house | `far_shore_ruin` | Ruined Hollen house with hearth | Hearthstone: *«Nine slept here, warm.»* |

### 7.6 Reed's Commons (`paddies`)

**History.** The Flats at the foot of the Long Step, where the Hollen channelled the slowing river into paddies shared
by all families ("commons"). Today only the Reeds farm them, with a dozen paddies lying fallow. Anselm's farmstead and
ducks.

**Landmarks.**
- **The Sharing Sluice** — a stone sluice with nine wooden gates that divides water between the paddies; each gate has
  a family's step-mark.
- **Anselm's farmstead** — low thatched house, duck house, a scarecrow wearing a teahouse apron.
- **The Duck Ponds** — two round ponds; the ducks have names and opinions.
- **The Heron Stones** — three standing stones in a paddy where herons always perch.
- **The Rice Mill** — a ruined water-mill at the Commons' edge, wheel still turning slowly, grinding nothing.

**Found here:** paddy fish, frogs, duck feathers, wild rice, reeds, snails.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Commons sign | `commons_sign` | Boundary board | "REED'S COMMONS · Shared Since Always · Mind the Ducks · The Ducks Mind You" |
| Sharing Sluice | `sharing_sluice` | 9-gate sluice | *«Water for all nine. Open your gate, close your gate.»* |
| Heron Stones | `heron_stones` | Three standing stones | *«Stand. Wait. Eat.»* |
| Rice mill | `rice_mill` | Ruined mill, turning wheel | Lintel: "Quince & Reed Mill · 1022 · Grinds Fine" |
| Duck roll | `duck_roll` | Chalkboard of duck names | "Plum · Dumpling · Admiral · Little Admiral · Bean · Sir Waddington (Retired)" |

### 7.7 High Pasture (`high_pasture`)

**History.** The High Shelf, grazed since Year 40. The Amberside family kept the Herd Lantern here until 1163. Bram
Calloway is the last herder. The **upper meadow** (beyond the Knuckle) has been lost in cold cloud since 1166.

**Landmarks.**
- **Shepherd's Knuckle** — a fist of rock with the Herd Lantern on top; worn hand-holds up its side.
- **The Bellbrook** — the young Hushwater, crossing the pasture over stones; the **Amber Pool**, a brown peat pool.
- **Amberside House** — the abandoned herders' step-house, roof half on, a cradle still inside.
- **Bram's fold and hut** — stone fold, a hut with a goat on the roof (always).
- **The Wind Pines** — three pines bent flat by the wind, pointing down-mountain like fingers.

**Found here:** wildflowers, wool tufts, herbs, wild garlic, mountain berries, wind-blown feathers.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Pasture gate | `pasture_sign` | Gate sign | "HIGH PASTURE · B. Calloway · Close the Gate · Sing If You Like, They Prefer It" |
| Shepherd's Knuckle / Herd Lantern | `lantern_herd` | See §4 | Offering stone: *«Bells on the leaders. Rest the high meadow.»* |
| Amberside House | `amberside_house` | Ruin; lore container | Doorpost: nine-dot, all hollow, scratched in 1163; below, a child's hand: "we will come back" |
| The Wind Pines | `wind_pines` | Viewpoint toward the lowlands | none |
| Cloudwall | `cloudwall` | Edge of the cold cloud; impassable until Herd boon | none (visual) |

### 7.8 Whisperstalk Grove (`whisperstalk`)

**History.** A bamboo forest east of the village on the Kettle Step, planted by the Hollen for flumes, scaffolds and
lantern frames, now gone wild and huge. The **Moth's clearing** at its heart holds the Craft Lantern. The bamboo
whispers in any wind.

**Landmarks.**
- **The Moth's Arch** — a stone arch in a clearing from which the paper Craft Lantern hangs.
- **The Cutters' Path** — a straight path cut through the bamboo by Brandts for a thousand years of flume-poles.
- **The Shoot Beds** — where spring shoots come up thick; a fenced patch belongs to the Quinces.
- **The Painted Stalks** — a stand where Lune practises brushwork on living bamboo; strokes on every stalk.
- **The Hush Hole** — a hollow in the grove where the bamboo stops whispering. Nobody knows why.

**Found here:** bamboo, bamboo shoots, moths, beetles, Lune's discarded lantern frames.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Grove sign | `whisperstalk_sign` | Board at the entrance | "WHISPERSTALK · Bamboo for Flumes Only · Brandt Carpentry Has Rights (Others: Ask)" |
| Moth's Arch / Craft Lantern | `lantern_craft` | See §4 | Arch keystone: *«Leave one stroke for her.»* |
| Painted Stalks | `painted_stalks` | Lune's brushwork | A small tag: "practice — L.T. — do not cut, please" |
| Hush Hole | `hush_hole` | Silent hollow; Sable sometimes here | none |
| Shoot beds | `shoot_beds` | Fenced patch | "QUINCE SHOOTS · The rest are yours" |

### 7.9 Steamrest Springs (`steamrest`)

**History.** Hot pools on the Warm Step, used by the Hollen for bathing, dyeing and cooking eggs since the 200s. The
bathhouse terraces (c. 500) and the inn (rebuilt 1010) are run by the Finches. The springs cooled in 1176–78; the
bathhouse closed; Berto keeps the inn going on cooking alone.

**Landmarks.**
- **The Kettle Stone** — a black rock above the highest pool; the Hearth Lantern sits on it.
- **The Steps of Pools** — nine pools in descending terraces, each a little cooler than the one above.
- **Steamrest Inn** — timber inn with a big round window, the bathhouse terrace behind (boarded).
- **The Egg Pool** — a small hot pool with net bags hanging into it on hooks.
- **The Dye Rocks** — rocks stained red, blue and yellow by centuries of dyeing.

**Found here:** hot-spring fish (after boon), sulphur crystals, warm-loving herbs, Embertip tea bushes, snow herbs.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Inn sign | `inn_sign` | Hanging sign | "THE STEAMREST INN · B. Finch · Meals · Beds · Baths (Ask Again Later)" |
| Kettle Stone / Hearth Lantern | `lantern_hearth` | See §4 | Offering stone: *«A spare bowl. A warm door.»* |
| Egg Pool | `egg_pool` | Eggs cook here | "EGGS: 1 Chime. Honour System. (Oben is Watching.)" |
| Bathhouse door | `bathhouse_door` | Boarded until Hearth boon | "CLOSED UNTIL WARM" |
| Pool nine | `pool_nine` | The lowest pool, merely warm | *«Even the coolest of us was warm once.»* |

### 7.10 Lantern Shrine (`shrine_ruins`)

**History.** Above the village at the top of the Hundred Steps. The hall (built c. 90, rebuilt in 640 and 1102) is where
the keepers' council met. Behind it are the roofless ruins of the original Hollen **Hall of Keeping**, with its
inscriptions. Sister Yew lives in the shrine and keeps the **Lantern Ledger**, the book in which every keeper since the
600s wrote the date of each lighting.

**Landmarks.**
- **The Shrine Hall** — timber hall with vermilion posts, slate roof, a small bell, a chess board on the porch.
- **The Ruined Hall of Keeping** — roofless Hollen walls covered in carved panels; the **Keepers' Wall** lists names.
- **The Kindling Brazier** — a stone bowl in the courtyard, lit on Long Night Kindling.
- **The Ledger Lectern** — the Lantern Ledger chained to a lectern under a little roof.
- **The Shrine Plum** — a white-blossomed plum tree; first in the village to flower each spring.

**Found here:** inscriptions, relics, plum blossom, shrine offerings (do not take).

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Shrine gate | `shrine_gate` | Gate with two lanterns | "LANTERN SHRINE · Sister Yew · Come In · Shoes Off on the Porch · Chess After Noon" |
| Keepers' Wall | `keepers_wall` | Carved names | *«These kept the light. Say them.»* |
| Kindling panel | `panel_kindling` | Carved story of the First Kindling | (lore text `inscription_kindling_panel`) |
| Ledger lectern | `ledger` | Read the Lantern Ledger | (lore text `lantern_ledger_last_pages`) |
| Shrine plum | `shrine_plum` | First blossom | Small tag: "Please do not shake the tree. — Y." |

### 7.11 Hollow Stair mouth (`hollow_stair`)

**History.** The entrance to the Stair on Stonebrow, the Fourth Step, carved in Year 60 as a cellar door. The **Delvers'
Lodge** (1040) housed the Delvers' Guild; Garrick now runs it alone as shop, bunkhouse and storyteller's hearth.

**Landmarks.**
- **The Stair Mouth** — a tall arch cut into the cliff with nine steps up to it and a spiral over the keystone.
- **Dolm's niche** — the Stone Lantern cut into the cliff beside the arch.
- **The Delvers' Lodge** — stone lodge with a big hearth, a wall of old picks, a tally board of floors reached.
- **The Spoil Heaps** — centuries of tailings; good for stone and the odd gem.
- **The Sluice** — the rusted Hollen gate diverting the stream into the Stair.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Lodge sign | `lodge_sign` | Hanging pick-shaped sign | "DELVERS' LODGE · G. Stonehand · Gear · Beds · Tales (Free, Unasked)" |
| Stair Mouth arch | `stair_arch` | The entrance | *«Go down slowly. Come up slower.»* |
| Dolm's niche | `lantern_stone` | See §4 | Offering stone: *«Take one, leave one.»* |
| Tally board | `tally_board` | Deepest floors by name | "DEEPEST: G. STONEHAND — 50 (1158), AT THE DEEP DOOR · Write your name if you beat it (you won't)" |
| The Sluice | `stair_sluice` | Rusted gate; quest hook | *«Water first. Then us.»* |

### 7.12 Cloudgate Pass (`cloudgate`)

**History.** The saddle at the summit, the First Step, above the clouds. The Hollen kindled the first nine lights from
here. Pilgrims (keepers) climbed every Long Night. Since 1199, lost in cold cloud; opened by the ninth boon.

**Landmarks.**
- **The Moon Lantern** — on the saddle; the nine-stepped plinth.
- **The Kindling Stone** — a flat altar-stone before the lantern where the keeper sets down their own lantern.
- **The Hushwell** — the spring just below the saddle, iced, in its cupped-hand basin.
- **The Last Switchback** — the final, steepest turn of the summit path, where Ottilie had to stop in 1199. A cairn
  of small stones marks it; Hollis built it.
- **The Cloud Sea** — the view: every cloud below you, the peaks of other mountains like islands.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Kindling Stone | `kindling_stone` | Finale interaction | *«Last to sing, first to wake.»* |
| Moon Lantern | `lantern_moon` | See §4 | Plinth steps, one per step: *«Loam · Leaf · Stream · Grove · Hearth · Stone · Herd · Craft · Moon»* |
| Hushwell | `hushwell` | Spring basin | *«Open hand. All water starts as a gift.»* |
| Tilly's Cairn | `tilly_cairn` | Small cairn at the last switchback | A flat stone, scratched: "Far enough, Tilly. — H." |
| Cloud Sea view | `cloud_sea` | Viewpoint; ending shot | none |

### 7.13 Spirit Glade (`spirit_glade`)

**History.** A hidden hollow in the heart of the Green Step, reachable only by spirit paths in mist. The Hollen held
the Meetings here (where people sat with Wardens). Ringed by mistblossom trees that bloom in every season, a little.

**Landmarks.**
- **The Meeting Stones** — nine low seats in a circle, each a different size (the toad's is very wide).
- **The Glade Pool** — still, shallow, reflecting the sky of a different time of day than the real one.
- **The Everbloom** — a mistblossom tree with blossom, leaf, fruit and bare twig all at once.
- **Sable's seat** — a flat stone at the edge where the mist-reader sits.

**Found here:** rare forage (glade-only), mistmotes, spirit-touched seeds.

| POI | Spot id | What | Sign / inscription |
|---|---|---|---|
| Meeting Stones | `meeting_stones` | Nine seats | Centre stone: *«Sit with them. Say little.»* |
| Glade Pool | `glade_pool` | Reflects a different time | none |
| Everbloom | `everbloom` | Year-round forage | none |
| Sable's seat | `sable_seat` | Sable's spot | none |

### 7.14 Interiors (short notes)

- **Farmhouse** — one long room (tier 1): hearth, bed alcove, tea chest (locked), kettle on its hook, Ottilie's
  almanac shelf. **Pantry** under the stairs: crocks, Ottilie's labelled jars ("PLUM 1201 — DON'T").
- **Kettle & Crane** — two-storey teahouse over the river; tasting counter, nine-cup grading tray, wall of tea tins, a
  framed page of Ysembre's ledger, a window seat over the Kettle.
- **Archive** — an old granary being turned into a museum; empty plinths, crates from Ostry, Dorian's desk buried in paper.
- **Elder Hall** — long meeting hall; the village copy of the Ledger; a map of the nine steps painted on the wall with
  every lantern marked (they glow when relit).
- **School** — one room, nine desks, a telescope at the window, the children's drawings of Wardens on the walls.
- **Smithy, Carpentry, Apothecary, Fishmonger, Inn, Lodge, Shrine Hall, family homes** — see each owner's design doc.

---
## 8. The calendar

### 8.1 The seasons on the mountain

**Mistbloom (spring).** The mountain wakes from the bottom up: the farm thaws in the first week while Cloudgate is
still deep in snow. Mist every few days. Frogs in the paddies by day five; fiddleheads in Cedarhush; bamboo shoots
mid-month. The Shrine Plum flowers first (around day 4), mistblossom on the middle steps in the third week. First Flush
tea in the second week. Late frosts until about day 18. Sounds: dripping, frogs, the river loud with snowmelt.
Smells: wet stone, green tea, woodsmoke. Light: pale, silvery, soft.

**Highsun (summer).** Long, green, humid. The paddies are full and shining; ducks everywhere. Afternoon storms roll
down from the peak around three, crash for an hour and clear. Fireflies over the Flats and the Kettle at night,
peaking in the last week. Cicadas in Whisperstalk. Herds go up to the High Shelf. Sounds: cicadas, thunder, water in
flumes. Smells: hot stone, cut grass, rain on dust. Light: strong, gold, deep shadows.

**Lanternfall (autumn).** Crisp, clear, the best views. Rice turns gold and is cut; persimmons glow on bare trees;
maples on the Green Step go red; chestnuts drop. Smoke from every chimney leans the same way. The village prepares for
winter: pickling, drying, mending walls. Lanterns are painted and repaired for the river festival. Sounds: wind,
threshing, geese going south. Smells: smoke, apples, roasting chestnuts. Light: low, amber, long.

**Stillsnow (winter).** Snow on every step. The river runs black between white banks. Short days; the lamplighter
starts her round at four. Steam rises from Steamrest (once it is warm again). Ice on Mirror Tarn thick enough to fish
through by the second week. People visit each other more, gossip more, drink more butter tea. Sounds: silence, snow
sliding off roofs, the kettle. Smells: cold, pine, broth. Light: blue days, orange windows.

### 8.2 The festivals

Each festival below lists: **origin**, **rituals**, **food**, **games**, **decorations**, **who does what**, and
**traditional phrases**. The festival system agent owns the actual activity design; use this for flavour and dialogue.

---

#### First Flush — Mistbloom 13 (Wick terraces / Kettlewick square)

- **Origin:** The day the Hollen picked the first tea of spring and left the first bud for Pekoe. In the 900s Ysembre
  Crane turned it into a contest to raise the standard of picking.
- **Rituals:** At dawn Madam Ysolde places the first bud on a saucer at the Ninefold Ring for Pekoe. The **picking
  contest** runs one hour on the old Wick terraces (or the square, set with potted bushes, if the map prefers): pick
  only flags. Then the **blind tasting**: nine unmarked cups, guess the cultivar and grade.
- **Food:** fresh green tea in everything — tea-leaf rice, tea-smoked eggs, green tea dumplings, spring greens salad.
- **Games:** children's "fastest flag" race; the "nose guess" (sniff the lid, name the tea).
- **Decorations:** green ribbons on lantern posts; tea-leaf garlands; the good cups out on long tables.
- **Who does what:** Ysolde judges; Wren competes and is very nervous; Posy heckles kindly from a chair; Maribel runs
  a dumpling stall; Oriel announces; Pim tries to cheat.
- **Phrases:** *"A flag on every stem!"* (good luck) · *"First to Pekoe."* (said when pouring the first cup out)

#### Mistblossom Viewing — Mistbloom 26 (the Shrine, Hundred Steps and Cedarhush edge)

- **Origin:** A Hollen custom of sitting under the first blossom of the high trees to "see the mountain breathe pink".
  Later merged with the custom of giving small gifts to people you meant to thank all winter and didn't.
- **Rituals:** Picnic blankets under the mistblossom; a **gift exchange** (each person draws a name from Sister Yew's
  bowl); at noon everyone falls silent for a moment to watch petals fall ("letting the mountain speak").
- **Food:** mistblossom dumplings, pickled blossom tea, rice balls wrapped in cherry-like leaves, sweet bean cakes.
- **Games:** catching a falling petal before it lands means a wish; the first person to catch nine wins a garland.
- **Decorations:** paper streamers in pale pink and white; blankets in family colours; small lanterns hung low in trees.
- **Who does what:** Lune paints blossom on paper lanterns; Linnet teaches children petal-counting; Stellan sleeps;
  Hollis pretends not to enjoy it.
- **Phrases:** *"She's breathing pink."* · *"Nine petals, one wish."*

#### Paddy Splash — Highsun 11 (Reed's Commons)

- **Origin:** Communal planting days on the shared paddies, when every family came to transplant rice together. It
  became a race when the Reeds and the Larks began competing (c. 900, and never stopped).
- **Rituals:** A **rice-planting race** (straight rows, judged for speed and straightness), then **duck herding**
  (move a flock through gates with a bamboo pole). Anselm makes a speech about ducks. Ottilie used to win; the Reeds have
  won every year since 1196 and Anselm is quietly sad about it.
- **Food:** cold noodles, cucumber pickles, grilled corn, iced barley tea, watermelon cooled in the river.
- **Games:** mud tug-of-war over a paddy; frog-catching for children (always released).
- **Decorations:** straw hats with ribbons; little flags on bamboo stakes marking lanes; the Sharing Sluice decked
  with flowers.
- **Who does what:** Anselm hosts and competes; Ilka and Tobin are a fearsome planting team; Juno catches frogs;
  Maribel feeds everyone; Oriel judges and is splashed, on purpose, every year.
- **Phrases:** *"Feet in, back bent, rows straight!"* · *"The ducks decide."*

#### Firefly Vigil — Highsun 27 (the Flats and the Kettle at night)

- **Origin:** A Hollen remembrance: summer's dead were remembered by watching fireflies, which were believed to be
  the mountain's way of showing the dead were still nearby and well. Over centuries it softened into a quiet night walk.
- **Rituals:** At dusk, all lanterns in the village are dimmed. People walk slowly along the river in pairs or small
  groups, counting fireflies under their breath. Each person counts to themselves; at midnight on Oldbridge everyone
  says their number. Whoever's is closest to the "true" count (Linnet's, from the school roof) is lucky for a year.
- **Food:** small sweet rice cakes in leaf parcels, cold mint tea; nothing hot.
- **Games:** none loud. Children are allowed to stay up.
- **Decorations:** none. That's the point. Paper lanterns are hooded with indigo cloth.
- **Who does what:** People walk with someone they care about. A good evening for quiet friendship and romance
  scenes. Sister Yew says names at the bridge for anyone who wants them said.
- **Phrases:** *"Walk soft."* · *"How many?"* · *"Enough."* (the traditional answer when someone doesn't want to say)

#### Harvest Table — Lanternfall 14 (Kettlewick square, long tables)

- **Origin:** The Hollen's harvest-end feast, where every household brought its best dish and Oben was offered the first
  bowl. The judging was added in 1102 when two families argued over whose dumplings were better for a whole winter.
- **Rituals:** A potluck on long tables. Everyone brings a dish. Elder Oriel and Berto (and, last, Oben's empty bowl)
  judge — kindly; every dish gets a comment, never a score. One dish is chosen to go into **the Village Book** of recipes.
- **Food:** everything. Traditional: Oben's pot, chestnut rice, roasted squash, persimmon cake, new rice wine.
- **Games:** the chestnut roll (roll a chestnut down the Hundred Steps; furthest wins); apple-bobbing in the fountain.
- **Decorations:** sheaves of rice tied to lantern posts; strings of dried persimmons; the Ninefold Ring wreathed in
  maple leaves.
- **Who does what:** Berto cooks too much and cries at speeches; Maribel runs the serving; Posy brings the same pickles
  she has brought for sixty years; Dorian brings something store-bought from Ostry and is gently mocked.
- **Phrases:** *"For Oben, first."* · *"It's honest!"* (here, said fondly about a burnt dish) · *"Sit, there's room."*

#### Lanternfall — Lanternfall 28 (Lantern Bridge and the Kettle)

- **Origin:** The festival that gives the season its name. Every household makes a small paper lantern, writes on it
  what it wants to let go of and what it hopes for, and floats it down the Kettle on the last night of autumn. The
  river carries the lanterns down the mountain "to tell the lowlands we're still here". Since 1199 the village has
  floated them with the great lanterns dark; this festival carries **main story beats** (the state of the lanterns is
  marked publicly; the player's progress is spoken of by Oriel).
- **Rituals:** Lantern-making in the afternoon (Lune teaches). At dusk Oriel reads the year's Ledger entries aloud.
  Then everyone launches their lanterns from Lantern Bridge at once on the bell. People watch until the last light
  goes round the bend.
- **Food:** roasted sweet potatoes, chestnut soup, hot cider, rice crackers.
- **Games:** guessing whose lantern is whose by its painting.
- **Decorations:** paper lanterns in every colour; Lantern Bridge lined with candles.
- **Who does what:** Lune is at her happiest; Kesh rows his old skiff out to free stuck lanterns; Oriel speaks;
  Yew blesses the river; children race along the bank following their lanterns.
- **Phrases:** *"Carry it down."* · *"Tell them we're here."*

#### Steam & Snow Fair — Stillsnow 12 (Steamrest Springs and Mirror Tarn)

- **Origin:** Hollen families came up to the hot springs in midwinter to wash, dye cloth and trade. Under the Finches
  in the 1000s it became a fair with contests. Held at the cooled springs as a cold, brave, slightly sad fair until the
  Hearth Lantern is relit (then the steam returns and the fair is joyful).
- **Rituals:** **Snow sculpture** (theme announced each year; Wardens are a favourite), **ice fishing** on Mirror Tarn,
  a soak in the springs (if warm), the egg-cooking race.
- **Food:** spring-cooked eggs, butter tea, hot noodles, sweet ginger soup, roasted chestnuts.
- **Games:** snowball war (schoolchildren vs. everyone), sled races down the inn path.
- **Decorations:** red cloth on the snow, ice lanterns (candles in hollow ice blocks) along the paths.
- **Who does what:** Berto hosts theatrically; Kesh and Thessaly run ice fishing; Ilka and Stellan argue about sculpture
  structure; Tobin builds a snow bell that actually rings.
- **Phrases:** *"Steam and snow!"* (toast) · *"In you go."* (into a pool)

#### Long Night Kindling — Stillsnow 28 (Kettlewick square, Shrine; Cloudgate after the ending)

- **Origin:** The First Kindling (Year 41), when all nine lanterns were lit for the first time on the longest night.
  Every year since, the keepers relit their lanterns from the Firstflame's line and the village lit every lamp it owned.
  The names of that year's dead are spoken. Since 1199 the great lanterns have stayed dark; the village lights its own.
- **Rituals:** At dusk the **Kindling Brazier** at the shrine is lit by Sister Yew. Everyone carries a flame down the
  Hundred Steps and lights every lantern in the village, door by door, in silence until the last one, when everyone says
  *"Light kept"* together. The names of the year's dead are spoken by Oriel. Then reflections: neighbours share one thing
  they're glad of from the year. A whole-year reflection scene for the player belongs here.
- **Food:** Long Night soup (nine ingredients), sweet rice wine, honey cakes in the shape of the nine-dot.
- **Games:** none; it is a quiet, warm festival. Children stay up and fall asleep in laps.
- **Decorations:** every lantern, candle and lamp in the village, lit. Evergreen boughs. Nine-dot paper cut-outs in windows.
- **Who does what:** Yew lights; Oriel speaks names (in 1204 the first will be *Ottilie Lark*); Lune runs the round with
  everyone following; Posy sits by the Ninefold Ring and touches the lit ones.
- **Phrases:** *"Light kept."* · *"I'll say the name."* · *"Nine for the nine."*

---
## 9. Flora and fauna

Real plants and animals (cedar, bamboo, plum, heron, macaque) are used under their real names. Special or invented ones
are listed here. Item writers: these are proposals; the item registry owns final ids.

### 9.1 Signature plants

| Name | Where | What | Lore |
|---|---|---|---|
| **Mistblossom** | Steps 3–7 | A tree with five-petalled pale pink flowers that open only after a mist night; fragrant like pear and rain. Bark silver-banded. | Said to be the Grandmother's favourite. The Hollen planted one at every step-house. Wood used for lantern frames. |
| **Mistgrass** | Damp walls, tarn edges | Fine silver grass. | Twisted into lantern wicks. Burns slow and clean. |
| **Mistmote lichen** | Old Hollen walls, north faces | Pale crust lichen that glows faintly in mist. | Mistmotes gather on it. Dyers make a grey-blue from it. |
| **Dewcap** | Cedarhush, Spirit Glade (mist only) | A small translucent mushroom that holds a bead of dew in its cap. | Eaten raw with salt. "A dewcap's worth" = a very small, perfect thing. |
| **Cedar ear** | Cedar logs | Brown, ear-shaped mushroom. Common. | The staple soup mushroom. |
| **Lantern-gill** | Root Cellars, Lantern Vaults | A mushroom whose gills glow amber. | Delvers stick one in their hat band. Bad luck to eat one in the Stair. |
| **Bellflower** | High Pasture | A blue nodding flower whose seed-heads rattle. | Tuft's flower. Children shake them to "call the serow". |
| **Grandmother's shawl** | High walls, Steps 2–4 | A grey trailing moss in long curtains. | Used to pack lantern boxes and stuff pillows. |
| **Ember fern** | Ember Roots, Steamrest vents | A fern with copper-red fronds that is warm to the touch. | Burns without smoke. Cooks put a frond under a pot to keep it warm. |
| **Hushbell** | Just below Cloudgate | A small white bell-flower that blooms *in* the snow in Stillsnow. | Picked only for Long Night; one is laid on the Kindling Stone. |
| **Snow herb** | High steps, winter | Bitter silvery leaves. | Remedy for coughs (Vey apothecary). |
| **Sunfruit** | Farm orchards | A small citrus, bumpy-skinned, very fragrant, sour. | Lowland tree grafted onto mountain stock by the Quinces in 1001. |
| **Wall pepper** | Dry-stone walls, sunny side | A succulent with yellow star flowers. | "Where wall pepper grows, the wall drains well." Masons check for it. |
| **Kettle reed** | The Flats, tarn edge | Tall reed with a brown plume. | Thatch, mats, flutes (the mist-readers' flute). |

### 9.2 Animals of the mountain (ambient)

- **Grey herons** (Sill's birds) on the Flats; **wagtails** on every wall; **mountain jays** that steal shiny things;
  **snow buntings** on Cloudgate; **owls** in Cedarhush (Hollis's owlets are tawny); **swallows** in the eaves in summer.
- **Macaques** are rarely seen on the lower steps but sit in the Mother Bushes in winter.
- **Red squirrels**, **hares**, **badgers** (Dolm's cousins; delvers never harm one), **martens**, **serow** (very rare,
  very shy), a **red fox** that lives near the Listening Cedar and is definitely just a fox.
- **Fireflies** (summer), **silk moths** (after the Herd boon), **dragonflies** in the paddies, **cicadas** in bamboo.
- **Tree frogs** that sing before rain ("the frogs are calling the weather").
- **Butter** — Fen's pack-yak, honorary animal of the mountain.

### 9.3 Fish people tell stories about

These are proposed legendary/story fish; the fish registry owns stats.

- **Old Lantern-Eye** (Mirror Tarn) — a huge, ancient golden carp with one milky eye that glows faintly. Orlo stories
  say it swam up the Long Pour the year of the First Kindling and has been in the tarn ever since. Catching it and
  releasing it is part of Kesh's family lore: his grandfather hooked it once and let it go, and it brought him a
  silver ring in its mouth the next year (unproven).
- **The Mist Char** (Bellbrook, mist days only) — a small char whose sides shimmer like mistglass. You can only see it
  when you can't see much else.
- **Ninebarb** (the Kettle, under Oldbridge) — an enormous whiskered catfish with nine barbels. Children believe it eats
  dropped chimes. When the river was dredged in 1090 they found forty-one chimes in its hole.
- **The Glass Trout** (Drip Galleries cave pools) — a colourless trout you can see the bones of. Delvers think catching
  one means you'll find your way back up.
- **Corwin's Pike** (Mirror Tarn, deep water) — a long, dark, toothy pike that broke the last Stream keeper's line nine
  times. Kesh would like to catch it for him.
- **Embergill** (Steamrest pools, after Hearth boon) — a little red fish that lives only in warm water.
- **The Heron's Fancy** (paddies, summer dusk) — a silver loach so quick herons wait all day for one.

### 9.4 Creatures of the Depths (folklore)

The monster agent owns mechanics. This is what villagers and delvers *say*.

- **Mosslings** — knee-high clumps of moss with stubby legs. "Just the Stair keeping itself tidy." They eat dropped food
  and grow on it. Delvers flick them off their boots. Harmless until cornered.
- **Drip-bats** — pale bats that hang from wet ceilings and drop when you pass. Folk belief: they're the Stair's way of
  checking you're paying attention. Their droppings grow glow-moss.
- **Jar-mimics** — storage jars from the Root Cellars that have sat in the dark so long they forgot they were jars.
  Hollen jars held seeds and grain; the mimics are "still hungry for what they were meant to hold". Garrick swears one
  followed him home.
- **Gloom wisps** — small cold lights, the opposite of mistmotes: sparks that went out and turned sour. They gather where
  lanterns once burned and drain warmth. Relighting a vault's lanterns drives them off. Not evil; lonely and cold.
- **Stone crabs** — crabs with shells of real rock, found in the deeper wet places; Dolm's "doormen". They sit very still
  in walls; you find them when you hit one with a pickaxe.
- **Ember beetles** — fist-sized black beetles with glowing undersides, living on the heat of the Ember Roots. The
  Hollen kept them in cages as hand-warmers. Wild ones are cross about it still.
- **Hollow stags** — tall stags of pale stone and empty air, seen in the Mistglass Seams and below. Folklore: the shapes of
  animals that came down into the Stair to sleep with the Wardens and forgot to wake up. They guard sleepers. Treat them
  with respect; delvers bow to one before fighting it.
- **Biome guardians** (the six bosses) — delvers' stories call each "the Keeper of the floor" and describe them as things
  the Hollen *set* to guard each store, or things the store grew into. None are monstrous in origin; all are
  something that was asked to keep a place and kept it too long. Defeating one should feel like relieving a sentry.

---

## 10. The Hollow Stair

### 10.1 What it is

The Hollow (Hollen) Stair is a single long descent, cut over nearly five hundred years (Year 60 to the Sealing in 520), from Stonebrow down into the
Grandmother's heart. It was never just a mine. Each section was dug for a purpose, and each later generation added a
section below the last. Delvers in the 1000s–1100s explored it for ore and relics; the Delvers' Guild charted down to
floor 50 (Garrick, 1158), the Deep Door. Floors 31–50 lie behind **Dolm's Gates**, open only while the Stone Lantern burns (shut since 1171). The **Deep Door** (sealed 520) opens only for someone who has woken Dolm in person; beyond it only the
Hollen went.

The Stair is generated per visit in-game; in lore, it is a vast branching labyrinth around a central descent, and the
layout shifts because "the mountain moves in her sleep". Delvers accept this the way farmers accept weather.

### 10.2 The six biomes — what each was for

| Floors | Biome | What the Hollen used it for | What they stored or hid | Dressing for map makers |
|---|---|---|---|---|
| 1–10 | **Root Cellars** | Larders and seed stores. Cool, dry, constant. | **The Seed Hoard**: sealed jars of every crop the Hollen grew, labelled with step-marks. Some still viable (lost cultivars, ancient rice). | Earthen walls held by timber; rows of big clay jars (some broken, some mimics); root-curtains through the ceiling; shelves cut in rock; harvest tallies scratched on walls. |
| 11–20 | **Drip Galleries** | Water. Cisterns fed by the Stonebrow sluice; counting pools to measure each year's rain. | **The Counting Pools**: nine stepped basins whose water marks recorded droughts and floods for 600 years. The Hollen read the mountain's health here. | Wet limestone, flowstone, stone channels and spillways, cave pools with glow-moss, carved water-level marks with years. |
| 21–30 | **Lantern Vaults** | Training and memory. Keepers learned wickcraft here; spare lanterns were stored; the **Hall of Keepers' Names**. | **Spare lantern hearts** (mistglass), the original **Kindling Song** carved in full, and the names of every keeper, carved when they died. | Carved halls, pillars, rows of dead stone lanterns (relightable for safety), niches with name-plates, nine-dot friezes. |
| 31–40 | **Mistglass Seams** | Quarry for mistglass. Also where the mountain mist is "born": warm air from below meets cold water and fogs. The Hollen called this **the Lungs**. | **Unfinished panes**; a workshop where they shaped lantern hearts; the first mistglass ever found (a fist-sized lump with a spiral cut in it). | Fog-filled crystal caves, pale glowing seams, chisel marks, abandoned sledges, fog so thick lanterns are essential. |
| 41–50 | **Ember Roots** | Forges and kilns, using the mountain's own heat; the warmth that also feeds Steamrest. | **The Bell Moulds**: the Hollen cast bronze here, including the wind-bells of the lanterns and the shrine bell. Tobin would cry. | Warm red-black rock, steam vents, roots of the mountain glowing like coals, ruined forges, slag, embershard crystals. |
| 51–60 | **The Sleeping Deep** | Nothing practical. The Hollen came here to sit with the Wardens, and to keep the Firstflame. | **The Wardens' Bed** and **the Firstflame**. | Smooth, ancient, almost organic stone; huge silent caverns; faint heartbeat thrum; glow-moss stars on the ceiling; carved nine-dots everywhere, all hollow until the Wardens wake. |

### 10.3 The truth at the bottom

On floor 60 is a round chamber, **the Wardens' Bed**: nine great hollows in the floor around a central plinth, each
hollow shaped to a sleeping animal — a toad, a macaque, a heron, a fox, a bear, a badger, a serow, a moth, an owl. When
the player arrives, every hollow whose Warden has been woken is empty and softly glowing; any still asleep holds a dim
shape of light breathing slowly. **Hush's hollow is always empty**, and has no dust in it: Hush never came down. The owl
has been sleeping on Cloudgate all along, under the snow, beside its dark lantern (see §10.6). This is the first clue
players get to the finale's reveal.

On the plinth sits **the Firstflame**: a small, steady flame in a stone bowl, burning on nothing, fed (the Hollen
believed) by the mountain's own warmth rising from the Ember Roots. It was carried down from the First Kindling in Year
41 so that, whatever happened above, there would always be a flame descended from the first. Every keeper of the Moon
Lantern once came down here to light their wick from it. That stopped in 520 when Dolm sealed the Deep Door; after
that the keepers relit from each other's lanterns, the line unbroken from lantern to lantern, until 1199 broke it.

Carved around the plinth, in Hollen marks, is the **Keeping Words** (lore text `inscription_keeping_words`). The
meaning: the bargain was never a trade of services. The lanterns were never payment. The Hollen and the Wardens agreed
to *keep each other company*. A lit lantern meant "we are still here"; a Warden's care meant "so are we". The Wardens
slept not because the deal was broken but because they believed everyone had gone.

This is the emotional key of the ending: the player doesn't defeat anything or pay anything. They come back, and
say "we're still here", and the mountain believes them.

### 10.4 Dolm's trial

The last floor's guardian (the sixth boss) is the Stair's final sentry. Folklore and the inscription suggest it was set
by the Hollen to keep the Firstflame from anyone who would take it *for themselves*. After its defeat, Dolm appears (if
awake) and asks one question before the player may take a flame: *"Who is it for?"* Any answer that names someone other
than the player (the village, grandmother, the Wardens, "everyone") is accepted. (If quest design prefers no choice,
the player simply answers "Everyone" — Ottilie's answer, recorded in her notes.)

### 10.5 Carrying the Firstflame

The player lights a hand lantern (any) from the Firstflame. Suggested mechanic: a key item **Firstflame Lantern**
that cannot be dropped, sold or put out. The lantern rite at Cloudgate (one rare thing from each domain) can only be
completed by a player carrying it. In co-op, any player can carry it; it can be passed hand to hand (a nice moment).

### 10.6 The finale on Cloudgate Pass

With eight lanterns lit, the cloud on the summit path thins (the ninth boon in GDD opens Cloudgate; in lore, the
eight Wardens awake *push the grey back far enough* for the path to be climbable). The player climbs past **Tilly's
Cairn** at the last switchback (Ottilie's line here). On the saddle: the Moon Lantern, the Kindling Stone, snow, cloud
sea below, night.

1. The player places the nine rare offerings and sets the Firstflame lantern on the Kindling Stone.
2. The Moon Lantern's mistglass heart catches. The light goes *out* through the cloud like a ring on water.
3. Far below, all eight other lanterns flare in answer — visible from the summit as nine points of light down the
   mountain (camera pull-out) — and in Kettlewick the Ninefold Ring blazes.
4. The snow around the lantern lifts and turns: Hush has been sitting here all along, the snowbank was its back.
   It opens its eyes. It opens its wings; they cover the sky.
5. Hush speaks to the player — by name, if available — and then says one more name: *"Ottilie."* A pause.
   *"She said you'd come. She said it every Long Night. I heard."*
6. The grey lifts from the whole mountain; mist turns silver and gentle; Cloudgate opens to the sky.
7. If the finale occurs on the Long Night Kindling (Stillsnow 28), the village sees it from the square and every
   villager says *"Light kept."*
8. Credits over the descent: each Warden glimpsed in its place, awake.

---

## 11. Ottilie Lark, your grandmother

### 11.1 Who she was

**Ottilie Lark** (1122–1203), "Tilly" to Posy and to almost no one else; "Mistress Lark" to the young; "the Lark" to the
village. Farmer of Ninth Step Farm for sixty years, keeper of the Loam and Moon lanterns from 1146, bred the **Lark's
Ribbon** tea cultivar over forty years.

- **Look:** small, wiry, weathered; grey hair cropped short "because it was quicker"; a man's old straw hat; a cardigan
  with patched elbows; reading glasses on a cord she never used.
- **Character:** stubborn, funny, practical, impatient with fuss, sentimental in private. Talked to plants. Hated being
  helped and loved helping. Wrote notes on everything — jar labels, wall stones, the backs of seed packets. Kept a garden
  almanac for sixty-one years (the shelf in the farmhouse).
- **Her child (your parent)** went down to Ostry at nineteen, during the Leaving, and stayed. They wrote, and visited
  some summers when you were small. Ottilie never asked them to come back and never stopped hoping someone would. You
  remember the farm faintly: the smell of the tea shed, a toad by a door, a woman laughing at you for being afraid of a
  duck. (Leave the parent's name and gender unstated; leave the player's gender unstated.)
- **Her husband**, Aurel Lark (1118–1170), came up from the Flats (a Reed cousin, which is why the Reed rivalry is
  family business). Lost to a winter fever. She rarely spoke of him and kept his pipe on the mantel.
- **Her last years:** after 1199 she gardened, taught Wren to pick flags, wrote letters, and walked up the Switchback
  each dusk to touch the Ninefold Ring. She knew she was ill and told no one but Posy and Doc Maren.

### 11.2 Her farm

Ninth Step Farm as she left it: the lower field half-worked (a row of overwintered leeks; the ninth furrow left empty),
the middle step's paddies silted, the upper step lost to bramble with the **Lark's Ribbon** bush surviving in a
sheltered corner by the step-house ruin. In the farmhouse: kettle on its hook; tea chest locked (key in the stone toad);
almanac shelf; Aurel's pipe; a framed pressed tea leaf; her hat on the peg.

### 11.3 Ottilie and Posy

They met at three and four, fighting over a duck. They were inseparable until Posy married into the Wick tea terraces
and they became rivals in tea as well as friends. Their great tie at First Flush 1139 is the village's favourite argument
(Posy: "I won." Ottilie, every year for sixty years: "You did not."). They kept a **tin exchange**: every spring each
sent the other a tin of her first tea with a note inside the lid. Posy has all of Ottilie's lids in a box. When Posy
broke her hip in 1191 it was Ottilie who walked up to tend the Leaf Lantern for her until she couldn't manage both. Posy
found her in 1203. Posy is the one who hands the player the letter and the farm key, and Posy will cry exactly once,
offscreen, and deny it.

### 11.4 The letter (received on arrival)

Mail/quest id suggestion: `grandmother_letter`. The full text below is canonical for the arrival mail/cutscene. The
LoreDef `letter_grandmother_first` carries a lightly trimmed copy (≤ 250 words) for the lore collection; same voice,
same facts.

> My dear one,
>
> If Posy has handed you this, then I've gone on ahead and the farm is yours. Don't be sad for long. I had eighty-one
> springs on this mountain and I liked nearly all of them.
>
> I won't pretend the place is tidy. The upper steps have gone to bramble, the glasshouse lost its roof the winter
> after the long wind, and the walls on the middle step lean like old men at a gate. The lower field is good. Start there.
>
> You'll have heard the lanterns are dark. All nine, now. I kept the Ninth as long as my knees would climb to Cloudgate,
> and one winter longer than that, and then I couldn't. I'm sorry for it. It was never a thing one person could carry,
> which is the whole point of it, and I was too stubborn to say so while there were still people to say it to.
>
> The Wardens aren't angry. They're waiting. There's a difference, and it matters.
>
> You don't have to do any of it. A farm is plenty. But if you find yourself on the Switchback at dusk, looking up at
> the dark posts, and something in you says *well, someone ought to* — that's the mountain talking. She was always glad
> of company.
>
> Some things you should know. Posy knows everything I forgot to write down. The spring runs cold but never runs out.
> Hale will grumble and then do good work. Don't pay Fen's first price. Leave the ninth furrow.
>
> The kettle is on its hook by the stove. Put it on. Then go outside and look at the view before you do anything else.
> That's an order.
>
> With all my love, and a great deal of mud,
> Your grandmother,
> Ottilie Lark
>
> P.S. The key to the tea chest is in the toad.

### 11.5 Five more of her letters and notes (found later)

All are LoreDefs in `src/content/lore/letters.ts`. Suggested triggers:

1. **`note_tea_chest`** — *Found inside the tea chest* (opened with the key from the stone toad). Her note on the Lark's
   Ribbon: what it is, where the last bush is, how to take cuttings. Starts the Lark's Ribbon quest.
2. **`letter_to_posy_unsent`** — *Found in the farmhouse almanac shelf, Lanternfall Year 1* (or after 4 bonds with Posy):
   a letter to Posy she never sent, about the 1139 First Flush — admitting Posy won, and that she'll deny it to her grave.
   (Give it to Posy: special scene.)
3. **`note_moon_lantern`** — *Found at Tilly's Cairn on Cloudgate path, or in the Lantern Vaults* — her keeper's notes
   on lighting the Moon Lantern: the climb, the words, the oil, and where the Firstflame is ("Dolm knows. Ask him nicely").
4. **`letter_to_grandchild_unsent`** — *Found under the glasshouse floor after the Loam boon:* a letter written to the
   player as a child, after a summer visit, never sent. About the duck.
5. **`note_almanac_last_page`** — *Found in her almanac, last page (read after relighting four lanterns):* her final
   almanac entry from Stillsnow 1203: weather, a frost, one line about what she hopes.

Plus margin notes in her recipe book (`marginalia_lark_recipes`) and jar labels (flavour for item descriptions).

---
## 12. Open mysteries and quest hooks

Each hook names who it involves and where. Quest designers: take freely; tell `lore` (via the orchestrator) if you
resolve a mystery so the bible stays true. Personal backstory in a hook defers to the cast bible.

1. **The Lark's Ribbon.** Ottilie's cultivar survives as one bush on the overgrown upper step. Clear the bramble, take
   cuttings, grow it back to a row. Reward: the cultivar; Posy's reaction. (Ties: `note_tea_chest`.)
2. **Posy's win.** The unsent letter admitting Posy won in 1139. Deliver it — or don't. (Ties: `letter_to_posy_unsent`.)
3. **The hanging car.** The ropeway car still hangs over the drop. What's inside? (The 1171 mail sack: undelivered
   letters, including one from Ottilie's child, newly settled in Ostry, that she never received. Nessa helps deliver the
   rest, decades late, to whoever is left. Lore text `note_ropeway_mailsack`.)
4. **The Seed Hoard.** Root Cellar jars hold Hollen seeds. Bring jars to Sorrel/Anselm to germinate a lost rice or
   the Hollen Old Leaf tea.
5. **The Counting Pools.** Dorian wants the Drip Galleries' water marks copied: they record 600 years of weather.
   Reward: the Almanac's "long view" — better forecasts.
6. **Corwin's Pike.** Catch the pike that beat the last Stream keeper nine times, and send a
   drawing of it (Lune will paint one) or a single scale to Corwin Orlo in Ostry via Nessa. A letter comes back.
7. **The Amberside cradle.** In Amberside House, a cradle and a child's scratched promise "we will come back". After the
   Herd boon, a letter from an Amberside grandchild in Ostry asking about the old house. (Opens a light "returning
   families" thread for post-game.)
8. **Old Lantern-Eye's ring.** Kesh's grandfather's story of the carp with a silver ring. Catch and release the carp;
   the next season, a ring is on the dock.
9. **Ysembre's Gold.** The Kettle & Crane founder's lost cultivar: a pressed leaf in the ledger, a clue in the Lantern
   Vaults. Madam Ysolde's secret sentimental quest.
10. **The weather-cock crane spins.** Every Hask must mend the crane once. Tobin hasn't. Help him (bell-casting tie).
11. **The Bell Moulds.** In the Ember Roots, the Hollen's bronze moulds. Bring a mould to Tobin; he casts a bell for
    the Herd Lantern (its original was stolen/lost), or for the shrine.
12. **Garrick's knee.** Garrick says he broke his knee fighting a hollow stag on floor 50. The Stone Lantern's carved
    record says he fell in the Drip Galleries on floor 14 carrying a stranger's child out. Which is the tall tale?
    (The second. He tells the first so nobody thanks him.)
13. **Who keeps the lanterns now?** As each lantern is lit, someone must keep it. A post-lantern quest per lantern to
    find a new keeper among the villagers (Kesh for Stream, Lune for Craft, Bram for Herd, Wren for Leaf…).
14. **The Hush Hole.** Why does the bamboo stop whispering in one hollow of Whisperstalk? (It's directly above an air
    shaft from the Mistglass Seams: the Lungs breathe there. Sable knows.)
15. **The tenth niche.** The Wardens' Bed has nine hollows — but the Hall of Keepers' Names in the Lantern Vaults has a
    tenth, blank name-plate at the end of the newest row, reserved. It's for whoever keeps the Moon Lantern next.
16. **Sable's teacher.** Sable once had a teacher; mist-readers pass the craft one to one. Where is the old reader's
    mask? (Hidden on the Far Shore. Sable's choice what to do with it.)
17. **The Sluice.** The rusted Stonebrow sluice. Opening it refills the Drip Galleries' cisterns (new fishing spots in
    the Stair) but lowers the Bellbrook for a season (Bram is unhappy). Choose a season.
18. **The Footstone's other side.** Dorian believes the Footstone has a second inscription on its buried face. Digging
    it out risks the wall. Ilka refuses unless you help rebuild it properly.
19. **Dolm's change.** A delvers' superstition says the pebbles left at the Stair mouth are counted. Garrick has a jar
    of pebbles from every delver who ever went in. One is missing: Ottilie's (she went down once, in 1150, and never
    said why — her moon-lantern notes reveal she tried to reach the Firstflame).
20. **The Village Book.** The Harvest Table recipe book is missing the years 1170–1199; whoever kept it moved away.
    Collect recipes from villagers to fill the gap.
21. **The Night Market's sign.** After the Craft lantern, the Night Market needs its old painted sign, last seen in
    the attic of Amsel Tarrow's house (now Lune's). Lune hasn't opened the attic since 1188.
22. **Linnet's comet.** The schoolteacher's star charts and Hollen carvings in the Lantern Vaults both show a
    "tenth light" in the winter sky every 81 years. It is due. (A Stillsnow night event: a slow comet over Cloudgate.)
23. **The grey and the honest tea.** Since the grey came, tea from the Wick terraces tastes of ash. Posy wants the Wick
    terraces cleared for one last harvest of her own.
24. **The lowland letter.** A letter from Ostry from the player's parent arrives in Year 2: "Is it true you've lit the
    lanterns?" A thread for those who want to write back.
25. **Brumble's joke.** Brumble begins a joke when it wakes. The punchline comes one in-game year later, on the same
    day, if the player visits the Loam Lantern. (It is a very bad joke about a worm.)

---

## 13. Naming guide

Kettlewick naming is English-rooted, plain, and rural, with a light Hollen undertone of soft vowels. Avoid anything
that sounds borrowed from a specific real culture's language, any existing game's names, and anything grand.

### 13.1 People

- **Given names:** two syllables or one; old-fashioned, soft, slightly unusual: *Wren, Posy, Oriel, Odessa, Ilka,
  Kesh, Lune, Yew, Hale, Bram, Nessa, Anselm, Ysolde, Stellan, Ottilie, Aurel, Corwin, Amsel, Bertolf, Ysembre*.
  New ones in this vein: *Tamsin, Edda, Rook, Imber, Corra, Wynn, Pell, Lorne, Mabry, Hester, Ansel, Tavi, Briar,
  Juno, Fenna, Holt, Orrin*. Children often have plant or bird names.
- **Family names:** old families have trade-names (one syllable or two: *Hask, Quince, Brandt, Orlo, Thane, Wick,
  Crane, Tarrow, Marrow, Vey, Reed, Lark*). Incomers have place or compound names (*Aldermoor, Ashgrove, Calloway,
  Farrow, Solace, Stonehand, Amberside*).
- **Patterns:** *[soft first name] + [crisp trade surname]*. Nicknames are blunt: "Old", "Granny", "Little", or a
  job ("Tea Wren" to distinguish from Wren the bird).
- **Hollen names** (ancient, for inscriptions and Keepers' Wall): two or three syllables, open vowels, liquids and
  soft stops: *Amaru, Teleh, Onnu, Silva, Maro, Ilun, Berren, Ossa, Halu, Neim, Ruva*. Doubled consonants allowed. No
  apostrophes, no hard "k" clusters, no "-ax", "-ex", "-us" endings.

### 13.2 Places

- **Compound English descriptives:** *Kettlewick, Cedarhush, Whisperstalk, Steamrest, Stonebrow, Cloudgate*. Pattern:
  [thing] + [quality or old word]. Old words to reuse: *-wick* (settlement), *-brow* (cliff top), *-hush* (quiet place),
  *-bowl*, *-shelf*, *-step*, *-pour*, *-well*, *-fold*.
- **Named features:** *The* + plain noun (*the Kettle, the Lip, the Flats, the Knuckle, the Footstone*), or
  person's-noun (*Lark's Bench, Orlo Dock, Tilly's Cairn, Amberside House*).
- **Numbering:** steps are ordinals (*the Ninth Step*), bends and waystones are counted in dots.

### 13.3 Plants and creatures

- Real names for real things. Invented ones: [mountain thing] + [plain noun] (*mistblossom, dewcap, cedar ear, ember
  fern, hushbell, wall pepper, kettle reed*), or a folk name (*grandmother's shawl*). Fish: descriptive or story names
  (*Old Lantern-Eye, Ninebarb, the Mist Char*). Monsters: [place or material] + [animal] (*drip-bat, stone crab, ember
  beetle, hollow stag*) or a diminutive (*mossling*).

### 13.4 Dishes and drinks

- Plain description + place or person: *Switchback noodles, Kettle buns, Steamrest eggs, Oben's pot, Delver's loaf,
  Heron's share*. Teas: cultivar + style (*Mothermist green, Embertip black*). Never use real-world dish names that
  point at a specific culture where a plain description works ("steamed bun", "rice porridge", "noodle soup").

### 13.5 Things to avoid

Real brands; real people; names of existing games' characters, places or creatures; anything ending in "-ia" for a
place (too fantasy-kingdom); apostrophes inside names; capitalised abstractions ("the Darkness", "the Ancient Ones");
"Chosen", "Prophecy", "Destiny".

---

## 14. Glossary

| Term | Meaning |
|---|---|
| **Amaru** | Hollen name for the Grandmother: "the one who holds". |
| **Batter** | The backward lean of a dry-stone wall. |
| **Belly** | A bulge in a failing wall. |
| **Chime / string** | Currency: pierced brass disc; a cord of a hundred. |
| **Cold mist / the grey** | Heavy, still, chilling mist; came when the lanterns went dark. |
| **Copes, footers, throughs, hearting** | Parts of a dry-stone wall: top stones, bottom stones, long tie stones, packing. |
| **Dolm's change** | A pebble left at the Stair mouth for each ore taken. |
| **First Cutting** | Year 0: the first wall on the Ninth Step. |
| **Firstflame** | The flame from the First Kindling, kept in the Sleeping Deep. |
| **Flag / pair / bud / coarse** | Tea plucking grades. |
| **Flume / runnel** | Bamboo water channel / stone water channel. |
| **Footstone** | The first stone of the first wall, on the farm. |
| **Hollen** | The terrace-builders; ancestors of Kettlewick. |
| **Hollow Stair** | The Depths; corruption of "Hollen Stair". |
| **Keeper** | Person responsible for one of the Nine Lanterns. |
| **Kindling Song** | The nine-verse song of the First Kindling; sets the lantern order. |
| **Kitchen / guest / festival / lantern** | Tea grades (plain / fine / superb / radiant). |
| **Knotmarks** | Hollen syllable signs used in inscriptions. |
| **Lantern Ledger** | Book of every lantern lighting since the 600s, kept at the Shrine. |
| **Light kept** | Greeting and blessing: all is well; a promise is kept. |
| **Low-lie** | Valley mist. |
| **Mistglass** | Pale cloudy crystal from the Mistglass Seams; lantern panes. |
| **Mistmotes** | Tiny drifting lights in mountain mist. |
| **Monkey's share** | The first bud of First Flush, left for Pekoe. |
| **Ninefold Ring** | Nine witness lanterns in Kettlewick square. |
| **Ninth furrow** | The row left unplanted for Brumble. |
| **Nine-dot** | Three-by-three dot mark: the lanterns, the bargain. |
| **Oben's bowl** | The spare bowl at every feast. |
| **Puddle** | Clay layer that seals a paddy. |
| **Return** | The aftertaste of tea; the most important grading column. |
| **Spirit path** | Mist-only Hollen path. |
| **Step** | A terrace; also one of the nine great shelves of the mountain. |
| **Tarrow** | The lamplighter's hooked pole; also the Tarrow family. |
| **The Leaving** | The slow emigration to Ostry, c. 1000–1200. |
| **The Skirts** | The foothills below the Ninth Step. |
| **Vesper's stroke** | The deliberate unfinished mark on a handmade thing. |
| **Walk lit** | Farewell. |
| **Wickcraft / wickwright** | Making lights / a maker of lights. |
| **Year of the Stair (Y.S.)** | Years since the First Cutting. The game starts in 1204. |

---

## 15. Index of in-game lore texts

All in `src/content/lore/`. Ids are stable; other agents may reference them (e.g. a map object that opens a lore text).

| File | Ids |
|---|---|
| `books.ts` | `survey_of_the_nine_steps`, `masons_manual_walls`, `masons_manual_flumes`, `tea_grading_notes`, `kettle_crane_ledger`, `lantern_ledger_last_pages`, `lamplighters_primer`, `delvers_guild_rules`, `archivist_on_the_hollen_name`, `herbal_of_the_green_step`, `fishers_almanac_tarn`, `history_of_the_ropeway` |
| `inscriptions.ts` | `inscription_footstone`, `inscription_kindling_panel`, `inscription_keepers_wall`, `inscription_keeping_words`, `inscription_counting_pools`, `inscription_vault_lantern`, `inscription_mistglass_workshop`, `inscription_bell_mould`, `inscription_tired_shrine`, `inscription_hushwell`, `inscription_amberside_doorpost` |
| `legends.ts` | `legend_brumble_first_winter`, `legend_pekoe_and_the_bitter_bush`, `legend_sill_and_the_middle`, `legend_russet_long_way`, `legend_oben_spare_bowl`, `legend_dolm_sealing`, `legend_tuft_and_the_lost_kid`, `legend_vesper_crooked_lantern`, `legend_hush_first_kindling`, `legend_old_lantern_eye` |
| `songs.ts` | `song_kindling_song`, `rhyme_wardens_counting`, `rhyme_spirit_path_rules`, `lullaby_mist_on_the_step`, `song_planting_call`, `song_lamplighters_round`, `song_ferry_song` |
| `letters.ts` | `letter_grandmother_first`, `note_tea_chest`, `letter_to_posy_unsent`, `note_moon_lantern`, `letter_to_grandchild_unsent`, `note_almanac_last_page`, `marginalia_lark_recipes`, `delvers_log_floor_38`, `letter_amberside_child`, `note_ropeway_mailsack` |
| `almanac.ts` | `almanac_mist_sayings`, `almanac_spring_sayings`, `almanac_summer_sayings`, `almanac_autumn_sayings`, `almanac_winter_sayings`, `almanac_village_proverbs` |

