/**
 * Lune Tarrow — talk lines. Owner: dialogue-a. Voice reference: docs/design/cast.md §Lune.
 * Soft, trailing; sentences that end "…isn't it?"; notices colour and light; names the flames she tends; night words
 * (wick, halo, gutter, ember). Nocturnal: her "good morning" is at two in the afternoon; woken before then, she is
 * gentle and barely there. She does not know the mist-reader is her sister — lines may brush it, never say it.
 * Priority ladder: see wren.ts (0 everyday · 1 weather/late · 2 choices · 3 milestones · 4 festivals · 5 lanterns · 6 birthday).
 * Her woken-up lines sit at priority 2 so they beat the weather while she is half asleep.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { beats } from './_beats';

const ID = 'lune';
const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const status = (npc: string, s: 'courting' | 'partner'): Condition => ({ custom: { id: 'npc.status', args: { npc, status: s } } });
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const COURTING = status(ID, 'courting');
const PARTNER = status(ID, 'partner');
const TAKEN: Condition = { any: ROMANCEABLE.filter((n) => n !== ID).map((n) => status(n, 'partner')) };
const FREE: Condition = { not: TAKEN };
const AFTER_RAIN: Condition = { weather: ['clear', 'cloudy'], custom: { id: 'rained_yesterday' } };
/** She is asleep until two. */
const ASLEEP: [number, number] = [360, 840];
const WAKING: [number, number] = [840, 1020];
const DUSK: [number, number] = [1020, 1290];
const ROOF: [number, number] = [1290, 1600];

type Extra = Omit<DialogueLine, 'text' | 'when'>;
type Choice = NonNullable<DialogueLine['choices']>[number];
const line = (when: Condition | undefined, text: string[], extra: Extra = {}): DialogueLine => (when ? { text, when, ...extra } : { text, ...extra });
const say = (when: Condition | undefined, ...text: string[]): DialogueLine => line(when, text);
const now = (when: Condition, ...text: string[]): DialogueLine => line(when, text, { priority: 1 });
const once = (when: Condition | undefined, ...text: string[]): DialogueLine => line(when, text, { once: true });
const big = (priority: number, when: Condition, ...text: string[]): DialogueLine => line(when, text, { priority });
const news = (when: Condition, ...text: string[]): DialogueLine => line(when, text, { priority: 3, once: true });
const lit = (rite: string, ...text: string[]): DialogueLine => line({ flag: `rite.${rite}` }, text, { priority: 5, once: true });
const fest = (season: Condition['season'], day: number, ...text: string[]): DialogueLine => line({ season, day }, text, { priority: 4 });
const ask = (when: Condition, text: string[], choices: Choice[]): DialogueLine => line(when, text, { priority: 2, once: true, choices });
const opt = (text: string, friendship: number, ...reply: string[]): Choice => ({ text, reply, friendship });

