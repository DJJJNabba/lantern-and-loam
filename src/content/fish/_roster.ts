/**
 * The fish roster: ONE row per fish, from which both the ItemDef (src/content/items/wild_fish.ts) and the FishDef
 * (src/content/fish/roster.ts) are derived, so they can never drift apart.
 * Files starting with '_' are ignored by the content loader; this module is imported, not registered.
 * Owner: wilddata (naturalist). Field guide: docs/design/wilds.md.
 */
import type { FishDef, ItemDef } from '@/core/schema';
import type { Season } from '@/core/types';

export interface FishRow extends FishDef {
  name: string;
  /** Base sell price in chimes. */
  price: number;
  description: string;
  /** Region ids for `region.*` tags (where the waters are). */
  regions: string[];
  lore?: string;
}

/** Common time windows (minutes since midnight; day runs 360..1560). */
export const T = {
  morning: [360, 720] as [number, number],
  day: [360, 1200] as [number, number],
  daylight: [360, 1140] as [number, number],
  dusk: [1020, 1320] as [number, number],
  night: [1200, 1560] as [number, number],
  lateNight: [1320, 1560] as [number, number],
  dawn: [360, 540] as [number, number],
};

const ALL: 'all' = 'all';

export const FISH_ROSTER: FishRow[] = [
  // ───────────── RIVER (Kettlewick's river, Cedarhush streams) ─────────────
  {
    id: 'pebble_loach', name: 'Pebble Loach', waters: ['river'], regions: ['village', 'forest'], seasons: ALL,
    weight: 12, difficulty: 8, pattern: 'steady', size: [6, 12], xp: 5, price: 15,
    description: 'Its speckled belly is the same grey-brown as the wet stones it hides beneath.',
  },
  {
    id: 'bridge_shiner', name: 'Three-Bridge Shiner', waters: ['river'], maps: ['kettlewick'], regions: ['village'],
    seasons: ALL, time: [T.day], weight: 10, difficulty: 14, pattern: 'darter', size: [5, 10], xp: 6, price: 20,
    description: 'Its flank flashes like a dropped chime in the shallows under the bridges.',
  },
  {
    id: 'bellstone_sculpin', name: 'Bellstone Sculpin', waters: ['river'], regions: ['village', 'forest'], seasons: ALL,
    weight: 7, difficulty: 30, pattern: 'bulldog', size: [8, 18], xp: 13, price: 40,
    description: 'A wide-mouthed lump of a fish that grips the riverbed so hard the stones clack as it comes free.',
  },
  {
    id: 'rush_barb', name: 'Rush Barb', waters: ['river'], regions: ['village', 'forest'], seasons: ['spring', 'summer'],
    weight: 9, difficulty: 22, pattern: 'darter', size: [10, 22], xp: 10, price: 30,
    description: 'Two barbels twitch at its lips, tasting the current like fingertips.',
  },
  {
    id: 'lanternfin_char', name: 'Lanternfin Char', waters: ['river'], regions: ['forest', 'village'],
    seasons: ['spring', 'autumn'], time: [T.dawn, T.dusk], weight: 6, difficulty: 34, pattern: 'darter', size: [22, 45],
    minSkill: 2, xp: 18, price: 65,
    description: 'Each fin is edged in orange that glows like a cooling ember when it turns.',
  },
  {
    id: 'copperback_trout', name: 'Copperback Trout', waters: ['river'], regions: ['forest'], seasons: ['spring', 'autumn'],
    time: [T.daylight], weight: 6, difficulty: 45, pattern: 'leaper', size: [25, 55], minSkill: 2, xp: 21, price: 75,
    description: 'Its back has the dull green-brown shine of an old copper kettle.',
  },
  {
    id: 'rainfleck_minnow', name: 'Rainfleck Minnow', waters: ['river', 'pond'], regions: ['village', 'forest', 'farm'],
    seasons: ['spring', 'summer', 'autumn'], weather: ['rain', 'storm'], weight: 10, difficulty: 12, pattern: 'steady',
    size: [4, 8], xp: 8, price: 25,
    description: 'Silver flecks on its sides look like raindrops that forgot to roll off.',
  },
  {
    id: 'whiskered_mudcat', name: 'Whiskered Mudcat', waters: ['river'], regions: ['village', 'forest'],
    seasons: ['summer', 'autumn'], time: [T.night], weight: 5, difficulty: 55, pattern: 'bulldog', size: [30, 70],
    minSkill: 3, xp: 26, price: 95,
    description: 'Its skin is cool and slick as a river-bottom pebble, and its whiskers curl when it is cross.',
  },
  {
    id: 'glowgill_minnow', name: 'Glowgill Minnow', waters: ['river'], regions: ['village', 'forest'], seasons: ['summer'],
    time: [T.night], weight: 8, difficulty: 20, pattern: 'steady', size: [5, 9], xp: 10, price: 35,
    description: 'A faint green glow pulses behind its gills, slower when it is calm.',
  },
  {
    id: 'thunderhead_eel', name: 'Thunderhead Eel', waters: ['river'], regions: ['village', 'forest'],
    seasons: ['summer', 'autumn'], weather: ['storm'], weight: 3, difficulty: 60, pattern: 'diver', size: [60, 120],
    minSkill: 4, xp: 39, price: 180,
    description: 'Lifted from the water, it hums against the line like a plucked iron wire.',
  },
  {
    id: 'frostlip_gudgeon', name: 'Frostlip Gudgeon', waters: ['river'], regions: ['village', 'forest'], seasons: ['winter'],
    weight: 10, difficulty: 24, pattern: 'steady', size: [8, 15], xp: 10, price: 32,
    description: 'Its lips are rimmed with a pale blue line, as if it had kissed the ice.',
  },
  {
    id: 'snowmelt_smelt', name: 'Snowmelt Smelt', waters: ['river'], regions: ['forest', 'village'], seasons: ['winter'],
    time: [T.morning], weight: 7, difficulty: 34, pattern: 'darter', size: [10, 18], minSkill: 1, xp: 17, price: 50,
    description: 'Fresh from the water it smells, oddly, of cut cucumber and new snow.',
  },

  // ───────────── LAKE (Mirror Tarn shallows and shore) ─────────────
  {
    id: 'tarn_perch', name: 'Tarn Perch', waters: ['lake'], regions: ['lake'], seasons: ALL,
    weight: 12, difficulty: 15, pattern: 'steady', size: [12, 28], xp: 8, price: 22,
    description: 'Dark bars run down its gold sides like the shadows of reeds at noon.',
  },
  {
    id: 'moonscale_carp', name: 'Moonscale Carp', waters: ['lake', 'pond'], regions: ['lake', 'farm', 'paddies'],
    seasons: ['spring', 'summer', 'autumn'], weight: 8, difficulty: 35, pattern: 'bulldog', size: [30, 70], xp: 16, price: 55,
    description: 'Its pale round scales shimmer together like moonlight in a water jar.',
  },
  {
    id: 'cascade_jumper', name: 'Cascade Jumper', waters: ['lake'], maps: ['mirror_tarn'], regions: ['lake'],
    seasons: ['spring', 'summer'], time: [T.daylight], weight: 5, difficulty: 48, pattern: 'leaper', size: [25, 50],
    minSkill: 2, xp: 22, price: 80,
    description: 'It smells of waterfall spray, and its tail is notched from a hundred leaps at the falls.',
  },
  {
    id: 'ferrywake_bream', name: 'Ferrywake Bream', waters: ['lake'], regions: ['lake'], seasons: ['summer'],
    weight: 9, difficulty: 24, pattern: 'steady', size: [20, 40], xp: 12, price: 38,
    description: 'Flat as a serving plate, it trails the ferry for the crumbs that passengers drop.',
  },
  {
    id: 'starwatch_goby', name: 'Starwatch Goby', waters: ['lake'], regions: ['lake'], seasons: ['spring', 'summer', 'autumn'],
    time: [T.night], weight: 7, difficulty: 26, pattern: 'darter', size: [6, 12], xp: 12, price: 40,
    description: 'Its eyes sit on top of its head, always turned up as if it were counting stars.',
  },
  {
    id: 'dusk_smelt', name: 'Dusk Smelt', waters: ['lake'], regions: ['lake'], seasons: ['autumn'], time: [T.dusk],
    weight: 8, difficulty: 30, pattern: 'darter', size: [12, 20], xp: 14, price: 45,
    description: 'Held up to the evening light, its thin body glows like a sliver of amber glass.',
  },
  {
    id: 'reedmouth_pike', name: 'Reedmouth Pike', waters: ['lake'], regions: ['lake'], seasons: ['autumn', 'winter'],
    weight: 5, difficulty: 48, pattern: 'darter', size: [50, 100], minSkill: 3, xp: 29, price: 110,
    description: 'A long green ambusher with a jaw that snaps shut like a reed-cutter\'s shears.',
  },
  {
    id: 'veilfin', name: 'Veilfin', waters: ['lake', 'river'], regions: ['lake', 'forest'],
    seasons: ['spring', 'summer', 'autumn'], weather: ['mist'], weight: 5, difficulty: 54, pattern: 'phantom', size: [20, 40],
    minSkill: 2, xp: 31, price: 140,
    description: 'Its fins trail like wet silk and seem to fade at the edges when you look straight at it.',
  },
  {
    id: 'whiskerjaw', name: 'Whiskerjaw', waters: ['lake'], regions: ['lake'], seasons: ['summer', 'autumn'], time: [T.night],
    weight: 4, difficulty: 62, pattern: 'bulldog', size: [60, 130], minSkill: 4, xp: 34, price: 150,
    description: 'A broad lake catfish whose chin barbels leave a smell of cold mud on everything they touch.',
  },
  {
    id: 'glassback_whitefish', name: 'Glassback Whitefish', waters: ['lake'], regions: ['lake'], seasons: ['winter'],
    weight: 8, difficulty: 50, pattern: 'phantom', size: [25, 45], minSkill: 2, xp: 23, price: 85,
    description: 'Its back is so pale it vanishes against the ice hole until it flicks.',
  },
  {
    id: 'hoarfrost_char', name: 'Hoarfrost Char', waters: ['lake'], regions: ['lake'], seasons: ['winter'], time: [T.morning],
    weight: 4, difficulty: 50, pattern: 'leaper', size: [30, 60], minSkill: 4, xp: 31, price: 130,
    description: 'Frost-white spots dust its dark flanks like rime on a cedar bough.',
  },

  // ───────────── POND (farm pond, Reed's Commons duck ponds) ─────────────
  {
    id: 'duckweed_loach', name: 'Duckweed Loach', waters: ['pond', 'paddy'], regions: ['farm', 'paddies'],
    seasons: ['spring', 'summer', 'autumn'], weight: 12, difficulty: 10, pattern: 'steady', size: [6, 12], xp: 5, price: 16,
    description: 'It comes up wearing a cap of duckweed and wriggles like a wet bootlace.',
  },
  {
    id: 'gilt_crucian', name: 'Gilt Crucian', waters: ['pond'], regions: ['farm', 'paddies'], seasons: ALL,
    weight: 9, difficulty: 30, pattern: 'bulldog', size: [12, 26], xp: 13, price: 42,
    description: 'A round, butter-gold fish that gulps at the air with a small, polite pop.',
  },
  {
    id: 'blushing_bitterling', name: 'Blushing Bitterling', waters: ['pond'], regions: ['farm', 'paddies'], seasons: ['spring'],
    weight: 7, difficulty: 20, pattern: 'darter', size: [5, 9], xp: 10, price: 34,
    description: 'In spring its cheeks flush as pink as a mistblossom bud.',
  },
  {
    id: 'mossback_newt', name: 'Mossback Newt', waters: ['pond', 'paddy'], regions: ['farm', 'paddies'],
    seasons: ['spring', 'autumn'], weather: ['mist'], weight: 5, difficulty: 32, pattern: 'phantom', size: [10, 18],
    minSkill: 1, xp: 16, price: 60,
    description: 'Its back is velvet-green and its belly a startling ember orange.',
  },

  // ───────────── PADDY (farm paddies, Reed's Commons) ─────────────
  {
    // all year (glue2): autumn/winter paddies had no daytime fish at all; loaches winter in the paddy mud.
    id: 'ricestraw_loach', name: 'Ricestraw Loach', waters: ['paddy'], regions: ['paddies', 'farm'],
    seasons: ALL, weight: 12, difficulty: 12, pattern: 'steady', size: [8, 16], xp: 6, price: 18,
    description: 'It is striped tan and gold like a bundle of dry rice straw.',
  },
  {
    id: 'seedling_minnow', name: 'Seedling Minnow', waters: ['paddy'], regions: ['paddies', 'farm'], seasons: ['spring'],
    time: [T.daylight], weight: 10, difficulty: 14, pattern: 'darter', size: [3, 6], xp: 6, price: 22,
    description: 'So small and green it could hide behind a single rice seedling.',
  },
  {
    id: 'bankhopper', name: 'Bankhopper', waters: ['paddy'], regions: ['paddies', 'farm'], seasons: ['summer'],
    time: [T.daylight], weight: 6, difficulty: 36, pattern: 'leaper', size: [8, 14], xp: 17, price: 55,
    description: 'A goggle-eyed fish that skips along the bank on its fins, leaving star-shaped prints in the mud.',
  },
  {
    id: 'ricefield_eel', name: 'Ricefield Eel', waters: ['paddy', 'pond'], regions: ['paddies', 'farm'],
    seasons: ['summer', 'autumn'], time: [T.night], weight: 6, difficulty: 42, pattern: 'diver', size: [30, 70],
    minSkill: 1, xp: 20, price: 60,
    description: 'Smooth and gold-bellied, it smells of warm paddy mud.',
  },

  // ───────────── HOT SPRING (Steamrest Springs) ─────────────
  {
    id: 'kettle_goby', name: 'Kettle Goby', waters: ['spring'], regions: ['springs'], seasons: ALL,
    weight: 12, difficulty: 22, pattern: 'steady', size: [6, 12], xp: 10, price: 40,
    description: 'It sits in the warmest pockets of the spring with its fins spread like a cat by a stove.',
  },
  {
    id: 'steamfin', name: 'Steamfin', waters: ['spring'], regions: ['springs'], seasons: ALL,
    weight: 8, difficulty: 34, pattern: 'darter', size: [10, 18], xp: 16, price: 55,
    description: 'Wisps of steam curl off its fins for a moment after it leaves the water.',
  },
  {
    id: 'scaldjaw', name: 'Scaldjaw', waters: ['spring'], regions: ['springs'], seasons: ['autumn', 'winter'],
    weight: 4, difficulty: 64, pattern: 'bulldog', size: [40, 80], minSkill: 4, xp: 34, price: 160,
    description: 'A heavy, rust-coloured brute whose skin stays warm to the touch even in snow.',
  },
  {
    id: 'bathhouse_pearlfin', name: 'Bathhouse Pearlfin', waters: ['spring'], regions: ['springs'], seasons: ['winter'],
    weather: ['snow'], weight: 4, difficulty: 60, pattern: 'phantom', size: [12, 22], minSkill: 3, xp: 29, price: 150,
    description: 'Its scales have the soft milky sheen of a pearl in a steamed-up cup.',
  },

  // ───────────── CAVE (Hollow Stair pools, Drip Galleries and below) ─────────────
  {
    id: 'dripblind_fry', name: 'Dripblind Fry', waters: ['cave'], maps: ['depths'], regions: ['depths'], seasons: ALL,
    weight: 12, difficulty: 26, pattern: 'steady', size: [4, 8], xp: 13, price: 45,
    description: 'Eyeless and pink, it twitches at every drip that lands on its pool.',
  },
  {
    id: 'lampmoss_loach', name: 'Lampmoss Loach', waters: ['cave'], maps: ['depths'], regions: ['depths'], seasons: ALL,
    weight: 9, difficulty: 34, pattern: 'darter', size: [8, 15], xp: 18, price: 70,
    description: 'Glow-moss grows in a fuzzy stripe down its back and lights the pool around it.',
  },
  {
    id: 'echo_carp', name: 'Echo Carp', waters: ['cave'], maps: ['depths'], regions: ['depths'], seasons: ALL,
    weight: 5, difficulty: 48, pattern: 'bulldog', size: [30, 60], minSkill: 2, xp: 25, price: 100,
    description: 'When it gulps, a tiny hollow click echoes back from the cave walls.',
  },
  {
    id: 'lantern_newt', name: 'Lantern Newt', waters: ['cave'], maps: ['depths'], regions: ['depths'], seasons: ALL,
    weight: 6, difficulty: 52, pattern: 'phantom', size: [10, 20], minSkill: 2, xp: 26, price: 110,
    description: 'Pale as candle wax, it carries a soft yellow light flickering in its chest.',
  },
  {
    id: 'needle_eel', name: 'Needle Eel', waters: ['cave'], maps: ['depths'], regions: ['depths'], seasons: ALL,
    weight: 5, difficulty: 60, pattern: 'diver', size: [40, 90], minSkill: 3, xp: 31, price: 130,
    description: 'Thin as a knitting needle and as cold as the stone it slides through.',
  },
  {
    id: 'mistglass_minnow', name: 'Mistglass Minnow', waters: ['cave'], maps: ['depths'], regions: ['depths'], seasons: ALL,
    weight: 2, difficulty: 50, pattern: 'leaper', size: [6, 10], minSkill: 5, xp: 42, price: 260,
    description: 'Its body is clear as mistglass, and you can watch its heart beat like a tiny lantern.',
  },

  // ───────────── MIRROR TARN DEEP WATER (from the ferry / far shore) ─────────────
  {
    id: 'tarn_sleeper', name: 'Tarn Sleeper', waters: ['tarn_deep'], maps: ['mirror_tarn'], regions: ['lake'], seasons: ALL,
    weight: 6, difficulty: 66, pattern: 'bulldog', size: [80, 160], minSkill: 5, xp: 39, price: 220,
    description: 'A slow, armoured giant whose plates are crusted with tiny freshwater mussels.',
  },
  {
    id: 'lampjaw', name: 'Lampjaw', waters: ['tarn_deep'], maps: ['mirror_tarn'], regions: ['lake'], seasons: ALL,
    time: [T.night], weight: 4, difficulty: 60, pattern: 'phantom', size: [30, 60], minSkill: 6, xp: 44, price: 280,
    description: 'A bead of light dangles from its brow, swaying like a lantern on a pole.',
  },

  // ───────────── LEGENDARY (one per season + one of the deep) ─────────────
  {
    id: 'old_petalback', name: 'Old Petalback', waters: ['lake'], maps: ['mirror_tarn'], regions: ['lake'],
    seasons: ['spring'], time: [T.morning], weight: 1, difficulty: 77, pattern: 'leaper', size: [90, 140], minSkill: 6,
    legendary: true, xp: 80, price: 900,
    description: 'Pink-white scales lie across her back like fallen petals on still water.',
    lore: 'Ferryfolk say a carp lived beneath the mistblossom on the tarn\'s island so long that petals took root in her '
      + 'scales. She rises only on spring mornings, to see whether the tree still blooms.',
  },
  {
    id: 'emberwhisker', name: 'Emberwhisker', waters: ['river'], maps: ['kettlewick'], regions: ['village'],
    seasons: ['summer'], time: [T.night], weight: 1, difficulty: 98, pattern: 'bulldog', size: [120, 190], minSkill: 7,
    legendary: true, xp: 90, price: 1000,
    description: 'A colossal river catfish whose whiskers glow ember-red on the warmest nights.',
    lore: 'Kettlewick children swear the fireflies of the Vigil are sparks shaken loose when Emberwhisker turns over '
      + 'beneath the middle bridge. The old ones only smile and keep their lanterns low.',
  },
  {
    id: 'lanternfall_king', name: 'Lanternfall King', waters: ['river'], regions: ['forest', 'village'],
    seasons: ['autumn'], time: [T.dusk], weight: 1, difficulty: 78, pattern: 'leaper', size: [70, 110], minSkill: 8,
    legendary: true, xp: 100, price: 1100,
    description: 'A great char in spawning colours, red as a paper lantern and gold along the belly.',
    lore: 'The terrace-builders floated lanterns down the river each autumn to light the King\'s road home to the '
      + 'mountain. Some say the custom of Lanternfall began as a courtesy to a fish.',
  },
  {
    id: 'frostcrown', name: 'Frostcrown', waters: ['lake'], maps: ['mirror_tarn'], regions: ['lake'], seasons: ['winter'],
    weather: ['snow'], weight: 1, difficulty: 77, pattern: 'darter', size: [80, 120], minSkill: 8, legendary: true,
    xp: 110, price: 1200,
    description: 'A silver pike crested with white spines that look carved from the year\'s first ice.',
    lore: 'Hush, the Snow Owl, stooped on her once in a snowstorm and missed. Frostcrown still wears the three pale '
      + 'scratches, and only comes up when the snow is falling thick enough to hide her from the sky.',
  },
  {
    id: 'deepmother', name: 'Deepmother', waters: ['tarn_deep'], maps: ['mirror_tarn'], regions: ['lake'], seasons: ALL,
    time: [T.lateNight], weight: 0.5, difficulty: 88, pattern: 'phantom', size: [200, 320], minSkill: 9, legendary: true,
    xp: 150, price: 2000,
    description: 'An eel so old her eyes are clouded like moonstones and her skin feels like river-polished slate.',
    lore: 'Six generations of Orlos have fished Mirror Tarn, and only one ever felt her on a line: she towed the ferry a '
      + 'full turn around the island before the line sang loose. Kesh keeps that line coiled above his door.',
  },
];

