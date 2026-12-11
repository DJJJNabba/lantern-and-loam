/**
 * Almanac + Archive data tables (owner: skills agent / system `almanac`): goods pages, milestone rewards, bestiary
 * tiers, fallback festival calendar, Archive rewards. Every reward item id is checked by almanac.test.ts against
 * the real item content; unknown ids are skipped at runtime (never crash).
 */
import type { Reward } from '@/core/schema';
import type { ItemDef } from '@/core/schema';
import type { Season } from '@/core/types';

export interface GoodsPage {
  id: string;
  title: string;
  /** Icon sprite candidates for the page chip. */
  icon: string[];
  match(def: ItemDef): boolean;
  /** Short line under the page title. */
  blurb: string;
}

const tags = (d: ItemDef) => d.tags ?? [];
const junk = (d: ItemDef) => tags(d).includes('junk');

export const GOODS_PAGES: GoodsPage[] = [
  { id: 'crops', title: 'Crops', icon: ['item.radish', 'ui.icon.leaf'], blurb: 'Everything grown in soil, paddy or bush.',
    match: (d) => !junk(d) && (d.category === 'crop' || d.category === 'flower' || tags(d).includes('tea_leaf')) },
  { id: 'forage', title: 'Forage', icon: ['item.fiddlehead', 'ui.icon.leaf'], blurb: 'Gifts of the woods, the banks and the mist.',
    match: (d) => !junk(d) && d.category === 'forage' },
  { id: 'fish', title: 'Fish', icon: ['ui.icon.fish'], blurb: 'Every fin in the Hushwater and its pools.',
    match: (d) => !junk(d) && d.category === 'fish' },
  { id: 'artisan', title: 'Artisan', icon: ['item.pickles', 'item.honey', 'ui.icon.craft'], blurb: 'Crocks, casks, teas and the fold\'s good things.',
    match: (d) => !junk(d) && !tags(d).includes('tea_leaf') && (d.category === 'artisan' || d.category === 'tea' || d.category === 'animal_product') },
  { id: 'dishes', title: 'Dishes', icon: ['item.morning_rice_bowl', 'item.steamed_rice', 'ui.icon.gift'], blurb: 'What you have cooked and brewed yourself.',
    match: (d) => d.category === 'cooked' && (tags(d).includes('dish') || tags(d).includes('brew')) },
  { id: 'minerals', title: 'Minerals', icon: ['item.loam_agate', 'item.copper_ore', 'ui.icon.hammer'], blurb: 'Stones and gems of the Hollow Stair.',
    match: (d) => tags(d).includes('archive.minerals') || d.category === 'gem' || d.category === 'mineral' },
  { id: 'relics', title: 'Relics', icon: ['item.relic_wick_trimmer', 'ui.icon.key'], blurb: 'What the builders left behind.',
    match: (d) => tags(d).includes('relic') },
];

/** Completion thresholds that pay out (percent). */
export const MILESTONES = [25, 50, 75, 100] as const;

/** page -> threshold -> rewards (mailed to every player as a letter from Dorian). */
export const MILESTONE_REWARDS: Record<string, Record<number, Reward[]>> = {
  crops: {
    25: [{ type: 'item', id: 'loam_fertilizer', qty: 10 }],
    50: [{ type: 'item', id: 'quickroot_tonic', qty: 5 }, { type: 'money', amount: 300 }],
    75: [{ type: 'item', id: 'rich_loam', qty: 10 }, { type: 'item', id: 'deep_dew_moss', qty: 5 }],
    100: [{ type: 'item', id: 'charm_seed_knot', qty: 1 }, { type: 'money', amount: 2000 }],
  },
  forage: {
    25: [{ type: 'item', id: 'hardwood', qty: 10 }],
    50: [{ type: 'item', id: 'tapper', qty: 2 }],
    75: [{ type: 'item', id: 'mushroom_log', qty: 2 }, { type: 'money', amount: 500 }],
    100: [{ type: 'item', id: 'charm_cedar_token', qty: 1 }, { type: 'item', id: 'brass_tapper', qty: 2 }],
  },
  fish: {
    25: [{ type: 'item', id: 'root_bait', qty: 20 }, { type: 'item', id: 'cork_float', qty: 1 }],
    50: [{ type: 'item', id: 'fish_trap', qty: 2 }, { type: 'item', id: 'brass_spinner', qty: 1 }],
    75: [{ type: 'item', id: 'charm_float_bead', qty: 1 }, { type: 'money', amount: 800 }],
    100: [{ type: 'item', id: 'red_cord_knot', qty: 1 }, { type: 'money', amount: 2500 }],
  },
  artisan: {
    25: [{ type: 'item', id: 'preserves_pot', qty: 1 }],
    50: [{ type: 'item', id: 'miso_vat', qty: 1 }],
    75: [{ type: 'item', id: 'fermenting_cask', qty: 2 }],
    100: [{ type: 'money', amount: 5000 }, { type: 'item', id: 'gold_bar', qty: 5 }],
  },
  dishes: {
    25: [{ type: 'item', id: 'butter_tea', qty: 3 }],
    50: [{ type: 'item', id: 'kettle_buns', qty: 8 }],
    75: [{ type: 'item', id: 'hearth_squash_soup', qty: 5 }, { type: 'money', amount: 1000 }],
    100: [{ type: 'item', id: 'long_night_soup', qty: 6 }, { type: 'money', amount: 3000 }],
  },
  minerals: {
    25: [{ type: 'item', id: 'stone_egg', qty: 5 }],
    50: [{ type: 'item', id: 'mist_egg', qty: 3 }, { type: 'item', id: 'coal', qty: 20 }],
    75: [{ type: 'item', id: 'charm_lodestone', qty: 1 }],
    100: [{ type: 'item', id: 'charm_ore_bead', qty: 1 }, { type: 'item', id: 'gold_bar', qty: 5 }],
  },
  relics: {
    25: [{ type: 'money', amount: 400 }],
    50: [{ type: 'item', id: 'charm_relic_thread', qty: 1 }],
    75: [{ type: 'item', id: 'mistglass', qty: 5 }, { type: 'money', amount: 1000 }],
    100: [{ type: 'money', amount: 4000 }, { type: 'item', id: 'silver_bar', qty: 10 }],
  },
};

