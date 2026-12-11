/**
 * The Nine (docs/design/lore.md §4, canon). Presentation data the rites system needs for every lantern even before
 * a RiteDef exists: Warden sprite, accent light, the Kindling Song verse, the awakening style and lines, and the
 * default boon flag contract. Order = verse order of the Kindling Song (Loam first, Moon last).
 */
import type { RGB } from '@/core/types';

export type Arrival = 'rise' | 'drop' | 'appear' | 'perch' | 'steam' | 'emerge' | 'descend' | 'unfold' | 'snow';

export interface WardenInfo {
  /** Rite / lantern id (`struct.lantern_<rite>`, flag `rite.<rite>`). */
  rite: string;
  key: string;
  name: string;
  animal: string;
  lantern: string;
  map: string;
  spot: string;
  /** Sprite sheet `warden.<key>` (src/art/wardens). */
  sheet: string;
  /** Accent light colour (0..1). */
  light: RGB;
  /** The two lines of this lantern's Kindling Song verse. */
  verse: [string, string];
  arrival: Arrival;
  /** Near-wordless lines (whisper pages, ≤ 2 lines each). Tuft speaks none. */
  lines: string[];
  saying: string;
  /** Particle preset that accompanies the arrival. */
  arrivalFx: string;
  /** What the boon restores, shown on the Lanterns page and the vignette card when it happens elsewhere. */
  boonTitle: string;
  /** Map where the boon happens (camera pans to spot `boon.<rite>` there when it is the lantern's map). */
  boonMap: string;
  /** Flags other systems read (set together with `rite.<rite>`). */
  unlocks: string[];
}

