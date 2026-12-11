/**
 * Supplies (kind 'craft'): paper, bait and tackle, junk recycling, lantern fuel, remedies, Depths gear and charms,
 * and the festival crafts. Owner: craftdata. Monster-part recipes follow docs/design/depths.md §4.2.
 */
import type { RecipeDef } from '@/core/schema';
import { U, craft, HAND } from './_data/lib';


export default [
  // ── materials ──────────────────────────────────────────────────────────────────────────────────────────────────
  craft('bark_paper', 'bark_paper', 2, [['fiber', 4], ['sap', 1]], U.d, 'materials', HAND),
  craft('bark_paper_mulberry', 'bark_paper', 3, [['mulberry_leaves', 4], ['sap', 1]], U.d, 'materials', HAND),

  // ── bait ───────────────────────────────────────────────────────────────────────────────────────────────────────
  craft('bran_ball', 'bran_ball', 4, [['grain_mash', 1]], U.sk('fishing', 2), 'bait', HAND),
  craft('hopper_bait', 'hopper_bait', 3, [['tag:bug', 1]], U.h('juno', 2), 'bait', HAND),
  craft('glowmoss_bait', 'glowmoss_bait', 3, [['moss_tuft', 2], ['fiber', 1]], U.sk('fishing', 4), 'bait', HAND),
  craft('glowmoss_bait_slime', 'glowmoss_bait', 5, [['glow_slime', 1], ['fiber', 1]], U.sk('fishing', 4), 'bait', HAND),
  craft('dewcap_paste', 'dewcap_paste', 3, [['dewcap', 1], ['rice_flour', 1]], { skill: { id: 'fishing', level: 6 }, hearts: { npc: 'sorrel', min: 4 } }, 'bait', HAND),
  craft('sinker_dough', 'sinker_dough', 4, [['rice_flour', 1], ['stone', 2]], U.sk('fishing', 7), 'bait', HAND),
  craft('root_bait', 'root_bait', 5, [['rootnose_whisker', 2]], U.sk('fishing', 1), 'bait', HAND),
  craft('fin_bait', 'fin_bait', 4, [['seam_eel_fin', 1]], U.sk('fishing', 8), 'bait', HAND),

  // ── tackle ─────────────────────────────────────────────────────────────────────────────────────────────────────
  craft('cork_float', 'cork_float', 1, [['wood', 3], ['resin', 1]], U.sk('fishing', 1), 'tackle'),
  craft('split_sinker', 'split_sinker', 3, [['copper_bar', 1]], U.sk('fishing', 3), 'tackle'),
  craft('brass_spinner', 'brass_spinner', 1, [['copper_bar', 2], ['cave_pearl', 1]], U.sk('fishing', 5), 'tackle'),
  craft('silk_leader', 'silk_leader', 2, [['silk_cocoon', 1]], U.sk('fishing', 6), 'tackle'),
  craft('bell_float', 'bell_float', 1, [['bell_shard', 1], ['wood', 2]], U.h('tobin', 4), 'tackle'),
  craft('red_cord_knot', 'red_cord_knot', 1, [['fiber', 5], ['ochre_nodule', 1], ['silk_cocoon', 1]], U.sk('fishing', 9), 'tackle'),

  // ── recycling (fishing junk and odds) ──────────────────────────────────────────────────────────────────────────
  craft('recycle_driftwood', 'wood', 3, [['driftwood', 1]], U.d, 'recycling', HAND),
  craft('recycle_tangled_line', 'fiber', 3, [['tangled_line', 1]], U.d, 'recycling', HAND),
  craft('recycle_sandal', 'fiber', 2, [['waterlogged_sandal', 1]], U.d, 'recycling', HAND),
  craft('recycle_lantern_paper', 'bark_paper', 1, [['soggy_lantern_paper', 2]], U.d, 'recycling', HAND),
  craft('recycle_teacup', 'clay', 2, [['cracked_teacup', 1]], U.d, 'recycling', HAND),

  // ── lantern fuel ───────────────────────────────────────────────────────────────────────────────────────────────
  craft('lamp_oil', 'lamp_oil', 4, [['tag:oil', 1]], U.h('lune', 1), 'fuel'),
  craft('tallow_candle', 'tallow_candle', 2, [['tallow_lump', 1], ['fiber', 1]], U.sk('delving', 3), 'fuel', HAND),

  // ── remedies ───────────────────────────────────────────────────────────────────────────────────────────────────
  craft('wardwort_salve', 'wardwort_salve', 2, [['wardwort', 2], ['moss', 1]], U.h('maren', 1), 'remedies'),
  craft('ember_salve', 'ember_salve', 2, [['wyrm_scale', 1], ['wardwort', 1]], U.h('maren', 4), 'remedies'),
  craft('dreamless_draught', 'dreamless_draught', 1, [['gloom_essence', 1], ['hushberry', 2]], U.h('sorrel', 6), 'remedies'),

  // ── Depths gear (depths.md §6.2 'craft' items) ─────────────────────────────────────────────────────────────────
  craft('charm_moss_knot', 'charm_moss_knot', 1, [['moss_tuft', 10], ['fiber', 3]], U.sk('combat', 1), 'gear'),
  craft('charm_wick_bead', 'charm_wick_bead', 1, [['wick_dust', 6], ['cellar_quartz', 1]], U.sk('delving', 2), 'gear'),
  craft('hat_felt_hood', 'hat_felt_hood', 1, [['bat_felt', 8], ['fiber', 5]], U.sk('combat', 2), 'gear'),
  craft('boots_eft_skin', 'boots_eft_skin', 1, [['eft_tail', 6], ['fiber', 4]], U.sk('combat', 3), 'gear'),
  craft('hat_crab_helm', 'hat_crab_helm', 1, [['crab_plate', 6], ['copper_bar', 1]], U.sk('combat', 4), 'gear'),
  craft('charm_crab_claw', 'charm_crab_claw', 1, [['crab_plate', 4], ['fiber', 2]], U.sk('combat', 5), 'gear'),
  craft('charm_echo_bell', 'charm_echo_bell', 1, [['bell_shard', 5], ['copper_bar', 1]], U.h('tobin', 5), 'gear'),
  craft('hat_mistglass_visor', 'hat_mistglass_visor', 1, [['mistglass', 4], ['lurcher_fur', 3], ['silver_bar', 1]], U.sk('delving', 6), 'gear'),
  craft('boots_glasswing', 'boots_glasswing', 1, [['glasswing_scale', 6], ['silver_bar', 1]], U.sk('combat', 6), 'gear'),
  craft('boots_leveret', 'boots_leveret', 1, [['leveret_tuft', 6], ['angora_yarn', 1]], U.sk('combat', 8), 'gear'),
  craft('charm_ember_heart', 'charm_ember_heart', 1, [['embershard', 5], ['beetle_carapace', 4], ['gold_bar', 1]], U.sk('combat', 9), 'gear'),

  // ── skill charms ───────────────────────────────────────────────────────────────────────────────────────────────
  craft('charm_seed_knot', 'charm_seed_knot', 1, [['fiber', 10], ['tag:seed', 9]], U.sk('farming', 5), 'charms'),
  craft('charm_cedar_token', 'charm_cedar_token', 1, [['hardwood', 3], ['cedar_balm', 1]], U.sk('foraging', 5), 'charms'),
  craft('charm_float_bead', 'charm_float_bead', 1, [['wood', 2], ['cork_float', 1], ['ochre_nodule', 1]], U.h('kesh', 3), 'charms'),
  craft('charm_tea_bud', 'charm_tea_bud', 1, [['tea_bud', 3], ['resin', 2], ['silver_bar', 1]], U.h('ysolde', 4), 'charms'),
  craft('charm_hearth_pebble', 'charm_hearth_pebble', 1, [['embershard', 1], ['stone', 5]], U.sk('delving', 5), 'charms'),

  // ── festival crafts (recipe cards at each festival stall) ──────────────────────────────────────────────────────
  craft('flag_ribbon', 'flag_ribbon', 2, [['fiber', 3], ['tag:herb', 1]], U.shop('festival_first_flush'), 'festival', HAND),
  craft('petal_garland', 'petal_garland', 1, [['mistblossom_petal', 5], ['fiber', 2]], U.shop('festival_mistblossom_viewing'), 'festival', HAND),
  craft('ribboned_straw_hat', 'ribboned_straw_hat', 1, [['reed', 10], ['fiber', 5]], U.shop('festival_paddy_splash'), 'festival', HAND),
  craft('vigil_lantern_hood', 'vigil_lantern_hood', 1, [['bark_paper', 1], ['hushberry', 1]], U.shop('festival_firefly_vigil'), 'festival', HAND),
  craft('rice_sheaf_bundle', 'rice_sheaf_bundle', 1, [['tag:grain', 5], ['fiber', 2]], U.shop('festival_harvest_table'), 'festival', HAND),
  craft('bath_salts', 'bath_salts', 2, [['spring_salt', 2], ['tag:herb', 1]], U.shop('festival_steam_snow_fair'), 'festival', HAND),
  craft('nine_dot_cutout', 'nine_dot_cutout', 3, [['bark_paper', 1]], U.shop('festival_long_night_kindling'), 'festival', HAND),
] satisfies RecipeDef[];
