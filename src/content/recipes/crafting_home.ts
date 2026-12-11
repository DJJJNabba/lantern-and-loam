/**
 * Home and yard crafting (kind 'craft'): stations, storage, fences, gates, paths, yard fixtures, every placeable
 * lantern, and a selection of furniture (the rest is the carpenter's catalogue, shops/carpentry.ts). Owner: craftdata.
 * Lantern colours come from what you dye the bark paper with. Stone lanterns are Stellan's craft (the old mason).
 */
import type { RecipeDef } from '@/core/schema';
import { U, craft, HAND } from './_data/lib';


export default [
  // ── stations and storage ───────────────────────────────────────────────────────────────────────────────────────
  craft('workbench', 'workbench', 1, [['wood', 30], ['stone', 15]], U.d, 'stations', HAND),
  craft('chest', 'chest', 1, [['wood', 40], ['fiber', 5]], U.d, 'storage', HAND),
  craft('yard_campfire', 'yard_campfire', 1, [['stone', 10], ['wood', 10]], U.d, 'stations', HAND),
  craft('tea_table', 'tea_table', 1, [['wood', 20], ['hardwood', 2], ['clay', 5]], U.sk('teacraft', 1), 'stations'),
  // A second stove (tea shed, porch). The farmhouse kitchen upgrade comes with its own.
  craft('kitchen_stove', 'kitchen_stove', 1, [['clay', 30], ['stone', 20], ['iron_bar', 1]], U.h('berto', 4), 'stations'),
  craft('yard_shipping_crate', 'yard_shipping_crate', 1, [['wood', 30], ['fiber', 5]], U.d, 'storage'),
  craft('yard_compost_bin', 'yard_compost_bin', 1, [['wood', 20], ['fiber', 10]], U.d, 'storage'),
  craft('yard_feed_trough', 'yard_feed_trough', 1, [['wood', 15]], U.h('bram', 1), 'storage'),
  craft('yard_water_trough', 'yard_water_trough', 1, [['stone', 15], ['wood', 5]], U.h('bram', 1), 'storage'),

  // ── fences and gates (hand-made) ───────────────────────────────────────────────────────────────────────────────
  craft('fence_rope', 'fence_rope', 4, [['fiber', 4], ['wood', 1]], U.d, 'fences', HAND),
  craft('fence_bamboo', 'fence_bamboo', 4, [['bamboo', 3]], U.d, 'fences', HAND),
  craft('fence_wood', 'fence_wood', 4, [['wood', 5]], U.d, 'fences', HAND),
  craft('fence_stone', 'fence_stone', 4, [['stone', 6]], U.h('ilka', 2), 'fences', HAND),
  craft('gate_bamboo', 'gate_bamboo', 1, [['bamboo', 6], ['fiber', 2]], U.d, 'fences', HAND),
  craft('gate_wood', 'gate_wood', 1, [['wood', 10]], U.d, 'fences', HAND),

  // ── paths (hand-made) ──────────────────────────────────────────────────────────────────────────────────────────
  craft('path_gravel', 'path_gravel', 4, [['stone', 2]], U.d, 'paths', HAND),
  craft('path_stepping_stone', 'path_stepping_stone', 2, [['stone', 2]], U.d, 'paths', HAND),
  craft('path_plank', 'path_plank', 2, [['wood', 2]], U.d, 'paths', HAND),
  craft('path_flagstone', 'path_flagstone', 2, [['stone', 4]], U.h('ilka', 1), 'paths', HAND),
  craft('path_brick', 'path_brick', 2, [['clay', 3], ['coal', 1]], U.h('stellan', 2), 'paths', HAND),

  // ── lanterns ───────────────────────────────────────────────────────────────────────────────────────────────────
  craft('lantern_candle_cluster', 'lantern_candle_cluster', 1, [['resin', 2], ['fiber', 1]], U.d, 'lighting', HAND),
  craft('lantern_candle_cluster_tallow', 'lantern_candle_cluster', 2, [['tallow_lump', 1], ['fiber', 1]], U.d, 'lighting', HAND),
  craft('lantern_paper_amber', 'lantern_paper_amber', 1, [['bark_paper', 2], ['bamboo', 2], ['resin', 1]], U.d, 'lighting'),
  craft('lantern_paper_red', 'lantern_paper_red', 1, [['bark_paper', 2], ['bamboo', 2], ['resin', 1], ['chili', 2]], U.h('lune', 2), 'lighting'),
  craft('lantern_paper_pink', 'lantern_paper_pink', 1, [['bark_paper', 2], ['bamboo', 2], ['resin', 1], ['mistblossom_petal', 2]], U.h('lune', 2), 'lighting'),
  craft('lantern_paper_green', 'lantern_paper_green', 1, [['bark_paper', 2], ['bamboo', 2], ['resin', 1], ['tag:herb', 2]], U.h('lune', 3), 'lighting'),
  craft('lantern_paper_blue', 'lantern_paper_blue', 1, [['bark_paper', 2], ['bamboo', 2], ['resin', 1], ['mistglass', 1]], { hearts: { npc: 'lune', min: 6 }, flag: 'lantern.craft' }, 'lighting'),
  craft('lantern_floating', 'lantern_floating', 2, [['bark_paper', 1], ['bamboo', 1], ['resin', 1]], U.shop('festival_lanternfall'), 'lighting'),
  craft('lantern_hanging_pole', 'lantern_hanging_pole', 1, [['bamboo', 6], ['bark_paper', 2], ['resin', 1]], U.sk('foraging', 2), 'lighting'),
  craft('lantern_floor_lamp', 'lantern_floor_lamp', 1, [['wood', 6], ['bark_paper', 2], ['resin', 1]], U.shop('carpentry'), 'lighting'),
  craft('lantern_post', 'lantern_post', 1, [['wood', 10], ['copper_bar', 1], ['bark_paper', 1]], U.sk('farming', 1), 'lighting'),
  craft('lantern_string_post', 'lantern_string_post', 1, [['wood', 8], ['bark_paper', 3], ['copper_bar', 1]], U.h('lune', 4), 'lighting'),
  craft('lantern_stone_small', 'lantern_stone_small', 1, [['stone', 20], ['coal', 1]], U.h('stellan', 2), 'lighting'),
  craft('lantern_stone_tall', 'lantern_stone_tall', 1, [['stone', 40], ['iron_bar', 1], ['coal', 1]], U.h('stellan', 5), 'lighting'),

  // ── yard decor ─────────────────────────────────────────────────────────────────────────────────────────────────
  craft('yard_sign', 'yard_sign', 1, [['wood', 5]], U.d, 'yard', HAND),
  craft('yard_hay_bale', 'yard_hay_bale', 1, [['hay', 2]], U.d, 'yard', HAND),
  craft('yard_wood_pile', 'yard_wood_pile', 1, [['wood', 15]], U.d, 'yard', HAND),
  craft('yard_barrel', 'yard_barrel', 1, [['wood', 12], ['copper_bar', 1]], U.sk('farming', 2), 'yard'),
  craft('yard_bench', 'yard_bench', 1, [['wood', 15]], U.h('ilka', 1), 'yard'),
  craft('yard_flower_box', 'yard_flower_box', 1, [['wood', 8], ['tag:flower', 2]], U.sk('farming', 2), 'yard'),
  craft('yard_trellis_arch', 'yard_trellis_arch', 1, [['bamboo', 12], ['fiber', 6]], U.sk('farming', 5), 'yard'),
  craft('yard_bird_bath', 'yard_bird_bath', 1, [['stone', 20]], U.h('juno', 2), 'yard'),
  craft('yard_stone_basin', 'yard_stone_basin', 1, [['stone', 25], ['moss', 2]], U.h('stellan', 3), 'yard'),
  craft('yard_wind_chime', 'yard_wind_chime', 1, [['copper_bar', 1], ['bamboo', 4]], U.h('tobin', 2), 'yard'),
  craft('yard_wind_chime_bell', 'yard_wind_chime', 2, [['bell_shard', 1], ['bamboo', 4]], U.h('tobin', 2), 'yard'),
  craft('yard_picnic_mat', 'yard_picnic_mat', 1, [['fiber', 15], ['reed', 5]], U.shop('festival_mistblossom_viewing'), 'yard', HAND),
  craft('yard_bee_skep_decor', 'yard_bee_skep_decor', 1, [['fiber', 12], ['reed', 4]], U.sk('farming', 3), 'yard', HAND),
  craft('yard_kennel', 'yard_kennel', 1, [['wood', 30], ['hardwood', 2]], U.h('hollis', 3), 'yard'),

  // ── furniture selection (the rest is in the carpenter's catalogue) ─────────────────────────────────────────────
  craft('furn_stool', 'furn_stool', 1, [['wood', 8]], U.d, 'furniture'),
  craft('furn_low_table', 'furn_low_table', 1, [['wood', 20], ['hardwood', 1]], U.h('ilka', 2), 'furniture'),
  craft('furn_side_table', 'furn_side_table', 1, [['wood', 12]], U.d, 'furniture'),
  craft('furn_bench', 'furn_bench', 1, [['wood', 18]], U.h('ilka', 1), 'furniture'),
  craft('furn_cushion_red', 'furn_cushion_red', 1, [['fiber', 6], ['chili', 1]], U.d, 'furniture', HAND),
  craft('furn_cushion_indigo', 'furn_cushion_indigo', 1, [['fiber', 6], ['hushberry', 1]], U.d, 'furniture', HAND),
  craft('furn_cushion_green', 'furn_cushion_green', 1, [['fiber', 6], ['tag:herb', 1]], U.d, 'furniture', HAND),
  craft('furn_cushion_gold', 'furn_cushion_gold', 1, [['fiber', 6], ['chrysanthemum', 1]], U.d, 'furniture', HAND),
  craft('furn_cushion_plum', 'furn_cushion_plum', 1, [['fiber', 6], ['climbing_grape', 1]], U.d, 'furniture', HAND),
  craft('furn_basket', 'furn_basket', 1, [['bamboo', 6]], U.d, 'furniture', HAND),
  craft('furn_sack_rice', 'furn_sack_rice', 1, [['fiber', 8], ['rice', 5]], U.d, 'furniture', HAND),
  craft('furn_crate', 'furn_crate', 1, [['wood', 8]], U.d, 'furniture'),
  craft('furn_barrel', 'furn_barrel', 1, [['wood', 15], ['copper_bar', 1]], U.sk('farming', 2), 'furniture'),
  craft('furn_crock', 'furn_crock', 1, [['clay', 12]], U.sk('farming', 2), 'furniture'),
  craft('furn_tea_chest', 'furn_tea_chest', 1, [['wood', 10], ['bark_paper', 2]], U.sk('teacraft', 2), 'furniture'),
  craft('furn_hanging_herbs', 'furn_hanging_herbs', 1, [['tag:herb', 4], ['fiber', 2]], U.h('sorrel', 1), 'furniture', HAND),
  craft('furn_wall_shelf', 'furn_wall_shelf', 1, [['wood', 10]], U.d, 'furniture'),
  craft('furn_rug_woven', 'furn_rug_woven', 1, [['reed', 20], ['fiber', 10]], U.sk('foraging', 4), 'furniture'),
  craft('furn_rug_small', 'furn_rug_small', 1, [['angora_yarn', 1]], U.h('bram', 4), 'furniture'),
  craft('furn_plant_fern', 'furn_plant_fern', 1, [['fiddlehead', 2], ['clay', 4]], U.sk('foraging', 2), 'furniture'),
  craft('furn_plant_bamboo', 'furn_plant_bamboo', 1, [['bamboo_rhizome', 1], ['clay', 6]], U.sk('foraging', 4), 'furniture'),
  craft('furn_bonsai_pine', 'furn_bonsai_pine', 1, [['pine_cone', 1], ['clay', 10], ['moss', 3]], U.sk('foraging', 8), 'furniture'),
  craft('furn_bonsai_maple', 'furn_bonsai_maple', 1, [['maple_key', 1], ['clay', 10], ['moss', 3]], U.sk('foraging', 8), 'furniture'),
  craft('furn_vase_round', 'furn_vase_round', 1, [['clay', 10]], U.h('ilka', 3), 'furniture'),
  craft('furn_vase_branches', 'furn_vase_branches', 1, [['furn_vase_round', 1], ['ember_leaf', 3]], U.h('ilka', 3), 'furniture'),
  craft('furn_candle_stand', 'furn_candle_stand', 1, [['copper_bar', 1], ['resin', 2]], U.h('lune', 1), 'furniture'),
  craft('furn_lantern_table', 'furn_lantern_table', 1, [['wood', 4], ['bark_paper', 2], ['resin', 1]], U.h('lune', 2), 'furniture'),
  craft('furn_lamp_paper', 'furn_lamp_paper', 1, [['bamboo', 5], ['bark_paper', 3], ['resin', 1]], U.h('lune', 3), 'furniture'),
  craft('furn_lantern_hanging_red', 'furn_lantern_hanging_red', 1, [['bark_paper', 2], ['chili', 2], ['resin', 1]], U.h('lune', 5), 'furniture'),
  craft('furn_spirit_lamp', 'furn_spirit_lamp', 1, [['mistglass', 3], ['veilbloom', 1], ['silver_bar', 1]], U.flag('lantern.moon'), 'furniture'),
  craft('furn_hearth_pit', 'furn_hearth_pit', 1, [['stone', 40], ['clay', 10], ['embershard', 2]], U.h('stellan', 6), 'furniture'),
] satisfies RecipeDef[];
