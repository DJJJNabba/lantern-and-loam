# Lantern & Loam — Cast Bible

> Owner: `cast` (character designer). Data lives in `src/content/npcs/<id>.ts` (one `NpcDef` per villager).
> This bible is the source of truth for **who these people are**; the data files are the source of truth for **where
> they stand at 14:30 on a rainy Thursday**. If the two ever disagree about a schedule, the data file wins and this
> document should be fixed. Everything here is original to this project (AGENT_GUIDE rule 5).
>
> World facts follow the lore bible (`docs/design/lore.md`): your grandmother is **Ottilie Lark** (1122–1203) —
> "Tilly" to Posy alone, "Mistress Lark" to the young, "the Lark" to the village; the year is 1204 of the Stair; the
> lowland city is **Ostry**. lore.md defers to this bible on personal detail; where they differ on a village custom,
> both are noted.

## How to use this document

- **Writers** (dialogue, events, mail): read *Voice* and *Inner life* before writing a line. Sample lines are tone
  references, not a script — do not reuse them verbatim more than once. Respect §16 of the GDD: short lines,
  concrete nouns, nobody explains the joke.
- **Artists** (rig, portraits): *Look* plus the `look` block in each data file. Palette names are ART_BIBLE §2 ramps.
  Each villager has **one unmistakable silhouette feature** — protect it at 24×32.
- **Map makers**: the appendix *REQUIRED SPOTS* lists every named spot the schedules use, per map, with a one-line
  placement note. Place all of them; an unplaced spot leaves a villager standing in the void.
- **Event scripters**: each *Friendship arc* gives setting, condition, who is present, the beats and the emotional
  turn. Bond milestones are 2, 4, 6, 8, 10. Courtable villagers add *Courtship* (bouquet at 8 bonds).
- **Systems**: schedule conventions (priorities, `doing` vocabulary, the `offstage` map) are in the appendix
  *Schedule conventions* and in `src/content/npcs/README.md`.

## The cast at a glance

| id | Name | Age | Pron. | Birthday | Home (sleeps) | Works | Shop | ♥ |
|---|---|---|---|---|---|---|---|---|
| `wren` | Wren Aldermoor | 24 | she | Spring 7 | `int.teahouse` | Kettle & Crane | — | ✔ |
| `tobin` | Tobin Hask | 26 | he | Summer 2 | `int.hask_house` | Hask Forge, casting pit | — | ✔ |
| `sorrel` | Sorrel Vey | 29 | she | Autumn 7 | `int.apothecary` | Vey Apothecary, Cedarhush | `apothecary` | ✔ |
| `ilka` | Ilka Brandt | 31 | she | Spring 19 | `int.brandt_house` | Brandt Carpentry, terrace walls | `carpentry` | ✔ |
| `kesh` | Kesh Orlo | 28 | he | Summer 17 | `int.ferry_hut` | Mirror Tarn | — | ✔ |
| `maribel` | Maribel Quince | 25 | she | Summer 24 | `int.quince_house` | Noodle cart in the square | — | ✔ |
| `dorian` | Dorian Ashgrove | 30 | he | Autumn 20 | `int.archive` | The Archive | — | ✔ |
| `lune` | Lune Tarrow | 27 | she | Winter 2 | `int.lamp_loft` | Lamplighter (nocturnal) | — | ✔ |
| `oriel` | Elder Oriel Thane | 71 | he | Spring 16 | `int.thane_house` | Elder Hall | — | |
| `posy` | Granny Posy Wick | 80 | she | Spring 25 | `int.wick_cottage` | Her garden on the Switchback | — | |
| `hale` | Hale Hask | 54 | he | Winter 18 | `int.hask_house` | Hask Forge | `forge` | |
| `odessa` | Odessa Quince | 51 | she | Autumn 10 | `int.quince_house` | Quince Pantry + post counter | `pantry` | |
| `pim` | Pim Quince | 9 | he | Spring 10 | `int.quince_house` | School (weekdays) | — | |
| `juno` | Juniper "Juno" Thane | 10 | she | Summer 9 | `int.thane_house` | School (weekdays) | — | |
| `fen` | Fennick "Fen" Lorre | 44 | they | Autumn 23 | `terrace_road` camp | Cart on the Switchback (Tue, Sat) | `fen_cart` | |
| `yew` | Sister Yew | 52 | she | Winter 15 | `int.shrine_hall` | Lantern Shrine | — | |
| `berto` | Berto Finch | 46 | he | Spring 22 | `int.inn` | Steamrest Inn | `inn` | |
| `hollis` | Ranger Hollis Marrow | 49 | she | Autumn 17 | `int.ranger_cabin` | Cedarhush | — | |
| `maren` | Doc Maren Solace | 47 | she | Winter 9 | `int.maren_house` | Surgery (back room of the apothecary) | — | |
| `linnet` | Linnet Farrow | 35 | she | Summer 6 | `int.reed_farmstead` | Kettlewick school | — | |
| `garrick` | Old Garrick Stonehand | 77 | he | Winter 6 | `int.lodge` | Delvers' Lodge | `lodge` | |
| `sable` | Sable | 33 | she | Winter 25 | `spirit_glade` | Mist days only | — | |
| `bram` | Bram Calloway | 38 | he | Summer 14 | `int.pasture_hut` | High Pasture | `pasture` | |
| `nessa` | Nessa Pike | 22 | she | Spring 3 | `int.courier_loft` | The mail round | — | |
| `anselm` | Anselm Reed | 34 | he | Autumn 3 | `int.reed_farmstead` | Reed's Commons paddies | — | |
| `thessaly` | Thessaly Orlo | 58 | she | Summer 21 | `int.fishmonger` | Orlo's Catch | `fishmonger` | |
| `ysolde` | Madam Ysolde Crane | 66 | she | Winter 22 | `int.teahouse` | Kettle & Crane | `teahouse` | |
| `stellan` | Stellan Brandt | 79 | he | Autumn 26 | `int.brandt_house` | The bench by the crane | — | |

Birthdays: seven per season, none on a festival day (Spring 13/26, Summer 11/27, Autumn 14/28, Winter 12/28).

**Shop hours** (derived from schedules; the shop system should match):

| Shop | Keeper | Open | Closed |
|---|---|---|---|
| Quince Pantry (`pantry`) | Odessa (Maribel 14:00–16:00) | 09:00–17:00 | Sunday |
| Hask Forge (`forge`) | Hale | 08:00–17:00 (lunch 12:00–12:45) | Friday |
| Brandt Carpentry (`carpentry`) | Ilka | 09:00–17:00; Tue/Thu 09:00–13:00; Sat 09:00–13:00 & 16:00–18:00 | Sunday |
| Kettle & Crane (`teahouse`) | Ysolde (Wren on Sundays and in rain) | 09:00–18:00 | Monday |
| Orlo's Catch (`fishmonger`) | Thessaly (outdoor stall 08:00–12:30, counter 13:00–17:00) | 08:00–17:00 | Thursday |
| Vey Apothecary (`apothecary`) | Sorrel | 09:00–17:00 (autumn 09:00–15:00) | Wednesday |
| High Pasture (`pasture`) | Bram | 08:30–13:00 | Sunday |
| Delvers' Lodge (`lodge`) | Garrick | 08:00–17:30 | never |
| Steamrest Inn (`inn`) | Berto | 08:00–23:00 | never |
| Fen's cart (`fen_cart`) | Fen | 07:30–18:30 | except Tuesday and Saturday |

---

# Part I — The villagers

---

## Wren Aldermoor (`wren`) — tea apprentice ♥

**Identity.** 24 · she/her · born Spring 7 · courtable. Sleeps in the small upstairs room of the Kettle & Crane
(`int.teahouse` `wren.bed`); works the drying room, tasting table and the teahouse garden (`kettlewick`
`teahouse.garden`). Came up from the lower valley three years ago; your grandmother taught her to pick in her last years.

**Look.** Slim, small, very straight-backed; skin2. Black-blue hair in a blunt chin-length bob with a heavy straight
fringe she trims herself with tea scissors. Paper-cream high-necked shirt, sleeves bound back with **vermilion cords**;
an **indigo apron that reaches her ankles** over indigo trousers. A tiny brass tea-scoop hairpin (straw), a pencil
behind her right ear, a pocket notebook, an ink smudge on one finger. **Silhouette:** the long narrow apron + the neat
bob. **Portraits:** neutral = eyes lowered to the left, mouth pressed flat; happy = a small, startled smile; blush =
her ears go vermilion.3; angry = jaw set, looking straight at you for once.

**Voice.** Short, exact sentences. Numbers instead of adjectives ("Eighty-two seconds. Not eighty."). Corrects
herself mid-sentence. Says "Hm." when she means a whole paragraph. Never swears; says "Leaf and ash" when she nearly does.
- *Greeting:* "Oh. {player}. You're early. Or I'm late. — No. You're early."
- *Weather:* "Clear and dry. The leaf will wither too fast. I'll turn the racks every forty minutes."
- *Work:* "Madam says I pour like I'm apologising. I don't know how else to pour."
- *Worry:* "If I fail the crane seal, I can't go home. If I pass it, I don't think I'll want to."
- *Joke:* "Pim put a frog in the cold-brew jar. I'm calling the batch 'Spring Note'."
- *About another:* "Granny Posy steeps by eye. By eye! And it's better than mine. I've measured."
- *Rain/mist:* "Mist on the garden this morning. I picked until my fingers stopped working. Worth it."
- *High friendship:* "I wrote you a page in my notebook. It isn't about tea. Don't read it while I'm here."

**Inner life.** *Wants:* Ysolde's crane seal — the mark of a master, not awarded in thirty years. *Fears:* that her
palate is learned, not born; that she is ordinary. *Secret:* she failed the Lowland Tea Guild exam twice before she
came; her family believe she is "resting her nerves" in the mountains. *Contradiction:* fiercely competitive, cannot
bear to be watched. *Change:* learns that tea is a thing you make *for* someone; she pours her first truly great cup
for the player, not for a judge, and stops keeping score.

**Relationships.** Apprentice to **Ysolde** (terrified of her, devoted to her). Best friend **Maribel**, her opposite,
who feeds her. **Tobin** had a crush on her for years; she knows, and is kinder about it than he thinks. Opinions:
- *Posy:* "She's never written down a single steep time. It's infuriating. I want to be her."
- *Ottilie (your grandmother):* "Mistress Lark taught me to pick. Two leaves and a bud, and *stop counting, girl*. I counted anyway."
- *Dorian:* "He reminds me of everything I left. He also can't tell green tea from pond water. He's very nice."
- *Anselm:* "He orders the cheapest pot and then tells me how to brew it."
- *Ysolde:* "She has said 'adequate' to me four times. I have them written down with the dates."
- *Lune:* "She drinks her tea cold, after it's sat all day. I've stopped commenting. Mostly."

**Routine.** Up at six turning the withering racks in the drying room. 07:30–09:00 picking in the teahouse garden
(spring–autumn). 09:00–17:30 at the tasting table brewing test pots for Ysolde (she rarely serves on weekdays). 17:30
supper at Maribel's cart (`square.noodle_stool.3`; at her own table on Wednesdays, when the cart is shut), then **dusk on the upper bridge** with her notebook (19:00–21:00),
study until 23:00. **Monday** (teahouse closed) she spends picking and "practising" at Posy's cottage on the
Switchback, then the Pantry. **Sunday** she serves at the counter while Ysolde teaches. **Rain/snow:** she serves and
writes at table 2. **Mist:** out at six picking in the garden and at Posy's; quiet, almost happy. *Festivals:* the
**First Flush** contest is her whole year — she competes against you in the blind tasting. At Lanternfall she floats
one lantern with a steep time written on it.

**Gifts.** *Loves* fine+ finished tea, especially first-flush green and white ("you picked the bud only? *Show me
your hands.*"), a precise brass tea scale, candied plum. *Likes* fresh leaf, jasmine and chrysanthemum, rice
crackers, paper and notebooks, sunfruit. *Dislikes* sticky or greasy food (she'd have to rewash before work), loud
toys, fish. *Hates* boiled bamboo-leaf "tea", anything burnt, Fen's moss-coffee.

**Friendship arc.**
- **2 — The Wrong Cup.** `int.teahouse`, any weekday 09:00–12:00, not raining. Present: Wren, Ysolde (voice from the
  study). Wren asks the player to taste two cups "for science"; whichever you choose, she says it's the wrong one, then
  admits both were hers. *Turn:* she laughs — once, surprised at herself.
- **4 — Racks at Night.** `int.teahouse` drying room, 22:00, any weather. Wren is rotating racks alone; she tells the
  player about the flat lowland estates, machines that roll leaf by the ton. *Turn:* "Up here someone touches every
  leaf. I didn't know tea could be *personal*."
- **6 — The Notebook.** `kettlewick` `bridge.upper`, dusk, clear. She drops her notebook in the river; player fishes it
  out. Pages run; she reads aloud the one line still legible — a note about the player's first gift. *Turn:*
  embarrassment, then she gives you the ruined notebook to keep.
- **8 — The Letter Home.** `int.teahouse`, Monday 20:00 (closed, lantern-lit). Present: Wren, Maribel (leaves early).
  Her mother's letter asks when she's coming home. She confesses the two failed exams. *Turn:* she writes back, in
  front of you, "I am not resting. I am learning." and asks you to post it.
- **10 — The Cup for You.** Upper terrace of the farm (`farm`, near the old tea bushes), mist, 06:30. Wren picked from
  *your* bushes and brews on a field kettle. No scoring, no notebook. *Turn:* "I didn't time it." She doesn't know if
  it's good; she knows you're drinking it.

**Courtship.** *Arc:* after 8 bonds she shows up at the farm on mist mornings "for the leaf", and stays for breakfast;
she starts leaving the notebook closed when you're near. *Confession (bouquet accepted):* `int.teahouse` after
closing, 21:00, rain on the paper screens. Ysolde is upstairs, conspicuously loud on the stairs. Wren lays out two cups
and says she has rehearsed this forty times and will now say none of it. She just pours, slowly — *not* apologising.
*Turn:* she looks at you while pouring for the first time. *After partnering:* moves to the farmhouse; builds a drying
rack by the kitchen window; keeps working at the Kettle & Crane four days a week; on mist days she is on your upper
terrace at dawn. Earns the crane seal in year 2 if the Leaf lantern is lit (Ysolde awards it on the porch; you're there).

**Hooks.** *The Missing Fifth Cup* — Ysolde's antique tasting set is one cup short before First Flush; trace it to Pim,
then to Juno (bug trap). *Lowland Letters* — deliver Wren's tea samples to Fen to sell in the city, discreetly. *Posy's
Steep* — get Posy to tell Wren a single steep time (requires 6 bonds with Posy).

---

## Tobin Hask (`tobin`) — the smith's son ♥

**Identity.** 26 · he/him · born Summer 2 · courtable. Lives with his father at `int.hask_house` (`tobin.bed`);
works at the forge (`int.smithy` `anvil.2`, `forge.bellows`) and in his own **casting pit** in the forge yard
(`kettlewick` `forge.yard`). Son of Hale and Sister Yew.

**Look.** Broad and the tallest adult in the cast; skin4. Short tight black-blue curls pushed back under a knotted,
scorched indigo bandana. Wide grin with a gap between his front teeth, thick brows, a soot smudge on one cheek.
Sleeveless ember-red undershirt under a **burn-pocked leather apron hung with three little brass bells** on its
strings; iron-grey work trousers, heavy boots; tongs in his back pocket. **Silhouette:** huge shoulders + the bells
swinging off the apron strings. **Portraits:** neutral already half-smiling; happy = full laugh, eyes shut; sad = looking
down at his hands; blush = rubbing the back of his neck.

**Voice.** Loud, warm, rhythmic; sings a note instead of finishing a sentence. Invents words ("clangsome"). Starts
sentences with "Listen—!" Laughs at his own jokes first, then yours, louder.
- *Greeting:* "{player}! Listen — no, *listen* — hear that? That's the eaves. My chimes. You're welcome."
- *Weather:* "Wind today. Every chime in Kettlewick's arguing. Lovely."
- *Work:* "Dad does hooks and hoes. I do hooks and hoes. Then at five I do *bells*."
- *Worry:* "One day Dad's going to hand me the forge key and I'm going to say thank you. I think."
- *Joke:* "Hale Hask's three moods: hot, hotter, and 'pass the tongs'."
- *About another:* "Mum's playing chess again Friday. She'll lose. She'll love it. I don't understand either of them."
- *Rain/mist:* "Rain on hot iron sounds like applause. Don't tell Dad I said that, he'll make me stand in it."
- *High friendship:* "I wrote a tune. Never played it for anyone. If I hang it on your porch, you'll hear it when the wind's right."

**Inner life.** *Wants:* to cast the new **shrine bell** (the old one cracked twenty years ago, the year his mother took
her vows) and to be a bellfounder, not a blacksmith. *Fears:* quiet; the conversation with his father about the forge.
*Secret:* he has been teaching himself bell-tuning from shrine records his mother lets him read, every Friday; and
he has a chest of tunes he has never played aloud. *Contradiction:* the loudest man on the mountain says the important
things only through chimes. *Change:* says one important thing out loud — to Hale, at the forge — and casts the bell
with his father, not against him.

**Relationships.** Son of **Hale** (love expressed as arguments about temperature) and **Yew** (Friday chess; she
loses). Best friend **Lune** — his chimes hang under her lanterns. **Pim** is his shadow. Arm-wrestling rival **Ilka**
(record: 41–40, disputed). Opinions:
- *Hale:* "He calls bells toys. He's also kept every toy I ever made. In a box. Labelled."
- *Lune:* "She names every flame in the village. I name every chime. We should start a very boring club."
- *Ilka:* "She cheats by being stronger than me."
- *Wren:* "Too quiet for me, I thought. Turns out I'm just too loud for most things."
- *Garrick:* "Best ore-finder that ever lived. Worst liar. Brilliant combination."

**Routine.** Breakfast at six, forge from 07:30 (bellows and second anvil), noon noodles (`square.noodle_stool.1`),
forge again until five; **17:00–19:00 the casting pit**; **19:00 hangs and tunes chimes at the chime post** in the
square as Lune lights the lanterns; supper at the Steamrest Inn 20:30. **Wednesday** he walks the first half of
Lune's round with her and stands at the Switchback bend after dark. **Friday** (forge closed): casting pit all morning,
studies the cracked bell, then **chess with his mother at the shrine from 13:00** ("Chess After Noon", says the gate). **Sunday:** Lodge porch with Garrick, mine mouth,
casting pit, square games, inn. **Rain:** forge, then his workbench at home. **Snow:** clears the square with a shovel
at dawn, unasked, every time. *Festivals:* builds the chime arch for **Mistblossom Viewing**; rings the Long Night bell
(once the new bell exists).

**Gifts.** *Loves* copper bars, any finished wind chime, spicy noodle soup, honey-glazed buns, moonsteel scrap. *Likes*
ores and bars, beeswax, roasted chestnuts, grilled fish, goat cheese. *Dislikes* delicate flowers ("I'll crush it"),
white tea, paper goods. *Hates* slag and rubble ("that's what I throw *out*"), pickles, silk.

**Friendship arc.**
- **2 — Clangsome.** `kettlewick` `forge.yard`, 17:00–19:00, clear. Tobin pours a tiny bell; it cracks. He laughs too
  hard. *Turn:* he lets you ring the cracked one and admits it's his ninety-first try.
- **4 — Fridays.** `shrine_ruins` `stone_table`, Friday 13:00–17:00. Tobin and Yew at chess; she loses spectacularly.
  The player learns she's his mother. *Turn:* on the walk back he says, plainly, "She left when I was six. She's still
  my mum. Both things."
- **6 — The Box.** `int.hask_house`, evening, Hale out at the Lodge. Tobin finds the labelled box of childhood chimes
  under Hale's bed while looking for tongs. *Turn:* he sits on the floor holding a lopsided chime marked "T., age 7,
  first. Good." He goes very quiet.
- **8 — Out Loud.** `int.smithy`, 17:00, rain. Present: Tobin, Hale; player arrives mid-argument. Tobin finally says
  "I don't want the forge." Hale: "Hrm." Long pause. Hale: "Didn't ask what you wanted. Asked what you'd *cast*."
  *Turn:* Hale unrolls his own sketch of a bell.
- **10 — The Tune.** Your farm porch, a windy evening (weather `wind`), 20:00. Tobin hangs a chime tuned to the melody
  he never played. *Turn:* he doesn't sing it, he lets the wind play it, and stands there grinning, not talking.

**Courtship.** *Arc:* he starts finding excuses to deliver tool upgrades himself and stays too long admiring your
flumes. *Confession:* `kettlewick` `forge.yard`, dusk after a clear day, the casting pit cooling. He has cast a tiny
bell with your name stamped inside the lip; he can't say it, so he rings it. Then — the first time he's quiet on
purpose — "That's the note. That's the one I hear when you come up the road." *After partnering:* moves to the farm;
builds a small casting pit by the shed (decorative); chimes appear along your flumes; he still works the forge five
days. Wakes you by humming.

**Hooks.** *The Ninety-Second Bell* — gather copper, beeswax and mistglass for a bell that doesn't crack. *Chimes for
the Switchback* — help hang chimes at each bend so travellers in mist can find the road by sound. *The Cracked Bell* —
the major storyline (see Part III, "The Bell for the Shrine").

---

## Sorrel Vey (`sorrel`) — apothecary and forager ♥

**Identity.** 29 · she/her · born Autumn 7 · courtable. Lives above her shop (`int.apothecary` `sorrel.bed`); runs
Vey Apothecary (`apothecary` shop) and forages Cedarhush and Whisperstalk. Her mother founded the shop and now
practises medicine in Ostry; they write monthly. Doc Maren rents the back room.

**Look.** Tall, slim, narrow; skin1, freckles over everything. Auburn hair in a loose messy knot **stabbed through
with a twig**, strands everywhere. Long straight nose, faint permanent half-smirk. **Moss-green long coat with far too
many pockets** over a paper-cream shirt; earth-brown trousers tucked into tall boots; a **woven foraging basket on her
back**, folding knife on a cord, a hand lens. **Silhouette:** basket hump + flapping coat tails. **Portraits:** neutral
deadpan, eyes narrowed; happy = a real grin she seems surprised to be wearing; blush = looks sharply away.

**Voice.** Dry, deadpan, precise; names things by species and texture; understatement is her mother tongue. Ends
warnings with "Once." She doesn't ask questions she can't answer by looking.
- *Greeting:* "You again. Good. You're the only one who doesn't ask me if things are poisonous before *looking*."
- *Weather:* "Rain last night. The logs will be fruiting. I'll be insufferable until noon."
- *Work:* "Everything on this shelf cures something. That shelf, *causes* something. Don't mix them up."
- *Worry:* "I've started labelling jars I could identify asleep. Twice."
- *Joke:* "Mm. That one's edible. Once."
- *About another:* "Berto fries chanterelle-cap in butter until it surrenders. I've reported him to the forest."
- *Rain/mist:* "Dewcap only shows in mist. Little silver hats. I'd marry one if I could find a priest who'd do it."
- *High friendship:* "I wrote your name in the margin of my field guide. Next to the rare ones. Don't let it go to your head."

**Inner life.** *Wants:* to finish the definitive field guide to the Grandmother's fungi (four hundred pages and
counting) and to be left alone to do it. *Fears:* being needed; failing someone who trusted her remedy. *Secret:* a
fever two winters ago **took her sense of smell** — an apothecary who can't smell. She identifies everything by sight,
touch and her notes, and checks everything twice. Doc Maren suspects, and has said nothing. *Contradiction:* claims she
prefers fungi to people; leaves unsigned remedies on doorsteps. *Change:* tells the player, then Maren, and lets Juno
start helping in the shop — accepting that being needed is not the same as being trapped.

**Relationships.** Protégée of **Maren**. Forest partner of **Hollis** (they communicate in nods). Childhood friend
**Kesh** — they share silences on the dock. Feud with **Berto** over mushroom cookery. **Juno** wants to be her; Sorrel
pretends not to be delighted. Opinions:
- *Maren:* "She thinks I'll take over the surgery. I think she'll live forever out of spite."
- *Kesh:* "We were the two quiet children. We're the two quiet adults. It's worked out."
- *Juno:* "Ten years old and she's never once eaten something she found. Better record than most adults."
- *Hollis:* "Hollis says 'Good.' I say 'Mm.' We've had entire arguments that way."
- *Fen:* "Fen's 'rare lowland spice' is ginger. From Whisperstalk. I've seen them pick it."

**Routine.** Forages Cedarhush mushroom logs 06:00–08:30, grinds at the mortar bench, **counter 09:00–17:00** (noon in
her herb garden), drying racks at five, **dusk on the river bank** (19:00–21:00) watching nothing, writing until late.
**Wednesday** (closed) a long loop: old cedar, Hollis's porch, Whisperstalk shoots, the stream. **Autumn:** mushroom
season — closes at three and goes back out with a lantern until eight. **Rain:** forages first (best day of the week),
opens late, cheerful. **Mist:** dewcap at dawn at the spirit path's mouth, which she pretends is not curiosity. *Festivals:*
judges the forage table at **Harvest Table**; walks the dark edge of the **Firefly Vigil** alone, unless invited.

**Gifts.** *Loves* rare mushrooms (dewcap, cave mushrooms), mistmote lichen, a pressed specimen, dried caps. *Likes*
any forage, ginger, bitter greens, black tea, pine resin, glass jars. *Dislikes* perfumes and incense ("too loud" — she
can't smell them and hates being caught out), sweets. *Hates* badly cooked mushrooms (anything Berto calls "mushroom
surprise"), cut flowers that will die.

**Friendship arc.**
- **2 — Spore Print.** `int.apothecary`, 09:00–12:00. She shows you how to take a spore print; asks what you smell.
  You answer; she writes it down. *Turn:* small smile — the player doesn't know yet why she asked.
- **4 — The Doorstep.** `kettlewick`, 23:00, any weather. Player sees Sorrel leaving a jar on the Quince house step
  (Pim's cough). She swears you to silence. *Turn:* "If they know it's me, they'll *thank* me. Unbearable."
- **6 — Two Checks.** `cedarhush` `mushroom_logs`, 06:00, rain. She hands you a cap and asks: does it smell of almonds
  or of nothing? Then confesses. *Turn:* the deadpan breaks; "I can't smell rain. I used to love rain." You describe it.
- **8 — Telling Maren.** `int.apothecary` surgery, 16:30. Present: Sorrel, Maren, player. Sorrel tells her. Maren:
  "I know. Two winters. Sit down." *Turn:* Sorrel is furious she was *known*, then sits, and lets herself be examined.
- **10 — The Field Guide.** Cedarhush `old_cedar`, mist, 07:00 (requires Grove lantern: spirit path open). She shows
  you the guide's last page: a mushroom she found only in mist, named after you — or after the farm, if you blush.
  *Turn:* "I wrote what it *looks* like. You can tell me what it smells like. For the next edition."

**Courtship.** *Arc:* she begins foraging the edges of your farm "for science" and leaving labelled jars on your
crate. *Confession:* `kettlewick` `river.bank`, 20:00, first rain of autumn. She asks you to describe the smell of rain
again, then says, flat as ever, "I'd like you to do that for the rest of my life. That's — a proposal of sorts. Mm."
*Turn:* she can't keep the deadpan; she laughs at herself. *After partnering:* moves to the farm; a drying shed for
mushrooms appears; keeps the apothecary open (fewer days); mushroom logs on your upper step thrive.

**Hooks.** *Four Hundred Pages* — bring her 12 mushroom species for the field guide's illustrations (Lune paints them).
*The Unsigned Jar* — someone else has started leaving remedies on doorsteps — it's Juno, copying Sorrel. *Smell of the
Mountain* — after her secret is out, bring her one thing per season "that smells like it"; she keeps a written list.

---

## Ilka Brandt (`ilka`) — carpenter and terrace mason ♥

**Identity.** 31 · she/her · born Spring 19 · courtable. Lives with her grandfather Stellan at `int.brandt_house`
(`ilka.bed`); runs Brandt Carpentry (`carpentry` shop, `int.carpenter`) and every building and wall job on the mountain,
including your farm buildings and terrace repairs. Her parents moved to the lowlands when she was fifteen; she stayed.

**Look.** Broad and strong, planted stance; skin3; sunburnt nose and cheeks; square jaw; a pale nick of a scar on her
chin. Straw-blonde hair in **one thick braid** tucked into the collar while working. Rolled indigo headscarf. Rust
clay-red smock under a stiff leather mason's apron; stone-dust grey trousers; laced boots; a chalk-line reel. **A big
wooden carpenter's square slung through her belt like a sword.** **Silhouette:** the L of the square behind her hip.
**Portraits:** neutral = appraising squint; happy = one-sided grin; blush = frowns hard at a wall.

**Voice.** Brisk, plain, builder's metaphors; grades everything ("That'll hold." / "That won't see winter."). Few
adjectives. Compliments are rare and structural: "Good footing, you."
- *Greeting:* "Morning. Your east wall's leaning. Not your fault. Not *not* your fault."
- *Weather:* "Frost tonight. Water gets in the joints, freezes, splits. That's how walls die. Slowly, then all at once."
- *Work:* "Coop's two days. Barn's four. A good wall is however long it takes, and then a day."
- *Worry:* "Grandad's hands shake now. He can still read a wall better than me. Can't lift one."
- *Joke:* "Anselm asked me for a free bridge. I told him he could have a free *plank*. He's still deciding."
- *About another:* "Hale thinks iron outlasts stone. Iron *rusts*, Hale."
- *Rain/mist:* "Rain's a good inspector. Shows you every place a wall was lying to you."
- *High friendship:* "Every wall I build has one stone with a bird cut in it. I've never told anyone where. Yours is third from the gate."

**Inner life.** *Wants:* to rebuild the nine terrace walls the old way, and to have her mark cut in a cap-stone like
the terrace-builders did. *Fears:* that when Stellan goes, she'll be the last who knows how; that she's a craftsman,
not an artist, and that that's not enough. *Secret:* for six years she quietly kept one retaining wall on the upper
step of **your farm** standing, by lantern light, because your grandmother asked her to "keep one step for whoever
comes." It's why that wall never fell. *Contradiction:* insists she doesn't care about pretty; hides a carved bird in
every wall. *Change:* lets her work be seen — carves her mark openly in the restored upper wall, with Stellan's hand
on the chisel beside hers.

**Relationships.** Granddaughter and apprentice of **Stellan**. Stone-versus-iron feud with **Hale** (they share a
bench every winter fair). Arm-wrestling rival **Tobin**. **Anselm** owes her for three repairs. Worries about **Nessa**
(builds her shelves; Nessa never stays long enough to use them). Opinions:
- *Stellan:* "He tells everyone I'm the best mason since him. Never to me. That's fine. I hear it from everyone."
- *Posy:* "Her cottage is held up by stubbornness and one good beam. Same as her."
- *Dorian:* "He asked me what a lintel was. Then he wrote three pages about it. Good pages."
- *Nessa:* "She's got six shelves I built her and nothing on them. Packed to leave. Four years now."

**Routine.** Cooks breakfast for Stellan at six; saws in the carpenter's yard 07:30; **counter 09:00–17:00** (noon on
`square.bench.1`); drafting until seven; supper with Stellan; reads by the hearth; bed 22:30. **Tuesday/Thursday**
afternoons she inspects the old Switchback walls and repairs a bend (shop shut from 13:00). **Saturday**: repairs the
paddy dyke at Reed's Commons 13:00–16:00, then **arm-wrestling at the Steamrest Inn** at six. **Sunday** (closed): sits
with Stellan, inspects the lower bridge, measures the ruined hall at the shrine. **Rain:** workbench inside, carving.
**Snow:** shovels the middle bridge at eight. *Festivals:* builds the judging stand for **Harvest Table**; carves the
snow sculpture everyone else is measured against at **Steam & Snow**.

**Gifts.** *Loves* a square-cut stone block, hardwood planks (chestnut, cedar), pork-and-chive buns, aged goat cheese.
*Likes* stone, clay, iron nails, hearty soup, black tea, persimmon. *Dislikes* flimsy decorative things, glass
trinkets, white tea ("hot water and good intentions"). *Hates* rotten wood, moss she has to scrape, crumbly cheap brick.

**Friendship arc.**
- **2 — Footings.** `terrace_road` `switchback.wall`, Tue/Thu 13:00–15:30. She shows you how a dry-stone wall stands
  without mortar: "Each stone holds two." *Turn:* she lets you set one; it's crooked; she leaves it.
- **4 — The Bird.** `int.carpenter`, after 17:00. You find a chisel and a stone with a half-cut wren-like bird. She
  snatches it. *Turn:* "It's a mason's mark. Everyone has one." (No one else does.)
- **6 — Grandad's Hands.** `int.brandt_house`, 19:00. Stellan drops a cup; Ilka catches it without looking. After he
  sleeps she tells you about the tremor. *Turn:* "He taught me everything. I can't teach him anything back."
- **8 — The Wall That Stood.** Your farm's upper step, 21:00, clear, any season after the upper step is cleared. You
  find Ilka there with a lantern, pointing the old wall. She explains your grandmother's request. *Turn:* "I wasn't
  keeping it for *you*. I didn't know you. I was keeping it for whoever came. ... It's you. Good."
- **10 — Cap-stone.** Same wall, morning after it's fully restored. Present: Ilka, Stellan (in a chair carried up by
  Tobin), player. Ilka and Stellan cut her mark together. *Turn:* she puts the player's hand on the chisel for the last
  tap.

**Courtship.** *Arc:* she starts "inspecting" your buildings unprompted and fixing things before you notice they're
broken. *Confession:* the restored upper terrace, golden hour (17:00–19:00), clear. She has built a stone bench facing
the valley. "Bench. For two. Load-tested." She sits; she doesn't look at you. "I'm not good at this. I'm good at things
that last." *Turn:* she finally looks. *After partnering:* moves to the farm (Stellan visits on Sundays and holds
court on the bench); terrace repairs cost you only materials; a workshop corner appears in the shed; she keeps the
carpentry shop four days a week.

**Hooks.** *Nine Steps* — the long quest to rebuild every collapsed wall on the farm, each needing a different stone
type. *Stellan's Last Stone* (see Stellan). *Anselm's Bridge* — Anselm wants a bridge over the paddy channel; broker a
deal between two very proud people.

---

## Kesh Orlo (`kesh`) — ferryman and fisher of Mirror Tarn ♥

**Identity.** 28 · he/him · born Summer 17 · courtable. Lives alone in the ferry hut at Mirror Tarn (`int.ferry_hut`
`kesh.bed`); his workplace is the dock, the reeds and the boat shed where the cracked ferry sits. Nephew of Thessaly.
His father (the old ferryman, bad hip) and mother live in the lowlands.

**Look.** Average, wiry, loose-limbed; skin5. Black-blue hair cropped at the sides, longer on top, usually under a
**very wide woven reed hat** — almost a parasol. Calm long eyes, a thin silver hoop in one ear, a fishhook nick in the
left eyebrow. Sleeveless water-teal quilted jacket over an indigo undershirt; rolled indigo trousers; straw sandals; a
string of painted floats at the hip; a carving knife in a wooden sheath. **Silhouette:** the hat, wider than his
shoulders. **Portraits:** neutral = looking slightly past you, brim shading his eyes; happy = a quick small smile and a
tilt of the brim; blush = tugs the brim down.

**Voice.** Few words, long pauses (writers: use "…" sparingly but on purpose). Answers questions with questions. Calls
the lake "she". Never says goodbye; just goes back to fishing.
- *Greeting:* "…Oh. Hey."
- *Weather:* "Still water today. She's holding her breath."
- *Work:* "Ferry's been on the shed floor since I was four. I still oil the oarlocks. Habit. …Hope."
- *Worry:* "Everyone who leaves says they'll come back for the lantern festival. The lake remembers who doesn't."
- *Joke:* "Aunt Thessaly says I'm too quiet. I said 'Mm.' She threw a fish at me. We're close."
- *About another:* "Hale fishes beside me Fridays. Doesn't talk. Best company on the mountain."
- *Rain/mist:* "Mist on the tarn. You can't see the far shore. Some days I think it's not there anymore."
- *High friendship:* "I carved you a float. It's not for fishing. …It's so you don't get lost."

**Inner life.** *Wants:* to ferry again, and to row his father out to the island one more time. *Fears:* open speech;
people leaving; the day the lake goes perfectly still. *Secret:* a shelf in his hut holds **two hundred little carved
floats, each with the name of someone who left the mountain** — including your grandmother (the last one he carved
before you came) and one with no name yet, waiting. *Contradiction:* resents every departure, will not ask a single
person to stay. *Change:* when the Stream lantern returns and the ferry works, he writes to his father himself — and
learns his aunt has been doing it for him for years.

**Relationships.** Nephew of **Thessaly** (she nags, he adores her). Childhood friend **Sorrel**. **Nessa** wants him to
leave with her for the coast; he won't. Fishes silently beside **Hale**. Believes every word **Garrick** says. Opinions:
- *Thessaly:* "She sends me home with three days of food. I'm one man. The fish eat well."
- *Nessa:* "She runs everywhere. I'd like to see what she's running toward. From the dock."
- *Berto:* "Loud. Pays on time. Cooks my fish like it owes him money."
- *Garrick:* "He says there's a lake under the mountain. Under *my* lake. …I believe him."
- *Sorrel:* "She sits on the dock and doesn't talk. Best friend I've got."

**Routine.** Fishes off the end of the dock from six; walks the catch to Thessaly's ice box (09:30); mends in the boat
shed; lunch on the hut porch; the reeds in the afternoon; **dusk carving on the end of the dock** (17:30–20:00); carves
inside until eleven. **Monday/Thursday** he carries fish to the Steamrest Inn for Berto, sits by the springs, then to
Thessaly. **Friday** waterfall pool with Hale nearby. **Sunday** a swim at the falls, then supper at his aunt's
(`int.fishmonger` `guest.seat`) and the lower bridge after dark. **Rain:** carves. **Mist:** stands at the dock end at
dawn and dusk looking for the far shore. **Winter:** fishes through the ice. *Festivals:* he runs the ice-fishing
contest at **Steam & Snow** with Thessaly; at **Lanternfall** he paddles the lanterns out from the dock.

**Gifts.** *Loves* rare/legendary lake fish, cedar or chestnut carving blocks, grilled tarn eel, plum rice balls.
*Likes* any fish, untried bait, roasted tea, river stones, bamboo. *Dislikes* very sweet things, loud gifts, lowland
goods ("they remind him people leave"). *Hates* lake trash ("she gave you that to throw away"), salted cart fish.

**Friendship arc.**
- **2 — Floats.** `mirror_tarn` `ferry.dock.end`, 17:30–20:00. He hands you a float he carved, mid-sentence of nothing.
  *Turn:* "Painted it the colour of your roof. …I've seen it from the road."
- **4 — The Shed.** `mirror_tarn` `boat.shed`, any morning, rain. He shows you the cracked ferry and the oil on the
  oarlocks. *Turn:* "My father built her. He said a boat's only dead when nobody oils it."
- **6 — The Shelf.** `int.ferry_hut`, 21:00. You see the float shelf. He tells you a few of the names. Your
  grandmother's float is there. *Turn:* he lets you hold it; says it's yours now; asks you not to tell Thessaly.
- **8 — Aunt's Letters.** `int.fishmonger`, Sunday 18:00. Present: Kesh, Thessaly, player. A reply from Kesh's father
  arrives thanking Kesh for "all his letters" — letters Kesh never wrote. Thessaly confesses. *Turn:* Kesh says the
  longest sentence of his life: "Then teach me to write the next one. I don't know how to start."
- **10 — The Far Shore.** Requires Stream lantern (ferry repaired). `mirror_tarn`, mist, 07:00. Kesh rows you across
  through mist to Heron Isle — the first crossing since the ferry sank, twenty-four years ago. *Turn:* halfway, he stops rowing and lets the boat drift:
  "…There she is. Still there."

**Courtship.** *Arc:* he starts appearing at your pond at dawn to "check the fish" and leaves floats on your fence
posts. *Confession:* the island on the far shore (or the dock if the ferry is unrepaired), full moon, clear, 22:00.
He takes the **unnamed float** from his pocket and carves your name into it in front of you, then puts it in your hand
instead of on the shelf. "This one doesn't go on the shelf. …You're not leaving. I'm asking you not to." *Turn:* the
first thing he's ever asked anyone. *After partnering:* moves to the farm; your pond gets a little dock; he still runs
the ferry three days a week; Thessaly brings food twice weekly "to check you're eating".

**Hooks.** *Two Hundred Floats* — return a float to someone it names who has come back (Fen's float is on the shelf
under their birth name). *Oarlocks* — find the ferry's missing bronze fittings (Tobin can recast them, Hale won't admit
he still has the moulds). *What's Under the Lake* — Garrick's story of a lake beneath the tarn; leads to a cave pool in
the Drip Galleries.

