/**
 * Forage spawn rules. `where` holds region ids (MapDef.region) or map ids ('spirit_glade').
 * Objects: 'forage.pickup' (ground pickup drawn with the item icon), 'forage.dig_spot' (wriggling soil, hoe or hand),
 * 'forage.glow' (pickup that emits light at night). Daily budgets and respawn rules: docs/design/wilds.md §Forage.
 * Owner: wilddata.
 */
import type { Condition, ForageDef } from '@/core/schema';

const MIST: Condition = { weather: 'mist' };
/** Rain today, or (if the weather system registers it) rain yesterday. */
const AFTER_RAIN: Condition = { any: [{ weather: ['rain', 'storm'] }, { custom: { id: 'rained_yesterday' } }] };
const NIGHT: Condition = { time: [1200, 1560] };
const PICK = 'forage.pickup';
const DIG = 'forage.dig_spot';
const GLOW = 'forage.glow';
const ALL_SEASONS: ForageDef['seasons'] = ['spring', 'summer', 'autumn', 'winter'];

export default [
  // ── Spring ──
  { id: 'bamboo_shoot', item: 'bamboo_shoot', where: ['grove'], seasons: ['spring'], weight: 12, xp: 6, object: DIG },
  { id: 'fiddlehead', item: 'fiddlehead', where: ['forest', 'lake'], seasons: ['spring'], weight: 10, xp: 5, object: PICK },
  { id: 'hollow_leek', item: 'hollow_leek', where: ['forest', 'village', 'farm'], seasons: ['spring'], weight: 10, xp: 4, object: PICK },
  { id: 'terrace_violet', item: 'terrace_violet', where: ['farm', 'village', 'pasture'], seasons: ['spring'], weight: 8, xp: 4, object: PICK },
  { id: 'bank_parsley', item: 'bank_parsley', where: ['paddies', 'village'], seasons: ['spring', 'summer'], weight: 9, xp: 4, object: PICK },
  { id: 'mistblossom_petal', item: 'mistblossom_petal', where: ['village', 'ruins'], seasons: ['spring'], weight: 6, xp: 5, object: PICK },
  { id: 'mist_sorrel', item: 'mist_sorrel', where: ['pasture', 'ruins'], seasons: ['spring', 'summer'], weight: 7, xp: 8, object: PICK, when: MIST },
  { id: 'kettle_orchid', item: 'kettle_orchid', where: ['springs'], seasons: ['spring', 'summer'], weight: 5, xp: 10, object: PICK },
  { id: 'wardwort', item: 'wardwort', where: ['ruins', 'forest'], seasons: ['spring', 'summer', 'autumn'], weight: 6, xp: 7, object: PICK },
  { id: 'goatsthyme', item: 'goatsthyme', where: ['pasture'], seasons: ['spring', 'summer', 'autumn'], weight: 8, xp: 4, object: PICK },

  // ── Mist specials ──
  { id: 'dewcap', item: 'dewcap', where: ['forest', 'grove', 'ruins'], seasons: ['spring', 'summer', 'autumn'], weight: 8, xp: 12, object: PICK, when: MIST },
  { id: 'dewcap@glade', item: 'dewcap', where: ['spirit_glade'], seasons: ALL_SEASONS, weight: 10, xp: 12, object: PICK, when: MIST },
  { id: 'mistmote_lichen', item: 'mistmote_lichen', where: ['ruins', 'pass', 'forest'], seasons: ALL_SEASONS, weight: 5, xp: 14, object: PICK, when: MIST },
  { id: 'mistmote_lichen@glade', item: 'mistmote_lichen', where: ['spirit_glade'], seasons: ALL_SEASONS, weight: 8, xp: 14, object: PICK, when: MIST },
  { id: 'veilbloom', item: 'veilbloom', where: ['spirit_glade'], seasons: ALL_SEASONS, weight: 3, xp: 25, object: GLOW, when: MIST },

  // ── Summer ──
  { id: 'hillbramble_berry', item: 'hillbramble_berry', where: ['pasture', 'farm', 'village'], seasons: ['summer'], weight: 12, xp: 4, object: PICK },
  { id: 'brookmint', item: 'brookmint', where: ['village', 'forest', 'lake'], seasons: ['summer'], weight: 9, xp: 4, object: PICK },
  { id: 'skybell_lily', item: 'skybell_lily', where: ['pasture'], seasons: ['summer'], weight: 7, xp: 6, object: PICK },
  { id: 'glimmerfern', item: 'glimmerfern', where: ['forest', 'grove'], seasons: ['summer'], weight: 6, xp: 10, object: GLOW, when: NIGHT },
  { id: 'apricot_cap', item: 'apricot_cap', where: ['forest'], seasons: ['summer', 'autumn'], weight: 8, xp: 8, object: PICK, when: AFTER_RAIN },
  { id: 'cloudstar', item: 'cloudstar', where: ['pass'], seasons: ['summer', 'autumn'], weight: 5, xp: 14, object: PICK },

  // ── Autumn ──
  { id: 'wild_chestnut', item: 'wild_chestnut', where: ['forest', 'village'], seasons: ['autumn'], weight: 10, xp: 5, object: PICK },
  { id: 'pine_nut', item: 'pine_nut', where: ['pass', 'forest'], seasons: ['autumn'], weight: 7, xp: 6, object: PICK },
  { id: 'goldfan_nut', item: 'goldfan_nut', where: ['village', 'ruins'], seasons: ['autumn'], weight: 6, xp: 6, object: PICK },
  { id: 'russet_bolete', item: 'russet_bolete', where: ['forest', 'grove'], seasons: ['autumn'], weight: 9, xp: 8, object: PICK },
  { id: 'russet_bolete@rain', item: 'russet_bolete', where: ['forest', 'grove', 'farm'], seasons: ['autumn'], weight: 6, xp: 8, object: PICK, when: AFTER_RAIN },
  { id: 'climbing_grape', item: 'climbing_grape', where: ['forest', 'lake', 'village'], seasons: ['autumn'], weight: 9, xp: 5, object: PICK },
  { id: 'thornhip', item: 'thornhip', where: ['pasture', 'pass'], seasons: ['autumn', 'winter'], weight: 7, xp: 5, object: PICK },
  { id: 'ember_leaf', item: 'ember_leaf', where: ['forest', 'village', 'farm'], seasons: ['autumn'], weight: 8, xp: 2, object: PICK },
  { id: 'ditch_caltrop', item: 'ditch_caltrop', where: ['paddies'], seasons: ['autumn'], weight: 9, xp: 6, object: PICK },

  // ── Winter ──
  { id: 'snowroot', item: 'snowroot', where: ['farm', 'forest', 'pasture'], seasons: ['winter'], weight: 10, xp: 7, object: DIG },
  { id: 'frostcress', item: 'frostcress', where: ['springs', 'lake'], seasons: ['winter'], weight: 9, xp: 6, object: PICK },
  { id: 'rimecap', item: 'rimecap', where: ['forest', 'grove'], seasons: ['winter'], weight: 7, xp: 10, object: PICK },
  { id: 'hushberry', item: 'hushberry', where: ['forest', 'pass'], seasons: ['winter'], weight: 8, xp: 6, object: PICK },
  { id: 'snowroot@paddies', item: 'snowroot', where: ['paddies'], seasons: ['winter'], weight: 6, xp: 7, object: DIG },

  // ── Hot springs, all year ──
  { id: 'spring_cress', item: 'spring_cress', where: ['springs'], seasons: ALL_SEASONS, weight: 10, xp: 5, object: PICK },
  { id: 'spring_salt', item: 'spring_salt', where: ['springs'], seasons: ALL_SEASONS, weight: 5, xp: 8, object: PICK },
] satisfies ForageDef[];
