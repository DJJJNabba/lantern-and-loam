/**
 * Farm crafting (kind 'craft'): every machine, irrigation, scare-chimes, logs, tappers, the fish trap and fertilizers.
 * Owner: craftdata. Costs follow docs/design/economy.md §9 (deviations noted inline and in crafting.md §4).
 * station 'workbench' unless the thing is trivially hand-made (station omitted = craft anywhere).
 */
import type { RecipeDef } from '@/core/schema';
import { U, craft, HAND } from './_data/lib';

const POSY_TEA = U.quest('posy_first_tea', U.h('posy', 2));

export default [
  // ── tea machines ────────────────────────────────────────────────────────────────────────────────────────────────
  craft('withering_rack', 'withering_rack', 1, [['bamboo', 20], ['fiber', 5]], POSY_TEA, 'tea_machines'),
  // final wave: no hardwood — the four starter tea machines must be buildable the week Posy's lesson lands (spring wk 2–3)
  craft('rolling_table', 'rolling_table', 1, [['wood', 30], ['fiber', 5]], POSY_TEA, 'tea_machines'),
  craft('oxidation_basket', 'oxidation_basket', 1, [['bamboo', 15], ['fiber', 10]], POSY_TEA, 'tea_machines'),
  // economy §9 says 1 iron bar at Teacraft 2; copper + Posy's lesson completes the chain on day one of tea
  // (iron only starts on floor 11, and a tea chain without a firing pan makes no finished tea).
  craft('firing_pan', 'firing_pan', 1, [['copper_bar', 1], ['clay', 10]], POSY_TEA, 'tea_machines'),
  craft('stone_mill', 'stone_mill', 1, [['stone', 30], ['hardwood', 2]], U.sk('teacraft', 5), 'tea_machines'),
  craft('tea_cellar_shelf', 'tea_cellar_shelf', 1, [['wood', 20], ['clay', 10], ['hardwood', 2]], U.sk('teacraft', 6), 'tea_machines'),

  // ── artisan machines ───────────────────────────────────────────────────────────────────────────────────────────
  craft('drying_rack', 'drying_rack', 1, [['bamboo', 15], ['fiber', 10]], U.d, 'machines'),
  craft('pickling_crock', 'pickling_crock', 1, [['clay', 20], ['stone', 5]], U.sk('farming', 2), 'machines'),
  craft('preserves_pot', 'preserves_pot', 1, [['copper_bar', 1], ['clay', 15]], U.sk('farming', 3), 'machines'),
  craft('mill', 'mill', 1, [['stone', 40], ['wood', 10]], U.sk('farming', 3), 'machines'),
  craft('bee_hive', 'bee_hive', 1, [['wood', 25], ['resin', 2]], U.sk('farming', 3), 'machines'),
  craft('oil_press', 'oil_press', 1, [['wood', 20], ['iron_bar', 1]], U.sk('farming', 4), 'machines'),
  craft('charcoal_kiln', 'charcoal_kiln', 1, [['clay', 20], ['stone', 10]], U.sk('farming', 4), 'machines'),
  craft('vinegar_jar', 'vinegar_jar', 1, [['clay', 15], ['resin', 1]], U.sk('farming', 5), 'machines'),
  craft('miso_vat', 'miso_vat', 1, [['wood', 25], ['stone', 10], ['hardwood', 2]], U.sk('farming', 5), 'machines'),
  craft('fermenting_cask', 'fermenting_cask', 1, [['wood', 30], ['bamboo', 5], ['hardwood', 1]], U.sk('farming', 6), 'machines'),
  craft('seed_maker', 'seed_maker', 1, [['wood', 20], ['iron_bar', 1], ['fiber', 5]], U.sk('farming', 8), 'machines'),
  craft('rice_polisher', 'rice_polisher', 1, [['wood', 20], ['bamboo', 5]], U.h('anselm', 3), 'machines'),
  craft('incense_roller', 'incense_roller', 1, [['wood', 10], ['resin', 5]], U.h('yew', 2), 'machines'),
  // Ranching milestones = friendship with Bram (he sells the animals); the loom also comes with the Herd lantern.
  craft('churn', 'churn', 1, [['wood', 20]], U.h('bram', 2), 'machines'),
  craft('cheese_press', 'cheese_press', 1, [['wood', 25], ['copper_bar', 1]], U.h('bram', 3), 'machines'),
  craft('loom', 'loom', 1, [['wood', 40], ['hardwood', 5]], { hearts: { npc: 'bram', min: 5 }, flag: 'lantern.herd' }, 'machines'),
  craft('furnace', 'furnace', 1, [['stone', 25], ['clay', 10], ['copper_ore', 5]], U.sk('delving', 1), 'machines'),

  // ── irrigation ─────────────────────────────────────────────────────────────────────────────────────────────────
  craft('bamboo_flume', 'bamboo_flume', 5, [['bamboo', 5], ['fiber', 2]], U.d, 'irrigation'),
  craft('flume_gate', 'flume_gate', 1, [['bamboo', 2], ['wood', 5]], U.d, 'irrigation'),
  craft('drip_head', 'drip_head', 1, [['clay', 2], ['bamboo', 1], ['copper_bar', 1]], U.sk('farming', 3), 'irrigation'),
  craft('paddy_sluice', 'paddy_sluice', 1, [['stone', 10], ['wood', 5], ['bamboo', 2]], U.h('anselm', 2), 'irrigation'),

  // ── scare, logs, tapping, traps ────────────────────────────────────────────────────────────────────────────────
  craft('scare_chime', 'scare_chime', 1, [['bamboo', 10], ['fiber', 2], ['stone', 1]], U.d, 'scare'),
  craft('bronze_scare_chime', 'bronze_scare_chime', 1, [['copper_bar', 2], ['wood', 10]], U.h('tobin', 3), 'scare'),
  craft('yard_scarecrow_post', 'yard_scarecrow_post', 1, [['wood', 3], ['fiber', 8]], U.d, 'scare', HAND),
  craft('mushroom_log', 'mushroom_log', 1, [['hardwood', 10], ['moss', 1]], U.h('sorrel', 2), 'farm'),
  craft('tapper', 'tapper', 1, [['wood', 30], ['copper_bar', 1]], U.sk('foraging', 3), 'farm'),
  craft('brass_tapper', 'brass_tapper', 1, [['hardwood', 10], ['copper_bar', 3], ['iron_bar', 1]], U.sk('foraging', 8), 'farm'),
  craft('fish_trap', 'fish_trap', 1, [['bamboo', 15], ['fiber', 10], ['reed', 5]], U.sk('fishing', 3), 'farm'),

  // ── fertilizers (hand-mixed) ───────────────────────────────────────────────────────────────────────────────────
  craft('loam_fertilizer', 'loam_fertilizer', 2, [['fiber', 2], ['moss', 1]], U.d, 'fertilizer', HAND),
  craft('loam_fertilizer_pondweed', 'loam_fertilizer', 2, [['clump_of_pondweed', 3]], U.d, 'fertilizer', HAND),
  craft('loam_fertilizer_moss_tuft', 'loam_fertilizer', 3, [['moss_tuft', 3], ['fiber', 1]], U.sk('delving', 2), 'fertilizer', HAND),
  craft('quickroot_tonic', 'quickroot_tonic', 1, [['fiber', 2], ['sap', 1]], U.sk('farming', 2), 'fertilizer', HAND),
  craft('dew_moss', 'dew_moss', 1, [['moss', 3], ['clay', 1]], U.sk('farming', 2), 'fertilizer', HAND),
  craft('rich_loam', 'rich_loam', 1, [['loam_fertilizer', 2], ['clay', 1], ['coal', 1]], U.sk('farming', 4), 'fertilizer', HAND),
  craft('rich_loam_ash', 'rich_loam', 2, [['loam_fertilizer', 2], ['ash_down', 1]], U.sk('farming', 4), 'fertilizer', HAND),
  craft('deep_dew_moss', 'deep_dew_moss', 1, [['dew_moss', 2], ['clay', 1]], U.sk('farming', 6), 'fertilizer', HAND),
  craft('swiftroot_tonic', 'swiftroot_tonic', 1, [['quickroot_tonic', 1], ['resin', 1], ['iron_bar', 1]], U.sk('farming', 7), 'fertilizer', HAND),
  craft('swiftroot_tonic_slime', 'swiftroot_tonic', 2, [['quickroot_tonic', 2], ['glow_slime', 1]], U.sk('farming', 7), 'fertilizer', HAND),
  craft('mist_tonic', 'mist_tonic', 1, [['mistblossom_petal', 1], ['moss', 1], ['clay', 1]], U.sk('teacraft', 4), 'fertilizer', HAND),
  craft('spirit_loam', 'spirit_loam', 1, [['rich_loam', 2], ['mistmote_lichen', 1]], U.flag('lantern.grove'), 'fertilizer', HAND),
] satisfies RecipeDef[];
