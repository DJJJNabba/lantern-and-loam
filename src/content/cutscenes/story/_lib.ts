/**
 * Shared vocabulary of the story scenes (owner: scenes-c). Files starting with '_' are skipped by the content loader,
 * so this module only holds helpers and data the scene files and the `story` system import.
 *
 * Custom step verbs (defined by src/systems/story; unknown verbs are skipped, so every scene degrades gracefully):
 *   story.whisper  { text: string[], s?, speaker? }          Warden speech with `{player}` filled in
 *   story.vo       { lines: string[], hand?: 'ottilie'|'posy', s? }   a letter read in voice-over (paper ink overlay);
 *                                                                    a line starting with '~' is in the other hand
 *   story.ring     { rite?: 'first'|'latest'|<id>, id?, flare? }     find a Ninefold Ring lantern, add an invisible
 *                                                                    actor there (default id 'ring') and flare it
 *   story.crowd    { set: 'finale'|'ring', from?: 'south' }         stage villagers on their spots with lanterns
 *   story.wave     {}                                                lanterns lift oldest -> youngest (finale crowd)
 *   story.hollows  {}                                                floor 60: the nine hollows, awake / asleep
 *   story.credits  {}                                                the paper-scroll credits (music `credits`)
 *   story.card     { title, text, s? }                               the epilogue card (paper, centred)
 * Committers (`{ do: 'call', id }`): `story.finale_done` (post-game flags, lore page, the night ends).
 */
import type { CutsceneStep } from '@/core/apis';
import type { Condition } from '@/core/schema/common';

export type Step = CutsceneStep;

/** Scenes only trigger by themselves in real sessions (title flow, saves, co-op) or with `?story=1`. */
export const AUTO: Condition = { custom: { id: 'story.auto' } };
export const all = (...c: Condition[]): Condition => ({ all: [AUTO, ...c] });

/** Tile target (feet on the tile's lower edge), with px offsets. */
export const T = (tx: number, ty: number, dx = 0, dy = 0) => ({ tx, ty, dx, dy });
export const SPOT = (spot: string, dx = 0, dy = 0) => ({ spot, dx, dy });

/** A villager clone carrying a small lantern. */
export const lanternLight = { radius: 30, color: [1, 0.78, 0.45], intensity: 0.75, dy: -12, flicker: 0.12 };
export const villager = (npc: string, at: unknown, facing = 'up', extra: Record<string, unknown> = {}): Step =>
  ({ do: 'actor', id: npc, npc, at, facing, ...extra });

export const say = (npc: string, text: string | string[], emotion?: string): Step =>
  ({ do: 'say', npc, text, ...(emotion ? { emotion } : {}) });

/** The nine in Kindling Song order (lore.md §4.3): rite id, Warden key, lantern name. */
export const NINE = [
  { rite: 'loam', key: 'brumble', name: 'Brumble' },
  { rite: 'leaf', key: 'pekoe', name: 'Pekoe' },
  { rite: 'stream', key: 'sill', name: 'Sill' },
  { rite: 'grove', key: 'russet', name: 'Russet' },
  { rite: 'hearth', key: 'oben', name: 'Oben' },
  { rite: 'stone', key: 'dolm', name: 'Dolm' },
  { rite: 'herd', key: 'tuft', name: 'Tuft' },
  { rite: 'craft', key: 'vesper', name: 'Vesper' },
  { rite: 'moon', key: 'hush', name: 'Hush' },
] as const;

/** The Kindling Song (src/content/lore/songs.ts `song_kindling_song`, lore owner): one verse per lantern + refrain. */
export const VERSES: Record<string, [string, string]> = {
  loam: ['Toad in the furrow, asleep in the cold,', 'we leave you a row so the seed will hold.'],
  leaf: ['Monkey in the mist bush, the first bud is yours,', 'sweeten the leaf on the high green floors.'],
  stream: ['Heron in the shallows, the middle runs free,', 'bring the fish home through the reeds to me.'],
  grove: ['Fox on the long way, we leave you two,', 'open the path when the mist comes through.'],
  hearth: ["Bear by the hot spring, the spare bowl's set,", "keep the hearth drawing, we're not done yet."],
  stone: ['Badger in the deep rock, a stone for a stone,', "hold up the mountain we've made our own."],
  herd: ['Serow on the high crag, a bell for each head,', 'count the herd home and the young to bed.'],
  craft: ['Moth at the paper, a stroke for your hand,', 'keep our work crooked and long may it stand.'],
  moon: ["Owl on the summit, we've nothing to give", 'but names and a light, for as long as we live.'],
};
export const REFRAIN: [string, string] = ['Nine for the nine, and the lanterns alight —', 'light kept, light kept, through the long of the night.'];

