/**
 * Recipe-card prices (owner: craftdata). A recipe with `unlock.shop: '<shop>'` is sold as a card in that shop at
 * this price; tests/content/craft.test.ts checks that every such recipe has a price here.
 */
export const RECIPE_CARD_PRICE: Record<string, number> = {
  // Steamrest Inn (Berto)
  miso_noodle_soup: 600, golden_squash_buns: 500, dumpling_broth: 900, honeycomb_pastries: 700, steamrest_eggs: 300,
  // Quince Pantry
  sweet_bean_buns: 400, tofu_rice_bowl: 500, red_bean_soup: 350,
  // Orlo's Catch
  miso_glazed_carp: 600, hung_smelt: 400,
  // Vey Apothecary
  wood_ear_salad: 400,
  // Delvers' Lodge
  miso_rice_balls: 500, rice_crackers: 300,
  // Brandt Carpentry
  lantern_floor_lamp: 400,
  // Festival stalls (one dish + one craft each)
  first_flush_rice: 800, flag_ribbon: 100,
  mistblossom_dumplings: 600, petal_garland: 200, yard_picnic_mat: 300,
  splash_day_noodles: 700, ribboned_straw_hat: 200,
  firefly_parcels: 600, vigil_lantern_hood: 150,
  obens_pot: 1000, rice_sheaf_bundle: 200,
  lanternfall_chestnut_soup: 800, lantern_floating: 250,
  snowfair_ginger_soup: 800, bath_salts: 250,
  long_night_soup: 1200, nine_dot_cutout: 100,
};