export const WARDENS: readonly WardenInfo[] = [
  {
    rite: 'loam', key: 'brumble', name: 'Brumble', animal: 'the Loam Toad', lantern: 'Lantern of Loam', map: 'farm', spot: 'lantern_loam',
    sheet: 'warden.brumble', light: [1, 0.8, 0.45], arrival: 'rise', arrivalFx: 'dirt',
    verse: ['Toad in the furrow, asleep in the cold,', 'we leave you a row so the seed will hold.'],
    lines: ["Ah. Tilly's one.", "...You've her knees, I think.\nGood for kneeling."],
    saying: "Brumble's in no hurry, and neither is spring.",
    boonTitle: 'The glasshouse stands again', boonMap: 'farm', unlocks: ['farm.glasshouse'],
  },
  {
    rite: 'leaf', key: 'pekoe', name: 'Pekoe', animal: 'the Tea Macaque', lantern: 'Lantern of Leaf', map: 'terrace_road', spot: 'lantern_leaf',
    sheet: 'warden.pekoe', light: [0.85, 1, 0.55], arrival: 'drop', arrivalFx: 'leaves',
    verse: ['Monkey in the mist bush, the first bud is yours,', 'sweeten the leaf on the high green floors.'],
    lines: ['Better.', 'Not good. Better.'],
    saying: "Leave Pekoe's leaf, or drink your tea sour.",
    boonTitle: 'The tea-mist softens', boonMap: 'farm', unlocks: ['recipe.tea_shed', 'farm.mist_gentle', 'tea.rare_cultivars'],
  },
  {
    rite: 'stream', key: 'sill', name: 'Sill', animal: 'the Grey Heron', lantern: 'Lantern of Stream', map: 'mirror_tarn', spot: 'lantern_stream',
    sheet: 'warden.sill', light: [0.6, 0.85, 1], arrival: 'appear', arrivalFx: 'ripple',
    verse: ['Heron in the shallows, the middle runs free,', 'bring the fish home through the reeds to me.'],
    lines: ['The middle is open again.', 'Good.'],
    saying: 'Stand like Sill and the fish come to you.',
    boonTitle: 'The ferry can be raised', boonMap: 'mirror_tarn', unlocks: ['tarn.ferry'],
  },
  {
    rite: 'grove', key: 'russet', name: 'Russet', animal: 'the Cedar Fox', lantern: 'Lantern of Grove', map: 'cedarhush', spot: 'lantern_grove',
    sheet: 'warden.russet', light: [1, 0.55, 0.3], arrival: 'perch', arrivalFx: 'leaves',
    verse: ['Fox on the long way, we leave you two,', 'open the path when the mist comes through.'],
    lines: ['You came the long way.', 'Everyone worth knowing does.'],
    saying: 'Russet takes the long way, and gets there first.',
    boonTitle: 'The spirit paths glow in the mist', boonMap: 'cedarhush', unlocks: ['cedarhush.spirit_paths', 'spirit_glade.open'],
  },
  {
    rite: 'hearth', key: 'oben', name: 'Oben', animal: 'the Honey Bear', lantern: 'Lantern of Hearth', map: 'steamrest', spot: 'lantern_hearth',
    sheet: 'warden.oben', light: [1, 0.7, 0.35], arrival: 'steam', arrivalFx: 'steam',
    verse: ["Bear by the hot spring, the spare bowl's set,", "keep the hearth drawing, we're not done yet."],
    lines: ["You've been cooking. Good.", 'Sit, sit.'],
    saying: 'Oben never eats alone.',
    boonTitle: 'Steamrest runs hot again', boonMap: 'steamrest', unlocks: ['steamrest.hot', 'steamrest.bathhouse'],
  },
  {
    rite: 'stone', key: 'dolm', name: 'Dolm', animal: 'the Delving Badger', lantern: 'Lantern of Stone', map: 'hollow_stair', spot: 'lantern_stone',
    sheet: 'warden.dolm', light: [0.75, 0.9, 1], arrival: 'emerge', arrivalFx: 'stone',
    verse: ['Badger in the deep rock, a stone for a stone,', "hold up the mountain we've made our own."],
    lines: ['Callused.', 'Good.'],
    saying: 'Dolm counts every stone you take.',
    boonTitle: "Dolm's Gates grind open", boonMap: 'hollow_stair', unlocks: ['depths.lower'],
  },
  {
    rite: 'herd', key: 'tuft', name: 'Tuft', animal: 'the Cliff Serow', lantern: 'Lantern of Herd', map: 'high_pasture', spot: 'lantern_herd',
    sheet: 'warden.tuft', light: [0.8, 0.85, 1], arrival: 'descend', arrivalFx: 'snow_puff',
    verse: ['Serow on the high crag, a bell for each head,', 'count the herd home and the young to bed.'],
    lines: [],
    saying: "Tuft doesn't look down.",
    boonTitle: 'The cloud over the upper meadow tears open', boonMap: 'high_pasture', unlocks: ['pasture.upper_meadow', 'ranch.silk', 'ranch.deluxe'],
  },
  {
    rite: 'craft', key: 'vesper', name: 'Vesper', animal: 'the Lantern Moth', lantern: 'Lantern of Craft', map: 'whisperstalk', spot: 'lantern_craft',
    sheet: 'warden.vesper', light: [1, 0.72, 0.45], arrival: 'unfold', arrivalFx: 'firefly_burst',
    verse: ['Moth at the paper, a stroke for your hand,', 'keep our work crooked and long may it stand.'],
    lines: ['Oh — you made these. With your hands.', 'How lovely. How crooked.\nLovely.'],
    saying: 'Vesper loves a crooked lantern.',
    boonTitle: 'The Night Market returns to Kettlewick', boonMap: 'kettlewick', unlocks: ['kettlewick.night_market'],
  },
  {
    rite: 'moon', key: 'hush', name: 'Hush', animal: 'the Snow Owl', lantern: 'Lantern of Moon', map: 'cloudgate', spot: 'lantern_moon',
    sheet: 'warden.hush', light: [0.82, 0.9, 1], arrival: 'snow', arrivalFx: 'snow_puff',
    verse: ["Owl on the summit, we've nothing to give", 'but names and a light, for as long as we live.'],
    lines: ['Ottilie.', "She said you'd come. She said it every Long Night.\nI heard."],
    saying: "Hush hears what you don't say.",
    boonTitle: 'The grey lifts from the mountain', boonMap: 'cloudgate', unlocks: ['mist.silver', 'finale.done'],
  },
];

export const WARDEN_BY_RITE: ReadonlyMap<string, WardenInfo> = new Map(WARDENS.map((w) => [w.rite, w]));
export const WARDEN_BY_KEY: ReadonlyMap<string, WardenInfo> = new Map(WARDENS.map((w) => [w.key, w]));

/** The refrain sung by everyone after the ninth verse. */
export const REFRAIN: [string, string] = ['Nine for the nine, and the lanterns alight —', 'light kept, light kept, through the long of the night.'];

/** Find the Warden of a rite: by id, then by the name in `RiteDef.warden` ("Brumble, the Loam Toad"). */
export function wardenOf(riteId: string, wardenText?: string): WardenInfo | undefined {
  const byId = WARDEN_BY_RITE.get(riteId);
  if (byId) return byId;
  const t = (wardenText ?? '').toLowerCase();
  return WARDENS.find((w) => t.includes(w.name.toLowerCase()) || t.includes(w.key));
}