const SEASON_LIST: Season[] = ['spring', 'summer', 'autumn', 'winter'];

/** Tags for a fish row. See docs/design/wilds.md §Tags. */
export function fishTags(r: FishRow): string[] {
  const tags = new Set<string>(['fish']);
  for (const w of r.waters) tags.add(`water.${w}`);
  for (const g of r.regions) tags.add(`region.${g}`);
  for (const s of r.seasons === 'all' ? SEASON_LIST : r.seasons) tags.add(`season.${s}`);
  for (const w of r.weather ?? []) tags.add(`weather.${w}`);
  if (r.time && r.time.every(([from]) => from >= 1200)) tags.add('night');
  if (r.seasons !== 'all' && r.seasons.length === 1 && r.seasons[0] === 'winter') tags.add('ice');
  if (r.size[1] <= 20) tags.add('fish.small');
  if (r.size[0] >= 40) tags.add('fish.large');
  if (/_eel$/.test(r.id) || r.id === 'deepmother') tags.add('eel');
  if (/newt/.test(r.id)) tags.add('newt');
  if (r.legendary) tags.add('legendary');
  if (r.legendary || r.weight <= 3 || (r.weather && r.weather.length === 1)) tags.add('rare');
  if (r.weather?.includes('mist') || r.id === 'lantern_newt' || r.id === 'mistglass_minnow' || r.legendary) tags.add('spirit');
  return [...tags];
}

export function fishItem(r: FishRow): ItemDef {
  const item: ItemDef = {
    id: r.id, name: r.name, description: r.description, category: 'fish', price: r.price, quality: true,
    tags: fishTags(r),
  };
  if (r.lore) item.lore = r.lore;
  return item;
}

export function fishDef(r: FishRow): FishDef {
  const { name: _n, price: _p, description: _d, regions: _r, lore: _l, ...def } = r;
  return def;
}
