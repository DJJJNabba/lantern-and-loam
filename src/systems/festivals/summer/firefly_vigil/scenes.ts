/**
 * The Vigil walk: a short local-theatre scene (cutscenes system) — the villager you are closest to (or courting) walks
 * the Kettle with you as far as the halfway lamp and says one quiet thing. Special lines for the courtable eight;
 * everyone else speaks by archetype with their name and yours.
 */
import type { CutsceneDef } from '@/core/apis';

/** Pages per villager: [low bond / friend, close (6+) or courting]. */
const SPECIAL: Record<string, [string[], string[]]> = {
  wren: [
    ['Walk soft. ...I count in fours. Four, eight, twelve. It keeps my hands still.', 'Mistress Lark used to say the fireflies were the tea bushes dreaming. I didn\'t believe her. I count them anyway.'],
    ['{e:blush}I\'ve lost count. Twice. That never happens.', 'It\'s you. You\'re why. — Don\'t say anything. Just walk. This part is the good part.'],
  ],
  tobin: [
    ['I\'m being quiet. Look at me being quiet. ...Forty-one. Forty-two. Ha— sorry. Shh.', 'Dad walks with Mum\'s chime in his pocket tonight. It never rings. He checks it anyway.'],
    ['{e:blush}I wanted to cast a bell that sounds like this. Like nothing. Like walking next to someone.', 'Can\'t be done, probably. I\'ll try anyway. I\'ll try for years.'],
  ],
  sorrel: [
    ['Past the last lantern, the dark\'s honest. I like it out here.', 'Fireflies eat almost nothing. They just shine and look for each other. Efficient.'],
    ['{e:blush}I don\'t walk with people. You know that.', 'So you understand what this is. Don\'t make me say it. ...Fine. I\'m glad it\'s you.'],
  ],
  ilka: [
    ['Grandad walks slower every year. I pretend I\'m slow too. He pretends he believes me.', 'Every wall I build, I think: will this still be here when someone counts fireflies over it? Good walls should be.'],
    ['{e:blush}I\'m not good at soft. You\'ve noticed.', 'But I\'d build you something that lasts. That\'s the closest I get. That\'s close, for me.'],
  ],
  kesh: [
    ['…Lake does this too. Little lights on the water. Nobody counts those.', '…I\'ll count them for you, sometime. If you want.'],
    ['{e:blush}…I walk with the lake, usually.', '…Not tonight. Tonight\'s better. …That\'s a lot of words for me. Keep them.'],
  ],
  maribel: [
    ['No noodles. No buns. Nothing hot. I\'m SO bored. ...It\'s lovely. Don\'t tell anyone I said it\'s lovely.', 'Mum used to count for Gran. Now I count for both. Fireflies don\'t mind sharing.'],
    ['{e:blush}You know I talk when I\'m nervous. I\'m not talking.', '...That\'s how you know.'],
  ],
  dorian: [
    ['In the city they\'d have catalogued every one by now. Named them. I find I don\'t want to.', 'Enough. What a word. A whole philosophy in a word.'],
    ['{e:blush}I came here for the archive, you know. I told everyone that. I told myself that.', 'I think I came for — well. A walk by a river. With someone. This one.'],
  ],
  lune: [
    ['I hood every lantern in indigo tonight. The one night I make the village darker. For them.', 'They\'re the only lanterns I didn\'t light. I think that\'s why I love them.'],
    ['{e:blush}I\'d paint this, but I\'d have to leave something out. You, probably.', 'No. I\'d leave the fireflies out. I\'d keep you.'],
  ],
};

const ARCHETYPE: Record<'child' | 'adult' | 'elder', string[][]> = {
  child: [
    ['I\'m allowed to stay up! I\'m counting. Don\'t talk, I\'ll lose it.', '...I lost it. That\'s fine. I\'ll say "enough". Grown-ups say that.'],
  ],
  adult: [
    ['Walk soft, {player}. Nobody talks much tonight. It\'s the best night for it.', 'I count for someone. Everyone does. You don\'t have to say who.'],
    ['I\'m glad it\'s you walking with me, {player}.', 'The fireflies are near and well, the old ones say. So are we. That\'s enough.'],
  ],
  elder: [
    ['I\'ve walked this bank sixty summers. The fireflies don\'t get older. I do.', 'How many? Enough, {player}. Always enough.'],
  ],
};

export function walkLines(npc: string, age: 'child' | 'adult' | 'elder', close: boolean): string[] {
  const sp = SPECIAL[npc];
  if (sp) return sp[close ? 1 : 0];
  const set = ARCHETYPE[age];
  return set[close && set.length > 1 ? 1 : 0]!;
}

/** The scene: both walk slowly from the boardwalk to the halfway lamp; fireflies; the line; a look. */
export function walkScene(npc: string, pages: string[], close: boolean): CutsceneDef {
  return {
    id: `festival.vigil_walk.${npc}`,
    steps: [
      { do: 'fade', to: 'black', s: 0.6 },
      { do: 'atmosphere', preset: 'night', s: 0.1 },
      { do: 'actor', id: 'me', player: true, at: { spot: 'river.bank', dx: 8 }, facing: 'right', hideReal: true },
      { do: 'actor', id: 'pal', npc, at: { spot: 'river.bank', dx: -10, dy: 2 }, facing: 'right', hideReal: true },
      { do: 'camera', follow: 'me' },
      { do: 'music', id: 'festival.night', fade: 2 },
      { do: 'fade', to: 'clear', s: 1 },
      { do: 'together', steps: [
        { do: 'move', actor: 'me', to: { spot: 'river.steps', dx: -40 }, pace: 'slow', find: true },
        [{ do: 'wait', s: 0.4 }, { do: 'move', actor: 'pal', to: { spot: 'river.steps', dx: -58, dy: 2 }, pace: 'slow', find: true }],
        { do: 'fx', preset: 'sparkle', at: { spot: 'river.steps', dx: -40, dy: -20 }, count: 6, repeat: 6, every: 0.6, color: 'firefly.2' },
      ] },
      { do: 'face', actor: 'pal', toward: { actor: 'me' } },
      { do: 'face', actor: 'me', toward: { actor: 'pal' } },
      { do: 'say', npc, text: pages },
      { do: 'emote', actor: 'pal', emote: close ? 'love' : 'happy', s: 1.2 },
      { do: 'wait', s: 0.8 },
      { do: 'fade', to: 'black', s: 0.8 },
    ],
  };
}
