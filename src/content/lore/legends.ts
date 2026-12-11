/**
 * Lore texts: legends of the Wardens and the mountain, as Kettlewick tells them.
 * Canon reference: docs/design/lore.md §3, §4, §9.3. Owner: lore.
 */
import type { LoreDef } from '@/core/schema';

const p = (...paras: string[]): string => paras.join('\n\n');

export default [
  {
    id: 'legend_brumble_first_winter',
    title: 'The Toad in the Seed Bed',
    kind: 'legend',
    author: 'As told on the Ninth Step',
    text: p(
      'The third winter after the first wall, the frost came early and stayed. The builders had one bed of seed left, under straw, and every morning it was harder and whiter.',
      'On the worst morning a girl went out to say goodbye to it, and found the straw had been pushed aside, and sitting in the middle of the bed was a toad as big as a cart, fast asleep, steaming gently like a loaf.',
      'Nobody dared move it. It sat for nine days. On the tenth it yawned, climbed out, and walked into the ground as if the ground were water. Under where it had sat, the soil was soft and black and warm, and every seed had sprouted.',
      'The girl\'s mother left the next row empty that spring, without being told, because it seemed only polite to leave the toad somewhere to sleep. It has been left empty ever since.',
      'That is the ninth furrow. Don\'t plant it. Brumble\'s in no hurry, but he remembers.',
    ),
    found: 'Farmhouse (int.farmhouse), Ottilie\'s almanac shelf. Also told by Posy in the first week.',
  },
  {
    id: 'legend_pekoe_and_the_bitter_bush',
    title: 'Pekoe and the Bitter Bush',
    kind: 'legend',
    author: 'A teahouse story',
    text: p(
      'When the builders first found tea on the mountain, it was bitter as bark. They drank it anyway, because it was cold and they were builders.',
      'One spring a red-faced monkey came down out of the mist and sat in the biggest bush on the eighth step, and watched them pick. It made faces. It made worse faces when they drank. Finally it snatched a bud from a picker\'s hand, put it in its own mouth, chewed, and spat it out on her shoe.',
      'Then it reached into the very top of the bush, where nobody had picked, and took the first, smallest, palest bud of the year, and held it out.',
      'The picker took it. She brewed it alone. It was sweet.',
      'So now the first bud of the year is not yours. It belongs to Pekoe, who knew the difference before we did, and who has never let us forget it. Pour the first cup out. If your tea is sour, you know whose bush you forgot.',
    ),
    found: 'Kettle & Crane (int.teahouse), a painted scroll by the stairs; Wren can tell it at 3 bonds.',
  },
  {
    id: 'legend_sill_and_the_middle',
    title: 'Why We Leave the Middle Open',
    kind: 'legend',
    author: 'An Orlo story',
    text: p(
      'The first Orlo built a weir of willow right across the river, bank to bank, and caught so many fish that his family ate until they were sick of fish, and then salted the rest.',
      'The next year there were fewer. The next, fewer again. The third year he caught nothing at all, and every morning there was a grey heron standing in the middle of his weir, perfectly still, watching him.',
      'He threw a stone at it. It didn\'t move. He shouted. It didn\'t move. On the ninth day he waded out to chase it off, and when he got close he saw it was taller than him, and made of mist, and its eye was full of the whole river.',
      'It stepped aside, just a little, and he saw what it had been standing on: the one gap in his weir, where a single willow stake had rotted through, and through that gap, fish were swimming up.',
      'He pulled out three more stakes that evening. The fish came back. Leave the middle open.',
    ),
    found: "Orlo's Catch (int.fishmonger), told by Thessaly; also painted on a float in Kesh's shed (mirror_tarn).",
  },
  {
    id: 'legend_russet_long_way',
    title: 'The Fox Who Took the Long Way',
    kind: 'legend',
    author: 'A ranger\'s story, as Hollis Marrow tells it (shortly)',
    text: p(
      'A builder had to get a remedy from one side of the cedars to the other before dark. Sick child. He knew the straight way.',
      'A fox sat on the straight way and would not move. He went round. The fox was there again. He went round again. Every time, the fox, and every time, round, until he was walking a long curving path through the trees that he had never seen before, in mist, on flat stones that glowed.',
      'He came out of the trees at his own door, before dark, with the remedy, and the child got well.',
      'Next morning he walked the straight way to see what the fox had kept him from. A cedar had come down across it in the night. Right where he would have been.',
      'He went back to find the stone path. It was gone. It only comes in mist. That\'s a spirit path.',
      'Russet takes the long way, and gets there first. Take one of three. That\'s all.',
    ),
    found: "Cedarhush (cedarhush), Ranger's Cabin: a page in Hollis's logbook; Hollis tells it at 4 bonds.",
  },
  {
    id: 'legend_oben_spare_bowl',
    title: "Oben's Bowl",
    kind: 'legend',
    author: 'As Berto Finch tells it, with gestures',
    text: p(
      'Picture it! The longest winter. Snow to the eaves. Nine families in one step-house on the Warm Step, and one pot of soup between them, and every one of them counting spoons.',
      'A knock. A traveller at the door, huge, in a coat of brown fur, snow on its shoulders, hungry. And the families looked at the pot, and they looked at each other, and an old woman got up and fetched one more bowl.',
      'Everyone ate a little less. The traveller ate a great deal more. It said nothing. It fell asleep by the fire, enormous and contented, and in the morning it was gone — and the pool outside the door, which had been frozen solid for a month, was steaming.',
      'The springs have been hot ever since. Well. Until they weren\'t.',
      'So: a spare bowl, at every table, at every feast. Whoever comes late gets it, and is lucky. Oben never eats alone, and in my inn, neither do you.',
    ),
    found: 'Steamrest Inn (int.inn), on a card propped against the spare bowl at the long table.',
  },
  {
    id: 'legend_dolm_sealing',
    title: 'The Sealing of the Deep Door',
    kind: 'legend',
    author: 'A delvers\' story, as Garrick Stonehand tells it (mostly true)',
    text: p(
      'Long ago — five hundred and something, before the Guild, before the Lodge — the builders dug too deep. They broke through into the bottom of the mountain, where it\'s smooth as the inside of a cup and warm as a held hand, and where the Wardens go to sleep.',
      'Water came in behind them. The lowest galleries flooded. The diggers ran for it up nine hundred steps with the water at their heels, and only just.',
      'And the badger came up through the stone like a fish through a pond, grey and silver and the size of a hay wain, and put its back against the broken wall and held it. Then it built a door. Not carved — grown. One slab. And it said, "No one goes deeper than they are welcome."',
      'The door opens only for one who\'s woken him, lad. Which nobody could, for six hundred years, because his lantern never went out. Funny thing, keeping a promise too well.',
      'I stood at that door in \'58. Put my hand on it. Warm. Swear on my good knee.',
    ),
    found: "Delvers' Lodge (int.lodge), told by Garrick by the hearth; a copy in the Lodge's story book.",
  },
  {
    id: 'legend_tuft_and_the_lost_kid',
    title: 'Tuft and the Lost Kid',
    kind: 'legend',
    author: 'A herders\' story from the High Shelf',
    text: p(
      'A goat kid wandered off the pasture into the cloud, the way kids do, and the girl who was minding the herd went after it, the way girls do.',
      'The cloud closed behind her. She could hear the herd\'s bells somewhere below and the kid crying somewhere above, and the rock under her hands was wet and steep and she could not see her own feet.',
      'Then: a bell. A single bell, very close, though none of the herd were near. And in the cloud just ahead, a white shape, standing on a ledge no wider than a hand.',
      'It went up. She followed where its hooves had been, because they glowed. At the top was the kid, and the white shape lowered its head and nosed the kid back toward her, and was gone.',
      'She never looked down once. She said afterwards she didn\'t dare.',
      'That\'s why every lead goat wears a bell: so Tuft can count them. And that\'s what we say before something frightening. Tuft doesn\'t look down.',
    ),
    found: "High Pasture (high_pasture), Bram's hut; Bram sings a version of it to the goats.",
  },
  {
    id: 'legend_vesper_crooked_lantern',
    title: 'The Crooked Lantern',
    kind: 'legend',
    author: 'A Tarrow story',
    text: p(
      'There was a lantern-maker who made perfect lanterns. Every rib straight, every panel square, every brushstroke even. People came from the lowlands to buy them. They were beautiful, and they burned out in a month.',
      'Her apprentice was hopeless. His ribs were bent and his paper wrinkled and his painted cranes looked like startled hens. His lanterns burned for years.',
      'The maker could not bear it. One night she sat up to watch one of his lanterns, to see what it was doing that hers did not. Near midnight a great soft moth came down out of the dark and settled on it, wings open — and the moth\'s wings were painted, exactly like lantern paper, but with one stroke missing in the corner.',
      'The moth reached out one feathered foot and finished the apprentice\'s worst crane for him. Then it flew to her own perfect lantern, looked at it for a long time, and found nothing to do, and left.',
      'She left one stroke unfinished on everything she made after that. Vesper loves a crooked lantern.',
    ),
    found: "Lune's house (int.house_tarrow), a painted panel on Lune's workbench screen; Lune tells it at 3 bonds.",
  },
  {
    id: 'legend_hush_first_kindling',
    title: 'The First Kindling',
    kind: 'legend',
    author: 'As Sister Yew reads it at Long Night',
    text: p(
      'When the builders had met eight of the Wardens and made eight bargains, they built a ninth lantern on the top of the mountain, for the one they had never met. Nobody knew its name. They only knew the mist came down from up there, and the snow, and the long nights.',
      'On the longest night they lit the eight, one by one, down the mountain, each keeper singing a verse. Then the farmer from the lowest step, who had been given the job because nobody else wanted the climb, lit the ninth, and sang a verse they made up on the spot because there wasn\'t one yet.',
      'Nothing happened for a long time. It was very cold. The farmer began to feel foolish.',
      'Then the snow beside the lantern stood up and opened its eyes, and it was an owl the size of a house. It looked down the mountain at all nine lights, and then at the farmer, and said one word, which was the farmer\'s name.',
      'Ever since, the lowest step has kept the highest light. And every Long Night, we say the names.',
    ),
    found: 'Lantern Shrine (shrine_ruins), read aloud by Sister Yew at Long Night Kindling; a copy in the Shrine Hall.',
  },
  {
    id: 'legend_old_lantern_eye',
    title: 'Old Lantern-Eye',
    kind: 'legend',
    author: 'An Orlo story, as Kesh tells it (if asked twice)',
    text: p(
      'There\'s a carp in the tarn older than the ferry. Gold, long as a skiff oar, one eye gone milky and glowing a bit, like a lantern through fog.',
      'Grandfather hooked him once. Took an hour. When he got him alongside, the fish just lay there and looked at him with the good eye. Grandfather took his hat off. Unhooked him. Said thank you. Let him go.',
      'Next spring, Grandfather\'s first cast, first fish of the year — that one goes back, always — he pulls up a little perch, and in the perch\'s mouth is a silver ring. Grandmother\'s. She\'d lost it off the dock the summer before.',
      'Grandfather said it was the carp. Grandmother said it was luck. They argued about it for thirty years.',
      'I don\'t know. I take my hat off when I see him, though.',
    ),
    found: 'Mirror Tarn (mirror_tarn), Kesh\'s float shed; Kesh tells it at 5 bonds.',
  },
] satisfies LoreDef[];