/** Accent light per lantern (wardens.ts, rites owner). */
export const ACCENT: Record<string, [number, number, number]> = {
  loam: [1, 0.8, 0.45], leaf: [0.85, 1, 0.55], stream: [0.6, 0.85, 1], grove: [1, 0.55, 0.3], hearth: [1, 0.7, 0.35],
  stone: [0.75, 0.9, 1], herd: [0.8, 0.85, 1], craft: [1, 0.72, 0.45], moon: [0.82, 0.9, 1],
};

/** All 28 villagers, oldest first (cast.md ages; the finale's "Light kept" line-up runs oldest -> youngest, Posy last). */
export const VILLAGERS_BY_AGE = [
  'stellan', 'garrick', 'ysolde', 'oriel', 'hollis', 'maren', 'berto', 'thessaly', 'odessa', 'hale', 'bram', 'yew',
  'dorian', 'anselm', 'ilka', 'fen', 'linnet', 'sorrel', 'nessa', 'lune', 'tobin', 'kesh', 'maribel', 'sable', 'wren',
  'juno', 'pim', 'posy',
] as const;

/**
 * Finale places: `finale.1..12` inner arc, `13..28` outer arc (README_wilds_b). Posy stands nearest the lantern on the
 * inner arc's middle; the reeve beside her; the children in front where they can see.
 */
export const FINALE_PLACES: Record<string, number> = {
  posy: 6, oriel: 7, yew: 5, wren: 8, garrick: 4, ysolde: 9, hollis: 3, lune: 10, pim: 2, juno: 11, berto: 1, maribel: 12,
  stellan: 20, ilka: 19, tobin: 21, hale: 22, bram: 18, anselm: 23, linnet: 17, dorian: 24, maren: 16, sorrel: 25,
  kesh: 15, thessaly: 26, odessa: 14, nessa: 27, fen: 13, sable: 28,
};

/** The villager most tied to each lantern and what they say at the Ring the evening after it is relit. */
export const RING_LINES: Record<string, { npc: string; lines: string[]; emotion?: string }> = {
  loam: { npc: 'posy', lines: ["Brumble's. Tilly's toad.", "Fifty years she kept that one. I'd forgotten it was such a warm colour."] },
  leaf: { npc: 'posy', emotion: 'sad', lines: ["Pekoe's up. I'd know that light in my sleep. I did, most nights.", "{e:happy}Don't look at me like that. It's the cold."] },
  stream: { npc: 'kesh', lines: ['Middle\'s open, then.', 'First fish of every season goes back. Every one. I\'ll be checking.'] },
  grove: { npc: 'hollis', lines: ["The fox's eyes are lit.", "I suppose I can stop cleaning them now. ...I won't, mind."] },
  hearth: { npc: 'berto', emotion: 'happy', lines: ['Oben wakes! Spare bowls on every table, friends, and the big pot on!', 'Nobody eats alone tonight. Nobody.'] },
  stone: { npc: 'garrick', lines: ['Dolm\'s light.', 'Thirty-three years I dropped a pebble at that arch and called it luck. Felt a fool every morning. Worth it.'] },
  herd: { npc: 'bram', lines: ["Tuft's bell rang at noon. The goats heard it before I did.", 'They all looked up at once. Like they\'d been waiting to be counted.'] },
  craft: { npc: 'lune', lines: ["Vesper's light. I'll paint the new paper for it myself.", 'One stroke short, mind. That\'s the rule. I didn\'t make it.'] },
};

/** Where the ring watchers stand (kettlewick, around the crane). Speaker stands at `speak`. */
export const RING_WATCHERS: { npc: string; at: [number, number]; from: [number, number]; facing: string }[] = [
  { npc: 'posy', at: [54, 47], from: [44, 49], facing: 'up' },
  { npc: 'lune', at: [61, 44], from: [68, 44], facing: 'left' },
  { npc: 'yew', at: [60, 40], from: [57, 33], facing: 'left' },
  { npc: 'berto', at: [52, 47], from: [46, 48], facing: 'up' },
  { npc: 'wren', at: [59, 47], from: [66, 49], facing: 'up' },
  { npc: 'pim', at: [55, 48], from: [44, 50], facing: 'up' },
  { npc: 'juno', at: [58, 48], from: [64, 50], facing: 'up' },
  { npc: 'garrick', at: [61, 46], from: [68, 47], facing: 'left' },
  { npc: 'maribel', at: [50, 47], from: [44, 47], facing: 'up' },
  { npc: 'ysolde', at: [51, 41], from: [46, 36], facing: 'right' },
];
