/**
 * Critters for Juno's collection (caught with the bug net). Items: category 'misc', tag 'bug'.
 * The named export CRITTER_SPAWNS is a ready-made spawn table for whichever system owns the bug net (not registered).
 * Owner: wilddata. Field notes: docs/design/wilds.md §Critters.
 */
import type { Condition, ItemDef } from '@/core/schema';
import type { Season } from '@/core/types';

export interface CritterSpawn {
  item: string;
  /** Region ids or map ids. */
  where: string[];
  seasons: Season[];
  when?: Condition;
  /** Relative weight among critters valid at that moment. */
  weight: number;
  /** Movement style for the ambient-critter renderer: 'flutter' | 'hover' | 'crawl' | 'hop' | 'skate' | 'blink'. */
  motion: string;
}

interface Row { id: string; name: string; price: number; description: string; spawn: Omit<CritterSpawn, 'item'>; extra?: string[] }

const DAY: Condition = { time: [360, 1140] };
const NIGHT: Condition = { time: [1200, 1560] };
const DUSK: Condition = { time: [1080, 1320] };

const ROWS: Row[] = [
  { id: 'lantern_swallowtail', name: 'Lantern Swallowtail', price: 40,
    description: 'A butterfly with tails like lantern tassels and a dusting of gold that rubs off on your fingers.',
    spawn: { where: ['village', 'pasture', 'farm'], seasons: ['spring', 'summer'], when: { ...DAY, weather: ['clear', 'cloudy', 'wind'] }, weight: 8, motion: 'flutter' } },
  { id: 'petal_hoverfly', name: 'Petal Hoverfly', price: 20,
    description: 'A striped hoverfly that hangs perfectly still in the air with a thin, high whine.',
    spawn: { where: ['village', 'ruins', 'farm'], seasons: ['spring'], when: DAY, weight: 10, motion: 'hover' } },
  { id: 'mist_moth', name: 'Mist Moth', price: 90,
    description: 'A grey-white moth whose wings leave a faint cool shimmer in the air where it has flown.',
    spawn: { where: ['grove', 'forest', 'spirit_glade'], seasons: ['spring', 'summer', 'autumn'], when: { weather: 'mist' }, weight: 4, motion: 'flutter' },
    extra: ['spirit', 'rare', 'weather.mist'] },
  { id: 'teaback_jewel_beetle', name: 'Teaback Jewel Beetle', price: 55,
    description: 'Its shell is the deep green of fresh tea leaves and flashes violet when it turns.',
    spawn: { where: ['farm', 'village'], seasons: ['spring', 'summer'], when: DAY, weight: 5, motion: 'crawl' } },
  { id: 'tarn_strider', name: 'Tarn Strider', price: 25,
    description: 'A long-legged water skater that dimples the surface without ever getting wet.',
    spawn: { where: ['lake', 'farm', 'paddies'], seasons: ['spring', 'summer'], when: DAY, weight: 8, motion: 'skate' } },
  { id: 'ember_firefly', name: 'Ember Firefly', price: 45,
    description: 'Its slow amber blink is warm enough to see through your closed fingers.',
    spawn: { where: ['paddies', 'lake', 'village', 'farm'], seasons: ['summer'], when: NIGHT, weight: 10, motion: 'blink' },
    extra: ['night', 'glow'] },
  { id: 'jade_darner', name: 'Jade Darner', price: 50,
    description: 'A big green dragonfly whose wings crackle like paper when it banks.',
    spawn: { where: ['lake', 'paddies'], seasons: ['summer'], when: DAY, weight: 7, motion: 'hover' } },
  { id: 'bell_cicada', name: 'Bell Cicada', price: 35,
    description: 'It shrills like a tiny shaken bell and goes abruptly silent the moment you get close.',
    spawn: { where: ['forest', 'village', 'grove'], seasons: ['summer'], when: DAY, weight: 9, motion: 'crawl' } },
  { id: 'cedar_horn_beetle', name: 'Cedar Horn Beetle', price: 80,
    description: 'A heavy brown beetle with a forked horn that smells faintly of cedar sap.',
    spawn: { where: ['forest'], seasons: ['summer'], when: NIGHT, weight: 4, motion: 'crawl' }, extra: ['night', 'rare'] },
  { id: 'lacquer_stag', name: 'Lacquer Stag', price: 70,
    description: 'A glossy black stag beetle whose jaws shine like a lacquered tea tray.',
    spawn: { where: ['forest', 'ruins'], seasons: ['summer'], when: DUSK, weight: 5, motion: 'crawl' } },
  { id: 'lanternfall_skimmer', name: 'Lanternfall Skimmer', price: 40,
    description: 'A slim dragonfly turned the red of a paper lantern by the cooling autumn air.',
    spawn: { where: ['paddies', 'farm', 'village'], seasons: ['autumn'], when: DAY, weight: 9, motion: 'hover' } },
  { id: 'chime_cricket', name: 'Chime Cricket', price: 30,
    description: 'Its song is three clear notes, like someone tapping a teacup with a spoon.',
    spawn: { where: ['farm', 'village', 'pasture'], seasons: ['autumn'], when: NIGHT, weight: 9, motion: 'hop' }, extra: ['night'] },
  { id: 'prayerleaf_mantis', name: 'Prayerleaf Mantis', price: 65,
    description: 'A leaf-green mantis that turns its triangular head to watch you, unblinking.',
    spawn: { where: ['pasture', 'farm'], seasons: ['summer', 'autumn'], when: DAY, weight: 4, motion: 'crawl' } },
  { id: 'pillstone_woodlouse', name: 'Pillstone Woodlouse', price: 10,
    description: 'It rolls into a grey bead no bigger than a pea, cold and smooth as a pebble.',
    spawn: { where: ['ruins', 'forest', 'farm'], seasons: ['spring', 'summer', 'autumn', 'winter'], weight: 6, motion: 'crawl' } },
  { id: 'hearth_ladybird', name: 'Hearth Ladybird', price: 30,
    description: 'A scarlet ladybird that winters in warm eaves, sluggish and smelling faintly of chimney smoke.',
    spawn: { where: ['village', 'springs', 'farm'], seasons: ['winter'], when: DAY, weight: 8, motion: 'crawl' } },
  { id: 'frost_springtail', name: 'Frost Springtail', price: 45,
    description: 'A speck of blue-black that pings off the snow like a tossed peppercorn.',
    spawn: { where: ['forest', 'pass', 'pasture'], seasons: ['winter'], when: { weather: ['snow', 'clear', 'cloudy'] }, weight: 7, motion: 'hop' } },
];

export const CRITTER_SPAWNS: CritterSpawn[] = ROWS.map((r) => ({ item: r.id, ...r.spawn }));

export default ROWS.map((r): ItemDef => ({
  id: r.id, name: r.name, description: r.description, category: 'misc', price: r.price,
  tags: ['bug', 'critter', ...r.spawn.seasons.map((s) => `season.${s}`), ...(r.extra ?? [])],
})) satisfies ItemDef[];