const lines: DialogueLine[] = [
  ...beats('lune'),
  // ---- woken before two (she sleeps through the morning)
  big(2, { time: ASLEEP }, "Mm…? Is it dusk? …It isn't dusk. The light's all wrong. Too white.", "…Come back when the sky goes amber. I'll be real then."),
  big(2, { time: ASLEEP }, "…Oh. Hello. I was dreaming about a lantern that wouldn't catch. You're nicer than the lantern."),
  big(2, { time: ASLEEP, ...H(4) }, "{e:sad}You woke me. …No, it's all right. It's just — very bright, your morning. Isn't it?"),
  big(2, { time: ASLEEP, ...H(7) }, "{e:happy}…Mm. It's you. Then I don't mind. Tell me the morning. What colour was it?"),

  // ---- bonds 0–2
  say(H(0, 2), "Good morning. …I know it's evening. It's my morning. Isn't it lovely, having two?"),
  say(H(0, 2), "You're the new farmer. From the lowest step. I can see your window from my roof. …It's a nice yellow."),
  say(H(0, 2), "Mind the pole, it's lit. The little flame at the top. She doesn't bite. She's only curious."),
  say(H(0, 2), "I'm Lune. I light the lanterns. That's the whole job. It's a good whole job, isn't it?"),
  say(H(0, 2), "Forty-one lanterns in Kettlewick. Forty-two, with the one on the road. …I know them all by their flicker."),
  say(H(0, 2), "Paint on my jaw? …What colour today? I never know till someone tells me."),
  say(H(0, 2), "Oil can, wick satchel, pole. And dusk. Dusk is the important tool. I can't carry it, but it comes."),
  say({ ...H(0, 2), map: 'int.lamp_loft' }, "This is the loft. Mind the paper. Everything's drying. The faces especially. They take longest."),

  // ---- bonds 3–5
  say(H(3, 5), "That lantern by the bridge is Old Persimmon. She gutters in wind. Always has. Drama queen."),
  say(H(3, 5), "The one by the Pantry is Biscuit. Small, round, steady. Odessa doesn't know she's called that. …Don't tell."),
  say(H(3, 5), "Tobin asked if I'm afraid of the dark. I said no, I'm its colleague. He laughed so loud a wick went out."),
  say(H(3, 5), "I paint the faces of people who left on the lantern paper. So they're still on the round. …Do you mind that?"),
  say(H(3, 5), "Never a scorched hand. Never a wick cut wrong. People think I drift. I do. But not with fire."),
  say(H(3, 5), "Bram sings to his goats at dusk. It comes all the way down the mountain. I time my round to it."),
  say(H(3, 5), "Saturdays I go to Nessa's at four. She brings me the world in a satchel. I give her the village from the roof."),
  say(H(3, 5), "Wren times my tea. I let it go cold anyway. We have an understanding. It's a very quiet one."),
  say(H(3, 5), "Ember, gutter, halo, wick. I like words that are also lights. …Isn't it strange how few there are?"),
  say(H(3, 5), "The pole's called a tarrow. Same as us. Tarrows have lit Kettlewick a long time. …I'm the last one, now."),

  // ---- bonds 6–8
  say(H(6, 8), "I'm starting to forget whose nose is whose. The faces on the paper. …That's the frightening part, isn't it?"),
  say(H(6, 8), "The head post on the Switchback… I light it for my sister. Corra. Every night. Nine years.", "I've never said that out loud. It feels heavier now. Better."),
  say(H(6, 8), "Sometimes I think the people who leave are happier. Then I light another lantern and stop thinking."),
  say(H(6, 8), "This house was my great-aunt Amsel's. She kept the Craft lantern. There's an attic. …I haven't opened it."),
  say(H(6, 8), "The mist-reader watches me light the bridge post. I'm not frightened. I'm — familiar? That's strange."),
  say(H(6, 8), "You walk the round sometimes, behind me, at a distance. …I know. I like it. You can come closer."),
  say({ ...H(6, 8), ...FREE }, "I've started a lantern for your door. Just a small one. On my round. …If that's all right?"),
  say({ ...H(6, 8), ...FREE }, "{e:blush}I only paint people I'm afraid of losing. …I keep drawing your hands. I don't know what that means."),

  // ---- bonds 9–10
  say(H(9), "I said it to her. 'You're late. I kept the lantern lit.' …I'm still angry. I'm still lighting it. Both."),
  say(H(9), "I painted you laughing. Not leaving. Laughing. It's the first face on my paper that's here."),
  say(H(9), "{e:happy}I used to have two mornings. Now I have three. Dusk, and the other one, and you. Isn't that greedy?"),
  say(H(9), "When I light the head post now, I'm not only waiting. I'm — welcoming. Does that make sense? It does to the flame."),
  say(H(9), "You've learned the names of all the lanterns. Even Biscuit. Nobody learns Biscuit. …I love you for Biscuit."),

  // ---- spring
  say({ season: 'spring' }, "Mistbloom. Dusk comes a little later every day. I measure it in wicks. Three minutes a week. A wick a week."),
  say({ season: 'spring' }, "Spring rain on the lantern paper makes the colours run. Blue into gold. It's a mess. It's beautiful."),
  say({ season: 'spring' }, "I'm painting blossom lanterns for the viewing. Pink and white. I always leave one petal unfinished. For Vesper."),
  say({ season: 'spring' }, "The frogs start at dusk in spring. Right when I light the square. Like they're applauding. Aren't they sweet?"),
  say({ season: 'spring', ...H(3) }, "Saturdays at Nessa's loft. She's got six empty shelves. I sit under them and tell her the roofs."),
  say({ season: 'spring', ...H(5) }, "Spring nights are the softest. Not warm. Soft. Like the air's been washed and not quite dried."),
  // ---- summer
  say({ season: 'summer' }, "Highsun. My round starts so late now. Half past seven. I watch the river an hour first. It turns copper."),
  say({ season: 'summer' }, "Fireflies on the roof. They sit on the chimney like little lanterns nobody has to light. I'm jealous. A bit."),
  say({ season: 'summer' }, "Short nights in summer. I barely get to the roof before the east goes grey. It feels like being hurried."),
  say({ season: 'summer' }, "Moths everywhere. Big ones, amber ones. They love the wicks. I shoo them gently. They come back. Loyal."),
  say({ season: 'summer', ...H(3) }, "Firefly Vigil soon. The one night all the lanterns go dim. I hood them in indigo. They look like they're sleeping."),
  say({ season: 'summer', ...H(6) }, "Summer stars from the roof. Linnet names them. I name them back, differently. We've never agreed on one."),
  // ---- autumn
  say({ season: 'autumn' }, "Lanternfall. My season. Everyone makes a lantern. Everyone. Even Hale. His is square. I love it."),
  say({ season: 'autumn' }, "Dusk is earlier and earlier. My round's at six now. More night for me. Isn't it generous, autumn?"),
  say({ season: 'autumn' }, "Leaves in the lantern hoods. They catch and smoke. I pick them out with the hook. Every post. Every night."),
  say({ season: 'autumn' }, "I'm repainting the faded lantern papers before the festival. Forty-two. My hands are every colour."),
  say({ season: 'autumn', ...H(4) }, "On Lanternfall I float a lantern with Corra's face on it. Every year. The river takes it somewhere. …Maybe to her."),
  say({ season: 'autumn', ...H(6) }, "Autumn smoke and lamp oil and wet leaves. If I could paint a smell it would be this one."),
  // ---- winter
  say({ season: 'winter' }, "Stillsnow. Round at five. Then I paint all night by the window. The snow lights the paper from outside."),
  say({ season: 'winter' }, "Winter oil goes thick. I warm the can inside my coat. Over my heart. The flames like it better."),
  say({ season: 'winter' }, "The long nights are mine. People say they're dark. They're not. They're lit. Forty-two times."),
  say({ season: 'winter' }, "Snow on a lit lantern. The flakes go gold as they pass the glass. Then white again. Like a thought."),
  say({ season: 'winter', ...H(3) }, "My birthday's at the start of Stillsnow. Nessa always brings me something from the road. Last year, a blue stone."),
  say({ season: 'winter', ...H(5) }, "The winters they cut the round to save oil — I lit the head post anyway. Every winter. Only that one. For her."),

  // ---- weather
  now({ weather: 'rain' }, "Rain. The round starts at six. I hood every flame with my hand while it catches. Wet fingers, warm palm."),
  now({ weather: 'rain' }, "Rain on the lantern glass makes every flame look like it's crying. Happy crying. Isn't it?"),
  now({ weather: 'rain', ...H(3) }, "{e:surprised}You're soaked. Come under my hood — there's room. Mostly. Your elbow's out. That's all right."),
  now({ weather: 'storm' }, "Storm. The posts sway. I check every one twice. Old Persimmon went out three times. She loves the attention."),
  now({ weather: 'storm' }, "Thunder is very rude to flames. It makes them jump. I talk to them through it. 'Steady. Steady.'"),
  now({ weather: 'mist' }, "Mist. Every lantern gets a halo. The whole village looks like it's remembering something. …Isn't it?"),
  now({ weather: 'mist' }, "Mist means she's breathing out. The Grandmother. I light early on mist days. Five o'clock. So nobody's lost."),
  now({ weather: 'mist', ...H(4) }, "Mistmotes come to the lanterns in fog. Sparks from lights that went out, looking for home. …I let them stay."),
  now({ weather: 'mist', ...H(6) }, "On the upper bridge in mist I stand until eleven. Sometimes someone stands at the far end. …Masked.", "She never comes closer. I never go closer. We just — keep each other company. Isn't that odd?"),
  now({ weather: 'snow' }, "Snow. Round at half four. The flames look so small and brave against it. I'm proud of every one."),
  now({ weather: 'snow' }, "Tobin cleared the square for my round. He always does. He leaves a path to each post. Like a map."),
  now({ weather: 'wind' }, "Wind tonight. Old Persimmon will gutter. She always does. I'll relight her four times and she'll sulk."),
  now({ weather: 'wind' }, "Wind. Tobin's chimes under all my lanterns are talking at once. Lights and bells. We're a very loud club."),
  now(AFTER_RAIN, "First dry dusk after rain. Every lantern glass is clean. They're all showing off. Look at Biscuit."),
  now(AFTER_RAIN, "Clear after rain. The puddles hold the lanterns upside down. Twice as many. Eighty-four. Isn't it lovely?"),

  // ---- hours and places
  now({ time: WAKING }, "Good morning! …It's two o'clock. My morning. Tea. Cold, from yesterday. Don't tell Wren."),
  say({ map: 'int.lamp_loft', time: WAKING }, "Painting. Lantern paper. This one's a moth. I've left one wing unfinished. That's for Vesper. …It's a rule."),
  say({ map: 'kettlewick', time: DUSK }, "The round. Square first — that's Pennywhistle — then the upper bridge, then Biscuit, then the road. Walk with me?"),
  say({ map: 'kettlewick', time: DUSK }, "I touch each little lantern in the Ring and say its Warden's name. Lit or not. Brumble, Pekoe, Sill… It's polite."),
  say({ map: 'terrace_road', time: DUSK }, "The head post. Last on the round. …I don't name this one. Not out loud."),
  say({ map: 'kettlewick', time: ROOF }, "The roof. Half nine till half one. You can see every lantern from here. Count them with me? Not the dark ones."),
  now({ time: ROOF }, "Late, isn't it? It's lovely late. Everyone's windows going out one by one, and the lanterns staying."),
  now({ time: ROOF, weather: ['rain', 'storm'] }, "You're out in this? At this hour? …Come up to the loft. There's a stove. And a blanket with moths on it."),
  now({ time: [1440, 1600] }, "After midnight. The village belongs to me and the owls and — tonight — you. Isn't it a nice village like this?"),

  // ---- days of the week
  say({ dayOfWeek: 5, season: ['spring', 'autumn'], time: [900, 1080] }, "Saturday. Nessa's loft at four. She'll tell me the road and I'll tell her the roofs. A fair trade."),
  say({ dayOfWeek: 6, map: 'shrine_ruins' }, "Sunday. Painting in the ruined hall with Sister Yew. She blesses my oil. The flames sit up straighter."),
  say({ dayOfWeek: 2, map: 'kettlewick', time: DUSK }, "Wednesday. Tobin walks the first half of the round with me. Carries the oil. Talks the whole way. I love it."),
  say({ dayOfWeek: [1, 5] }, "Fen's cart day. They sell me wicks. Lowland wicks. They burn too fast. I buy them anyway. Fen likes the visit."),

  // ---- festivals
  fest('spring', 12, "First Flush tomorrow. Wren won't sleep. I'll light her window lantern extra early. So she has something to look at."),
  fest('spring', 25, "Blossom viewing tomorrow. I've painted thirty lanterns with petals on. One petal missing on each. For Vesper."),
  fest('summer', 10, "Paddy Splash tomorrow. I'll sleep through most of it. I'll wake for the end. The end is muddier."),
  fest('summer', 26, "Firefly Vigil tomorrow. I hood every lantern in indigo. The one night I make the village darker. For the fireflies."),
  fest('autumn', 13, "Harvest Table tomorrow. I'll come at dusk, when the table's half eaten. That's the cosiest part."),
  fest('autumn', 27, "Lanternfall tomorrow. I teach everyone to make a lantern in the afternoon. Hale's will be square. It always is."),
  fest('autumn', 28, "Lanternfall. My favourite night. Every light going down the river at once. Tell them we're here."),
  fest('winter', 11, "Steam and Snow tomorrow. Ice lanterns along the paths. Candles in hollow ice. I've made sixty. My hands are blue."),
  fest('winter', 27, "Long Night tomorrow. Everyone follows my round. Every lantern in the village. I'll be so happy I won't speak."),
  fest('winter', 28, "Long Night. Light kept. Light kept. I'll say it forty-two times tonight. …Forty-three, if you want one."),
  big(6, { season: 'winter', day: 2 }, "It's my birthday. Twenty-eight. I woke at two and someone had left a candle lit on my step.", "{e:happy}I don't know who. I didn't blow it out. It's still burning. Isn't that the best present?"),
  big(4, { season: 'spring', day: 2 }, "Nessa's birthday tomorrow. I've painted her a lantern with the whole Switchback on it.", "Every bend. Every step she counts."),

  // ---- the village
  say(undefined, "Tobin's the loudest person I love. I told him. He laughed so loud a lantern went out. I relit it. Ha."),
  say(undefined, "Nessa brings me the world in a satchel. I give her the village from the roof. It's a fair trade."),
  say(undefined, "Sister Yew blesses my oil. I don't know if it does anything. It makes the flames sit up straighter."),
  say(undefined, "Linnet and I talk across the square at night. She's on the school roof. I'm on mine. We shout constellations."),
  say(undefined, "Wren brought me a fresh pot. Timed. I let it go cold, slowly, all evening. It tasted of the whole dusk."),
  say(H(2), "Maribel leaves the end of the pot on my step at midnight. 'Whatever's Left, Cold.' My favourite meal."),
  say(H(2), "Kesh can see the lower bridge lantern from the tarn, on the water. So I light it a little brighter. He knows."),
  say(H(3), "Granny Posy looks at me sometimes like she's seeing someone else. Then she gives me a biscuit. …I don't ask."),
  say(H(3), "Hale made my pole hook. Thirty years ago, for Aunt Amsel. It's never bent. He says 'Hrm' when I thank him."),
  say(H(3), "Dorian reads on the Archive steps till I light the post. Then he watches the flame and forgets his page."),
  say(H(4), "Juno caught a moth that glows. She showed me and let it go. She said it was 'on its way somewhere'. Clever girl."),
  say(H(4), "Sorrel's guide has my paintings in it. I give the mushrooms eyelashes. She takes them off. I put them back."),
  say(H(5), "Hollis leaves bread out for someone in Cedarhush. On mist days. Very dry bread. She thinks no one knows."),

  // ---- the lanterns
  say({ notFlag: 'rite.craft' }, "The Craft lantern hangs in Whisperstalk. In tatters. It's meant to be repainted every year. By — by us. Tarrows."),
  say({ notFlag: 'rite.craft', ...H(4) }, "Aunt Amsel painted the Craft lantern every spring till she died. I was eleven. Nobody's touched it since. …Not even me."),
  lit('loam', "One of the little Ring lanterns lit by itself tonight. Brumble's. I touched it and it was warm. I cried. Just a bit."),
  lit('leaf', "Pekoe's lantern in the Ring. Two lit now. My round's a little longer. I found I was humming."),
  lit('stream', "Sill's awake. The lower bridge lantern reflects all the way to the bend now. The water's so clear."),
  lit('grove', "The spirit paths. Russet. Lights in the mist, drawn like someone walking with a candle. …Isn't it lovely?", "Your grandmother's map has a little lantern marked in the Glade. Not one of the nine. I've wondered for years."),
  lit('hearth', "Oben's ember in the Ring. Honey-coloured. The warmest flame on the round. I hold my hands over it on cold nights."),
  lit('stone', "Dolm's lantern in the Ring is silver-white. Like starlight in a cup. Garrick came to look at it. He took his hat off."),
  lit('herd', "Tuft's wind-bell rings when the lantern's lit and the wind blows.", "I can hear it from my roof. Faint. Like a goat dreaming."),
  lit('craft', "Vesper. The moth. Aunt Amsel's lantern is whole again.", "{e:sad}I opened the attic today. Her brushes. Her paints. A lantern half-painted, with a gap left. …For me, I think."),
  lit('moon', "All nine. I touched every one in the Ring and said every name. My round has never been this long.", "{e:happy}The village is so bright I can see colours at midnight. Isn't it — oh. It is. It is."),
  say({ flag: 'rite.craft', ...H(3) }, "I'm repainting the Craft lantern every spring now. Like Aunt Amsel. One stroke left unfinished. Always."),
  say({ flag: 'rite.grove', weather: 'mist', ...H(6) }, "The spirit paths lead to the Glade now. There's a little lantern there. On your gran's map. …Will you come with me?"),

  // ---- your grandmother
  say(H(2), "Mistress Lark walked up the Switchback every dusk to touch the Ring. Every cold lantern. I lit the posts round her."),
  say(H(4), "She told me lanterns are for whoever's still out there. Not for us. For them. …I think about that every night."),
  say(H(6), "The winter after Corra left, your gran walked my whole round with me. Every post. She was so slow.", "{e:sad}I didn't mind. It was the first winter I didn't feel like the last light on the mountain."),

  // ---- you
  news({ skill: { id: 'farming', min: 4 } }, "Your farm's windows are lit later and later. I see them from the roof. You're working hard. …Or you're reading."),
  news({ skill: { id: 'farming', min: 8 } }, "{farm} glows at dusk now. Lanterns on every step. From my roof it looks like a little Kettlewick. A cousin."),
  news({ skill: { id: 'delving', min: 5 } }, "You've been deep. You smell of the Stair — stone and old smoke. Take a light. Two lights. Promise?"),
  news({ year: 2 }, "A whole year of your window in my view. It's on my round now, in my head. I check it's lit. It always is."),

  // ---- once
  once(H(1), "The smudge on my jaw is blue today. Isn't it? Cobalt. I was painting a night sky. It got on me. Nights do."),
  once(H(2), "I named my pole's flame Pip. She's tiny. She's been alight for six years. Never out. Not once."),
  once(H(2), "I eat breakfast at midnight. Rice and pickles on the roof. Breakfast food at breakfast time is far too bright."),
  once(H(3), "I can't sleep in silence. I need a lantern ticking. Oil hisses, you know, if you listen. Very softly."),
  once(H(3), "My hair went silver at nineteen. Overnight, Mum said. I don't remember a night. I remember a winter."),
  once(H(4), "I've never once seen a sunrise on purpose. Only by accident, from the roof. I always say sorry to it."),
  once(H(4), "I talk to the lanterns. Everyone knows. What nobody knows is that some of them answer. Flickering. In threes."),
  once(H(5), "There's a lantern paper I repaint every year. A girl with the same silver hair. …My sister."),
  once(H(5), "Corra used to do the round with me. She sang flat. Every night. I've never sung on the round since. …Too quiet."),
  once(H(6), "Your gran's old route map. I keep it under my pillow. It has a lantern on it nobody else remembers."),
  once(H(6), "I leave a gap in every lantern I paint. A petal. A stroke. People think it's a mistake. It's a door."),
  once({ ...H(7), ...FREE }, "I painted your window from the roof. Just the window. The light in it. It's on my wall. …I look at it."),
  once(H(7), "Posy knew Corra. Posy watches the mist-reader's walk sometimes. Then looks at me. …Do you think Posy knows something?"),
  once(H(3), "Tobin's chimes hang under nine of my lanterns. When the wind comes, it's light and sound together. We planned it."),
  once(H(8), "If my sister came home tomorrow I don't know if I'd hug her or shout. …I'd light the post first. Then decide."),

  // ---- choices
  ask(H(1), ["Which do you like more — the moment a lantern catches, or the moment after, when it settles?"], [
    opt('When it catches.', 15, "The catch. The little jump. Yes. It's like a held breath letting go. …You're a beginning person."),
    opt('When it settles.', 20, "{e:happy}When it settles. Yes. When it decides to stay. …That's my favourite too."),
  ]),
  ask(H(2), ["Old Persimmon keeps guttering. I could trim the wick shorter. But then she'd be dimmer. …What would you do?"], [
    opt('Shorter. Steadier.', 10, "Steadier. Sensible. …She'd sulk, though. A steady sulk."),
    opt('Shield her from wind.', 20, "A little hood! On the wind side! Oh — Tobin could make it. Why didn't I think of that?"),
    opt('Let her gutter.', 15, "{e:happy}Let her be dramatic. Yes. Some lanterns need to flicker to feel alive. …Me too."),
  ]),
  ask(H(3), ["Is it silly to keep lighting a lantern for someone who might never see it?"], [
    opt('Not silly at all.', 20, "Not silly. …Thank you. You said it like you meant it. People usually say it like a pat."),
    opt('It lights the road anyway.', 25, "{e:surprised}It does, doesn't it. Nessa uses it in mist. Travellers do. …It's not only hers. Oh."),
    opt('A little. Keep going.', 15, "A little silly. Yes. Most lovely things are. I will keep going."),
  ]),
  ask(H(4), ["If you could paint one face on the round, so it was never forgotten — whose?"], [
    opt('My grandmother.', 25, "{e:sad}Mistress Lark. Yes. I'll paint her with her hat. The big straw one. …For the head post, I think."),
    opt('Yours.', 20, "{e:blush}Mine? I'm — here. I'm not going anywhere. …Isn't it strange, being asked."),
    opt('Nobody. Remember them.', 10, "Remember them without paper. …I wish I trusted myself that much. I'm trying."),
  ]),
  ask(H(6), ["If Corra came back, angry or sorry — would I be allowed to be angry too?"], [
    opt('Angry and glad.', 25, "Both. …Angry and glad. Like a lantern in rain. Yes. I can do both."),
    opt('Only glad.', 10, "Only glad. …That's what I'd want to feel. I don't think I'll manage it."),
    opt('Angry first.', 15, "Angry first. Then the rest. …That's honest. That's very honest."),
  ]),
  ask({ ...H(7), ...FREE }, ["Would you mind if I added your farm to my round? Just a little lantern. By your door."], [
    opt('Please do.', 25, "{e:happy}Then I'll come at dusk. And maybe stay for tea. At midnight. If that's — yes. Good."),
    opt('I will light it myself.', 15, "You'll light it yourself. …Then I'll come and check you did it right. Every night."),
  ]),

  // ---- courting
  say(COURTING, "I added your door to my round. Forty-three. It's my favourite. Don't tell Biscuit."),
  say(COURTING, "Tea at midnight again? I've brought it cold. You can warm yours. I like watching you wince."),
  say(COURTING, "I painted you laughing. Not leaving. I've never painted someone here before. …It's on my wall."),
  say(COURTING, "Tobin says I'm glowing. I said that's the pole. He said 'Your pole doesn't hum.' …Was I humming?"),
  say(COURTING, "When I reach your lantern I slow down. Every night. My round's three minutes longer now. All for you."),
  say(COURTING, "{e:blush}You stayed on the roof till half one. You've never seen my whole night before. Did you like it?"),
  say(COURTING, "Nessa said 'Finally.' Then she counted the steps from my loft to your farm. Four thousand and something."),
  say(COURTING, "Sister Yew blessed my oil and then looked at me and said 'Ah.' Just 'Ah.' She knows everything."),
  say(COURTING, "I'm learning your morning. I stayed awake till seven once. The light was so loud. You were in it. Worth it."),
  say(COURTING, "I left a gap in your lantern. A stroke. For Vesper. …And so there's room for us to keep adding."),
  say(COURTING, "The head post — I still light it for her. But tonight I lit it and thought of you, too. Is that all right?"),
  say(COURTING, "You smell of soil and daylight. I don't have much daylight. I'm borrowing yours."),

  // ---- partnered
  say(PARTNER, "The farm lanterns light themselves at dusk. — It's me. It's always me. I like you thinking it's magic."),
  say(PARTNER, "Midnight breakfast! Rice, pickles, cold tea, you half asleep. My favourite meal of the whole day."),
  say(PARTNER, "I still walk the round. You can come. You know every name now. Even Pip. Pip likes you."),
  say(PARTNER, "I sleep till two. You're up at six. We meet in the middle. The middle's very good."),
  say(PARTNER, "I painted the farmhouse on a lantern. Every window lit. One stroke missing. That's where you're standing."),
  say(PARTNER, "You left a candle burning for me on the step. I didn't blow it out. It burned till dawn. I watched it."),
  say(PARTNER, "Our roof's lower than my loft. You can see the farm lanterns and the village from it. Both. Two villages."),
  say(PARTNER, "{e:happy}I came home at two in the morning and you'd left the kettle warm. Isn't that the kindest light?"),
  say(PARTNER, "Some mornings I wake at noon by accident just to see you in it. Then I go back to sleep. Very happy."),
  say(PARTNER, "Tobin hung a chime on our porch. When the wind comes, and my lanterns are lit — light and bell. Home."),
  say(PARTNER, "I've stopped painting faces of people who left. I paint people who stay now. There are so many."),
  say(PARTNER, "When I light the head post, I come home after. I never used to have an after. Now there's you."),

  // ---- partnered with someone else
  line(TAKEN, ["I heard. …Oh, I'm glad. Truly. I'll paint you both on a lantern for the round. Laughing.", "Not leaving. Laughing. I only do that for people who stay."], { once: true, priority: 3 }),
  say(TAKEN, "Your windows are lit late, two shadows. I see them from the roof. It's a very nice light."),
  say(TAKEN, "How is everyone? Happy? Good. I'll keep your lantern bright on the round. Both of you."),
];