/** Bestiary: what a monster page reveals after this many are defeated (farm-wide). */
export const BESTIARY_TIERS = [
  { at: 1, reveals: 'name, look and home floors' },
  { at: 10, reveals: 'lore' },
  { at: 50, reveals: 'what it drops' },
] as const;

/** Festival days used by the calendar when no FestivalDef content exists (docs/design/lore.md §8.2). */
export const FALLBACK_FESTIVALS: { id: string; name: string; season: Season; day: number }[] = [
  { id: 'first_flush', name: 'First Flush', season: 'spring', day: 13 },
  { id: 'mistblossom_viewing', name: 'Mistblossom Viewing', season: 'spring', day: 26 },
  { id: 'paddy_splash', name: 'Paddy Splash', season: 'summer', day: 11 },
  { id: 'firefly_vigil', name: 'Firefly Vigil', season: 'summer', day: 27 },
  { id: 'harvest_table', name: 'Harvest Table', season: 'autumn', day: 14 },
  { id: 'lanternfall', name: 'Lanternfall', season: 'autumn', day: 28 },
  { id: 'steam_snow_fair', name: 'Steam & Snow Fair', season: 'winter', day: 12 },
  { id: 'long_night_kindling', name: 'Long Night Kindling', season: 'winter', day: 28 },
];

export const SEASON_NAME: Record<Season, string> = { spring: 'Mistbloom', summer: 'Highsun', autumn: 'Lanternfall', winter: 'Stillsnow' };
export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];

// ---------------------------------------------------------------- the Archive

/** Rewards when an Archive set is completed (ARCHIVE_SETS, depths.md §3). Candidates: first existing id wins. */
export interface ArchiveReward {
  money?: number;
  /** Recipe candidates (first known recipe is taught to every player). */
  recipe?: string[];
  /** Item candidates [id, qty] (first existing id is given to the donor). */
  item?: [string, number][];
  /** LoreDef candidates marked found in the almanac (and read aloud by Dorian). */
  lore?: string[];
  /** Extra shared flag (besides `archive.set.<id>`). */
  flag?: string;
  /** What Dorian says. */
  line: string;
}

export const ARCHIVE_REWARDS: Record<string, ArchiveReward> = {
  lamplighters: { money: 500, recipe: ['builders_lantern'], item: [['builders_lantern', 1], ['lantern_stone_tall', 2]],
    line: 'The whole bench! Here — the guild kept a fund for whoever restored their tools. It has waited a long time.' },
  masons: { money: 300, flag: 'archive.masons.discount', item: [['hardwood', 20]],
    line: 'Every mark accounted for. I\'ll tell Ilka; she owes the masons a favour, and now she owes you one.' },
  tea_table: { item: [['stairleaf_seeds', 1], ['tea_silvertip_seeds', 3]],
    line: 'The first tea table, set again. These cuttings came wrapped with the bowls — the old cultivar, I think.' },
  waterworks: { recipe: ['builders_drip_head'], item: [['builders_drip_head', 1], ['drip_head', 6]],
    line: 'Clasp, peg, spout and clock. Now I understand how the old flumes ran — take these, they\'re yours by right.' },
  votives: { item: [['charm_ninefold_knot', 1]],
    line: 'All nine. Tie this on — it was found knotted around the Owl. It hums, doesn\'t it?' },
  reckonings: { money: 1000, lore: ['the_bargain', 'archivist_on_the_hollen_name'],
    line: 'Sit with me. I want to read you what the cords say. It is the oldest promise on this mountain.' },
};

/** Mineral cabinet milestones (count of donated minerals/gems). */
export const MINERAL_REWARDS: { at: number; reward: ArchiveReward }[] = [
  { at: 4, reward: { money: 200, line: 'Four stones for the cabinet. The light catches them nicely.' } },
  { at: 8, reward: { item: [['stone_egg', 5]], line: 'Half a cabinet! Have these — Garrick swears they are lucky.' } },
  { at: 16, reward: { item: [['charm_ore_bead', 1]], money: 1000, line: 'The cabinet is full. Every stone the Stair keeps, under one roof.' } },
];

/** First donation ever to the Archive. */
export const FIRST_DONATION: ArchiveReward = { money: 100, line: 'Our very first piece. I may cry. Please ignore me.' };

/** Friendship points with Dorian per donation. */
export const DORIAN_POINTS = 40;
export const ARCHIVIST = 'dorian';