---

## Maribel Quince (`maribel`) — noodle-and-bun cook ♥

**Identity.** 25 · she/her · born Summer 24 · courtable. Lives with her mother Odessa and brother Pim at
`int.quince_house` (`maribel.bed`); runs the **noodle cart under the weather-cock crane** (`kettlewick`
`square.noodle_stall`) and covers the Pantry counter 14:00–16:00. Her father (Odessa's first husband) died when she was
four; Pim's father Tam works the lowland barges.

**Look.** Soft and round, always moving; skin3. Hair wrapped in a **big vermilion headscarf tied in a bow on top**, one
chestnut curl escaping over the brow. Round cheeks, a freckle on the upper lip, flour on her nose. Paper-cream shirt
with rolled sleeves, straw-yellow apron with broth stains, indigo trousers, clogs; **a stack of three bamboo steamer
baskets on one shoulder**; long cooking chopsticks behind one ear. **Silhouette:** the headscarf bow + steamer stack.
**Portraits:** neutral is already a grin; sad is rare and devastating (headscarf drooped); blush = peeks from behind a
steamer lid.

**Voice.** Rapid, run-on, warm, stacked clauses with "so—" and "anyway—". **Names people by what they order**
("Two Pork Buns", "Extra Chilli", "Plain Broth No Scallion" for Dorian). Gossip delivered as weather.
- *Greeting:* "Hi hi! The usual? You don't have a usual. You need a usual. I'm giving you one."
- *Weather:* "Cold snap! Bun weather. I'll sell out by noon and cry by two."
- *Work:* "Dough at six, broth at seven, queue at nine-thirty, gossip all day, feet gone by eight."
- *Worry:* "Mum lights the ledger lamp after we're in bed. She thinks I don't see it under the door."
- *Joke:* "Pim says he's allergic to vegetables. I said, 'Name one.' He said 'Carrot-itis.'"
- *About another:* "Plain Broth No Scallion came by again. Paid in exact change. Stood there for nine minutes. *Nine.*"
- *Rain/mist:* "Rain! Everyone squeezes under the awning and tells me things they'd never say in the sun."
- *High friendship:* "I've told you everybody's secrets. Here's one of mine. It's in my apron pocket. Read it later."

**Inner life.** *Wants:* the **Quince Noodle House** — a roof, four tables, a sign — instead of a cart. *Fears:* that
people love her food and her gossip but not her; that the Pantry and her mother will need her forever. *Secret:* the
letter in her apron pocket is an **acceptance from the lowland cookery school**, a year old; she hasn't told Odessa,
and she's been saving for the noodle house in a jar Pim keeps "borrowing" from. *Contradiction:* knows everyone's
secrets, tells nobody hers. *Change:* chooses — with the village's help — to stay *and* grow: the noodle house opens in
the old ropeway station (year 2), and she takes one season at the cookery school first, which her mother insists on.

**Relationships.** Daughter of **Odessa**, sister of **Pim**. Best friend **Wren**. Teases **Dorian** relentlessly
(crush she won't admit). **Berto** is her mentor and rival — she steals technique every Wednesday. Gossip partner
**Nessa**. Opinions:
- *Wren:* "Extra Hot Water, No Leaves. She brings her own tea. To a *noodle* cart."
- *Berto:* "His broth's better than mine. *For now.* Write that down. No, don't."
- *Odessa:* "She says 'policy' whenever she's about to be kind. The whole village knows. She doesn't know we know."
- *Ysolde:* "She bought a bun once. Ate it with a fork. I've never been so honoured or so frightened."
- *Thessaly:* "She sells me the ugly fish cheap. Ugly fish make the best broth. Life lesson."

**Routine.** Dough and broth at home from six; **the cart 09:30–14:00**; the Pantry counter 14:00–16:00 (so Odessa can
sort the post); **the cart again 16:00–20:00** for the supper rush; gossip on `square.bench.3` until nine. **Wednesday**
the cart is shut: fishmonger, Reed's Commons for vegetables, **cooks beside Berto at the inn** 12:00–16:00, footbath at
Steamrest, delivers a bun to Dorian at the Archive at six, bridge gossip. **Sunday:** cart with a break at the school
tree with Pim. **Rain:** the cart moves under the Pantry awning. **Snow:** skips the Pantry shift; hot buns all day.
*Festivals:* runs the food at every festival; runs the serving at **Harvest Table** (and enters a dish under Pim's name; it
loses to Berto, honestly, until year 2).

**Gifts.** *Loves* a new ingredient she's never cooked (rare forage or fish), wild garlic, superb pork-and-chive buns
made by you, fresh noodles made by someone else, recipe scrolls. *Likes* vegetables, eggs, mushrooms, chilli, soy sauce,
miso, ginger, scallion. *Dislikes* plain rice ("I have a tonne"), gems and ores ("can't fry it"), bitter tea. *Hates*
instant-anything from Fen's cart, spoiled food, her own stall's leftovers handed back to her.

**Friendship arc.**
- **2 — Your Usual.** `kettlewick` `square.noodle_stall`, 10:00–14:00. She invents "your usual" based on your three
  most-shipped crops. *Turn:* it's delicious; she renames you after it.
- **4 — The Jar.** `int.quince_house`, 21:30. She catches Pim with a hand in her savings jar. You mediate. *Turn:* Pim
  was buying her a birthday present from Fen. She cries laughing, then just cries.
- **6 — Plain Broth.** `int.archive`, Wednesday 18:00. Present: Maribel, Dorian. She delivers his bun; he's asleep on
  his folios; she reads his notes and finds a page describing her cart in lovely prose. *Turn:* she leaves the bun and
  takes the page — then brings it back, ashamed, and asks you not to tell.
- **8 — The Apron Pocket.** `kettlewick` `pantry.awning`, rain, 20:00. She shows you the cookery school letter. *Turn:*
  "If I go, Mum carries everything alone. If I stay, I'm a cart forever. Which one's selfish? I can't tell anymore."
- **10 — Quince Noodle House.** Requires her storyline resolved (see Part III, "The Ledger"). The old ropeway station on
  the Switchback, opening night, 18:00. Present: most of the village. *Turn:* she serves the player first, then sits
  down at her own table for the first time in her life and lets someone else serve *her* (Berto, crying).

**Courtship.** *Arc:* she starts delivering "leftovers" to your farm that are clearly made fresh; your name becomes
your usual order. *Confession:* the empty cart at 21:00 after closing, clear night in the square, lanterns lit. She
cooks one bowl with two pairs of chopsticks. "I name everyone after their order. I never had a name for you. It's
because I didn't want you to be a customer." *Turn:* she can't think of a single thing to say — first time ever. *After
partnering:* moves to the farm; a big outdoor stove appears; she keeps the cart (later the noodle house) five days;
breakfast is enormous.

**Hooks.** *The Usual* — collect the village's orders and cook each villager's favourite for a Harvest Table spread.
*Sign for the Noodle House* — Tobin casts, Ilka carves, Lune paints; coordinate three proud artists. *Carrot-itis* —
get Pim to eat a vegetable without knowing.

---

## Dorian Ashgrove (`dorian`) — archivist from Ostry ♥

**Identity.** 30 · he/him · born Autumn 20 · courtable. Sleeps on a cot behind the shelves of the village Archive
(`int.archive` `dorian.cot`) — he has a rented room he's never unpacked. Keeper of the Archive (museum donations);
scholar of the terrace-builders' **nine-dot script**. Sent from the Ostry Records Office eighteen months ago.

**Look.** The lankiest figure in the cast — tall, narrow, slightly hunched as if apologising for his height; skin1.
Floppy brown hair in his eyes, round wire spectacles, ink-stained fingertips, a long anxious face that lights up
completely when he smiles. A good lowland **slate-grey long coat** over a plum waistcoat and paper-cream shirt;
slate trousers with permanently muddy hems; city shoes; an **enormous indigo-black umbrella** carried rain or shine;
satchel bursting with folios. **Silhouette:** long coat + furled umbrella. **Portraits:** neutral = polite worry; happy =
delighted, glasses glinting; blush = glasses fogging (two paper-white lens pixels).

**Voice.** Long, kind sentences with sub-clauses, self-corrections and spoken footnotes ("—that is to say—"). Over-
apologises. Counts things. Becomes eloquent and certain only about the past.
- *Greeting:* "Ah — {player}! Good morning. Or — is it afternoon? I've been in the fourth century since breakfast."
- *Weather:* "It's raining. Again. Which is — no, it's fine, the umbrella was *expensive*, it should work for its living."
- *Work:* "Nine dots, nine positions, and — I think — a grammar based on *water flow*. I may be wrong. I'm often wrong. Not about this."
- *Worry:* "The Records Office writes every month. I write back about the weather. They've started underlining things."
- *Joke:* "I've been charged by a goat. Twice. The same goat. I believe it's personal."
- *About another:* "Madam Ysolde looked at me on Tuesday. Just — looked. I haven't recovered."
- *Rain/mist:* "Mist. I'm not going out. I've read about the spirit paths. I've read *too much* about the spirit paths."
- *High friendship:* "I wrote a description of this valley for the Office. It's the best thing I've ever written. I'm not sending it."

**Inner life.** *Wants:* to read the terrace-builders' inscriptions and understand the bargain with the Wardens.
*Fears:* cows, slopes, wet grass, Ysolde, being useless outside a library — and, increasingly, being ordered home.
*Secret:* the Records Office sent him to **assess whether the Archive's relics should be packed up and moved to the
city museum**; his report is overdue. *Contradiction:* writes beautiful prose about a mountain he can barely walk on;
came to take things away and has started donating his own books. *Change:* writes the report recommending the relics
stay, resigns his post, and walks — badly, gloriously — all the way to Cloudgate for the finale.

**Relationships.** Protégé of **Oriel**. Fed and teased by **Maribel** (he is helplessly flustered). Fellow lowlander
**Wren** (they compare homesickness, awkwardly). Fact-checks **Garrick** (in vain). Scholar-friend **Linnet**
(stargazing Fridays; the sky is in the inscriptions). **Juno** is his research assistant. **Stellan** "corrects" his
translations every Wednesday. Opinions:
- *Stellan:* "He knows the inscriptions better than any book. He refuses to tell me *how*. It's maddening."
- *Maribel:* "She calls me 'Plain Broth No Scallion'. I've started ordering scallion. To — broaden the conversation."
- *Garrick:* "Every story has a kernel of truth. His have a kernel of truth the size of a — very small seed."
- *Juno:* "She has catalogued more specimens this year than the City Natural History Wing. I've written to them. Twice."

**Routine.** Rises late, reads at the desk from 07:30, tidies the display hall, **lunch at Maribel's cart at 13:00**,
writes all afternoon, **copies inscriptions at the shrine ruins 17:00–19:00** (umbrella up whatever the weather),
**reads on the Archive steps at dusk**, writes until past midnight. **Monday** he tries a walk in Cedarhush, gets lost,
rests on Hollis's steps. **Wednesday** Stellan argues with him at the reading table. **Friday** supper at the inn, then
**stargazing at the High Pasture with Linnet**. **Sunday** a pot at the Kettle & Crane. **Rain:** archive, lunch under
the Pantry awning. **Mist:** will not leave the building. **Snow:** warms at the forge at noon. *Festivals:* gives a
(too long) talk at **Lanternfall** about the meaning of the floating lanterns; Oriel cuts him off kindly.

**Gifts.** *Loves* terrace-builder relics, lore texts he hasn't donated, strong black tea with honey, Maribel's sesame
buns, an ink stone. *Likes* minerals and gems ("for the cases"), paper, candles, roasted barley tea, rice crackers.
*Dislikes* anything wriggling (Juno's gifts excepted), mud, goat cheese. *Hates* damp forage that sheds on his papers,
Depths slime, anything that "smells like a cow".

**Friendship arc.**
- **2 — Nine Dots.** `int.archive`, 10:00–17:00. He shows you a rubbing; you notice the dots match your farm's nine
  steps. *Turn:* he is speechless, then talks for six minutes straight.
- **4 — Lost.** `cedarhush` `woodlot.edge`, Monday 10:30–12:30. You find him lost forty paces from the path. *Turn:*
  "I wasn't lost. I was *locating myself thoroughly*." He holds your sleeve all the way back.
- **6 — The Letter.** `int.archive`, 23:00, rain. You catch him drafting the report. He confesses why he was sent.
  *Turn:* "I was supposed to take them away. I've been cataloguing reasons not to. The list is longer than the catalogue."
- **8 — Stellan's Stone.** `shrine_ruins` `inscription.wall.2`, 17:30. Present: Dorian, Stellan, player. Dorian has
  found a stone whose chisel marks are fifty years too new. Stellan admits he recarved it after the original broke.
  *Turn:* Dorian, instead of being angry, asks Stellan to teach him the original text from memory — "You're the primary
  source."
- **10 — The Report.** Kettlewick square, Nessa's 15:30 post collection, clear. He hands Nessa the report:
  "Recommendation: the relics belong where they were made. Also, I resign." *Turn:* he sits down on the bench, shaking,
  and laughs: "I don't have a job. I live on a mountain. I'm *terrified of mountains*."

**Courtship.** *Arc:* he starts writing you letters (delivered by Nessa) even though he sees you daily; they're
wonderful. *Confession:* `high_pasture` `stargazing.rock.2`, Friday night, clear, 22:00, after Linnet tactfully goes
to help Bram with the goats. He's translated a line of nine-dot script he's sure is about two people keeping one
lantern. He reads it, stops, and admits the translation is "about eighty percent me." *Turn:* "I'd like to keep a
lantern. With you. That's the remaining twenty percent." *After partnering:* moves to the farm (with eleven crates);
a reading nook appears; he still keeps the Archive; learns to milk a goat in year 3, under protest.

**Hooks.** *The Ninth Dot* — find nine inscription fragments in the Depths' Lantern Vaults. *A Walk to the Shrine* —
escort Dorian on foot the whole Switchback without the umbrella. *The Office Inspector* — a lowland official visits
(text only, via mail); help the village look "too important to empty".

---

## Lune Tarrow (`lune`) — lamplighter and lantern painter ♥

**Identity.** 27 · she/her · born Winter 2 · courtable. Lives in the lamp loft (`int.lamp_loft` `lune.bed`), an attic
over the old oil store in Kettlewick. **Nocturnal**: wakes at two in the afternoon, paints lantern paper, then **lights
the village lanterns at dusk** and sits on her roof until past one. Her parents moved to the lowlands; her older sister
**Corra** left nine years ago and never wrote. Lune lives in the house of her great-aunt **Amsel Tarrow**, the last
keeper of the Craft lantern (d. 1188); she has not opened its attic since. (Corra is Sable — Lune doesn't know.)

**Look.** Average build, a drifting walk; skin2. **Prematurely silver-white hair** in long loose waves; sleepy half-
lidded eyes, faint dark circles, a paint smudge on her jaw that changes colour daily. Long **hooded indigo coat with
amber-painted moths and lanterns along the hem**, plum leggings, soft felt boots; an oil can on a strap; **a lighting
pole taller than she is, with a hook and a tiny live amber flame** (emissive). **Silhouette:** pole + hood. **Portraits:**
neutral = dreamy, looking slightly up; happy = eyes fully open, rare; sad = hood up, eyes down.

**Voice.** Soft, trailing, sentences that end in "…isn't it?"; notices colour and light; talks to lanterns and names
their flames; night vocabulary (wick, halo, gutter, ember). Says good morning at sunset.
- *Greeting:* "Good morning. …I know it's evening. It's my morning. Isn't it lovely, having two?"
- *Weather:* "Wind tonight. Old Persimmon by the bridge will gutter. She always does. Drama queen."
- *Work:* "Forty-one lanterns in Kettlewick. I know every one by its flicker. Forty-two, with the head post on the road."
- *Worry:* "I paint faces of people who left on the lantern paper. I'm starting to forget whose nose is whose."
- *Joke:* "Tobin asked if I'm afraid of the dark. I said no, I'm its colleague."
- *About another:* "Bram sings to his goats at dusk. The sound comes all the way down. I time my round to it."
- *Rain/mist:* "Mist. Every lantern gets a halo. The whole village looks like it's remembering something."
- *High friendship:* "The head post on the Switchback… I light it for my sister. I've never said that out loud. It feels heavier now. Better."

**Inner life.** *Wants:* to see all nine great Lanterns lit; to know why Corra left. *Fears:* forgetting faces; that
the people who leave are happier. *Secret:* the **Switchback head post**, last stop on her round, she has lit every
single night since Corra left — even the winters the rest of the round was cut to save oil — "so she can find the way home". She also keeps your grandmother's old lantern-route map, which marks a small
unnamed lantern in the Spirit Glade — not one of the Nine — that nobody else remembers. *Contradiction:* dreamy and drifting, but ferociously precise with fire — never a
scorched hand, never a wick cut wrong. *Change:* discovers, with the player, that Sable is Corra; chooses to be angry
*and* to keep lighting the lantern.

**Relationships.** Unknowing sister of **Sable**. Best friend **Tobin**. Close friend **Nessa** (Saturday afternoons;
news from the road for news from the roofs). Night-sky friend **Linnet**. Buys blessed oil from **Yew**. **Posy** knew
Corra and is the one person who might recognise her. Opinions:
- *Tobin:* "He's the loudest person I love. I've told him. He laughed so loud a lantern went out."
- *Nessa:* "She brings me the world in a satchel. I give her the village from the roof. It's a fair trade."
- *Yew:* "Sister Yew blesses my oil. I don't know if it does anything. It makes the flames *sit up straighter*."
- *Sable:* "The mist-reader watches me light the bridge lantern. I'm not frightened. I'm — familiar? That's strange."
- *Wren:* "Wren times my tea. I let it go cold anyway. We have an understanding."

**Routine.** Asleep until 14:00. Paints at the window table until six; fills oil; **the lantern round at dusk** —
`lantern.post.1` (the square), `lantern.post.2` (the upper bridge), `lantern.post.3` (by the Pantry), then down to
**the Switchback head post** (`switchback.lantern`, her sister's lantern) — the rest of Kettlewick's lanterns come on in a ripple
after her (lighting system); then **her roof** (`lamp_loft.roof`) from 21:30 until half past one. The round shifts
with the season's dusk: **summer** starts 19:30 (watches the river at 18:30 first); **winter** starts at 17:00 and she
paints through the night by the window; **mist** starts at 17:00 and she lingers on the upper bridge until eleven;
**rain/snow** round at 18:00/16:30, then paints indoors. **Saturday** (spring/autumn) afternoons at Nessa's loft;
**Sunday** afternoons at the shrine with Yew, painting in the ruined hall. *Festivals:* leads the lighting at
**Lanternfall** and **Long Night Kindling**; paints a lantern for each villager.

**Gifts.** *Loves* fine lamp oil or beeswax, mineral pigments, a crafted lantern in a colour she lacks, glowing forage
(mistmote lichen, a firefly jar), moon cakes. *Likes* paper, silk, night-blooming flowers, sweet tea, chestnuts.
*Dislikes* breakfast food (she sleeps through breakfast), crunchy loud snacks, salt fish. *Hates* broken lantern glass,
soot-black slag, being woken — gifts before 14:00 count one taste lower (she's asleep; you've woken her).

**Friendship arc.**
- **2 — Two Mornings.** `kettlewick` `lantern.post.1`, dusk. She lets you carry the oil can for the round. *Turn:* she
  introduces you to each lantern by name; the last one, on the road, she doesn't introduce.
- **4 — Paper Faces.** `int.lamp_loft`, 15:00. Her paint table is covered in faces on lantern paper. She asks you to sit
  for one. *Turn:* she shows you one she's repainted every year: a girl with the same silver hair. "My sister."
- **6 — The Glade Lantern.** `int.lamp_loft`, 23:00. She shows you your grandmother's route map with a small extra
  lantern marked in the Spirit Glade. *Turn:* "Your gran walked my sister's round with me once, the winter after she left. She
  said lanterns are for whoever's still out there."
- **8 — The Bridge in Mist.** `kettlewick` `bridge.upper.2`, mist, 19:30. Sable is at the far end. Lune walks toward
  her; Sable steps back into the mist. *Turn:* Lune: "She moves like Corra. That's silly, isn't it?" (It isn't.)
- **10 — Unmasked.** (Shared with Sable's 10.) `spirit_glade`, mist, 21:00, requires Grove lantern. See Sable. *Turn:*
  Lune's first words to her sister in nine years are, "You're late. I kept the lantern lit."

**Courtship.** *Arc:* she adds a lantern by your farmhouse door to her round, then starts staying for tea at midnight.
*Confession:* `kettlewick` `lamp_loft.roof`, 23:00, clear, after the round. She has painted a lantern with your face —
not as someone who left, but laughing. "I only paint people I'm afraid of losing. I've never painted someone *here*
before." *Turn:* she lights it from her pole and hands it to you. *After partnering:* moves to the farm; still walks the
round (you can join it); the farm's lanterns light themselves at dusk (she does it); she sleeps until two; you learn to
like midnight breakfast.

**Hooks.** *Forty-Two Flames* — help repaint the faded lantern papers before Lanternfall (bring pigments). *The Head
Post* — keep the Switchback lantern lit for a week while Lune is sick in winter (Maren's orders). *The Glade
Lantern* — find the place on your grandmother's map (links to the Sable storyline).

---

## Elder Oriel Thane (`oriel`) — village reeve, keeper of rites

**Identity.** 71 · he/him · born Spring 16. Lives with his granddaughter Juno at `int.thane_house` (`oriel.bed`);
works at the Elder Hall (`int.elder_hall` `reeve.desk`). Reeve for thirty-four years. Widower (his wife Ama died
fifteen years ago, peacefully, in her garden). His daughter, Juno's mother, surveys roads in the lowlands.

**Look.** Tall, slightly stooped, deliberate; skin5. Close-cropped white hair, neat short white beard, deep-set wry
eyes, one eyebrow forever a little raised. Long indigo jacket crossed by a **vermilion knotted cord of office**; plum
ankle robe; felt boots; on official days a **broad flat indigo reeve's hat**. A **tall staff with a tiny bronze bell**
at the top (Tobin made it). **Silhouette:** staff + flat hat. **Portraits:** neutral = dignified, about to say something
dry; happy = slow full smile; sad = looking down, hat brim shading his eyes.

**Voice.** Measured, formal, then punctures himself. "As reeve, I must disapprove. As a man, well done." Uses the
village's old idioms properly. Never raises his voice; lowers it instead.
- *Greeting:* "Good day, {player}. The village is still standing. I check each morning."
- *Weather:* "Clear skies. The crane points east. Sister Yew will say it means luck. It means wind."
- *Work:* "Today I signed a permit for a goat to cross a bridge. Governance is a noble calling."
- *Worry:* "Juno asked when her mother is coming home. I said 'soon'. I have said 'soon' for three years."
- *Joke:* "I have beaten Sister Yew at chess two hundred and eleven times. She remains serene. It's unbearable."
- *About another:* "Odessa thinks I spend the village's money like water. Up here, water is precious. She has a point."
- *Rain/mist:* "Mist days, I feel the Wardens are close. Then I remember they stopped answering on my watch."
- *High friendship:* "Your grandmother asked me once if I'd do it all again. I lied. I'd like to stop lying."

**Inner life.** *Wants:* to hand Kettlewick on alive; Juno happy; the rites kept properly. *Fears:* that he will be
remembered as the reeve of the dark years. *Secret:* sixteen years ago, the hungry winter Amsel Tarrow died (1188),
**he cast the deciding vote not to fund oil and paper for the Craft lantern** — the eighth — so the village could eat.
Amsel's grand-niece Corra, seventeen and ready to take it on, was told "next year". There was no next year. No one
blames him; he does. *Contradiction:* keeper of tradition who broke the most important one. *Change:* confesses at
Lanternfall before the whole village — and is forgiven, mostly by Posy, loudly.

**Relationships.** Grandfather of **Juno**. Old flame of **Posy** (fifty years ago; they still dance at Long Night).
Oldest friend **Stellan** (Sunday chess). Patron of **Dorian**. Budget sparring partner **Odessa**. Tuesday chess
opponent **Yew**. Opinions:
- *Posy:* "Posy Wick once threw a teapot at me. I deserved it. We were twenty. It's still the best day of my youth."
- *Dorian:* "That young man will either save the Archive or drown in it. Possibly both."
- *Garrick:* "Every tale he tells is false except the one nobody believes."
- *Fen:* "The merchant has a Kettlewick face. I've never asked. I'm old enough to know when not to."

**Routine.** Writes at his study desk from six; breakfast; **walks Juno to the school door at 08:40** on weekdays "by
coincidence"; **Elder Hall 09:00–16:30** with lunch on `square.bench.4`; inspects the weather-cock crane at 16:30; supper
with Juno at seven. **Tuesday** chess with Yew 07:30–11:00. **Sunday** the budget (Odessa), chess with Stellan,
**tea at Posy's at 15:30**, the inscription wall at the shrine at five. **Rain:** reads the old records at the Hall.
**Snow:** the forge at one, "for official warmth". *Festivals:* he opens every festival with a short rite; at
**Lanternfall** he speaks the old words and reads the year's Ledger entries; at **Long Night Kindling** he speaks the
names of the year's dead (in 1204, first, *Ottilie Lark*).

**Gifts.** *Loves* terrace-builder relics, aged dark brick tea, chestnut cakes, unread lore texts. *Likes* good tea,
one cup of rice wine, plum preserves, ink and paper, candles. *Dislikes* noise-makers, raw ore, fried food. *Hates*
anything taken from the lantern sites without leave, gambling tokens, cheap incense.

**Friendship arc.**
- **2 — The Permit.** `int.elder_hall`, 09:00–16:30. He drafts a solemn permit allowing you to "cultivate the Ninth
  Step in the manner of the old keepers". *Turn:* he stamps it, then adds in small script, "and to be happy there."
- **4 — Chess Lesson.** `int.elder_hall` `chess.seat.1`, Tuesday 07:30. Yew loses; Oriel shows you why. *Turn:* "She
  plays to see what happens. I play not to lose. Guess which of us is happier."
- **6 — The Old Vote.** `int.elder_hall`, rain, 15:00. Records from the winter of 1188. He tells you. *Turn:* "I fed
  forty families that winter. I'd do it again. And I'd never forgive myself. Both."
- **8 — Juno's Letter.** `int.thane_house`, 19:30. Present: Oriel, Juno (asleep). He reads you his daughter's letter:
  she's not coming back this year either. *Turn:* he asks you to help him tell Juno truthfully — no more "soon".
- **10 — The Words.** `kettlewick` `bridge.middle`, Lanternfall evening (scripted after the festival). He gives you
  the reeve's knotted cord to hold while he speaks the old words for the last lantern you relit. *Turn:* "The keeper of
  the Ninth Step should hold this. I'm only keeping it warm."

**Hooks.** *Minutes of the Hungry Winter* — recover the missing Hall records (in the Archive, misfiled by Dorian).
*The Reeve's Cord* — the cord is fraying; bring silk and Tobin's bell-thread to renew it. *Two Hundred and Twelve* —
help Yew finally beat him at chess (she must play *recklessly better*).

---

## Granny Posy Wick (`posy`) — retired tea grower, your grandmother's best friend

**Identity.** 80 · she/her · born Spring 25 (1124). Lives in a crooked cottage halfway down the Switchback (`int.wick_cottage`
`posy.bed`; garden `terrace_road` `wick_cottage.garden`) with a ginger cat named **Hob**. Your first neighbour, first
visitor and first teacher — she is the one who handed you the letter and the farm key. Widow of Hamm Wick (d. 1178);
last keeper of the **Leaf lantern** until she broke her hip on the Switchback in 1191.

**Look.** Tiny — shortest adult; skin2; rosy cheeks; bright small eyes almost hidden by smile-wrinkles; one side tooth
missing. A soft white cloud of hair tied with a tea-green ribbon. **Very wide straw hat with a band of dried flowers.**
Tea-green quilted jacket with patched elbows, faded indigo wrap skirt, wool socks, straw sandals; a **walking stick cut
from an old tea branch**; pockets full of sweets. Hob the cat follows her (separate sprite). **Silhouette:** enormous hat
on a tiny frame + crooked stick. **Portraits:** neutral = twinkly, about to boss you; sad = hat off, held to her chest.

**Voice.** Cheerful, bossy, invents proverbs on the spot and swears they're ancient. Calls the player **"sprout"**.
Short bursts. Laughs at funerals and cries at weddings.
- *Greeting:* "Sprout! Stand up straight. The tea can tell when you slouch."
- *Weather:* "Mist on the third step, money in the pot. That's an old saying. I made it up Tuesday."
- *Work:* "Pick two leaves and a bud. Not three. Three is greed. The mountain notices greed."
- *Worry:* "I keep putting out two cups. Old habit. Hob doesn't drink tea. He's no help at all."
- *Joke:* "Ysolde and I have been enemies for fifty years. It's kept us both alive. Don't tell her."
- *About another:* "Oriel Thane was a terrible dancer. He's still a terrible dancer. I still dance with him."
- *Rain/mist:* "Rain on the roof and a pot on the stove. What else is a person for?"
- *High friendship:* "You pour like she did. Left hand steadying the lid. I had to go outside for a minute."

**Inner life.** *Wants:* to see **Lark's Ribbon** — Ottilie's cultivar, one bush left on your overgrown upper step —
picked again; one last harvest from the Wick terraces. *Fears:* forgetting; that the Leaf lantern went dark because
of her hip (she has never forgiven herself). *Secret:* she holds **the box of tin lids** — sixty years of Ottilie's
first-tea notes from their spring tin exchange — and promised to give it to you only "after the first cup from the
Ribbon". She also knows
Fen was born in Kettlewick, and suspects who is under Sable's mask. *Contradiction:* bossiest teacher on the mountain;
secretly the one asking you for help. *Change:* hands over the lids, and with it the role of mentor; starts letting you
boss *her*.

**Relationships.** Best friend of **your grandmother**. Rival of **Ysolde** (fifty years; neither will admit they're
friends). Old flame of **Oriel**. Spoils **Pim**. Fond of **Wren** ("that girl will be great once she stops counting").
Old friend of **Stellan**. Keeps **Fen**'s secret. Opinions:
- *Ysolde:* "Ysolde Crane couldn't steep a good cup if the leaf climbed into the pot itself. ...She's the best I know."
- *Wren:* "She brings me her tea on Mondays to be told it's wrong. It's never wrong. I tell her anyway. It's good for her."
- *Fen:* "That one's got the Lorre chin. Hush. Not my story."
- *Pim:* "That boy is going to be a fine man or a famous criminal. Either way I want a front seat."

**Routine.** Tends her few tea bushes 06:00–08:30; brews; **walks up to the Kettle & Crane for 10:00** to sit at table
1 and criticise; shops the Pantry at noon; naps in her chair at one; **watches your farm from the Switchback overlook
16:00–18:00**; supper; bed by half past eight. **Monday** stays home for Wren's visit. **Wednesday** inspects your farm
from the gate at nine and leaves a note if she disapproves, then the roadside shrine. **Thursday/Sunday** home visits
(Maren on Thursday, Yew and Oriel on Sunday). **Mist:** picks at first light. **Rain/snow:** knits at the window.
*Festivals:* heckles kindly from a chair at **First Flush** while Ysolde judges; at **Long Night Kindling** she sits by the
Ninefold Ring and touches each lit lantern.

**Gifts.** *Loves* tea from your farm's Lark's Ribbon bush, oolong, plum blossom, sweet bean buns, a toy for Hob. *Likes*
any tea, flowers, persimmons, honey, soft rice cakes, yarn. *Dislikes* anything from the Depths ("keep the mountain's
insides inside"), hot spice, gadgets. *Hates* plain-quality tea from Ysolde's shop (rivalry), slugs, anything Pim dared
you to give her.

**Friendship arc.**
- **2 — Two Leaves and a Bud.** `terrace_road` `wick_cottage.garden`, 06:00–08:30. She teaches you to pick. *Turn:* she
  slaps your hand for the third leaf, then gives you a sweet.
- **4 — Two Cups.** `int.wick_cottage`, 18:00, rain. She sets out two cups out of habit; realises; leaves the second for
  you. *Turn:* she tells you how she and your grandmother met: arguing over the same bush.
- **6 — The Overlook.** `terrace_road` `overlook`, 17:00, clear. She watches your farm and names every step the way it
  was sixty years ago. *Turn:* "You've made it look like hers. No. You've made it look like *yours*. Better."
- **8 — The Ribbon.** Your farm upper step, mist, 06:30, requires the Lark's Ribbon bush harvested once. She picks
  beside you, slowly, with her stick tucked under her arm. *Turn:* she can't finish; she sits on the wall and tells you
  about the month she and Tilly didn't speak in 1199, when Posy begged her not to make the Cloudgate climb.
- **10 — The Lids.** `int.wick_cottage`, after you bring her the first cup of Lark's Ribbon. Present: Posy, Hob.
  She opens the drawer. *Turn:* "She said I'd know when. I knew a month ago. I wanted one more month of being needed."

**Hooks.** *Hob is Missing* — Hob follows the mist to the spirit path; Sable returns him (first Sable sighting
opportunity). *Fifty Years* — set up a peace tea between Posy and Ysolde (both must think the other asked). *The Lids*
— sixty years of notes; each unlocks a tea tip or blend (ties to lore hook "Posy's win").

---

## Hale Hask (`hale`) — blacksmith

**Identity.** 54 · he/him · born Winter 18. Lives with his son Tobin at `int.hask_house` (`hale.bed`); runs the Hask
Forge (`forge` shop, `int.smithy`) — tools, bars, upgrades (two days). Former husband of Sister Yew; they parted twenty
years ago when she took her vows. Third generation at the anvil.

**Look.** Shorter than Tobin, wider; skin4. **Bald shining dome; grey-streaked beard braided into one short tail tied
with copper wire.** Heavy brow; burn scars speckling both forearms. Thick leather apron over a sleeveless iron-grey
shirt, charcoal trousers, iron-capped boots, an ember-red neckerchief, a short forge hammer at his hip. Never drawn
without soot to the elbow. **Silhouette:** dome + beard braid + hammer. **Portraits:** neutral = a scowl that's really
concentration; happy = the same scowl with crinkled eyes.

**Voice.** Grunts. One-word sentences. Prices in days. Says "Hrm." Talks to metal more kindly than to people. Rarely —
about steel or about his son — he speaks a whole paragraph and then looks embarrassed.
- *Greeting:* "Hrm. Morning."
- *Weather:* "Cold. Good. Steel likes cold mornings."
- *Work:* "Two days. Don't rush it. Rushed steel's brittle. Same as people."
- *Worry:* "Boy wants to cast bells. Forge'll go cold when I go. ...Hrm."
- *Joke:* "Garrick says he fought a cave bear barehanded. I was there. It was a raccoon."
- *About another:* "Ilka thinks stone outlasts iron. Stone's just iron that gave up."
- *Rain/mist:* "Rain. Quench water's warm. Shop's warm. Stay as long as you like. Don't talk."
- *High friendship:* "Made this for you. Not for sale. Didn't make it to be sold."

**Inner life.** *Wants:* the forge to outlive him; Tobin happy (he'd never put those two in the same sentence).
*Fears:* his hands failing; that Yew left because of him; that Tobin will leave too. *Secret:* he keeps **every chime
Tobin ever made** in a labelled box under his bed, and he has been reading his grandfather's bell-founding notes in
secret. *Contradiction:* calls bells toys; made the first bell Yew ever loved, as a wedding gift. *Change:* casts the
shrine bell **with** Tobin, and gives Tobin the forge key *and* permission to change what the forge makes.

**Relationships.** Father of **Tobin**; former husband of **Yew** (carries charcoal to the shrine every first winter
week; neither mentions it). Old friend **Garrick** (evenings on the Lodge porch; Hale corrects every tale). Feud with
**Ilka**. Business with **Odessa**. Silent fishing companion of **Kesh** on Fridays. Opinions:
- *Yew:* "She's happier up there. Good. ...Hrm. Good."
- *Garrick:* "Best delver I ever knew. Worst liar. Sit with him anyway."
- *Kesh:* "Kesh doesn't talk. Best man on the mountain."
- *Odessa:* "Odessa's the only person who's ever made me pay on time. Respect that."

**Routine.** Lights the forge at six; **counter 08:00–17:00** (lunch at home 12:00–12:45); hammers his own work
until seven; **evenings on the Lodge porch with Garrick**; bed at half nine. **Friday** (closed): **fishing at Mirror
Tarn beside Kesh** all morning, buys fish from Thessaly, cooks. **Sunday**: open, lunch at the Lodge, sits on
`square.bench.3` at dusk. **First Sunday week of winter:** carries charcoal to the shrine at eight, sits at the stone
table an hour. **Rain/snow:** forge all day; in snow he lets the old folk warm on the hearth benches. *Festivals:* runs
the hot-iron stall at **Steam & Snow**; says nothing at **Long Night Kindling** and stays to the very end.

**Gifts.** *Loves* iron bars, silver bars, a whole grilled trout, strong black tea, smoked anything. *Likes* copper and
iron ore, charcoal, rice wine, hard cheese, chestnuts. *Dislikes* flowers, sweets, "decorative" things, painted
lanterns. *Hates* wind chimes (he says), rusted scrap, pickled radish. **Exception:** a chime Tobin made counts as love.

**Friendship arc.**
- **2 — Temperature.** `int.smithy`, 08:00–17:00. He lets you watch a quench and asks what colour the steel was.
  *Turn:* you get it right; "Hrm." (approval).
- **4 — Fridays at the Tarn.** `mirror_tarn` `ferry.dock`, Friday 13:00. Fishing beside Hale and Kesh; nobody speaks
  for a full in-game hour. *Turn:* at the end he says "Good company," and leaves.
- **6 — The Charcoal.** `shrine_ruins` `courtyard.gate`, first winter Sunday, 10:00. You find him with the sack. He
  tells you about the wedding bell. *Turn:* "She heard something up here I never could. Couldn't hold that against her."
- **8 — Out Loud.** (Shared with Tobin's 8.) `int.smithy`, rain, 17:00. *Turn (Hale's side):* he unrolls the bell
  sketch he's hidden for years.
- **10 — The Key.** `int.smithy`, dawn, after the shrine bell is cast. Present: Hale, Tobin, player. He gives Tobin the
  key, then turns to you and gives you a tool he made "not for sale". *Turn:* he lets the forge stay cold for a day and
  goes fishing.

**Hooks.** *Grandfather's Moulds* — find the old bell moulds in the Lodge cellar (Garrick: "Never seen 'em."). *Two
Days* — rush an upgrade for an emergency (Pim lost in the Depths' first floor); Hale works through the night.

---

## Odessa Quince (`odessa`) — Quince Pantry and post counter

**Identity.** 51 · she/her · born Autumn 10. Lives at `int.quince_house` (`odessa.bed`) with Maribel and Pim; runs the
Quince Pantry (`pantry` shop, `int.pantry`) and the village **post counter** (with Nessa). Widowed young (Maribel's
father); married Tam Quince, who works the lowland barges and comes home every Long Night.

**Look.** Medium height, brisk walk; skin3. Chestnut hair going grey at the temples in a tight practical bun with a
pencil through it; reading glasses on a chain; firm mouth; tired kind eyes. **Indigo shop coat with straw-brass buttons**
and paper-cream cuffs; long earth-brown skirt; sensible shoes; a ring of storeroom keys; **a ledger under one arm**.
**Silhouette:** ledger + looping glasses chain. **Portraits:** neutral = glasses on, assessing; happy = glasses pushed
up into her hair; sad = glasses off, rubbing the bridge of her nose.

**Voice.** Brisk lists. Counts change aloud. "Right." Kindness disguised as rules: "Policy is you take the bread.
Don't argue with policy."
- *Greeting:* "Right. What do you need. Don't say 'just looking', nobody walks up the Switchback to look."
- *Weather:* "Rain. Umbrellas by the door, fifteen chimes. Policy is you can borrow one. Bring it back."
- *Work:* "Seeds A to M on the left, N to Z on the right. Pim moved the turnips. I know it was Pim."
- *Worry:* "Tam's barge is late this season. It's always late. I check the board anyway."
- *Joke:* "Fen asked forty for a spoon. I offered four. We settled on a cup of tea and a long silence."
- *About another:* "Oriel wants new lantern oil for the square. I want the roof not to leak. We're both right; I'm more right."
- *Rain/mist:* "Mist means nobody comes up the road till ten. I count stock. Stock is very calming."
- *High friendship:* "You've never once asked for credit. Everyone else has. ...Sit down. I'll make tea."

**Inner life.** *Wants:* the Pantry solvent, the family together, Tam home for good. *Fears:* Maribel leaving; the
village emptying until there's nobody to sell to. *Secret:* she has been extending **credit to half the village** for
years — the ledger is immaculate and deep in red — and she has never asked anyone to repay. *Contradiction:* rule-bound
to the point of comedy; breaks every rule for other people. *Change:* lets the village pay her back "in kind" (see
storyline "The Ledger"), and tells Maribel to go to cookery school for a season — "policy".

**Relationships.** Mother of **Maribel** and **Pim**; wife of Tam (offscreen). Best friend **Thessaly**. Budget
sparring partner **Oriel**. Haggling friend **Fen**. Post-counter colleague **Nessa**. Opinions:
- *Thessaly:* "Thirty years of Sunday tea. She's never once let me pay. Which is why I bring the cake."
- *Fen:* "They overcharge everyone and undercharge Pim. I've decided not to notice."
- *Nessa:* "Fastest feet on the mountain. Never stays still long enough to get a raise."
- *Berto:* "He orders forty eggs and pays in compliments. I take the compliments. I want the chimes."

**Routine.** Ledger at six; storeroom at 07:30; **counter 09:00–14:00**, **post counter 14:00–16:00** (Maribel takes the
shop counter), counter to 17:00; reads the notice board at 17:30; supper at seven; ledger again until eleven. **Tuesday/
Saturday** she is at **Fen's cart at 08:00** to buy first. **Sunday** (closed): cooks, argues the budget with Oriel at
ten, sits in the square, **Sunday tea at Thessaly's** at two, counts stock. **Snow:** sweeps the Pantry step at 08:30.
*Festivals:* runs the prize table and the tally at every contest; at **Long Night Kindling** she waits at the
Switchback for Tam.

**Gifts.** *Loves* a well-made basket or chest, plum preserves, black tea with milk, a letter from Tam (quest item).
*Likes* fine produce, eggs, honey, soy sauce, beeswax, paper. *Dislikes* clutter, novelty trinkets, things that need
dusting, raw ore. *Hates* spoiled food ("that's a loss, not a gift"), counterfeit chimes, slugs.

**Friendship arc.**
- **2 — Policy.** `int.pantry`, 09:00–14:00. You're short two chimes; she invokes "policy". *Turn:* you realise there
  is no policy.
- **4 — Stocktake.** `int.pantry` `storeroom`, Sunday 16:00. You help count. She lets slip that half the shelf is "on
  account". *Turn:* "People pay when they can. Or they don't. Either way they eat."
- **6 — The Lamp Under the Door.** `int.quince_house`, 23:00. You find her asleep on the ledger. *Turn:* she wakes,
  and for once doesn't say "right" — she says "I'm so tired, {player}."
- **8 — Tam's Letter.** `int.pantry` `post.counter`, 14:00–16:00. A letter from Tam: his barge is sold; he might come
  home for good — if there's work. *Turn:* she laughs, then sits on the floor behind the counter.
- **10 — Paid in Kind.** The square, Sunday, after "The Ledger" storyline resolves. Villagers arrive with what they owe
  — wood, fish, eggs, a fixed roof, a song. *Turn:* she closes the ledger and doesn't open it again that day.

**Hooks.** *Policy Manual* — Pim has "written" the Pantry's policies; find all nine nonsense notices. *Tam's Barge* —
help Tam find work on the mountain (ferry, with Kesh, after the Stream lantern). *The Turnip Thief* — it was not Pim
(it was a ferret; then it was Pim).

---

## Pim Quince (`pim`) — nine years old, a menace

**Identity.** 9 · he/him · born Spring 10. Lives at `int.quince_house` (`pim.bed`). Goes to school on weekdays
(`int.school` `desk.1`). Son of Odessa and Tam; Maribel's half-brother.

**Look.** Child body, never still (idle bounces on his toes); skin3. **Spiky uncombable chestnut mop** sticking out in
every direction; missing front tooth; scabbed nose; enormous grin. Vermilion short jacket with one torn sleeve, patched
earth-brown shorts, scuffed knees, odd socks; **a long crooked stick held up like a sword**; a frog-shaped bulge in
one pocket. **Silhouette:** spikes + stick. **Portraits:** neutral = scheming grin; sad = lip out, glaring at his shoes;
surprised = hair spikier.

**Voice.** Shouty, all dares and invented facts. "Did you know—" followed by something false. Calls the player by a
new nickname each season. Gentle, quiet voice only with animals.
- *Greeting:* "Oi! Farmer! Did you know goats can see behind them? That's why you can't sneak up. I tried."
- *Weather:* "Rain means puddles. Puddles mean *depth testing*."
- *Work:* "School's just sitting. I'm good at sitting. I'm better at *not* sitting."
- *Worry:* "...When it gets dark the Pantry's still open and Mum's still busy. I just. I don't like the walk. Shut up."
- *Joke:* "Juno says beetles are the most numerous animal. I said, not in MY house. Then I let six out."
- *About another:* "Tobin can lift me AND a anvil. At the same time. I checked."
- *Rain/mist:* "Mist means monsters. Garrick says. I'm not scared. I'm *ready*."
- *High friendship:* "You can have my best frog. His name's General. Don't let Juno catalogue him."

**Inner life.** *Wants:* to be a delver like Garrick, a smith like Tobin, and taken seriously. *Fears:* the dark
(secretly); his dad not coming home. *Secret:* his worst behaviour is at dusk because he hates walking home in the dark
while his mother is still working; he hides in the Pantry storeroom until someone finds him. Also: he "borrows" from
Maribel's savings jar — to buy her presents. *Contradiction:* a menace who is astonishingly gentle with every animal.
*Change:* gets his own hand lantern (from the player or Garrick) and starts walking Juno home at dusk "to protect her".

**Relationships.** Son of **Odessa**, brother of **Maribel**. Best friend and nemesis **Juno**. Heroes **Tobin** and
**Garrick**. Pupil of **Linnet** (secretly likes her). **Bram** lets him ride a goat. Opinions:
- *Juno:* "She's my nemesis. She's also my best friend. Those are allowed to be the same."
- *Garrick:* "He fought a dragon. Hale says it was a raccoon. Hale wasn't THERE." (Hale was there.)
- *Linnet:* "Miss Farrow knows every star. She says I'm her best pupil. There's two of us."
- *Wren:* "She told me off for the frog. Then she named the tea after it. That's respect."

**Routine.** **School days:** breakfast at seven; square at eight (trouble); **school 09:00–14:00**; school tree with
Juno; watching Tobin at the forge-yard fence; frogs at the river bank at five; **hides in the Pantry storeroom
18:30–19:30**; supper; bed at half eight. **Weekends:** square, Bram's goat fold at 10:30, **the Lodge porch at 13:00**
(Garrick's tales), the school tree, frogs. **Saturday** first at Fen's cart (08:30) with one sweet's worth of chimes,
supper at Maribel's cart. **Sunday:** carpenter's yard, frogs in Cedarhush, square. **Rain:** splashes, then the forge
counter. **Snow:** snowball war in the square before and after school. *Festivals:* disrupts **Paddy Splash** (duck
herding — he's genuinely brilliant); counts the most fireflies at **Firefly Vigil** (he lies).

**Gifts.** *Loves* a live frog or beetle, candied anything, a toy sword / carved stick, a cave relic "for his
collection". *Likes* sweets, buns, shiny stones, feathers, pebbles, fireflies in a jar. *Dislikes* all vegetables, tea
("leaf water"), books, clothes. *Hates* bitter gourds, soap, anything his mum would approve of.

**Friendship arc.**
- **2 — The Dare.** `kettlewick` `square.center`, 08:00, school day. He dares you to ring the crane's bell. *Turn:* you
  do; he's genuinely impressed; you're both told off by Oriel.
- **4 — General.** `kettlewick` `river.bank`, 17:00. He shows you how to hold a frog so it isn't scared. *Turn:* the
  menace vanishes; he whispers the whole time.
- **6 — The Storeroom.** `int.pantry` `storeroom.crates`, 19:00, autumn or winter. You find him hiding. *Turn:* he
  admits he hates the dark walk home. You walk him; he holds your sleeve and talks loudly the whole way.
- **8 — Lantern of His Own.** `hollow_stair` `lodge.porch`, Saturday 13:00. Present: Pim, Garrick, player. Garrick gives
  Pim a tiny delver's lamp — if you've given Garrick a lamp wick. *Turn:* Pim, solemn: "I'll walk Juno home. She's
  scared." (She isn't.)
- **10 — The Collection.** `int.quince_house`, Pim's bedroom. He shows you his "museum": every relic, feather and frog-
  drawing — and a carving of you. *Turn:* "When I'm a delver you can come too. You can carry the snacks."

**Hooks.** *Nine Notices* (with Odessa). *First Floor* — Pim sneaks into the Hollow Stair floor 1; rescue him; he
pretends he was "scouting". *Butter Ride* — Pim wants to ride Fen's yak; negotiate with Fen (and Butter).

---

## Juniper "Juno" Thane (`juno`) — ten years old, bug collector

**Identity.** 10 · she/her · born Summer 9. Lives with her grandfather Oriel at `int.thane_house` (`juno.bed`). School
weekdays (`int.school` `desk.2`). Her mother surveys lowland roads — "one year", now three.

**Look.** Smallest character; skin5. Black-blue hair in **one big round puff tied with a green cord**; serious eyebrows;
tongue out when concentrating; plasters on a knee and an elbow. Moss-green pinafore dress with six pockets over a
paper-cream shirt; **straw-yellow rain boots in every weather**; **a bug net taller than she is**; a magnifying lens on a
cord; a corked jar on her belt. **Silhouette:** upright net + hair puff. **Portraits:** neutral = lens held to one eye,
magnified hugely; happy = lens lowered, gap-toothed grin; sad = hugging the jar.

**Voice.** A visiting professor in rain boots. Precise, literal, scientific; uses Latin-sounding words she invents for
species; calls every adult by honorific *and* full name ("Master Hale Hask") — the village custom, overdone. Never says "I think" — says "the evidence suggests".
- *Greeting:* "Good afternoon, {player}. Please don't step there. That's a beetle's house. It's a good house."
- *Weather:* "Rain brings out the snails. I have catalogued forty-one snails. They are all named Gerald. For efficiency."
- *Work:* "Two hundred and six insects. All alive. Most returned. Some live with me now by choice."
- *Worry:* "The evidence suggests Mum is not coming home this year. I'm reviewing the evidence."
- *Joke:* "Pim Quince says spiders are insects. Pim Quince is wrong. I've told him in writing."
- *About another:* "Mistress Sorrel Vey knows four hundred mushrooms. I'm going to know four hundred beetles. Then we'll merge."
- *Rain/mist:* "Mist days, there's a moth by the bamboo that glows. Like a lantern. I'm not allowed to say more."
- *High friendship:* "I'm naming my first new species after you. It's a very small beetle. It's very brave."

**Inner life.** *Wants:* to discover and name a new insect; her mother home. *Fears:* that she is the reason her
mother left (she isn't, and it takes the whole year to believe it). *Secret:* she keeps a **glowing moth** in a jar by
her bed which she believes is the child of Vesper, the Lantern Moth Warden — and it might be. *Contradiction:* rigorous
scientist who is quietly sure the spirits are real. *Change:* releases the moth at Lanternfall, trusting it to find its
way — and lets herself believe her mother loves her from a distance.

**Relationships.** Granddaughter of **Oriel**. Best friend/nemesis **Pim**. Hero **Sorrel**. Brings catches to
**Dorian** to archive every Thursday. Pupil of **Linnet**. Owl apprentice of **Hollis**. Opinions:
- *Master Dorian Ashgrove:* "He is afraid of beetles. He catalogues them beautifully anyway. That's courage."
- *Ranger Hollis Marrow:* "Ranger Hollis Marrow showed me an owlet. It looked at me. I've been different since."
- *Oriel Thane:* "Grandpa beats everyone at chess. I beat him at beetles."
- *Merchant Fen Lorre:* "Merchant Fen Lorre sold me a 'lowland butterfly'. It's a mountain moth with paint on it. I kept it. It's a good moth."

**Routine.** **School days:** tends her bug shelf at 06:30; breakfast; bug hunting in Sorrel's herb garden before
school; **school 09:00–14:00**; school tree; the herb garden again; the Elder Hall records shelf at 17:30 (reads
beside her grandfather); supper; bed 20:30. **Thursday** after school: catalogues at the Archive with Dorian, river
bank at six. **Summer weekdays:** firefly counting on the east river bank 19:30–21:00. **Weekends:** the owl tree in
Cedarhush at eight, mushroom logs, Whisperstalk grove, school tree. **Sunday:** Elder Hall with Grandpa, noodles,
owls. **Rain:** out at 06:30 for snails, archive after school. **Snow:** snowball war against Pim (she wins on tactics).
*Festivals:* keeps a rival count at **Firefly Vigil** (usually closer than Linnet's school-roof count, which she reports in writing); releases her moth at
**Lanternfall** (year 1).

**Gifts.** *Loves* rare insects (lantern moth, jewel beetle, snow cricket), a magnifying lens, a corked jar. *Likes*
common insects, feathers, interesting leaves, mushrooms "for observation", honey, mulberries. *Dislikes* dolls and
pretty trinkets, gems ("rocks don't DO anything"), spicy food. *Hates* pinned dead bugs ("that's a graveyard"), insect-
repellent incense, being called cute.

**Friendship arc.**
- **2 — Gerald.** `kettlewick` `apothecary.herb_garden`, rain, 06:30. She introduces you to the snails (all Gerald).
  *Turn:* she lets you name one. It is also called Gerald.
- **4 — The Catalogue.** `int.archive`, Thursday 14:00. Present: Juno, Dorian. You watch them catalogue. *Turn:* Dorian
  calls her "colleague"; she pretends not to glow.
- **6 — The Jar.** `int.thane_house`, 20:00. She shows you the glowing moth. *Turn:* "Please don't tell Grandpa. If it's
  a spirit, he'll want to do a rite. If it's a moth, he'll say let it go. Either way I lose it."
- **8 — The Evidence.** `cedarhush` `owl_tree.2`, Saturday 08:00. Present: Juno, Hollis. She asks Hollis why mother owls
  leave the nest. Hollis: "To hunt. They come back." *Turn:* Juno, very quietly, asks the player if mothers always come
  back. You choose what to say.
- **10 — Release.** `kettlewick` `river.bank.east`, Lanternfall night (after the festival). She opens the jar. The moth
  circles her once, then the player, then flies toward Whisperstalk. *Turn:* "The evidence suggests it'll be fine."
  She holds your hand anyway.

**Hooks.** *Two Hundred and Seven* — find a beetle species she doesn't have (requires rare bug-net catch). *Owlet
Watch* — help Hollis and Juno guard a nest through a storm. *Letters from the Road* — help Juno write to her mother with
a pressed specimen; Nessa delivers it the long way.

---

## Fennick "Fen" Lorre (`fen`) — travelling merchant, with Butter the pack-yak

**Identity.** 44 · they/them · born Autumn 23. No fixed home; camps on the Switchback on visit nights
(`terrace_road` `fen.camp`). **Visits Tuesday and Saturday** with the cart (`fen_cart`); offstage the rest of the week.
The Lorres are travelling merchants who never settle (lore.md) — except Fen's father Ivo, who stopped in Kettlewick for
love; the family cut him off. Fen was born in the blue-door house, left at sixteen to prove they were a real Lorre, and
nobody but Posy and Garrick recognises them.

**Look.** Average build, road-weathered; skin3; sun-creased smile; three straw-brass earrings in one ear. **Long braid,
auburn shot with grey**, wrapped in leather cord. **Long patchwork coat**, every patch a different cloth (plum, clay,
indigo, straw); earth-brown trousers, wrapped shins, battered boots; **a towering pack-frame hung with pots, lanterns and
bundles** rising above their head; a wide floppy felt hat stuck with feathers and a tiny bell; a merchant's abacus.
**Butter** — shaggy straw-cream yak with a clay-red saddle blanket — idles by the cart. **Silhouette:** the pack-frame.
**Portraits:** neutral = salesperson grin; sad = hat pulled down, looking toward the village.

**Voice.** Sales patter and proverbs "from" places that may not exist ("As they say in Far Brindle, a cheap knot is an
expensive fall"). Consults Butter on prices. Deflects personal questions with a bargain.
- *Greeting:* "Ah! A customer with taste and pockets. Butter, look sharp."
- *Weather:* "Fine weather for commerce. Butter disagrees. Butter disagrees with weather in general."
- *Work:* "Everything on this cart came a long way. Some of it came a long way *round*."
- *Worry:* "Never sleep two nights in the same valley. Old road rule. ...Made it up myself, as it happens."
- *Joke:* "Butter is the brains of the operation. I'm the face. We're both very hairy."
- *About another:* "Odessa Quince haggles like a mountain storm. I come every Tuesday for the weather."
- *Rain/mist:* "Rain! The ropeway station keeps the cart dry and the prices high."
- *High friendship:* "Born up here, you know. In the house with the blue door by the lower bridge. ...Don't tell anyone. I'll tell them myself. Soon."

**Inner life.** *Wants:* a place worth stopping; to be welcomed back without having to explain. *Fears:* staying —
being known, and found wanting. *Secret:* **born Fennick Lorre in Kettlewick**, the only Lorre ever born under a roof;
left after their mother died, to be the road-Lorre their cousins said they weren't; Kesh has a float with their birth name on it. *Contradiction:* sells "rarities from far away" that are
often from the mountain itself — they can't stop bringing home back to home. *Change:* sleeps two nights in the same
valley (year 2): takes the house with the blue door, keeps the cart, and Butter gets a stall in the Night Market.

**Relationships.** Haggling friend of **Odessa**. Road rival of **Nessa** (they race to the farm on Tuesdays). Best
customer **Pim**. Secret kept by **Posy** and **Garrick**. Sells sea salt to **Thessaly**. Opinions:
- *Nessa:* "Fastest legs on the road. Worst bargainer. If she ever leaves, I'll miss the race."
- *Pim:* "That child has haggled me down from two chimes to one chime and a frog. I respect it."
- *Posy:* "Granny Posy gives me tea and says nothing. Best kind of tea there is."
- *Sorrel:* "Sorrel Vey has seen me picking ginger in Whisperstalk. We have an arrangement. It's called silence."

**Routine.** Absent except **Tuesday and Saturday**: breakfast at the camp at six; **cart open 07:30–13:00** on the
Switchback; noodles at Maribel's cart at one; trades with Odessa at the Pantry at two; **cart again 15:00–18:30**;
supper at camp; sits at the overlook at nine looking up at Kettlewick; sleeps at camp; gone by morning. **Rain:** cart
under the broken ropeway station; supper at Posy's. **Snow:** ropeway station; warms at the forge; supper at Posy's.
*Festivals:* sells at every festival from the cart, with festival-only stock; at **Long Night Kindling** leaves before
the lanterns are lit (until year 2).

**Gifts.** *Loves* anything only the mountain makes (first-flush tea, mistmote lichen, Kettlewick rice cakes), a hay
bundle for Butter (counts as love), a map scroll, chestnut honey. *Likes* artisan goods, spices, salt, dried fruit, rope,
odd-shaped coins. *Dislikes* fragile things, fresh fish, wilting flowers. *Hates* "souvenirs" from the lowlands, goat
milk (Butter's rival species), being asked where they were born.

**Friendship arc.**
- **2 — Butter's Approval.** `terrace_road` `fen.cart`, Tuesday. You offer Butter hay; Butter accepts. *Turn:* Fen gives
  you the "Butter discount" (one chime off, forever).
- **4 — Rarities.** `terrace_road` `fen.camp`, 19:00, visit day. You notice the "lowland spice" is Whisperstalk ginger.
  *Turn:* Fen laughs, then says, "People only pay for home when it's dressed as somewhere else."
- **6 — The Blue Door.** `kettlewick` `bridge.lower`, visit day 21:30 (Fen walks up from the overlook). Fen stands
  outside an empty house with a faded blue door. *Turn:* "I knew someone who lived here." They don't go in.
- **8 — The Float.** `int.ferry_hut`, visit day evening, requires Kesh 6 bonds. Present: Fen, Kesh. Kesh hands Fen a
  float with "Fennick Lorre" carved on it. *Turn:* Fen sits down on the floor and says nothing for a long time.
- **10 — Two Nights.** `kettlewick`, the house with the blue door, Long Night Kindling (year 2+). Present: Fen, Posy,
  Garrick, Odessa, player. Fen opens the door. *Turn:* Posy: "About time, Fennick." Fen: "It's Fen." Posy: "It's both."

**Hooks.** *Butter Ride* (with Pim). *The Real Rarity* — Fen asks you to find something no cart could sell (an item
from the Spirit Glade). *The Blue Door* — clear and repair the Lorre house (Ilka) for Fen's return.

---

## Sister Yew (`yew`) — keeper of the Lantern Shrine

**Identity.** 52 · she/her · born Winter 15. Lives in the shrine hall (`int.shrine_hall` `yew.bed`) at the Lantern
Shrine (`shrine_ruins`). Gives the village its **morning weather reading at the weather-cock crane** at 06:40. Former
wife of Hale; mother of Tobin. Took her vows twenty years ago, when Tobin was six.

**Look.** Tall, unhurried; skin4. Hair shaved close to a soft silver stubble; calm heavy-lidded eyes, laugh lines; a
small ink mark of nine dots on her left wrist. Paper-cream wrap robe under a **vermilion lacquer-red over-vest**;
wide paper-cream trousers; straw sandals; a **heavy straw rope sash knotted at the hip with one bronze bell**; nine
wooden beads; and **a long shrine broom she carries everywhere**. **Silhouette:** rope sash + broom. **Portraits:**
neutral = faint smile, eyes half-closed; "surprised" = her chess-loss face (eyes wide, hand on head) — she has no angry
portrait.

**Voice.** Calm, slow, gentle questions, then sudden bluntness. Chess metaphors, all of them wrong. Never preaches;
answers a question with a smaller, better question.
- *Greeting:* "Good morning. The sky says rain by evening. The sky is often wrong. So am I. Come in anyway."
- *Weather:* "Crane points west, clouds like fish scales. Rain tomorrow. Or a very wet sort of sunshine."
- *Work:* "I sweep the steps every morning. The leaves come back. That's the point, I think."
- *Worry:* "I've listened in this hall for twenty years and heard nothing. I keep listening. Is that faith or habit?"
- *Joke:* "I sacrificed my queen on move three. Oriel says it was a blunder. I say it was a *gift*."
- *About another:* "Hale brings charcoal every winter and leaves before I can thank him. That's how he says sorry. And how I say it back."
- *Rain/mist:* "On mist days someone sits beside me on the steps. I don't ask her name. She doesn't ask mine."
- *High friendship:* "Sit. Don't pray. Just sit. ...There. That's the whole secret. Don't tell the novices. We haven't any."

**Inner life.** *Wants:* to hear the Wardens again; peace with Hale; to be a mother Tobin can visit without it costing
him. *Fears:* that her calling was selfishness wearing a robe. *Secret:* **she has heard nothing in her prayers for
twenty years** — not one whisper — and keeps every rite anyway. She has also guessed that Sable is Corra Tarrow, and
keeps Sable's secret. *Contradiction:* serene keeper of silence; the most reckless chess player alive. *Change:* hears
a Warden at last (when the first lantern is relit, she is the first to weep) — and understands that keeping faith in the
silence *was* the vow.

**Relationships.** Former wife of **Hale**, mother of **Tobin** (Friday chess). Tuesday chess with **Oriel** (she has
lost 211 times). Confidante of **Sable**. Friend of **Lune** (blesses her oil) and **Posy** (Sunday tea). Opinions:
- *Tobin:* "My son is the loudest man on the mountain and the gentlest. I take credit for neither."
- *Oriel:* "Oriel plays chess like he governs: never loses, rarely wins anything he wanted."
- *Lune:* "She lights the lanterns like prayers. I pray like lighting lanterns. One of us is doing it properly."
- *Dorian:* "He copies our inscriptions in the rain under that enormous umbrella. Devotion takes many shapes."

**Routine.** Sweeps the shrine courtyard at six; **reads the sky at the weather-cock crane 06:40–08:00**; posts the
forecast on the notice board at eight; sweeps the shrine steps; meditation at noon; tends the inscription wall at three;
**lights the altar candles at 18:30**; bed at nine. **Tuesday** chess with Oriel at the Elder Hall 08:00–11:00, noodles.
**Friday** chess with Tobin at the shrine's stone table 13:00–16:30 ("Chess After Noon"). **Sunday** tends the roadside shrine on the
Switchback, blesses at the shrine steps, **tea at Posy's at two**. **Rain:** the hall. **Mist:** sits on the shrine steps
(Sable may join her). **Snow:** warms at the forge at 08:30 on the way back (Hale says nothing; she says nothing).
*Festivals:* blesses the boats at **Lanternfall**; leads the silence at **Long Night Kindling**.

**Gifts.** *Loves* incense, a hand-carved chess piece, plain steamed buns, snow herbs, beeswax candles. *Likes* green tea,
rice, mushrooms, pine nuts, river stones, lanterns. *Dislikes* meat dishes, rice wine, perfume-strong flowers. *Hates*
relics taken from the shrine ruins ("put it back"), gold, gambling tokens.

**Friendship arc.**
- **2 — The Reading.** `kettlewick` `square.crane`, 06:40–08:00. She lets you read the sky with her; your guess is
  wrong. *Turn:* hers is too. They laugh.
- **4 — Reckless.** `shrine_ruins` `stone_table`, Friday 13:00. She plays you; sacrifices everything; loses gloriously.
  *Turn:* "I don't play to win. I play to find out what the pieces want."
- **6 — Silence.** `int.shrine_hall`, 18:30, any weather. She lights the candles and tells you she's heard nothing in
  twenty years. *Turn:* "And yet I'm still here. That's the only miracle I can vouch for."
- **8 — The Charcoal.** `shrine_ruins` `courtyard.gate`, first winter Sunday 10:00. Present: Yew, Hale. They speak for
  the first time in years beyond "thank you". You witness, unasked. *Turn:* Yew rings the cracked bell, once, for him.
- **10 — First Whisper.** `shrine_ruins` `shrine.steps`, the morning after your first lantern is relit. She is weeping
  and laughing. *Turn:* "I heard it. It said *thank you*. Not to me. To *you*. I don't mind at all."

**Hooks.** *Two Hundred and Twelve* (with Oriel). *Mist Company* — leave food for the mist-reader on the steps for a week.
*The Weather-Cock* — the crane jams; climb it with Tobin and fix it before Yew's reading.

---

## Berto Finch (`berto`) — innkeeper of the Steamrest Inn

**Identity.** 46 · he/him · born Spring 22. Lives in the Steamrest Inn (`int.inn` `berto.bed`) and runs it (`inn`
shop): meals, recipes, rooms. The bathhouse terrace has been dry since the springs went cold; the Hearth lantern
restores it. Inherited the inn from his uncle nine years ago, after a career "on the great lowland stages".

**Look.** Round, barrel-chested; skin2, ruddy cheeks. **Dramatic swept-up auburn pompadour going silver at the
temples; a big curled moustache he twirls.** Plum waistcoat over a billowy paper-cream shirt, vermilion silk neckscarf,
a long white chef's apron, earth-brown trousers; a **big ladle he points with like a baton**; recipe cards in every
pocket. Walks like he's on a stage. **Silhouette:** pompadour + moustache + raised ladle. **Portraits:** neutral =
mid-declamation; sad = genuinely tearful (he cries at every festival).

**Voice.** Declamatory, theatrical asides, quotes from plays he wrote himself, dishes described as acts of drama.
Addresses the player as "my friend" or "dear heart".
- *Greeting:* "Enter! The stage is set, the broth is simmering, and you, dear heart, are our audience!"
- *Weather:* "Rain! The sky weeps! I too shall weep, into the onions, which is efficient."
- *Work:* "Dinner is in three acts. Act one: soup. Act two: fish. Act three: regret that it's over."
- *Worry:* "An inn with no guests is just a very big kitchen with opinions."
- *Joke:* "Thessaly says my fish stew is a crime. I say it's a *mystery*. She says I'm the victim."
- *About another:* "Maribel steals my technique every Wednesday. Every Wednesday I teach her something worth stealing."
- *Rain/mist:* "Mist on the springs used to be steam. One day it'll be steam again. I sweep the terrace for that day."
- *High friendship:* "I'll tell you a secret. I went on stage *once*. I was the understudy. The lead had the hiccups. Best night of my life."

**Inner life.** *Wants:* the bathhouse open, guests again; to stage his play about the terrace-builders at Lanternfall.
*Fears:* an empty inn; being ridiculous — and suspects he already is. *Secret:* he **was never a famous actor**: a
stagehand and understudy who went on once. *Contradiction:* the loudest performer on the mountain; cries at every
festival and every good meal. *Change:* stages the play (year 1 Lanternfall, with the village as cast) and tells the
truth about his career in the curtain speech; gets a standing ovation for that, not the play.

**Relationships.** Sparring flirtation with **Thessaly** (Tue/Sat, she tells him his stew is a crime). Mentor and rival
of **Maribel**. Mushroom feud with **Sorrel**. **Kesh** supplies fish. **Garrick** is his best audience. Opinions:
- *Thessaly:* "That woman could fillet a man with a look. I'd let her. Don't print that."
- *Sorrel:* "She says I murder mushrooms. I say I give them a dramatic death. We'll never agree."
- *Kesh:* "Says nine words a visit. I've started writing them down. It's becoming a fine short poem."
- *Maribel:* "In ten years she'll cook better than me. In five, if she stops listening to me."

**Routine.** Breakfast for guests at six; **counter 08:00**; **sweeps the dry bathhouse terrace at 10:30** (every day,
for the day it reopens); lunch service; **rehearses lines at the springs' edge 14:30**; supper service; **performs
in the dining room at seven** (recitations, one-man scenes); counter until eleven. **Monday:** market in Kettlewick —
haggles at Thessaly's stall, Pantry, then critiques Maribel's broth from a noodle stool. **Wednesday:** teaches Maribel
in the kitchen, sits by the footbath after. **Rain:** writes his play at table 3, rehearses on the little stage.
**Snow:** shovels the bath terrace at 06:30. *Festivals:* cooks the centrepiece at **Harvest Table**, where he is also
kind about everyone's dish; at **Steam & Snow** (after the Hearth lantern) he runs the bathhouse with weeping pride.

**Gifts.** *Loves* a superb dish he's never cooked, a rare truffle-like mushroom (to "redeem" himself to Sorrel), plum
wine, a script scroll, fresh cream. *Likes* any cooked dish, eggs, butter, cheese, spices, table flowers. *Dislikes*
raw ore and stone ("an inn, not a quarry"), plain rice, bitter greens. *Hates* cheap rice wine, a cookbook (criticism
disguised as a gift), Fen's dried fish.

**Friendship arc.**
- **2 — Act One.** `int.inn`, 19:00. You're the only diner; he performs anyway, full voice. *Turn:* he bows to you alone,
  completely sincere.
- **4 — The Dry Terrace.** `steamrest` `bathhouse.terrace`, 10:30. You help him sweep. *Turn:* "My uncle ran baths
  here forty years. I run a broom. Someone has to keep the stage ready."
- **6 — The Mushroom Truce.** `int.inn` kitchen, 12:00, autumn. Present: Berto, Sorrel (dragged by you). She shows him
  how to cook her mushroom; he weeps. *Turn:* she almost smiles: "Mm. Acceptable."
- **8 — Understudy.** `steamrest` `springs.edge`, 14:30, rain. He drops his lines; you pick them up — the pages are
  stage directions, not parts. He tells the truth. *Turn:* "Don't tell Thessaly. ...No. Tell her. I'm tired of acting."
- **10 — Curtain.** Lanternfall evening (after the festival), `int.inn` `stage`, the whole village as audience. The play
  is terrible; his curtain speech is the truth; Thessaly is the first one standing. *Turn:* he can't speak; he bows,
  and bows, and bows.

**Hooks.** *A Play in Three Acts* — cast the village (persuade Bram to sing, Dorian to play a Warden, Pim to *not*
improvise). *The Bathhouse Reopens* — after the Hearth lantern, help him stock it (towels, soaps, Wren's tea). *Stew on
Trial* — a cooking duel between Berto and Thessaly; you're the judge.

---

## Ranger Hollis Marrow (`hollis`) — warden of Cedarhush

**Identity.** 49 · she/her · born Autumn 17. Lives in the ranger's cabin in Cedarhush (`int.ranger_cabin`
`hollis.bed`). Married to Doc Maren for nineteen years; they live in two houses by choice and have Sunday dinner
together, always. Ranger since 1184, the autumn the Grove lantern went dark; she took the post from her aunt
and never learned the lantern rite. In 1199 she carried your grandmother down from the last Cloudgate switchback.

**Look.** Tall and square; skin4; cropped grey-brown hair flattened by a hat; an **old scar splitting her left
eyebrow**; weathered crow's feet; an unsmiling mouth. **Cedar-green waxed oilcloth coat** to the knee, bark-brown trousers,
high laced boots; a **wide-brimmed oilcloth hat**; **thick leather gauntlet on the left forearm**; hand axe at the hip;
sometimes a **grey owlet** perched on the gauntlet. **Silhouette:** wide hat + raised gauntlet arm. **Portraits:**
neutral = unreadable; happy = the smallest smile in the cast, eyes doing the work.

**Voice.** Terse. Nature facts as complete sentences. "Good." is a full reply. Speaks more to owls than people.
Never uses two words where a nod will do — writers: let her answers be one line, sometimes just "…Good."
- *Greeting:* "Morning."
- *Weather:* "Storm coming. Big cedar by the stream'll drop a limb. Stay off that path."
- *Work:* "Six owlets this spring. Four flew. Two learning. Good numbers."
- *Worry:* "Maren's tired. Two houses is a long walk at fifty."
- *Joke:* "Garrick says he wrestled a bear. Bears don't wrestle. They win."
- *About another:* "Sorrel. Good forager. Bad at asking for help. Like me."
- *Rain/mist:* "Fox prints at the spirit path, mist days. Not a fox. Don't follow them. ...Yet."
- *High friendship:* "You can come at dawn. Owl tree. Bring nothing. Be quiet. That's the gift."

**Inner life.** *Wants:* old-growth that lasts; owls back in the upper forest; Maren beside her when they're old.
*Fears:* fire; Maren getting tired of the walk; the forest outliving the people who love it. *Secret:* she has seen
**Russet the Cedar Fox's prints** in the mist for years, and has told only Maren — and has been leaving bread for Sable
at the spirit path's mouth. *Contradiction:* hates crowds, loves a woman whom the entire village visits. *Change:*
gives up the two-house arrangement — not by moving to the village, but by building Maren a room at the cabin, and asks
the player to help keep the forest so she can take one day off a week.

**Relationships.** Wife of **Maren**. Forest partner of **Sorrel**. Owl mentor to **Juno**. Friend of **Kesh**. Teases
**Garrick**. Leaves food for **Sable**. Opinions:
- *Maren:* "Best decision I ever made. Second best: the cabin. Third: not moving."
- *Juno:* "Sits still for an hour to watch an owl. Most adults can't."
- *Dorian:* "Gets lost forty paces from the path. Every Monday. I've started leaving a lantern out."
- *Kesh:* "Kesh knows the lake like I know the trees. We don't need to talk about it."

**Routine.** Tends the owlet box at six; checks the **owl tree** at seven; chops at the woodlot; lunch on the porch;
patrols the stream bend and the old cedar; **carves on her porch at dusk**; bed at nine. **Spring:** owlet season, up the
ladder at the owl tree, releases fledglings at three. **Saturday:** supplies in Kettlewick — Fen's cart at eight, Pantry,
forge, then **an hour on the square bench beside Maren** (`square.bench.2.b`). **Sunday:** dinner at the cabin with Maren
(cooks from 16:30). **Rain:** patrols the stream. **Mist:** **stands at the spirit path's mouth** at dawn; leaves food there
at five. **Snow:** feeds the birds. *Festivals:* leads the **Firefly Vigil** night walk through the edge of Cedarhush.

**Gifts.** *Loves* smoked fish, a whetstone or axe-head, pine nuts, strong black tea, a fallen owl feather. *Likes* cedar
wood and resin, forage greens, mushrooms, dried goat meat, wool. *Dislikes* shiny gem-like things ("for crows"), sweets,
cut flowers. *Hates* saplings dug up from the forest, fireworks, anything smelling of lamp oil.

**Friendship arc.**
- **2 — Quiet.** `cedarhush` `owl_tree`, 07:00. She lets you watch, if you stand still and don't speak for a full
  in-game hour. *Turn:* "Good."
- **4 — Release.** `cedarhush` `owl_tree`, spring 15:00. She hands you the gauntlet; an owlet flies from your arm.
  *Turn:* she looks away to hide that she's pleased.
- **6 — Two Houses.** `int.ranger_cabin`, Sunday 19:00. Present: Hollis, Maren. You're invited to dinner. *Turn:* they
  bicker about the walk, then hold hands under the table where they think you can't see.
- **8 — Prints.** `cedarhush` `spirit_path.start`, mist, 06:00. She shows you the fox prints; they end in mid-air. *Turn:*
  "I've never told anyone but Maren. You'll need to know. You're the one waking them."
- **10 — The Room.** `int.ranger_cabin`, after you deliver cedar planks and help Ilka build. Present: Hollis, Maren,
  Ilka. A new room with a reading chair. *Turn:* Maren sits; Hollis says "Good," and has to step outside.

**Hooks.** *Storm Limb* — clear the fallen limb on the stream path before Juno's Saturday visit. *Owlet Watch* (with
Juno). *Fire Season* — in high summer, help her cut a firebreak; reward: the ranger's axe pattern (Hale forges it).

---

## Doc Maren Solace (`maren`) — village healer

**Identity.** 47 · she/her · born Winter 9. Lives in a narrow house by the middle bridge (`int.maren_house`
`maren.bed`); keeps a surgery in the back room of the Vey Apothecary (`int.apothecary` `surgery.desk`, `surgery.cot`).
Married to Hollis. Trained in the lowlands; came up twenty-two years ago "for one winter".

**Look.** Sturdy, calm, sensible boots; skin5. **Long locs wrapped high in an indigo cloth**, a few grey locs loose at the
temple; half-moon reading glasses low on her nose; a steady level gaze; one small straw-gold earring. Paper-cream long
coat with plum trim and deep pockets, plum trousers, soft boots; a **leather satchel tied with a vermilion cord knot**;
a pocket watch on a brass chain. **Silhouette:** tall wrapped hair + satchel at the hip. **Portraits:** neutral =
eyebrows patiently raised over the glasses; surprised = barely different (glasses pushed up).

**Voice.** Calm, dry, clinical-but-kind. Never surprised. Asks "And how did you sleep?" instead of hello. Delivers
bad news and jokes in the same tone; you learn to listen for the eyebrow.
- *Greeting:* "{player}. How did you sleep? Don't say 'fine'. 'Fine' is a symptom."
- *Weather:* "Cold snap. Expect three twisted ankles and one of Garrick's 'mortal chills'."
- *Work:* "Today I set a wrist, lanced a boil and told Pim Quince his leg was *not* falling off. Twice."
- *Worry:* "The lowland hospital wrote again. They want me back. I haven't answered for a year."
- *Joke:* "I'm afraid of heights. I live on a mountain. I'm told this is called 'commitment'."
- *About another:* "Hollis says 'good' when she means 'I love you'. I've learned to say it back."
- *Rain/mist:* "Rain means fewer patients and more tea. I'm not complaining. Professionally."
- *High friendship:* "You can call me Maren. Not 'Doc'. Not on Sundays, anyway."

**Inner life.** *Wants:* Sorrel to take over the surgery; a proper clinic; old age at the cabin with Hollis. *Fears:*
what she can't fix; heights (she lives on a mountain anyway); getting old in two houses. *Secret:* she has been offered a
**senior post at the lowland hospital** and hasn't answered in a year; she also knows Sorrel has lost her sense of smell
and is waiting for Sorrel to say it. *Contradiction:* unflappable with everyone but herself. *Change:* answers the
letter — no — and moves into the room Hollis builds; makes Sorrel her partner, not her successor.

**Relationships.** Wife of **Hollis**. Mentor of **Sorrel**. Book club with **Linnet** (Thursday). Difficult patient
**Garrick** (Tuesday house call). Patient-and-friend **Posy** (Thursday). Colleague **Oriel**. Opinions:
- *Sorrel:* "The best diagnostician I've trained. Also the most stubborn patient I've had. Same quality."
- *Garrick:* "He tells me he's dying every Tuesday. He'll outlive us all out of contrariness."
- *Posy:* "Eighty-two and she makes *me* sit down. I let her. It's the best part of my week."
- *Linnet:* "Our book club is two people and a pot of tea. We've read the same novel three times. It's a good novel."

**Routine.** Tea at six; walks the river steps at eight; **surgery desk 09:00**; lunch on `square.bench.2` at 12:30;
**surgery 13:30–16:30**; school door at 16:30 (checks on the children); reading chair from six; bed at ten.
**Tuesday:** house call to **Garrick** at the Lodge at eleven. **Thursday:** house call to **Posy** at eleven, the overlook
(eyes closed), surgery, then **book club at Linnet's farmstead 18:30**. **Saturday:** Fen's cart at noon ("inspecting
the remedies"), square bench, Pantry. **Sunday:** surgery morning, the owl tree, **cooks dinner at the ranger cabin and
stays the night**. **Rain:** surgery all day. **Snow:** a round of the forge hearth at eleven (checking the old folk).
*Festivals:* runs the first-aid tent at **Paddy Splash** (busy) and **Steam & Snow** (busier).

**Gifts.** *Loves* ginger tea, honey, a good book (lore texts), roasted-rice tea, chestnut soup. *Likes* any tea, eggs,
sunfruit, clean linen or silk, herbs. *Dislikes* rice wine ("I see what it does"), very spicy food, dusty Depths finds.
*Hates* strong spirits, raw fish, Fen's "remedies".

**Friendship arc.**
- **2 — How Did You Sleep.** `int.apothecary` surgery, 09:00–12:30. She examines you after a collapse (trigger: first
  time you pass out). *Turn:* "Stubbornness isn't a nutrient. Eat something."
- **4 — The Overlook.** `terrace_road` `overlook`, Thursday 13:00. She's sitting with her eyes closed. *Turn:* admits
  she's afraid of heights; "I look at the valley with my eyes shut. It's lovely in there."
- **6 — Two Houses.** (Shared with Hollis's 6.)
- **8 — The Letter.** `int.maren_house`, 20:00, rain. The hospital's letter. She asks you — not Hollis, not Sorrel —
  what you'd do. *Turn:* whatever you say, she writes "No, thank you" and laughs at how easy it was.
- **10 — Partner.** `int.apothecary`, after Sorrel's 8. Present: Maren, Sorrel. She paints "Vey & Solace" under the shop
  sign. *Turn:* Sorrel: "That's your name *second*." Maren: "Alphabetical is for cowards."

**Hooks.** *Mortal Chill* — find what's actually wrong with Garrick (he's not sleeping: fear of the dark). *The Clinic* —
build a proper surgery room (Ilka; materials). *Winter Fever* — a fever goes round in Stillsnow; gather ginger, honey and
snow herbs for Maren's remedy.

---

## Linnet Farrow (`linnet`) — schoolteacher and amateur astronomer

**Identity.** 35 · she/her · born Summer 6. Lives at the Reed farmstead in the paddies (`int.reed_farmstead`
`linnet.bed`) with her husband Anselm; walks the dyke path every morning to teach at Kettlewick school (`int.school`).
Two pupils: Pim and Juno. Kept her own name.

**Look.** Slim, quick, leans forward when interested (always); skin1; freckles; wide bright eyes; a chalk smudge on her
cheek. **Short straw-blonde crop that sticks up at the crown**, a chalk stub behind one ear. Sky-blue knitted cardigan
over a paper-cream blouse; long indigo skirt dusted with chalk; lace-up boots; **a leather star-chart tube slung
diagonally across her back**; brass pocket spyglass on a cord. **Silhouette:** the chart tube. **Portraits:** neutral =
eager question face; happy = hands clasped; sad = glancing off-frame at two empty desks.

**Voice.** Enthusiastic, asks the player questions as if in a lesson, "Isn't that marvellous?", explains things in
stars. Idealist's vocabulary, bookkeeper's arithmetic.
- *Greeting:* "{player}! Quick question: how many stars can you see from the Ninth Step? Count tonight. I'll check."
- *Weather:* "Clear tonight. The Heron rises at ten. (That's a constellation. I named it. Unofficially.)"
- *Work:* "Two pupils. Every subject. I'm the best-staffed school in the world, per child."
- *Worry:* "The school board closes any school under five pupils. I have until Lanternfall. I have two."
- *Joke:* "Pim asked if the moon is a lantern. I said yes. Science can wait until he's ten."
- *About another:* "Anselm narrates his rice like a race. I married him for it. Don't tell him."
- *Rain/mist:* "No stars tonight. I'll read about them instead. It's like a letter from a friend abroad."
- *High friendship:* "I found something at the shrine ruins. A star map in the stone. It matches the lanterns. I haven't told Dorian. I wanted to tell you first."

**Inner life.** *Wants:* to keep the school open; to see the village's children grow up in the village. *Fears:*
closing the school; that idealism is a luxury the mountain can't afford. *Secret:* she found a **terrace-builders' star
chart carved in the shrine ruins** whose stars match the nine Lantern sites; she hasn't shared it until she's sure.
She and Anselm have been hoping for a child; it hasn't happened, and they're making peace with that — gently, together.
*Contradiction:* starry-eyed idealist; the most practical budget-keeper in the village after Odessa. *Change:* saves the
school by counting a new kind of pupil (see storyline "The School Count").

**Relationships.** Wife of **Anselm**. Teacher of **Pim** and **Juno**. Fellow scholar **Dorian** (Friday stargazing).
Night-sky friend **Lune**. Book club with **Maren**. Stargazing guest of **Bram**. Opinions:
- *Pim:* "Pim Quince is either a genius or a weather system. I'm teaching him to be both on purpose."
- *Juno:* "She corrected my insect lesson. Respectfully. With diagrams. I gave her the lesson."
- *Bram:* "Bram hosts our stargazing and says perhaps ten words all night. Every one of them is the right word."
- *Dorian:* "He says the inscriptions describe water. I think they describe the sky. We're probably both right."

**Routine.** **School days:** writes at the telescope window at six; breakfast; the dyke path at 07:45; **teaches 08:30–
14:00**; games in the school yard; marks at her desk until six; home for supper; **stargazes from the farmstead roof at
nine**; bed at half eleven. **Thursday:** cooks for **book club with Maren** at 18:30. **Friday:** supper at Bram's hut,
**stargazing at the High Pasture's stargazing rock from eight until midnight** (Dorian, Bram). **Saturday:** feeds the
ducks, works the north paddy with Anselm, writes lessons, reads on the Archive steps. **Sunday:** opens the schoolroom
**11:00–17:00 to anyone** (mostly nobody, yet). **Rain/snow school days:** tends the school stove; letters to the board she
doesn't send. *Festivals:* organises **Firefly Vigil** with Hollis; names a constellation each **Long Night**.

**Gifts.** *Loves* a meteorite-like "star iron", a lore text about the sky, mistglass (for lenses), mountain-berry tart,
chalk. *Likes* books and paper, classroom flowers, apples and pears, honey, gems "for the children". *Dislikes* things that
must be kept cold, rice ("I married into rice"), bitter tea. *Hates* things that frighten children (monster parts), soot
("my lenses!").

**Friendship arc.**
- **2 — Count the Stars.** Your farm, 22:00, clear (she visits once). She asks how many stars you counted. *Turn:* any
  answer is "marvellous".
- **4 — Two Desks.** `int.school`, 15:00. You help her mark; there are five desks and two names. *Turn:* she tells you
  about the board's letter.
- **6 — The Stone Chart.** `shrine_ruins` `ruins.hall`, 17:00. She shows you the carved star chart. *Turn:* "If I'm right,
  the builders put the lanterns where the stars were. If I'm wrong, I've spent a year on a pretty rock. I'd do it again."
- **8 — Night Class.** `int.school`, Sunday 14:00, after the storyline begins. Present: Linnet, Bram, Nessa, Garrick
  (pupils), Dorian (assisting). *Turn:* Garrick puts his hand up to ask a question and she has to leave the room for a
  moment.
- **10 — Five Desks.** `int.school`, the morning after Lanternfall (year 1). The board's inspector letter: school stays
  open. Present: Linnet, Anselm, both children. *Turn:* Anselm narrates the moment like a race finish; she lets him.

**Hooks.** *The School Count* (storyline). *Lens* — grind mistglass for a real telescope (Hale + Linnet). *The Heron
Rises* — confirm her star chart against the relit lanterns (Dorian + Linnet together).

---

## Old Garrick Stonehand (`garrick`) — retired delver, keeper of the Delvers' Lodge

**Identity.** 77 · he/him · born Winter 6. Lives at and runs the Delvers' Lodge at the mine mouth (`int.lodge`
`garrick.bed`, `lodge` shop: weapons, gear, charms; the Lodge is where you wake after defeat in the Depths). Delved
for fifty years. Widower; no children; "the Lodge is my family, and it's a loud family".

**Look.** Broad but bent; was once enormous; skin3; **left eye milky-white**; a nose like a knuckle; deep laugh lines.
Wild white hair under a **dented iron delver's helmet with a brass lamp on the front** (lamp lit after dusk — always);
**long white beard tucked into his belt**. Battered slate-grey delver's coat with copper buckles; heavy trousers;
iron-toed boots; a short walking pick used as a cane; a ring of old waypoint tokens on his belt. **Silhouette:** helmet
lamp + beard-in-belt + pick. **Portraits:** neutral = storytelling, one hand up; sad = helmet off, looking at it.

**Voice.** Storyteller. "Did I ever tell you about—?" (yes). Numbers grow each telling. Calls everyone "delver".
Rumbling laugh. Goes suddenly quiet when the Deep is mentioned seriously.
- *Greeting:* "Delver! Back from the dark? Sit. Tell me everything. Then I'll tell you how I did it bigger."
- *Weather:* "Snow's coming. My knee says so. My knee's been down sixty floors. It knows things."
- *Work:* "Blades, charms, lamps. Buy a lamp. Buy two lamps. You can never have too much light down there."
- *Worry:* "I sleep with the lamp lit. Don't tell Hale. He'll be kind about it. Can't bear that."
- *Joke:* "Fought a cave bear once. Barehanded. Hale says it was a raccoon. It was a very *large* raccoon."
- *About another:* "Stellan claims he built half of Kettlewick. I *dug* the other half. Out of the mountain. With a spoon."
- *Rain/mist:* "Mist at the mine mouth means the mountain's breathing out. Listen. ...Hear it? No? Good. Neither do I. Anymore."
- *High friendship:* "There's a badger down there big as a house. It looked at me and let me go. That one's true. I've never told it straight before."

**Inner life.** *Wants:* someone to go deeper than he did — and to bring back what he left. *Fears:* the dark, now;
dying unremembered. *Secret:* his tallest tale — **the badger the size of a house** in the mountain's heart — is true
(Dolm, the Delving Badger — floor 50, 1158); he was the **last keeper of the Stone lantern**, which went out the winter
he broke his knee (1171: floor 14, carrying a stranger's child out — he tells everyone it was a hollow stag). In 1193
he and his partner Wenna went down to Dolm's shut Gates at floor 30 to see if they'd open; they didn't, and he **left
Wenna's lantern** there as an offering; she died the next winter of the cough. He hasn't been below the Lodge cellar
in eleven years. He also knows Fen's birth name.
*Contradiction:* bravest man the Stair ever saw, afraid of his own bedroom at night. *Change:* when you return Wenna's
lantern, he blows out his helmet lamp at night for the first time in eleven years — and sleeps.

**Relationships.** Old friend of **Hale** (evenings on the porch). Tall-tale rival of **Stellan**. Devoted listener
**Pim**. **Dorian** fact-checks him. **Kesh** believes him. Knows **Fen**'s secret. Nagged by **Maren**. Opinions:
- *Hale:* "Hale Hask has corrected every story I've told for thirty years. Wouldn't tell them without him."
- *Pim:* "That boy'll be a delver. Or a fine liar. Same training."
- *Dorian:* "He wrote down my story and footnoted it. *Footnoted* it! I've never been so flattered."
- *Kesh:* "Only man who believes all my stories. Bless him. Some of them are true."

**Routine.** Tea at the Lodge hearth at half six; **counter 08:00–12:00**; **tales on the porch chair at noon**;
counter 14:00–17:30; **stands at the mine mouth's edge at 17:30**, looking in, never stepping in; porch tales with Hale
from 18:30; reads the map wall; bed at eleven, helmet lamp lit. **Tuesday:** Maren's house call 11:00 (he grumbles by
the fire). **Sunday:** lunch with Hale at the Lodge, then down to the square bench at 15:30 to out-lie Stellan, noodles,
back by half seven. **Rain/snow:** indoors, tales by the hearth. *Festivals:* judges the snow sculpture at **Steam &
Snow** (always awards Pim something); tells the delver's toast at **Long Night Kindling**.

**Gifts.** *Loves* a relic from below floor 30 (he goes quiet), moonsteel or embershard, strong rice wine, spicy stew,
a lamp wick. *Likes* ores, gems, smoked meat, hard cheese, candles. *Dislikes* vegetables, flower teas, anything Maren
would recommend. *Hates* an unlit or broken lantern (he flinches), moss from mosslings, cave fish ("no eyes, not right").

**Friendship arc.**
- **2 — Bigger Each Time.** `hollow_stair` `lodge.porch.chair`, 12:00–14:00. He tells the bear story; you hear it
  again a week later with two bears. *Turn:* he winks with his good eye.
- **4 — The Edge.** `hollow_stair` `mine.mouth.edge`, 17:30. You find him staring into the mine. *Turn:* "I haven't been
  down since… well. Ask me later. Ask me when I'm braver."
- **6 — Lamp Lit.** `int.lodge`, 23:30 (you're waking there after a Depths defeat or visiting late). His helmet lamp is
  lit on the bedpost. *Turn:* "Don't tell Hale." You don't have to; Hale knows.
- **8 — Wenna.** `int.lodge` `map.wall`, rain, 19:00. He shows you floor 30 on his map, where he left her lantern.
  *Turn:* "She was braver. I was faster. Faster came home."
- **10 — Lights Out.** `int.lodge`, the night you return Wenna's lantern (found in the Lantern Vaults, floor 30). Present:
  Garrick, Hale. He sets her lantern on the hearth and blows out his helmet lamp. *Turn:* Hale, gruffly, stays the night
  in the chair "in case of raccoons".

**Hooks.** *Wenna's Lantern* (the main one). *A Badger the Size of a House* — Dorian wants to record Garrick's true tale
before the Stone lantern. *Stellan vs. Garrick* — a storytelling contest judged by Pim and Juno (Juno demands evidence).

---

## Sable (`sable`) — masked mist-reader

**Identity.** Appears 33 · she/her · born Winter 25 (Corra Tarrow's birthday — Lune will know it). **Only present on
mist days** (`offstage` otherwise). Rests in a hollow in the Spirit Glade (`spirit_glade` `sable.hollow`); reads from
Sable's seat at the glade edge. The mountain's only mist-reader: readings in the old set form; speaks of the Wardens as sleeping neighbours. Truly: **Corra Tarrow**, Lune's older
sister, once your grandmother's apprentice keeper.

**Look.** Tall and slim; skin2 (unseen). A **tall peaked hood** (mist ramp) and a **full-face carved wooden mask,
paper-white and mouthless, with nine small dots arched over the brow**; two narrow eye slits that **glow faintly spirit-blue in
mist** — the only emissive part. Layered mist-grey shawls over a long indigo under-robe; bare feet; a string of tiny
bells silenced with wax; a cord of **mistglass slivers** and a one-holed **reed flute** (lore: the reader's tokens). One silver-white strand of hair escapes at the
jaw. Moves in a glide (no bob). **Silhouette:** peaked hood + mask + trailing shawl. **Portraits:** mask only; emotion
reads through head tilt and slit brightness. A late unmasked portrait: Lune's face, six years older, sterner, the same
silver hair.

**Voice.** Never says "I" (her vow: the self was given to the vigil). Speaks in weather reports of the soul; short;
refers to Wardens by name. Not riddles — plain sentences about strange things.
- *Greeting:* "The breath goes down. It brought you. It brings what it chooses."
- *Weather:* "Fog sits low on the ninth step. Brumble turns over in his sleep. Plant something tender today."
- *Work:* "This one reads water. The water reads back. Neither is very good at it."
- *Worry:* "The lamplighter looked this way on the bridge. This one stepped back. Stepping back is what this one does."
- *Joke:* "The ranger leaves bread. Very dry bread. Hollis Marrow is a kind woman and a terrible baker."
- *About another:* "Sister Yew asks nothing. There is no gift on this mountain larger than that."
- *Rain/mist:* "Today Russet walked the cedar path. Tomorrow, sun. This one will be gone by then."
- *High friendship:* "There was a name, once. It is in a box with a mask-shaped hole in it. Perhaps the box can be opened."

**Inner life.** *Wants:* to wake the Wardens; to be forgiven; to see Lune without being seen. *Fears:* recognition;
taking the mask off in mist (she believes the Wardens' dreaming holds her together only while masked). *Secret:* she is
**Corra Tarrow**. Trained as a girl to keep the Craft lantern after her great-aunt Amsel; when Amsel died in 1188 the
village could not fund it (Oriel's vote). Ottilie took her on as a helper for the Moon climb. In 1195, the night of her
first vigil on Cloudgate, she fled to Ostry in fear. She came back in 1199, the winter the Moon lantern went dark,
apprenticed herself to the old mist-reader (who died two winters later; the teacher's mask lies on the Far Shore —
lore hook "Sable's teacher") and has kept a vigil no one asked for ever since. She wrote one letter to your grandmother — Nessa
still carries it, undelivered. *Contradiction:* hides from her sister and watches her every mist evening. *Change:*
takes off the mask in the Spirit Glade, in front of Lune and the player — and finds she is still herself.

**Relationships.** Sister of **Lune** (secret). Confidante of **Yew** (they respect each other and disagree about almost everything, peacefully). Fed by **Hollis**. Avoids **Posy** (who would
know her walk). Her letter is in **Nessa**'s satchel. Knew **your grandmother** as teacher. Opinions:
- *Lune:* "The lamplighter cuts her wicks too short on the bridge post. She always did."
- *Posy:* "The old tea-woman sees through masks. This one does not go near her garden."
- *Garrick:* "The old delver met Dolm and came home. Few are let go. He should be proud. He is only afraid."
- *Nessa:* "The courier carries something heavy that is not hers. It is this one's. It can wait."

**Routine.** On **mist days only**: reads from Sable's seat in the glade at dawn; the far end of the Cedarhush spirit path (07:30);
**sits beside Yew on the shrine steps 08:30–11:30**; the Switchback roadside shrine; the ledge above Mirror Tarn's
waterfall; sits in the Hush Hole in Whisperstalk at 16:30; **at 18:00 stands at the far end of the upper bridge
watching Lune light the lanterns**, and slips away at 19:45 just before Lune comes to that bridge; back up the spirit
path; the glade by nine. *Festivals:* unseen at festivals — except at **Lanternfall** in mist years, when one extra
lantern floats down the river from upstream.

**Gifts.** (Mist days only.) *Loves* mistmote lichen, dewcap, a lit hand lantern, white tea from your upper terrace,
anything Lune painted. *Likes* forage gathered in mist, rice cakes, snow herbs, river stones, incense. *Dislikes* metal
goods, cooked meat, loud colours. *Hates* mirrors and polished things (she won't say why — it's her face), relics taken
from the Hollow Stair, being asked her name.

**Friendship arc.**
- **2 — The Reading.** `terrace_road` `shrine.roadside.2`, mist 11:30–14:00. She plays one note on the flute, listens,
  and gives your farm's weather in the set form — correct, for tomorrow. Pay her in tea, a meal or a true answer. *Turn:* "Your grandmother poured water the same way. Left hand steadying."
- **4 — Bread.** `cedarhush` `spirit_path.end`, mist 07:30. You find Hollis's bread untouched; she's been leaving it for
  the fox. *Turn:* "Russet eats first. This one eats after. Order matters, in a bargain."
- **6 — The Bridge.** `kettlewick` `bridge.upper.end`, mist 18:00–19:45. You stand with her while Lune lights the posts.
  *Turn:* "She hums when she lights the third one. Always has." She leaves before you can ask "always?".
- **8 — The Letter.** Requires Nessa 8 bonds (Nessa gives you the letter). `shrine_ruins` `shrine.steps.2`, mist. You
  hand Sable her own letter to your grandmother. Yew is present, silent. *Turn:* she does not open it; she asks you to
  read it aloud. It is an apology, signed "Corra". The mask stays on; the eye-glow dims.
- **10 — Unmasked.** `spirit_glade` `sable_seat`, mist, 21:00; requires Grove lantern and Lune 8 bonds. Present:
  Sable, Lune (whom you brought), player. She lifts the mask. Nothing breaks; the mist doesn't take her. *Turn:* Lune:
  "You're late. I kept the lantern lit." Corra laughs — the first time she has said "I" in nine years: "I know. I watched."

**Hooks.** *The Undelivered Letter* (with Nessa). *Mist Company* (with Yew). *Hob is Missing* (with Posy). After year 1,
Corra appears on clear days too, as herself (requires a later schedule variant keyed to a story flag).

---

## Bram Calloway (`bram`) — goatherd of High Pasture

**Identity.** 38 · he/him · born Summer 14. Lives in the pasture hut on the High Pasture (`int.pasture_hut`
`bram.bed`); sells livestock and feed from its counter (`pasture` shop, 08:30–13:00, closed Sunday). Forty goats and
nine shaggy cattle, all named. Grew up on the pasture; his parents retired to the lowlands; he stayed with the goats.

**Look.** The biggest body in the cast — tall, broad and rounded; he hunches to seem smaller. skin1, ruddy wind-burnt
cheeks; shy downcast eyes; **shaggy auburn hair and a big soft auburn beard** (a stray bit of hay in it). **Knitted indigo
cap** pulled low with a wildflower tucked in; thick paper-cream fleece vest over a plum shirt; earth-brown wool
trousers; wrapped boots; **a tall shepherd's crook with a little bell on the hook**. **Silhouette:** crook + rounded
shoulders + cap. **Portraits:** neutral = eyes down and aside; happy = eyes closed, mid-song; blush = chin tucked into
beard.

**Voice.** Speech comes slowly and sometimes stops partway; he trips on words and gives up on long ones. **Songs
never trip.** Writers: keep his spoken lines short, warm and plain; one gentle hesitation ("I— the goats like you.") at
most per box — never as a joke. When he sings (lyrics in italics) he's fluent, funny and brave.
- *Greeting:* "Oh. Hello. …The goats saw you first. They always do."
- *Weather:* "Wind. Goats hate it. Marigold sulks."
- *Work:* "Forty goats. Nine cattle. All names. You— want to hear them? It's long."
- *Worry:* "People in a crowd. All looking. I— I'd rather sing to a cliff."
- *Joke:* "The General — that's a goat — ate Anselm's hat. Again. He likes the straw."
- *About another:* "Nessa comes up every other day. Talks enough for both of us. It's nice."
- *Rain/mist:* "Mist. Something walks the edge of the pasture. Goats know. I count them three times."
- *High friendship:* "*Oh the road comes up and the road goes down / and the farmer walks it to the village town—* …That one's yours. I made it."

**Inner life.** *Wants:* to sing at **Lanternfall** in front of the whole village; to talk to people as easily as he sings.
*Fears:* crowds, being laughed at, the lowland auctioneers who come for cattle. *Secret:* half of Kettlewick has heard
a beautiful voice coming down from the pasture at dusk and wondered who it is. He also writes a song about every
villager. *Contradiction:* the strongest man on the mountain is the shyest; the quietest talker is the loudest singer.
*Change:* sings at Lanternfall (year 1, with the player beside him) — and afterwards, for the first time, talks to the
crowd without stopping.

**Relationships.** Neighbour and trade partner of **Anselm** (ducks for goat cheese). Lets **Pim** ride a goat. Daily
visit from **Nessa**. Hosts **Linnet**'s Friday stargazing. **Tobin** casts his goat bells. **Lune** times her lantern
round to his evening song (he doesn't know). Opinions:
- *Anselm:* "Anselm talks. Like a river. I just— stand on the bank. It's restful."
- *Pim:* "Pim's gentle with goats. Nobody believes me."
- *Linnet:* "Miss Farrow knows all the stars. I know all the goats. We— swap."
- *Tobin:* "Tobin's bells. Each one a different note. The goats know their own. So do I."

**Routine.** Milks at six; **counter 08:30–13:00**; herds to the wildflower slope at one; **sings on the singing rock
at three**; the cattle meadow; brings the goats in at half six; **sings on his porch at eight** (the voice the village
hears); bed at ten. **Friday:** cooks for the stargazers, sits with them at the stargazing rock until midnight.
**Sunday** (shop closed): grazes early, **walks down to Kettlewick and sits at the edge of the east river bank 13:00–15:00**,
shops, back up for the evening. **Rain:** cheese shelf, sings inside. **Mist:** counts the goats three times. **Snow:** feeds
the cattle, sings by the hearth. *Festivals:* sells animals at the edge of every fair; at **Lanternfall** (story) he sings.

**Gifts.** *Loves* wildflower honey, a goat bell from Tobin, fine wool, fresh-baked bread, a song-sheet scroll. *Likes*
goat cheese, milk, hay, apples and pears, wildflowers, roasted chestnuts. *Dislikes* fish (the smell sticks to the
goats), festival skewer food, anything loud. *Hates* goat dishes (unspeakable), thorny weeds ("they get in the fleece"),
fireworks.

**Friendship arc.**
- **2 — Names.** `high_pasture` `goat.fold`, 06:00. He introduces every goat. All forty. *Turn:* he gives one of them
  your name; it's the troublemaker.
- **4 — Who's Singing.** `high_pasture` `pasture_hut.porch`, 20:00. You come up the path and catch him singing. He stops.
  *Turn:* you ask him to go on. He turns his back to you, and does.
- **6 — Song for the Village.** `int.pasture_hut`, rain, 18:00. He shows you his book of songs — one per villager.
  *Turn:* "I can't sing them. To them. Just— to the goats."
- **8 — Practice.** `high_pasture` `singing.rock`, 15:00, three visits (any weather but storm). You stand where the crowd
  would be; then you bring Nessa, then Pim and Juno. *Turn:* on the third visit he sings to all of you, eyes open.
- **10 — Lanternfall.** Lanternfall night, the river, scripted after the festival lantern float. He sings the village
  song; you stand next to him. *Turn:* the whole square is silent; then Berto starts crying, then everyone; Bram says,
  clearly, without stopping: "Thank you. That was— that was all of you. You were the song."

**Hooks.** *Forty Goats* — the General has escaped to Cedarhush; follow the bell. *The Song Book* — deliver Bram's songs
(anonymously) to their subjects; collect reactions. *Auction Day* — help Bram keep his best cow from a lowland buyer's
unfair offer (persuasion via Odessa).

---

## Nessa Pike (`nessa`) — mountain courier

**Identity.** 22 · she/her · born Spring 3. Rents the loft over the bridge (`int.courier_loft` `nessa.bed`). Carries
all post up and down the Grandmother: sorts at the Pantry post counter at six, then **a mail round six days a week**
(north round Mon/Wed/Fri, south round Tue/Thu, half round Sat, none Sunday). Your daily mail arrives via her (farm
`mailbox` at 08:30). Grew up in Kettlewick; parents run a mill in the foothills.

**Look.** Lean, always mid-stride (faster walk cycle); skin4; wind-chapped cheeks; sharp quick eyes; a small scar on her
knuckles. **Asymmetric black hair — shaved short on the left, a long sweep over the right eye.** Short indigo jacket with
a **vermilion courier's sash** and a straw-brass post badge; earth-brown leggings; tall laced boots; wrapped calves;
**an oversized leather mail satchel bouncing on one hip**, oilcloth rain cape rolled on the strap. **Silhouette:** the
satchel + the hair sweep. **Portraits:** neutral = impatient half-smile; sad = looking aside, hair hiding her face;
happy = laughing, head back.

**Voice.** Fast, clipped, step counts and distances ("Four thousand and twelve steps to Bram's, if he's not singing").
Always mid-departure: "Gotta go." Dry, funny, restless.
- *Greeting:* "Post! Two letters and a parcel that rattles. Not my business. It rattles though."
- *Weather:* "Rain. Cape on. Satchel under. Me? I dry."
- *Work:* "Pantry to your farm: two thousand steps. Farm to the paddies: three thousand. I could do it blind. I nearly have, in mist."
- *Worry:* "If I leave, who carries the post? ...Fen? Butter? *Butter* would be faster, honestly."
- *Joke:* "Fen and I race to your farm on Tuesdays. I win. Butter wins sometimes. Fen never wins."
- *About another:* "Kesh says 'mm'. I say a hundred words. Somewhere in the middle there's a conversation."
- *Rain/mist:* "Mist on the Switchback. I count the lanterns to find the bends. Lune's extra one saves my neck every time."
- *High friendship:* "I've got a letter in the bottom of my bag. Been there two years. It's for your gran. I didn't know what to do with it. I think I'm meant to give it to you."

**Inner life.** *Wants:* to see the lowland coast; to matter somewhere bigger. *Fears:* being stuck; and — newer, quieter
— that she's the only thread between the mountain and the world, and that the mountain needs her. *Secret:* she carries
an **undelivered letter to your grandmother** that arrived after she died (it's from Corra/Sable); she has been turning
down a lowland courier guild post for two years. *Contradiction:* the most restless person on the mountain has never
missed a single day of the round. *Change:* takes a season's leave to see the coast (year 2, Highsun) — and comes back
early, with a map, and opinions, and a new route that includes the far shore.

**Relationships.** Best friend **Lune** (Saturday afternoons). Wants **Kesh** to leave with her (half crush, half
cause). Boss at the post counter **Odessa**. Road rival **Fen**. Favourite stop **Bram**. Gossip partner **Maribel**.
**Ilka** builds her shelves she never fills. Opinions:
- *Lune:* "She lives at night, I live on the road. We meet at four on Saturdays. Best hour of the week."
- *Ilka:* "Six shelves. Beautiful shelves. If I put things on them I'm staying. I'm not ready to know that."
- *Odessa:* "Odessa pays me in chimes and buns. The buns are the real wage."
- *Posy:* "Granny Posy tips me in advice. Mostly about my hair."

**Routine.** **Mon/Wed/Fri — north round:** Pantry mail bag 06:00; Posy's door 07:30; **your farm mailbox 08:30**; High
Pasture 10:00; the Lodge 11:30; the ranger cabin 13:00; the square notice board 15:30; maps on her loft wall from 17:30;
bed at eleven. **Tue/Thu — south round:** mail bag; Posy; your farm; the paddies 10:00; Mirror Tarn 11:30; Steamrest
13:00; the shrine 14:30; **gossip on the middle bridge from 17:00**. **Saturday:** half round to the Tarn, then **Lune at
her loft 14:00–18:00**, Maribel's cart, the bridge. **Sunday:** no post — runs: the overlook at dawn, Whisperstalk, the
High Pasture, noodles, maps, the river steps, **Lune's roof at eight**. **Snow:** a short round (Switchback, farm, square)
and post-counter sorting. *Festivals:* runs the relay leg of the **Paddy Splash**; delivers festival invitations the
week before each festival (mail).

**Gifts.** *Loves* a map scroll or anything from far away, road food (rice balls, dried fruit), new boot laces or
leather, a painted lantern-card from Lune. *Likes* snacks, flask tea, nuts, berries, rope, feathers. *Dislikes* heavy
things, flowers (they wilt in the satchel), anything needing a vase. *Hates* letters with no address (a long story), wet
paper, slow food.

**Friendship arc.**
- **2 — The Race.** `farm` `mailbox`, Tuesday 08:30. Fen's cart and Nessa arrive at once. *Turn:* she wins, barely, and
  asks you to say so in writing.
- **4 — Steps.** `terrace_road` `overlook`, Sunday 06:00. She shows you the lowland haze. *Turn:* "Everyone thinks I'm
  running away. I'm running *to*. I just don't know where yet."
- **6 — Six Shelves.** `int.courier_loft`, 18:00. Empty shelves, a packed bag by the door. *Turn:* she unpacks one thing —
  a stone from the High Pasture — and puts it on a shelf. "Don't say anything."
- **8 — The Letter.** `int.courier_loft`, 21:00, rain. She gives you the undelivered letter to your grandmother.
  *Turn:* "I'm a courier. Two years I've carried it. Your gran's gone, so it's yours. Delivered."
- **10 — The Coast.** (Year 2, after her leave.) `kettlewick` `bridge.middle.2`, 17:00. She's back early with a map of
  the coast and a new route she's drawn — up to the far shore. *Turn:* "The sea's big. I liked it. It didn't know my name."

**Hooks.** *The Undelivered Letter* (with Sable). *Express Delivery* — a medicine run from Maren to Garrick in a storm
when Nessa's ankle is sprained. *The Ninth Mailbox* — find the last address on her route nobody lives at anymore (your
grandmother's old outdoor letterbox at the upper terrace).

---

## Anselm Reed (`anselm`) — paddy farmer, your friendly rival

**Identity.** 34 · he/him · born Autumn 3. Lives at the Reed farmstead in Reed's Commons (`int.reed_farmstead`
`anselm.bed`) with his wife Linnet; farms the shared paddies (`paddies`) with eleven ducks and Captain, a white duck who
follows him everywhere. Fourth generation of Reeds on the commons. Your grandfather Aurel Lark was a Reed cousin, so Anselm is — technically —
family, which he finds outrageous.

**Look.** Average height, bouncy; skin3; sunburnt neck and nose; stubble; a big competitive grin. Brown hair in a
stubby short ponytail. **Wide flat conical straw hat**; earth-brown sleeveless vest over a paper-cream shirt; bamboo-green
trousers rolled to the knee; **bare feet mud-brown to the ankle**; a rice-planting cord at his waist; **Captain the
duck at his heel** (separate sprite). **Silhouette:** flat hat + duck. **Portraits:** neutral = cocky grin, thumb at
himself; sad = hat in hands; surprised = hat blown back on its cord.

**Voice.** Competitive banter; narrates his own work like a race commentator ("And Reed takes the north paddy! The crowd
goes wild!"); rice puns; "Ha! Beat you to it." Genuinely generous the moment you're struggling.
- *Greeting:* "Ha! There's my rival! How many crops this week? Don't tell me. Tell me. No, don't."
- *Weather:* "Rain! The ducks are thrilled. I'm thrilled. The paddies are *brimming*. Advantage: Reed."
- *Work:* "Plant, flood, weed, wait. And talk to the rice. The rice likes encouragement. Unlike some people."
- *Worry:* "The springs were going cold before you came. Paddies dried a hand's width a year. I didn't tell Linnet."
- *Joke:* "I named the ducks after famous captains. Captain is the captain of the captains. It's a hierarchy."
- *About another:* "Ilka fixed my dyke again. I owe her three bridges now. Or one very long plank."
- *Rain/mist:* "Mist on the paddies looks like the whole commons is a hot bath. Get in, the water's lovely. It's not. It's cold."
- *High friendship:* "Eight Paddy Splashes running. Against nobody — your gran stopped entering. Being your rival's the best thing that's happened to me in years."

**Inner life.** *Wants:* the best rice on the mountain, recognition, a win — any win. *Fears:* the paddies drying; that
he's a joke; that he and Linnet won't have the family they hoped for (and learning, with her, that they're a family
already). *Secret:* the Reeds have won every Paddy Splash since 1196, the year Ottilie stopped entering, and **every win
felt like beating a chair** — he has never beaten anyone who was trying. His farm was failing before you arrived; he's privately very grateful for the competition. *Contradiction:* trash-talks you weekly; is the first
person at your gate after a storm with a spade. *Change:* beats *you* at Paddy Splash (year 2) — and spends the prize on a bridge
over the paddy channel he names after you.

**Relationships.** Husband of **Linnet**. Neighbour/trade partner **Bram** (escapes there during book club). Owes **Ilka**.
Sells rice to **Odessa** and crabs to **Thessaly**. Shoos **Pim** off his ducks. Opinions:
- *Linnet:* "Smartest person on the mountain and she married *me*. That's my one win, and I'll take it."
- *Bram:* "Bram doesn't say much. I say plenty. Together we're one normal conversation."
- *Wren:* "She told me I brew tea 'like a duck would'. I took it as a compliment. Ducks are geniuses."
- *Stellan:* "Stellan says my dyke has bad footings. Stellan says *everything* has bad footings. He's usually right."

**Routine.** Feeds the ducks at six; the north paddy; inspects the dyke at ten; lunch on the porch; the south paddy;
herds ducks home at five; cooks supper; **stargazes beside Linnet on the farmstead roof at nine**. **Monday/Thursday:**
hauls rice to the Pantry at eleven, **brags in the square at noon**, a pot at the teahouse, afternoon paddy, escapes to
Bram's porch in the evening (Thursday is Linnet's book club). **Sunday:** mends the dyke, fishes the tarn's reeds at two.
**Summer:** planting and flooding dawn to dusk. **Winter:** paddies fallow — mends, helps at the carpenter's yard,
brags in the square. **Rain:** out in it, delighted. **Snow:** mends by the stove. *Festivals:* the **Paddy Splash** is his
whole year — he races you in the planting race; also enters **Harvest Table** with rice in nine forms.

**Gifts.** *Loves* fine duck feed or a duck-house decoration, superb rice (he sulks, then loves it), rice wine, lotus
root, a trophy-like crafted object. *Likes* grain, eggs, pickles, fried fish, straw goods, persimmon. *Dislikes* fancy-shop
gifts ("Wren tea"), gems, small portions. *Hates* duck dishes (an outrage), slugs, dried-out seeds.

**Friendship arc.**
- **2 — Rivals.** `paddies` `dyke.path`, 10:00. He formally declares you his rival, with a handshake covered in mud.
  *Turn:* he has made a scoreboard. You're winning.
- **4 — The Dry Hand.** `paddies` `paddy.south`, summer 14:00. He shows you the mark on the dyke where the water used to
  reach. *Turn:* "Your flumes on the Ninth Step — the water's coming *back* down here. I'm not thanking you. I'm *noting* it."
- **6 — Captain.** `paddies` `duck_pond`, storm (weather `storm`), 17:00. Captain is missing. You find him (in your
  paddy). *Turn:* Anselm cries, then claims it was rain.
- **8 — Never Won.** `int.reed_farmstead`, 21:00. Present: Anselm, Linnet. He tells you none of his wins counted. Linnet
  quietly lists things he's won that aren't contests. *Turn:* he can't banter his way out of it; says "Thanks, rival."
- **10 — The Bridge.** `paddies`, after he beats you at a Paddy Splash (or year 2 regardless). Ilka builds the bridge; he unveils its name: yours. *Turn:* "Rival's Crossing. You can't
  refuse. I *won*."

**Hooks.** *Scoreboard* — beat Anselm at five weekly mini-goals (most rice, most eggs…). *Anselm's Bridge* (with Ilka).
*Duck Census* — find all eleven ducks after a storm (one is at your farm; one is in Berto's kitchen — *alive*, Berto
swears).

---

## Thessaly Orlo (`thessaly`) — fishmonger, Kesh's aunt

**Identity.** 58 · she/her · born Summer 21. Lives above her shop (`int.fishmonger` `thessaly.bed`); runs **Orlo's
Catch** (`fishmonger` shop: bait, tackle, fish) — an outdoor stall on the river steps in the morning, the counter inside
after one. Closed Thursday. Never married; half-raised her nephew Kesh. Daughter of Corwin Orlo, the last Stream keeper (now in Ostry with her sister Dell); her brother Rook — Kesh's father,
the ferryman when the ferry sank in 1180 — moved down to Ostry when Kesh was twelve. Kesh refused to go.

**Look.** Short, round and solid; skin5; round cheeks; loud laugh lines; bone fish-hook earrings. Short grey crop under a
**headscarf printed with a fish-scale pattern** (water ramp); one stubborn curl. Sleeves rolled to the shoulder; **deep-
blue oilskin bib apron to the shins**; heavy rubbered boots; a fillet knife on a lanyard; a tally slate. Default idle:
**arms crossed**. **Silhouette:** headscarf knot + long apron + crossed arms. **Portraits:** neutral = about to haggle;
happy = open-mouthed laugh; angry = pointing the fillet knife (playful, not menacing).

**Voice.** Brash, haggling, fish puns she considers sacred, "Fresh as gossip." Shouts prices at the rain. Calls the
player "pet" or "minnow" depending on mood.
- *Greeting:* "Morning, minnow! What're you after? Don't say 'just looking'. Fish can tell."
- *Weather:* "Grey skies, silver fish. Rain's my best salesman. Doesn't even take a cut."
- *Work:* "Gills red, eyes clear, smells of the lake not the dock. That's a fish. That's a *fish*."
- *Worry:* "That boy sits on that dock like he's waiting for someone. He's been waiting since he was twelve."
- *Joke:* "What's the difference between Berto's fish stew and a crime? A crime has a motive."
- *About another:* "Odessa and I have had Sunday tea thirty years. Never once agreed about cake."
- *Rain/mist:* "Mist fish bite at dawn. Ghost-pale, sweet as anything. Kesh brings me two a mist. Two! A whole lake!"
- *High friendship:* "Every month I write my brother a letter and sign it with Kesh's name. Ten years. Don't you dare tell the boy."

**Inner life.** *Wants:* Kesh happy and settled; fish back in the river (the Stream lantern). *Fears:* Kesh drowning;
Kesh leaving; Kesh *never* leaving. *Secret:* for ten years she has written to her brother **in Kesh's name**, because
Kesh couldn't, and her brother needed it. *Contradiction:* the loudest woman in the village keeps the quietest secret.
*Change:* confesses (Kesh's 8) and teaches Kesh to write his own; then writes her brother in her own name, for the
first time in a decade, and invites him up for Lanternfall.

**Relationships.** Aunt of **Kesh**. Sparring flirtation with **Berto** (Tue/Sat at the inn). Best friend **Odessa**.
Sells **Maribel** her "ugly" broth fish; buys **Anselm**'s paddy crabs and **Fen**'s sea salt. Opinions:
- *Berto:* "Berto Finch is a pompous, magnificent, ridiculous man. I'd marry him if he could cook fish."
- *Kesh:* "That boy's got more feeling in his little finger than the whole lake's got water. Can't say a word of it."
- *Hale:* "Hale buys his fish Friday, says 'hrm', leaves exact change. I'd have him over for supper if he could talk."
- *Maribel:* "Takes my ugly fish and makes them sing. I like a girl who knows ugly's where the flavour is."

**Routine.** Checks her river traps at six; ice box; **outdoor stall on the river steps 08:00–12:30**; lunch; **counter
13:00–17:00**; washes down on the river steps; visits Odessa (18:30); writes letters in the evening; bed at ten.
**Tuesday/Saturday:** the Steamrest Inn at 18:30 to tell Berto his stew is a crime. **Thursday** (closed): digs bait at
the paddies, visits Kesh at the tarn at one, fishes the reeds. **Sunday:** stall, counter, **cooks Sunday supper for
Kesh at four**. **Rain:** sells from inside with the door wide open. **Snow:** counter, Pantry at 16:30. *Festivals:*
runs the weigh-in at the **Steam & Snow** ice-fishing contest; at **Lanternfall** floats a lantern for her brother.

**Gifts.** *Loves* a superb+ fish, pickled radish, smoked tarn eel, a fresh mushroom fry, sea salt from Fen. *Likes* any
fish, bait, rice wine, ginger, paddy crabs. *Dislikes* flowers ("they die and smell, same as fish, but nobody pays"),
delicate pastries. *Hates* farmed koi offered as food (scandalous), anything Berto cooked.

**Friendship arc.**
- **2 — Gills.** `kettlewick` `fishmonger.stall`, 08:00–12:30. She teaches you to judge a fish. *Turn:* "You'll do. Fish
  won't, mind. That one's lying."
- **4 — Leftovers.** `int.fishmonger`, Sunday 18:00. Present: Thessaly, Kesh. You're invited to Sunday supper. *Turn:*
  she sends *you* home with three days of leftovers too.
- **6 — Stew on Trial.** `int.inn`, Tuesday 18:30. Present: Thessaly, Berto. She demands you judge his stew. *Turn:* if
  you praise it, she's furious and delighted; if you don't, Berto's tragic; either way they stay arguing till midnight,
  happily.
- **8 — Aunt's Letters.** (Shared with Kesh's 8.) *Turn (her side):* "He needed to hear from his boy. The boy couldn't.
  I could. So I did."
- **10 — Brother.** `mirror_tarn` `ferry.dock`, Lanternfall morning, year 2 (requires Stream lantern). Her brother
  arrives by the repaired ferry, rowed by Kesh. *Turn:* Thessaly, for once, says nothing at all, and hugs them both.

**Hooks.** *Stew on Trial* (with Berto). *The Ugly Fish* — catch three "ugly" fish for Maribel's festival broth.
*Ten Years of Letters* — find her stack of copies (she kept them) and help Kesh read them.

---

## Madam Ysolde Crane (`ysolde`) — tea master, owner of the Kettle & Crane

**Identity.** 66 · she/her · born Winter 22. Lives at the back of her teahouse (`int.teahouse` `ysolde.bed`,
`ysolde.study`); owns the **Kettle & Crane** (`teahouse` shop: teaware, cultivars, brewed tea; tasting requests; she
grades your tea). Closed Monday. Never married. Trained under a lowland master who never once praised her.

**Look.** Slim, very upright, a head taller than she has any right to be because of the hair; skin1; fine high
cheekbones; thin arched brows, one always raised. White hair in a **tall smooth coil on the crown with a crane-shaped
brass pin**. Plum high-collared long robe to the floor with indigo cuffs; a silver tasting spoon on a chain; long sleeves
that hide her hands until she pours. **Silhouette:** upright column + hair coil + long sleeves. **Portraits:** neutral =
verdict face, one eyebrow up; happy = the same with mouth corners lifted one pixel; sad = looking out of frame.

**Voice.** Exacting, formal, no contractions, single-word verdicts ("Adequate." "Again." "No."). Rare, devastating
warmth. Uses "one" when she means herself and is embarrassed.
- *Greeting:* "Good morning. You are on time. Do not let it become a habit; I shall come to expect it."
- *Weather:* "A dry wind. The leaf will be brittle. One weeps for the leaf."
- *Work:* "Water just off the boil. Not boiling. Not 'about'. *Just off*."
- *Worry:* "My master never praised me. I swore I would be different. I have said 'adequate' to Wren four times."
- *Joke:* "Posy Wick steeps by eye. Her eye is, I concede, excellent. Her manners are another matter."
- *About another:* "Wren holds her breath when she pours. Someone should tell her to breathe. Not I. She would stop pouring."
- *Rain/mist:* "Mist in the garden. One stands in it at dawn. One is not 'listening to the leaf'. One is simply standing."
- *High friendship:* "I have not brewed a cup for myself since your grandmother died. ...Sit. I shall brew two."

**Inner life.** *Wants:* a successor worthy of the Kettle & Crane; the Leaf lantern relit. *Fears:* that she is
becoming her own master — too hard on Wren; that she will die without saying anything kind out loud. *Secret:* she was
your grandmother's **other** best friend — the rival-friend Posy never knew was a friend; the two of them pressed a
**tea brick together fifty years ago** that is still ageing in Ysolde's cellar, to be opened "when the Ninth Step is
kept again". She cannot brew a cup she likes since your grandmother died. *Contradiction:* terrifying standards; keeps
every one of Wren's failed test cups' notes in a drawer marked "Progress". *Change:* opens the brick with Posy and the
player; awards Wren the crane seal; says "well done" out loud, and has to sit down.

**Relationships.** Master of **Wren**. Rival of fifty years **Posy**. Old friend **Oriel** (Monday visit at the Elder
Hall). **Dorian** is a Sunday regular she terrifies. Disapproves of **Maribel**'s broth (eats her buns with a fork).
Opinions:
- *Wren:* "She is better than I was at her age. I would rather drink cold water than tell her so. I shall tell her so."
- *Posy:* "Posy Wick and I have disagreed about every leaf on this mountain. I would not trade one argument."
- *Dorian:* "The archivist drinks his tea as if apologising to it. One finds it oddly moving."
- *Oriel:* "Oriel Thane is the only man in Kettlewick who can sit in silence properly."

**Routine.** Writes in her study at six; **inspects the teahouse garden at eight**; **counter 09:00–18:00** (judges at the
head of the tasting table at 12:30); **the square bench by the crane (`square.bench.4`) at six** watching the village;
writes until ten. **Monday** (closed): walks the Switchback to the **overlook** to look at your grandmother's terraces,
the roadside shrine, **the Elder Hall with Oriel at one**, reads. **Sunday:** counter, **teaches Wren at noon**, shrine steps
at six. **Rain:** counter, a single cup alone at table 3. **Mist:** stands in the garden at dawn, alone; Wren may not speak
to her. **Snow:** the hearth, counter. *Festivals:* chief judge of the **First Flush** blind tasting (Posy heckles
from a chair; they never agree).

**Gifts.** *Loves* radiant-quality tea of any style, aged dark brick tea, white tea, a perfect plum-blossom branch.
*Likes* fine tea, mistblossom, persimmon, silk, plain rice cakes, chrysanthemum. *Dislikes* sweet blended teas
("flavour is a confession of weakness"), raw vegetables, anything muddy. *Hates* plain-quality tea as a gift ("you insult
the leaf and me"), fish, sugar.

**Friendship arc.**
- **2 — Adequate.** `int.teahouse` `tasting.table.head`, 12:30. She grades your first tea. *Turn:* "Adequate." Wren,
  behind her, mouths: *that's good*.
- **4 — The Overlook.** `terrace_road` `overlook`, Monday 09:30. You find her looking at your farm. *Turn:* "Your
  grandmother's terraces were the only tea I envied. ...You will not repeat that to Posy Wick."
- **6 — Progress.** `int.teahouse` `ysolde.study`, 20:00. You see the drawer labelled "Progress" full of Wren's notes.
  *Turn:* "My master burned mine. I keep hers. That is the whole of my philosophy of teaching."
- **8 — Two Cups.** `int.teahouse`, Monday 15:00 (closed). She brews a cup for herself for the first time in years, and
  one for you. *Turn:* she drinks, and says, "Ah. *There* she is," and you understand she means your grandmother.
- **10 — The Brick.** `int.teahouse` cellar (or `drying.room`), after Posy's 10 and the Leaf lantern. Present: Ysolde,
  Posy, Wren, player. They open the fifty-year brick. *Turn:* Posy and Ysolde, after fifty years, say in unison,
  "Adequate," and laugh until Wren has to hold the kettle.

**Hooks.** *Fifty Years* (with Posy). *The Crane Seal* — Wren's final test; you secretly supply the leaf. *Tasting
Requests* — Ysolde's recurring grade-your-tea board (systems hook).

---

## Stellan Brandt (`stellan`) — retired master mason, holds court in the square

**Identity.** 79 · he/him · born Autumn 26. Lives with his granddaughter Ilka at `int.brandt_house` (`stellan.bed`).
Retired twelve years, since his hands began to shake. **Holds court from `square.bench.1` by the weather-cock crane**.
Widower (his wife Britt was the best gardener Kettlewick ever had; he still waters her roses — badly).

**Look.** Once as broad as Ilka; now shrunken inside the same jacket so the shoulders hang; skin3. **Bald crown, a
long grey fringe round the back, and enormous bushy grey eyebrows that move when he talks**; a broken nose healed
crooked; a trembling right hand (2-frame idle). Old stone-grey mason's jacket covered in chalk tally marks, baggy
earth-brown trousers, **felt slippers he wears outdoors**; a clay-red knitted scarf; **a cane with a polished granite
knob**. **Silhouette:** cane + eyebrows. **Portraits:** neutral = holding forth, one eyebrow higher; happy = eyebrows
fully up; sad = eyebrows down, hand still.

**Voice.** Pronouncements. Judges everything as a wall: footings, courses, cap-stones. Long anecdotes that arrive
somewhere unexpectedly moving. Names stones like people.
- *Greeting:* "Ah. Good footings on this one. Sit, sit. The bench is load-tested. By me. Daily."
- *Weather:* "Frost in the joints tonight. I feel it in mine. Stone and old men: we both split in the cold."
- *Work:* "Retired. Which means I supervise. For free. Nobody asked. They benefit anyway."
- *Worry:* "My girl carries me up the stairs and pretends she's carrying firewood. I let her pretend. It's all I can carry."
- *Joke:* "Garrick says he dug the other half of Kettlewick. With a spoon. I've seen him with a spoon. He couldn't dig soup."
- *About another:* "Ilka's the best mason since me. Don't tell her. She'll get ideas. Good ideas. Tell her."
- *Rain/mist:* "Rain on the square. Look how it runs to the drains. I laid those. Forty-one years and not one puddle."
- *High friendship:* "Fifty years ago I broke a stone I should never have touched. I made a new one. Nobody knows. Now you do."

**Inner life.** *Wants:* to carve one last stone; to see Ilka's mark in a cap-stone. *Fears:* the tremor; being a burden
on Ilka; being remembered as a forger. *Secret:* fifty years ago, rebuilding the shrine terrace, he **broke a terrace-
builder inscription stone** and **recarved a replacement from memory** — the stone Dorian now studies is partly his.
*Contradiction:* the proudest craftsman alive, carrying a secret "fake". *Change:* tells Dorian, who calls him "the
primary source"; teaches Dorian the original text from memory; and holds the chisel with Ilka for her cap-stone (her 10).

**Relationships.** Grandfather of **Ilka**. Oldest friend **Oriel** (Sunday chess at the Elder Hall). Tall-tale rival
**Garrick**. **Pim** is his best audience. Secret ally of **Dorian**. Old friend of **Posy**. Opinions:
- *Oriel:* "Oriel Thane: good footing, crooked cap-stone. Leans to the right since 'forty-seven. Still standing."
- *Hale:* "Hale hammers iron like it owes him money. Good man. Can't build a wall to save his life."
- *Pim:* "That boy's the only one who listens to the whole story. Because he's waiting to steal my cane."
- *Dorian:* "The lowland lad will read those stones one day. I may have to help him. I'd rather not explain why."

**Routine.** Tea by the hearth from half six; **holds court on `square.bench.1` 09:00–12:00**; noodles at noon
(`square.noodle_stool.2`); **watches Ilka in the carpenter's yard 13:00–15:00**; back to the bench until six; **the
lower bridge at six** (looking at its stonework); supper; bed at nine. **Wednesday:** "helps" Dorian at the Archive's
reading table 11:00–14:00. **Sunday:** bench at ten, **chess with Oriel at the Elder Hall at half twelve**, bench again.
**Rain:** holds court at the Elder Hall, chats at the Pantry, watches Ilka in the workshop. **Snow:** the forge hearth
at ten (Hale cannot throw him out), the Pantry, naps. *Festivals:* sits in the place of honour at **Harvest Table**;
judges walls, not food.

**Gifts.** *Loves* a polished river stone or interesting mineral, plum wine, soft steamed buns, roasted chestnuts.
*Likes* any gem or mineral, rice wine, soup, persimmon, warm socks and wool. *Dislikes* hard crackers and nuts in the
shell (his teeth), cold drinks, "new-fangled" lowland things. *Hates* broken pottery, lowland mortar ("glue for cowards").

**Friendship arc.**
- **2 — Footings.** `kettlewick` `square.bench.1`, 09:00–12:00. He assesses you as a wall. *Turn:* "Good footings.
  Cap-stone needs work." (He means your hat.)
- **4 — Drains.** `kettlewick` square, rain. He walks you round the square drains he laid in his twenties, slowly, with
  the cane. *Turn:* "Forty-one years. Not one puddle. That's my name, that is. Nobody needs to know it."
- **6 — The Tremor.** `int.brandt_house`, 19:00. (Shared beat with Ilka's 6, his side.) He drops the cup; later he asks
  you not to let Ilka give up her work to look after him. *Turn:* "Promise me. She'll listen to you. She never listens
  to me. Proud of her for it."
- **8 — The Recarved Stone.** (Shared with Dorian's 8.) `shrine_ruins` `inscription.wall.2`. *Turn (his side):* relief —
  "Fifty years. You'd think a stone would be lighter."
- **10 — Last Stone.** Your farm's upper terrace (Ilka's 10), cap-stone morning. Tobin carries his chair up. *Turn:* his
  hand stops shaking for exactly one tap of the chisel, and he says, "There. Good footing, that."

**Hooks.** *Stellan's Last Stone* — find a perfect granite block in the Depths for him to "supervise" Ilka carving.
*Britt's Roses* — help Stellan revive his late wife's rose bed (he's been over-watering for ten years). *Stellan vs.
Garrick* (with Garrick).

---

# Part II — The village as a whole

## Family trees

Offscreen relatives are in *italics*. `=` married, `≠` parted, `~` partners living apart by choice.

```
HASK                                 QUINCE
Hale Hask (54) ≠ Sister Yew (52)     *Wenn Quince (d.)* = Odessa (51) = *Tam Quince* (lowland barges)
           │                                     │                       │
      Tobin (26)                         Maribel (25)               Pim (9)

THANE                                 BRANDT
*Ama Thane (d.)* = Oriel (71)         *Britt Brandt (d.)* = Stellan (79)
           │                                     │
 *Sela Thane* (surveyor, lowlands)      *Ilka's parents* (lowlands)
           │                                     │
      Juno (10)                            Ilka (31)

ORLO                                         TARROW
          *Corwin Orlo* (last Stream keeper, Ostry)      *Amsel Tarrow* (great-aunt, last Craft keeper, d. 1188)
        ┌─────────┼──────────────┐                   *the Tarrow parents* (Ostry)
 Thessaly (58)  *Dell* (Ostry)  *Rook* = *Mina*                     │
                                 (old ferryman, Ostry)    ┌──────────┴──────────┐
                                        │             Corra = "Sable" (33)   Lune (27)
                                   Kesh (28)

REED–FARROW                           MARROW–SOLACE
Anselm Reed (34) = Linnet Farrow (35) Hollis Marrow (49) ~ Maren Solace (47)
  (+ eleven ducks, Captain first)       (married 19 years, two houses)

ALONE, NOT LONELY
Posy Wick (80, widow of *Hamm Wick*) + Hob the cat · Ysolde Crane (66) · Garrick Stonehand (77, widower of *Wenna*)
Bram Calloway (38) + 40 goats · Berto Finch (46) · Dorian Ashgrove (30) · Nessa Pike (22)
Fen Lorre (44, born in Kettlewick, *the late Ivo Lorre*'s youngest) + Butter the yak
Sorrel Vey (29) — *Dr Ida Vey*, her mother, practises in Ostry
Wren Aldermoor (24) — *the Aldermoor estates* family, lowlands
```

Family shapes, on purpose: a divorced couple who still look after each other (Hale/Yew); a blended family with a
long-distance father (Quince); a grandfather raising a grandchild (Thane, Brandt); an aunt who half-raised a nephew
(Orlo); estranged sisters (Tarrow); a married couple in two houses (Marrow–Solace); a couple coming to terms with not
having children (Reed–Farrow); and a lot of people whose family is the village.

## The web: friendships, feuds and crushes

| Bond | Who | Notes for writers |
|---|---|---|
| Best friends | Wren & Maribel | Opposite tempers. Maribel feeds Wren; Wren is the one person Maribel can't gossip to. |
| Best friends | Lune & Tobin | Lanterns and chimes. Platonic; the village assumes otherwise; they find it hilarious. |
| Best friends | Lune & Nessa | Saturday afternoons. The roof and the road. |
| Old friends | Sorrel & Kesh | The two quiet children; share silences on the dock. |
| Old friends | Oriel & Stellan | Sunday chess, fifty years of arguments about the drains. |
| Old friends | Hale & Garrick | Porch evenings; Hale corrects every tale. |
| Old friends | Odessa & Thessaly | Sunday tea, thirty years, never agreed on cake. |
| Mentor | Ysolde → Wren, Maren → Sorrel, Stellan → Ilka, Posy → player, Berto → Maribel, Hollis → Juno | |
| Rivals (fond) | Posy vs Ysolde | Fifty years; secretly best friends; see "Fifty Years". |
| Rivals (fond) | Ilka vs Hale | Stone versus iron; share a bench every Steam & Snow. |
| Rivals (fond) | Ilka vs Tobin | Arm-wrestling, 41–40, disputed. |
| Rivals (fond) | Stellan vs Garrick | Tall tales; Pim judges. |
| Rivals (fond) | Berto vs Sorrel | Mushroom cookery. Truce at Berto's 6. |
| Rivals (fond) | Berto vs Thessaly | Fish stew. Also flirting. Everyone knows but them. |
| Rivals (fond) | Anselm vs player | He declared it. He's losing. He's thrilled. |
| Rivals (fond) | Nessa vs Fen | The Tuesday race to your mailbox. |
| Nemesis-friends | Pim & Juno | Beetles vs frogs. Each would die for the other. |
| Crush (old) | Tobin → Wren | Long over on his side; she's kinder about it than he knows. |
| Crush (unadmitted) | Maribel → Dorian | She teases; he orders scallion to "broaden the conversation". |
| Crush (half) | Nessa → Kesh | She wants him to see the world; he wants her to see the lake. Not a romance arc — a friendship that resolves. |
| Old flame | Oriel & Posy | Fifty years ago. They still dance at Long Night. |
| Secret kept | Posy & Garrick keep Fen's; Yew keeps Sable's; Maren keeps Sorrel's; Thessaly keeps her own. | |
| Tension | Oriel & Odessa | The budget. Respect underneath. |
| Tension | Dorian & Ysolde | He's terrified; she's quietly fond. |
| Tension | Wren & Posy | Envy turning into apprenticeship. |

**Romance design note.** The eight courtable villagers do not compete for the player in dialogue and never disparage
one another's courtships. If the player partners with one, the others' 8–10 scenes still play as friendship scenes.
Tobin's old crush on Wren and Maribel's on Dorian are background colour only: they fade gracefully if the player courts
either party, and are never written as jealousy.

## Five village storylines

Each runs across the year, touches several villagers, and is driven by bond events, mail and a few flags. Suggested
flag names are lowercase dotted; the quest/story agents own the final ids.

### 1. The School Count (Linnet, Pim, Juno, Oriel, Dorian, Bram, Nessa, Garrick)
- **Spring:** mail — the lowland board will close Kettlewick school if it has under five pupils at Lanternfall. Linnet
  hides it; Juno finds the letter (Juno's 2–4 window). `story.school.letter`.
- **Summer:** Oriel argues "pupils" isn't defined. Dorian finds the school's founding charter in the Archive: "any
  person of the village who would learn". Linnet opens Sunday lessons (her schedule already has it).
- **Autumn:** the player recruits adults: Bram (to learn to write his songs down), Nessa (maps and geography), Garrick
  (reading, secretly — he never learned). Linnet's 8 is the first night class.
- **Lanternfall:** the inspector's letter: five pupils "of varied age". School stays open. Linnet's 10.
- *Schedules later:* night-class Sunday variants for Bram, Nessa, Garrick at `int.school` `desk.3..5` (add spots).

### 2. The Bell for the Shrine (Tobin, Hale, Yew, Oriel, Garrick, Ilka, Lune)
- **Spring/summer:** Tobin's casting attempts fail (bond 2). The player brings copper, beeswax and mistglass.
- **Summer:** Oriel must approve a new bell; he insists the old cracked bell be honoured, not scrapped. Ilka designs the
  frame. Garrick "has never seen" the old moulds (they're in his cellar).
- **Autumn:** Tobin's 8 / Hale's 8 — "Out Loud" — father and son agree to cast together. Yew rings the cracked bell one
  last time at Lanternfall.
- **Winter:** the casting (cutscene in the forge yard, snow). At **Long Night Kindling** the new bell rings at midnight;
  Lune times the last lantern to its note. `story.bell.cast`.

### 3. The Ledger (Odessa, Maribel, Pim, Fen, Nessa, Oriel, Thessaly, Berto)
- **Spring:** Pim "borrows" from Maribel's jar (Maribel's 4); the player notices the Pantry's "on account" shelf.
- **Summer:** Odessa's 6 (the lamp under the door). Maribel's 8 (the cookery-school letter). Tam's letter: his barge is
  sold (Odessa's 8).
- **Autumn:** Oriel discovers half the village owes the Pantry. Rather than shame anyone, the player helps organise
  **"paid in kind"** — each villager repays with work or goods (Ilka fixes the roof, Thessaly supplies the winter, Fen
  brings stock at cost, Berto caters, Bram sings at the Pantry door…). Odessa's 10.
- **Winter / year 2:** Odessa sends Maribel to cookery school for Mistbloom, "policy". Tam comes home at Long Night for
  good and works the repaired ferry with Kesh. The Quince Noodle House opens in the old ropeway station (Maribel's 10).

### 4. The Ferry and the Floats (Kesh, Thessaly, Hale, Tobin, Nessa, Fen, Garrick, Berto)
- **Any season:** the Stream lantern (Sill) restores the ferry. Before that, the player helps Kesh keep the boat alive:
  oarlock fittings (Tobin casts; Hale's moulds), caulking (Ilka), a new sail (Wren's family silk via Fen).
- **Mid-year:** Kesh's 6 (the float shelf). Fen's 8 (Fen's own float). Thessaly's 8 / Kesh's 8 (the letters).
- **After the Stream lantern:** Kesh's 10 (the far shore). Nessa adds the far shore to her round.
- **Lanternfall year 2:** Thessaly's brother returns by ferry (Thessaly's 10). Kesh carves a float for someone who came
  *back* — the first of a new shelf.

### 5. Mist Sister (Lune, Sable, Yew, Nessa, Posy, Hollis, the player's grandmother)
- **First mist days:** Sable gives her readings; Posy's cat Hob goes missing in mist and Sable returns him (Posy hook). Posy
  looks after Sable a long time.
- **Summer:** Lune's 4 (paper faces: the silver-haired girl). Sable's 6 (the bridge: "always has"). Hollis's 8 (prints;
  "you're the one waking them").
- **Autumn:** Nessa's 8 gives the player the undelivered letter. Sable's 8 (read aloud; signed "Corra"). Yew admits she
  guessed years ago.
- **After the Grove lantern:** Lune's 8 (Lune sees her on the bridge). Then Sable's 10 / Lune's 10 — the unmasking in the
  Spirit Glade. `story.corra.unmasked`.
- **Long Night Kindling:** Corra walks the lantern round beside Lune. The Switchback head post stays — "for
  whoever's still out there". Year 2: Corra appears on clear days as herself (new schedule keyed to the flag).

*(Further threads in individual bibles: Dorian's report, Garrick's lantern, Fifty Years (Posy/Ysolde), Anselm's bridge,
Bram's song, Berto's play, Hollis & Maren's room.)*

## Who is in the square, hour by hour

Generated from the schedules by `.scratch/cast/check.ts --square` (square = `square.*`, `pantry.awning*`,
`lantern.post.1`, `chime.post`). Festival days excluded. Re-run after editing schedules.

| Hour | Tuesday, clear | Wednesday, clear (cart shut) | Saturday, clear | Sunday, clear | Rain (Thursday) | Snow (Tuesday, winter) |
|---|---|---|---|---|---|---|
| 06 | — | — | — | — | — | Tobin (shovelling) |
| 07 | Yew (sky reading) | Yew | Yew | Yew | Yew | Tobin, Yew |
| 08 | Pim (trouble) | Pim, Yew (notice) | Yew (notice) | — | — | Juno, Pim (snowballs), Yew |
| 09 | Stellan | Stellan | Stellan | Ilka | — | Maribel |
| 10 | Maribel, Stellan | Stellan | Maribel, Stellan | Maribel, Stellan | Maribel (awning) | Maribel |
| 11 | Maribel, Stellan, Yew | — | Maribel, Stellan | Maribel, Stellan | Maribel | Maribel, Nessa |
| 12 | Maribel, Stellan, Tobin, Yew | Ilka, Oriel | Maribel, Oriel, Stellan, Tobin | Juno, Maribel, Odessa, Stellan | Maribel | Maribel |
| 13 | Dorian, Fen, Maribel, Oriel | Maren | Dorian, Fen, Maribel | Maribel, Nessa, Odessa | Dorian, Maribel | Dorian, Maribel |
| 14 | — | — | Hollis, Maren | Maribel, Nessa, Wren | — | Juno, Linnet, Maribel, Pim |
| 15 | Stellan | — | Maren, Stellan | Wren | — | Juno, Linnet, Maribel, Pim |
| 16 | Maribel, Stellan | Nessa, Stellan | Maribel, Stellan | Dorian, Garrick, Maribel, Pim, Stellan | Maribel | Juno, Maribel, Pim |
| 17 | Maribel, Oriel, Stellan | Nessa, Oriel, Stellan | Maribel, Oriel, Stellan | Dorian, Garrick, Maribel, Pim, Stellan | Maribel | Maribel, Wren |
| 18 | Maribel, Oriel, Wren, Ysolde | Odessa, Oriel, Stellan, Ysolde | Maribel, Nessa, Pim, Wren, Ysolde | Dorian, Garrick, Hale, Maribel, Pim, Tobin | Lune, Maribel | Maribel |
| 19 | Lune (lantern), Maribel, Tobin (chimes), Ysolde | Lune, Ysolde | Lune, Maribel, Nessa, Tobin, Ysolde | Garrick, Hale, Lune, Maribel, Tobin | Maribel | — |
| 20 | Maribel (gossip), Tobin | — | Maribel, Tobin | — | — | — |
| 21+ | Lune watches from her roof | | | | | |

After nine the square belongs to Lune (on the lamp-loft roof overlooking it) and to whoever the player brings.

## Who knows what — the Wardens and your grandmother

| Villager | About the Wardens | About your grandmother |
|---|---|---|
| Sable | Knows all nine by name and temperament; reads their dreams in mist; knows the vigil and the bargain. | Was her Moon-climb helper; fled the night of her first vigil (1195); wrote her one letter. |
| Yew | Keeps the rites; has heard nothing for twenty years; believes. Hears the first whisper when a lantern returns. | Friend; your grandmother sat with her on the steps the year Yew took vows. Guesses Sable is Corra. |
| Oriel | Keeps the village copy of the Lantern Ledger; knows the Craft lantern lapsed on his 1188 vote. | Respected her; she was the only one who never blamed him. Holds the permit for "the keeper of the Ninth Step". |
| Posy | Was the Leaf keeper until 1191. Has seen Pekoe's tracks on tea bushes in mist. | Best friend of sixty years; "Tilly"; holds the box of her tin-exchange lids; didn't speak to her for a month in 1199 over the Cloudgate climb. |
| Ysolde | Believes the Leaf lantern gave the mountain its tea; won't discuss the rest. | Secret rival-friend; the fifty-year tea brick they pressed together. |
| Hollis | Has seen Russet's prints for years. Told Maren only. | Carried her down from Cloudgate in 1199, the night the Moon lantern went dark. |
| Garrick | Met Dolm on floor 50 in 1158 (true tale); was the last Stone keeper. | She bought a lamp from him every year "for the Ninth Step". |
| Ilka | Practical; thinks the Wardens are a story about good maintenance. | Kept one terrace wall standing at her request. |
| Stellan | Knows the inscriptions (he recarved one). | Built your grandmother's farmhouse chimney; "good footings, that woman". |
| Lune | Lights lanterns as prayers; half-believes; great-niece of Amsel, the last Craft keeper. | Ottilie walked Corra's round with her once; Lune has her route map. |
| Linnet | Has found the star chart matching the lantern sites. | Taught at the school one winter when Linnet was ill. |
| Dorian | Has read everything; believes nothing; is about to be very surprised. | Never met her; has her letters to the Archive. |
| Juno | Keeps what may be Vesper's child in a jar. | Remembers a kind old woman who let her catch beetles on the farm. |
| Kesh | The lake "breathes"; believes Garrick's under-lake story. | Carved her float; she was the last to cross on the ferry before it cracked. |
| Nessa | Doesn't believe; counts on Lune's lanterns anyway. | Carries the undelivered letter. |
| Fen | Sells "Warden charms" and suspects they're truer than they look. | She gave Fen tea and silence on every visit for twenty years. |
| Maren | Agnostic, kind about it. | Was her doctor at the end. Knows what she said last (writers: "Tell them to come home." — only in Maren's 8+ lines). |
| Others | Village folklore only (the nine animals, the lantern days). | Fond memories; "the Keeper". |

---

# Appendix A — Schedule conventions (for the NPC system)

- **Times** are minutes since midnight, 360 (06:00) … 1559 (01:59). After-midnight stops use 1440+ (`'25:30'` = 01:30),
  matching the clock contract (`DAY_END_MIN = 1560`). Each stop's `time` is when the villager **leaves for** that spot.
- **Selection:** highest `priority` among schedules whose `when` holds. Ladder used in every file:
  `0` default · `10` season · `20` weekday · `25` season+weekday · `30` weather · `35` weather+weekday · `40` special
  (closed-shop days, Fen's visit days, Sable's mist days, Nessa's rounds). Ties do not occur (checked by script).
- **Weather groups:** `WET = rain|storm`, `MIST = mist`, `SNOW = snow`. `wind`/`cloudy`/`clear` use the default plan.
- **Weekdays:** `0 = Mon … 6 = Sun`. Children are at school Mon–Fri 09:00–14:00.
- **`offstage` map, spot `away`:** villager is not in the valley — do not spawn or simulate. Used by Fen (not Tue/Sat)
  and Sable (not mist). *Request to the NPC system:* treat any stop on map `offstage` as "absent".
- **Festival days** are not covered by these schedules; the festival system places villagers.
- **`doing` vocabulary** (rig agent maps to animations; unknown values should fall back to `idle`): sleep, sit, stand,
  walk, eat, drink_tea, cook, bake, brew, serve, sell, shop, haggle, deliver, sort_mail, write, read, study, teach, mark,
  draw, paint, carve, hammer, saw, cast, tend, inspect, sweep, shovel, wash, tidy, mend, fish, forage, pick_tea, plant,
  herd, herd_ducks, feed_ducks, feed, feed_birds, milk, count_goats, sing, perform, rehearse, pray, bless, light_candles,
  light_lanterns, fill_oil, read_sky, read_mist, post_notice, play, play_chess, climb, splash, throw_snow, catch_bugs,
  catch_frogs, count_fireflies, watch, look_out, listen, chat, gossip, argue, critique, brag, grumble, tell_tales,
  hold_court, nap, rest, warm, wait, hide, swim, knit, stargaze, plan_route, run, get_lost, copy_inscription, catalogue,
  check_traps, dig_bait, grind, judge, treat, chop, patrol, release_owl, leave_food, hang_chimes, arm_wrestle,
  count_stock, help, absent.

# Appendix B — REQUIRED SPOTS

Every named spot the villager schedules use, per map (310 spots). Spot names are lowercase dotted. "Used by" lists
the villagers whose schedules visit it; spots marked as pairs (`x` / `x.2`) are deliberately adjacent seats or
standing places — place them **1 tile apart**, so two people can share a bench or a table without stacking. Seats and
beds named after a villager (`hale.bed`, `odessa.seat`) belong to that villager. Map makers: interiors also need their
door/warp spots, which are yours to name.


### `cedarhush`

| spot | placement | used by |
|---|---|---|
| `mushroom_logs` | The stacked mushroom logs in the damp hollow. | hollis, juno, sorrel |
| `old_cedar` | Foot of the oldest cedar. | hollis |
| `old_cedar.2` | Other side of the old cedar. | sorrel |
| `owl_tree` | Foot of the great hollow owl tree (ladder). | hollis |
| `owl_tree.2` | A few tiles back from the owl tree, a watching log. | juno |
| `owl_tree.3` | The path edge in view of the owl tree. | maren |
| `ranger_cabin.porch` | Hollis's cabin porch (chair). | hollis, sorrel |
| `ranger_cabin.porch.2` | Cabin porch steps (mail drop). | nessa |
| `ranger_cabin.steps` | The bottom step of the cabin path (where lost archivists rest). | dorian |
| `spirit_path.end` | Far end of the spirit path inside Cedarhush where it meets the forest (Sable's arrival point). | sable |
| `spirit_path.start` | Mouth of the spirit path (a mossy stone arch); walkable only in mist beyond this point. | hollis |
| `spirit_path.start.2` | Beside the spirit-path arch. | sorrel |
| `stream.bend` | Bend of the forest stream (ford). | hollis, pim |
| `stream.bend.2` | Downstream side of the stream bend. | sorrel |
| `woodlot` | The woodcutting clearing. | hollis, sorrel |
| `woodlot.edge` | Edge of the woodlot, 4–6 tiles off the main path (easy to feel lost here). | dorian |

### `farm`

| spot | placement | used by |
|---|---|---|
| `gate.path` | Just inside the farm gate on the path from the Switchback (Posy inspects from here). | posy |
| `mailbox` | Beside the farm's mailbox (Nessa's drop). | nessa |

### `high_pasture`

| spot | placement | used by |
|---|---|---|
| `cattle.meadow` | The cattle meadow. | bram |
| `goat.fold` | The goat fold beside the hut. | bram, pim |
| `pasture_hut.bench` | Bench by the hut wall (Friday supper). | linnet |
| `pasture_hut.porch` | Bram's hut porch. | bram |
| `pasture_hut.porch.2` | Porch steps (visitors, mail). | anselm, nessa |
| `singing.rock` | Bram's singing rock, a boulder facing the valley. | bram |
| `singing.rock.2` | Grass below the singing rock. | nessa |
| `stargazing.rock` | The flat stargazing rock at the pasture's highest open point. | linnet |
| `stargazing.rock.2` | Beside the stargazing rock. | dorian |
| `stargazing.rock.3` | Other side of the stargazing rock. | bram |
| `wildflower.slope` | The wildflower slope above the fold. | bram |

### `hollow_stair`

| spot | placement | used by |
|---|---|---|
| `lodge.door` | Outside the Delvers' Lodge door. | nessa |
| `lodge.porch` | Lodge porch bench (visitors). | hale, maren, pim, tobin |
| `lodge.porch.chair` | Garrick's rocking chair on the Lodge porch. | garrick |
| `mine.mouth` | Just inside the mine mouth. | tobin |
| `mine.mouth.edge` | The threshold of the mine mouth — the line Garrick never crosses. | garrick |

### `int.apothecary`

| spot | placement | used by |
|---|---|---|
| `counter` | Sorrel's side of the shop counter. | sorrel |
| `counter.front` | Customer side of the counter. | maren |
| `drying.rack` | Herb drying racks. | sorrel |
| `mortar.bench` | Mortar-and-pestle bench (also her writing desk). | sorrel |
| `shelves` | Remedy shelves. | sorrel |
| `sorrel.bed` | Sorrel's bed. | sorrel |
| `surgery.cot` | The surgery cot. | maren |
| `surgery.desk` | Maren's desk in the back-room surgery. | maren |

### `int.archive`

| spot | placement | used by |
|---|---|---|
| `desk` | Dorian's desk. | dorian |
| `desk.front` | In front of Dorian's desk (visitors). | maribel |
| `display.hall` | The display cases (donations). | dorian |
| `dorian.cot` | Dorian's cot behind the shelves. | dorian |
| `reading.table` | Reading table, visitor seat. | juno, stellan |
| `reading.table.2` | Reading table, opposite seat. | dorian |
| `shelves.1` | The first bookshelf row. | dorian |
| `window` | The tall front window. | dorian |

### `int.brandt_house`

| spot | placement | used by |
|---|---|---|
| `hearth.chair` | Stellan's chair by the hearth. | stellan |
| `ilka.bed` | Ilka's bed. | ilka |
| `ilka.chair` | Ilka's chair across the hearth. | ilka |
| `ilka.seat` | Ilka's chair at the kitchen table. | ilka |
| `stellan.bed` | Stellan's bed. | stellan |
| `stellan.seat` | Stellan's chair at the kitchen table. | stellan |

### `int.carpenter`

| spot | placement | used by |
|---|---|---|
| `counter` | Shop counter. | ilka |
| `drafting.table` | Drafting table. | ilka |
| `lumber.rack` | Lumber rack. | ilka |
| `workbench` | Main workbench. | ilka, stellan |

### `int.courier_loft`

| spot | placement | used by |
|---|---|---|
| `map.wall` | A wall covered in hand-drawn route maps. | nessa |
| `nessa.bed` | Nessa's bed. | nessa |
| `window` | Window seat. | lune |
| `window.2` | Second cushion at the window. | nessa |

### `int.elder_hall`

| spot | placement | used by |
|---|---|---|
| `chess.seat.1` | Oriel's seat at the hall's chess table. | oriel |
| `chess.seat.2` | Opponent's seat at the chess table. | stellan, yew |
| `hall.bench` | Bench along the hall wall. | juno, stellan, ysolde |
| `records.shelf` | Low records shelf (Juno reads here). | juno |
| `records.shelf.2` | High records shelf. | oriel |
| `reeve.desk` | The reeve's desk. | oriel |
| `reeve.desk.front` | Facing the reeve's desk (petitioners). | odessa |

### `int.ferry_hut`

| spot | placement | used by |
|---|---|---|
| `carving.bench` | Carving bench. | kesh |
| `float.shelf` | The shelf of two hundred named floats. | kesh |
| `kesh.bed` | Kesh's bed. | kesh |
| `stove` | Small iron stove. | kesh |

### `int.fishmonger`

| spot | placement | used by |
|---|---|---|
| `counter` | Thessaly's counter. | thessaly |
| `counter.front` | Customer side of the counter. | hale, maribel |
| `guest.seat` | Back-room table, guest chair (Kesh on Sundays). | kesh |
| `ice.box` | The big ice box (deliveries). | kesh, thessaly |
| `kitchen.stove` | Back-room stove. | thessaly |
| `kitchen.table` | Back-room table, Thessaly's chair. | odessa, thessaly |
| `tackle.wall` | Wall of rods and tackle. | thessaly |
| `thessaly.bed` | Thessaly's bed. | thessaly |

### `int.hask_house`

| spot | placement | used by |
|---|---|---|
| `hale.bed` | Hale's bed. | hale |
| `hale.seat` | Hale's chair at the kitchen table. | hale |
| `tobin.bed` | Tobin's bed. | tobin |
| `tobin.seat` | Tobin's chair at the kitchen table. | tobin |
| `tobin.workbench` | Tobin's bench of bell models. | tobin |

### `int.inn`

| spot | placement | used by |
|---|---|---|
| `berto.bed` | Berto's bed. | berto |
| `counter` | Inn front counter. | berto |
| `dining.table.1` | Dining table 1. | thessaly |
| `dining.table.2` | Dining table 2. | tobin |
| `dining.table.3` | Dining table 3. | berto, dorian |
| `dining.table.4` | Dining table 4 (arm-wrestling table). | ilka |
| `kitchen.door` | Kitchen back door (deliveries). | kesh |
| `kitchen.prep` | Prep table beside the stove. | maribel |
| `kitchen.stove` | Berto's stove. | berto |
| `stage` | The little performance corner in the dining room. | berto |

### `int.lamp_loft`

| spot | placement | used by |
|---|---|---|
| `lune.bed` | Lune's bed. | lune |
| `oil.store` | Oil jars and wicks. | lune |
| `paint.table` | Lantern-painting table. | lune |
| `window.seat` | Window seat overlooking the square. | lune |

### `int.lodge`

| spot | placement | used by |
|---|---|---|
| `counter` | Lodge counter. | garrick |
| `garrick.bed` | Garrick's bed. | garrick |
| `hearth.chair` | Garrick's hearth chair. | garrick, pim |
| `hearth.chair.2` | Second hearth chair. | maren |
| `map.wall` | Garrick's hand-drawn map of the Hollow Stair. | garrick |
| `table.1` | Common table 1. | garrick, hale |
| `table.2` | Common table 2. | garrick |

### `int.maren_house`

| spot | placement | used by |
|---|---|---|
| `kitchen.table` | Kitchen table. | maren |
| `maren.bed` | Maren's bed. | maren |
| `reading.chair` | Reading chair by the window. | maren |

### `int.pantry`

| spot | placement | used by |
|---|---|---|
| `counter` | Shop counter (keeper side). | maribel, odessa |
| `counter.front` | Customer side of the counter. | berto, fen, posy, thessaly |
| `counter.front.2` | Customer side, second place. | anselm, bram |
| `counter.front.3` | Customer side, third place (by the stove). | stellan |
| `mail.bag` | The mail sacks by the post counter. | nessa |
| `post.counter` | The post counter (keeper side). | odessa |
| `post.counter.2` | Post sorting table behind the post counter. | nessa |
| `shelves` | Shop shelves (browsing). | hollis, maren, tobin |
| `storeroom` | Storeroom. | odessa |
| `storeroom.crates` | Behind the crates in the storeroom (Pim's hiding place). | pim |

### `int.pasture_hut`

| spot | placement | used by |
|---|---|---|
| `bram.bed` | Bram's bed. | bram |
| `cheese.shelf` | Cheese shelf. | bram |
| `counter` | Livestock counter. | bram |
| `hearth` | Hearth. | bram |

### `int.quince_house`

| spot | placement | used by |
|---|---|---|
| `guest.seat` | Guest chair at the kitchen table. | thessaly |
| `kitchen.counter` | Kitchen counter beside the stove. | odessa |
| `kitchen.stove` | Maribel's stove. | maribel |
| `ledger.desk` | Odessa's ledger desk. | odessa |
| `maribel.bed` | Maribel's bed. | maribel |
| `maribel.seat` | Maribel's chair at the kitchen table. | maribel |
| `odessa.bed` | Odessa's bed. | odessa |
| `odessa.seat` | Odessa's chair at the kitchen table. | odessa |
| `pim.bed` | Pim's bed. | pim |
| `pim.seat` | Pim's chair at the kitchen table. | pim |

### `int.ranger_cabin`

| spot | placement | used by |
|---|---|---|
| `hearth` | Hearth (cooking). | hollis, maren |
| `hollis.bed` | Hollis's bed. | hollis |
| `kitchen.counter` | Kitchen counter. | hollis |
| `maren.guest_bed` | Maren's side of the cabin bed (Sundays). | maren |
| `owl.box` | The owlet box by the hearth. | hollis |
| `table` | Table, Hollis's chair. | hollis |
| `table.2` | Table, Maren's chair. | maren |

### `int.reed_farmstead`

| spot | placement | used by |
|---|---|---|
| `anselm.bed` | Anselm's bed. | anselm |
| `anselm.seat` | Anselm's chair at the kitchen table. | anselm |
| `guest.seat` | Guest chair (book club). | maren |
| `kitchen.counter` | Kitchen counter. | linnet |
| `kitchen.stove` | Anselm's stove. | anselm |
| `lesson.desk` | Linnet's lesson-planning desk. | linnet |
| `linnet.bed` | Linnet's bed. | linnet |
| `linnet.seat` | Linnet's chair at the kitchen table. | linnet |
| `telescope.window` | Window seat with a small telescope. | linnet |

### `int.school`

| spot | placement | used by |
|---|---|---|
| `blackboard` | The blackboard. | linnet |
| `desk.1` | Pim's desk. | pim |
| `desk.2` | Juno's desk. | juno |
| `stove` | The school stove. | linnet |
| `teacher.desk` | Linnet's desk. | linnet |

### `int.shrine_hall`

| spot | placement | used by |
|---|---|---|
| `altar` | The altar (candles). | yew |
| `meditation.mat` | Meditation mat. | yew |
| `yew.bed` | Yew's bed. | yew |

### `int.smithy`

| spot | placement | used by |
|---|---|---|
| `anvil` | Hale's anvil. | hale |
| `anvil.2` | Tobin's anvil. | tobin |
| `counter` | Shop counter. | hale |
| `counter.front` | Customer side of the counter. | hollis, pim |
| `forge.bellows` | The bellows beside the forge. | tobin |
| `forge.fire` | The forge fire. | hale |
| `hearth.bench.1` | Warming bench by the forge, 1 (snow days). | oriel, pim, yew |
| `hearth.bench.2` | Warming bench 2. | stellan |
| `hearth.bench.3` | Warming bench 3. | dorian, maribel |
| `hearth.bench.4` | Warming bench 4. | fen, maren |
| `quench.trough` | Quench trough. | hale, tobin |

### `int.teahouse`

| spot | placement | used by |
|---|---|---|
| `counter` | Ysolde's counter. | ysolde |
| `counter.2` | Second counter position (Wren serving). | wren |
| `drying.room` | The withering racks in the drying room. | wren, ysolde |
| `kettle.hearth` | The kettle hearth. | wren |
| `kettle.hearth.2` | Other side of the kettle hearth. | ysolde |
| `table.1` | Tea table 1 (Posy's). | posy, wren, ysolde |
| `table.2` | Tea table 2. | anselm, wren |
| `table.3` | Tea table 3, by the window. | dorian, ysolde |
| `tasting.table` | Tasting table, apprentice seat. | wren |
| `tasting.table.head` | Head of the tasting table (the master's seat). | ysolde |
| `wren.bed` | Wren's bed. | wren |
| `ysolde.bed` | Ysolde's bed. | ysolde |
| `ysolde.study` | Ysolde's study desk. | ysolde |

### `int.thane_house`

| spot | placement | used by |
|---|---|---|
| `bug.shelf` | Juno's shelf of insect jars. | juno, pim |
| `juno.bed` | Juno's bed. | juno |
| `juno.seat` | Juno's chair at the kitchen table. | juno |
| `oriel.bed` | Oriel's bed. | oriel |
| `oriel.seat` | Oriel's chair at the kitchen table. | oriel |
| `study.desk` | Oriel's study desk. | oriel |

### `int.wick_cottage`

| spot | placement | used by |
|---|---|---|
| `guest.seat` | Second guest chair. | fen, oriel |
| `kitchen.stove` | Posy's stove. | posy |
| `posy.bed` | Posy's bed. | posy |
| `posy.chair` | Posy's rocking chair by the hearth. | posy |
| `tea.table` | Tea table, guest side. | maren, wren, yew |
| `window.seat` | Window seat looking down the Switchback. | posy |

### `kettlewick`

| spot | placement | used by |
|---|---|---|
| `apothecary.herb_garden` | The little walled herb garden beside the Vey Apothecary. | juno, sorrel |
| `archive.steps` | Front steps of the Archive (reading by lantern light at dusk). | dorian, juno, linnet, stellan |
| `bridge.lower` | Middle of the lower bridge (old stonework; Stellan's pride). | ilka, kesh, stellan |
| `bridge.middle` | Middle of the middle bridge (the main crossing). | ilka, lune, oriel, tobin |
| `bridge.middle.2` | Middle bridge railing, 2 tiles from bridge.middle (gossip spot). | maribel, nessa |
| `bridge.upper` | Middle of the upper bridge (upstream, nearest the teahouse). Map the three bridges to the lore.md names Oldbridge / Lantern Bridge / Mill Bridge as the layout suits. | wren |
| `bridge.upper.2` | Upper bridge, 2 tiles from bridge.upper toward the far end. | lune |
| `bridge.upper.end` | The far (east) end of the upper bridge, where the lanterns thin out — Sable watches from here. | sable |
| `carpenter.yard` | Brandt Carpentry's lumber yard (saw horse). | ilka, pim, stellan |
| `carpenter.yard.2` | Other side of the lumber yard (a helper's spot). | anselm |
| `chime.post` | A tall post at the square edge hung with Tobin's wind chimes; within sight of lantern.post.1. | tobin |
| `fishmonger.stall` | Orlo's Catch outdoor stall on the river steps (keeper side). | kesh, thessaly |
| `fishmonger.stall.front` | Customer side of the outdoor fish stall. | berto |
| `forge.yard` | Tobin's casting pit in the yard behind the forge. | tobin |
| `forge.yard.fence` | The fence of the forge yard, where children watch the casting. | pim |
| `lamp_loft.door` | Outside the door of Lune's lamp loft. | tobin |
| `lamp_loft.roof` | On the roof ridge of Lune's lamp loft (reachable sitting spot; visible from the square). | lune |
| `lamp_loft.roof.2` | Lamp loft roof, beside lamp_loft.roof. | nessa |
| `lantern.post.1` | First stop of Lune's round in the square: the south side of the Ninefold Ring (lore.md) around the crane. | lune |
| `lantern.post.2` | Second lantern: on a post at the upper bridge. | lune |
| `lantern.post.3` | Third lantern: the post outside the Quince Pantry. | lune |
| `pantry.awning` | Under the Pantry's deep awning — Maribel's rain-day cart position. | maribel |
| `pantry.awning.2` | Under the Pantry awning, customer side (eating out of the rain). | dorian |
| `pantry.door` | Just outside the Quince Pantry door. | odessa, wren |
| `river.bank` | Grassy river bank downstream of the square (frogs, quiet sitting). | pim, sorrel, thessaly |
| `river.bank.2` | River bank, a few tiles further downstream. | juno |
| `river.bank.east` | East river bank by the reeds — fireflies in summer, Bram's Sunday spot. | bram, juno, linnet, lune |
| `river.steps` | The washing steps down to the river below the square. | maren, pim, thessaly, wren |
| `river.steps.2` | Lower washing steps, nearer the water (splashing/snails). | juno, nessa |
| `school.door` | Outside the school door. | maren, oriel |
| `school.tree` | Under the big climbing tree in the school yard. | pim |
| `school.tree.2` | Other side of the school tree trunk. | juno |
| `school.tree.3` | On the root bench under the school tree. | maribel |
| `school.yard` | The school yard (games after lessons). | linnet |
| `square.bench.1` | Stellan's seat on the Long Bench round the crane's base (lore.md: his throne). | ilka, stellan |
| `square.bench.2` | Second bench, under the eaves on the shady side. | garrick, maren, tobin |
| `square.bench.2.b` | Same bench as square.bench.2, the other end (Hollis sits beside Maren). Place 1 tile apart. | hollis |
| `square.bench.3` | Third bench, beside the noodle cart (the gossip bench). | hale, maribel, odessa |
| `square.bench.4` | Fourth bench near the Elder Hall steps, with a view of the whole square. | dorian, oriel, ysolde |
| `square.board` | Facing the notice board beside the crane. | nessa, odessa, yew |
| `square.center` | Open middle of the square (games, snowball fights, bragging). | anselm, pim, tobin |
| `square.center.2` | Open square, 3–4 tiles from square.center (the other team). | juno, tobin |
| `square.center.3` | Open square near the school side (Linnet refereeing snowball fights). | linnet |
| `square.crane` | Foot of the weather-cock crane in the middle of the square; Yew reads the sky here at 06:40. | oriel, yew |
| `square.noodle_stall` | Behind Maribel's noodle cart, under the crane's shadow. The cart object sits just south. | maribel |
| `square.noodle_stool.1` | Stool 1 at the noodle cart counter (customer side). | fen, nessa, tobin |
| `square.noodle_stool.2` | Stool 2 at the noodle cart. | garrick, pim, stellan |
| `square.noodle_stool.3` | Stool 3 at the noodle cart. | dorian, juno, wren, yew |
| `square.noodle_stool.4` | Stool 4, the end stool (Berto critiques from here). | berto, nessa |
| `teahouse.garden` | Among the tea bushes in the Kettle & Crane garden (picking). | wren |
| `teahouse.garden.2` | Teahouse garden by the gate, overlooking the bushes (Ysolde inspecting). | ysolde |

### `mirror_tarn`

| spot | placement | used by |
|---|---|---|
| `boat.shed` | Inside the open boat shed by the cracked ferry. | kesh |
| `ferry.dock` | Middle of the ferry dock. | hale |
| `ferry.dock.end` | End of the ferry dock over deep water (Kesh's spot). | kesh |
| `ferry_hut.bench` | Bench beside the ferry hut. | thessaly |
| `ferry_hut.porch` | Kesh's hut porch. | kesh |
| `ferry_hut.porch.2` | Kesh's porch steps (mail drop). | nessa |
| `ice.hole` | Winter ice-fishing hole in the frozen shallows near the dock. | kesh |
| `shore.reeds` | Reedy shore fishing spot. | kesh, thessaly |
| `shore.reeds.2` | Reeds, a little further along the shore. | anselm |
| `shore.reeds.3` | Reeds near the dock (Hale's Friday spot, near Kesh). | hale |
| `waterfall.ledge` | A ledge beside the waterfall above the pool. | sable |
| `waterfall.pool` | The pool at the foot of the waterfall. | kesh |

### `offstage`

| spot | placement | used by |
|---|---|---|
| `away` | Not a real map. Villagers here are absent from the valley (Fen between visits, Sable on clear days). | fen, sable |

### `paddies`

| spot | placement | used by |
|---|---|---|
| `duck_pond` | Edge of the duck pond by the farmstead. | anselm |
| `duck_pond.2` | Other side of the duck pond. | linnet |
| `dyke.path` | The raised dyke path between paddies. | anselm |
| `dyke.path.2` | The dyke path where it leaves the commons toward Kettlewick (Linnet's commute). | linnet |
| `dyke.path.3` | The damaged stretch of dyke Ilka keeps repairing. | ilka |
| `farmstead.gate` | Farmstead gate (mail drop). | nessa |
| `farmstead.porch` | Reed farmstead porch. | anselm, maribel, thessaly |
| `farmstead.roof` | Flat roof of the farmstead with Linnet's telescope. | linnet |
| `farmstead.roof.2` | Beside the telescope on the roof. | anselm |
| `paddy.north` | In the north paddy. | anselm, linnet |
| `paddy.south` | In the south paddy (crabs live here). | anselm, thessaly |

### `shrine_ruins`

| spot | placement | used by |
|---|---|---|
| `courtyard` | Shrine courtyard (swept daily). | yew |
| `courtyard.gate` | Courtyard gate (Hale leaves the charcoal here). | hale |
| `inscription.wall` | The terrace-builders' inscription wall. | oriel, yew |
| `inscription.wall.2` | Other end of the inscription wall (Dorian copying). | dorian |
| `ruins.hall` | Inside the roofless ruined hall of the terrace-builders. | ilka, lune |
| `shrine.bell` | Beneath the cracked shrine bell in its frame. | tobin, yew |
| `shrine.steps` | Top of the shrine steps. | yew, ysolde |
| `shrine.steps.2` | Shrine steps, one tile beside shrine.steps (Sable sits next to Yew). | lune, sable |
| `shrine.steps.3` | Bottom of the shrine steps (mail drop). | nessa |
| `stone_table` | The stone chess table under a pine (Yew's seat). | hale, yew |
| `stone_table.2` | Opposite seat at the stone chess table. | tobin |

### `spirit_glade`

| spot | placement | used by |
|---|---|---|
| `sable.hollow` | Sable's hollow: a mossy nook under roots at the glade edge. | sable |
| `sable_seat` | Sable's seat: the flat stone at the glade edge (lore.md landmark `sable_seat`). | sable |

### `steamrest`

| spot | placement | used by |
|---|---|---|
| `bathhouse.terrace` | The bathhouse terrace (dry until the Hearth lantern). | berto |
| `footbath` | The public footbath. | maribel |
| `footbath.2` | Other side of the footbath. | berto |
| `inn.door` | Outside the Steamrest Inn door. | nessa |
| `springs.edge` | Edge of the springs (Berto rehearses here). | berto, kesh |

### `terrace_road`

| spot | placement | used by |
|---|---|---|
| `fen.camp` | Fen's camp: a fire ring and bedroll just off the road below the cart stop. | fen |
| `fen.cart` | Behind Fen's cart at Fen's stop by the third bend (hitching rail, trough; Butter idles beside it). | fen |
| `fen.cart.browse.1` | Customer side of Fen's cart, left. | maren, odessa |
| `fen.cart.browse.2` | Customer side of Fen's cart, middle. | hollis |
| `fen.cart.browse.3` | Customer side of Fen's cart, right (Pim's spot). | pim |
| `overlook` | Bench at the switchback overlook with a view down over Ninth Step Farm and the lowland haze. | fen, maren, nessa, posy, ysolde |
| `ropeway.station` | Under the roof of the broken ropeway station (Fen's wet-weather camp). | fen |
| `ropeway.station.cart` | Fen's cart position inside the ropeway station shelter. | fen |
| `shrine.roadside` | In front of the little roadside shrine. | posy, yew, ysolde |
| `shrine.roadside.2` | Beside the roadside shrine, on the uphill side. | hale, sable |
| `switchback.bend.1` | The first hairpin bend below the village. | tobin |
| `switchback.bend.2` | The second hairpin bend (a wall Ilka is repairing). | ilka |
| `switchback.lantern` | The Switchback head post at the top of the road just below the village: last lantern of Lune's round (her sister's lantern). | lune |
| `switchback.wall` | The worst-collapsed old terrace wall along the road (Ilka's inspection spot). | ilka |
| `wick_cottage.door` | Posy's cottage door (mail drop). | nessa |
| `wick_cottage.garden` | Among Posy's tea bushes beside her cottage. | posy |
| `wick_cottage.garden.2` | Other end of Posy's tea row. | wren |

### `whisperstalk`

| spot | placement | used by |
|---|---|---|
| `bamboo.clearing` | A small clearing among the bamboo. | sorrel |
| `grove.path` | The main bamboo path. | juno, nessa |
| `hush_hole` | The silent hollow in the bamboo where the whispering stops (lore.md landmark `hush_hole`). | sable |
| `shoot.patch` | Bamboo-shoot patch (spring forage). | sorrel |