export default {
  id: ID,
  intro: [
    "Good morning. …Oh, I know it's evening. It's my morning. I've only just got up. Isn't it lovely, having two?",
    "I'm Lune. I light the lanterns. Forty-one in the village, and one on the road. Every dusk. Never missed one.",
    "You're the farmer from the lowest step. I've seen your window from my roof. It's lit later than anyone's. …I like that.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}Oh — {item}. Oh. Look at it in the lamplight. Isn't it — isn't it?",
      "{e:happy}{item}! The flames will love this. I'll tell them it's from you.",
      "{e:happy}You found me {item}. I'm going to hold it up to every lantern on the round. Every single one.",
      "{e:surprised}{item}… I don't have this colour. I've never had this colour. Thank you.",
    ],
    like: [
      "{item}. That's lovely. Thank you. Isn't it nice, being given things at dusk?",
      "{e:happy}{item}! I'll keep it by the paint table. It'll catch the light.",
      "Oh, {item}. Thank you. I'll think of you on the round.",
      "{item}. Mm. That's kind. That's very kind.",
    ],
    neutral: [
      "{item}. Thank you. …I'll find a place for it. A shelf with a candle near.",
      "Oh. {item}. Thank you. …What colour would you call it?",
      "Thank you. {item}. I'll keep it somewhere it can see out the window.",
      "{item}. That's — thank you. Isn't it nice to be thought of?",
    ],
    dislike: [
      "{item}. It's — very loud. Sorry. My ears are night ears.",
      "{e:sad}Breakfast? Oh — I sleep through breakfast. Thank you, though.",
      "{item}. Hm. Not really mine. Nessa might like it. She likes everything salty.",
      "{e:sad}That's kind. It's just — not for me. Thank you for thinking of me.",
    ],
    hate: [
      "{e:sad}Broken lantern glass. …Someone's light went out. I can't hold this.",
      "{e:angry}Soot. Slag. That's what's left when a fire dies badly. Please take it away.",
      "{e:angry}{item}. No. Not near the paper. Not near the flames. Please.",
      "{e:sad}I — no. I'm sorry. I can't. It feels like the dark.",
    ],
    birthday: [
      "{e:surprised}For my birthday? Oh. I'm going to light a lantern for this. A new one.",
      "{e:happy}You remembered! The first day of my winter. Thank you.",
      "{e:blush}Birthday presents at dusk are the best kind. They glow. Isn't it?",
      "{e:happy}Twenty-eight and someone brought me a light. Well — a gift. It feels like a light.",
    ],
  },
} satisfies DialogueDef;
