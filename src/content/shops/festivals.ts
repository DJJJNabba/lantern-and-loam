/**
 * Festival stalls `festival_<id>` (FestivalDef.shop). Open only during the festival (hours come from the FestivalDef,
 * so none are set here). Maribel runs the food and Fen brings festival-only stock (cast.md). Each stall sells its
 * speciality dish and festival craft, and lists their recipe cards (shops/_recipe_cards.ts). Owner: craftdata.
 * Festival ids: first_flush, mistblossom_viewing, paddy_splash, firefly_vigil, harvest_table, lanternfall,
 * steam_snow_fair, long_night_kindling.
 */
import type { ShopDef, ShopEntry } from '@/core/schema';
import { e } from './_lib';

const stall = (id: string, name: string, stock: ShopEntry[], greet: string[]): ShopDef => ({
  id: `festival_${id}`, name, stock, greet,
});

export default [
  stall('first_flush', 'First Flush Stalls', [
    e('first_flush_rice', { stock: 5 }), e('tea_smoked_eggs', { stock: 6 }), e('brewed_green_tea', { stock: 8 }),
    e('flag_ribbon', { stock: 10 }), e('tea_kettlewick_seeds', { stock: 3 }), e('tea_broadleaf_seeds', { stock: 2 }),
  ], ['Hi hi! Tea rice, tea eggs, tea tea! A flag on every stem!', 'First to Pekoe, then to you. Eat while it\'s green.']),

  stall('mistblossom_viewing', 'Blossom Picnic Stall', [
    e('mistblossom_dumplings', { stock: 9 }), e('sweet_bean_buns', { stock: 6 }), e('petal_garland', { stock: 5 }),
    e('lantern_paper_pink', { stock: 3 }), e('yard_picnic_mat', { price: 80, stock: 3 }), e('mistblossom_seed', { price: 180, stock: 1 }),
  ], ['She\'s breathing pink! Dumplings while they\'re soft!', 'Nine petals, one wish. Ten dumplings, no regrets.']),

  stall('paddy_splash', 'Splash-Day Stall', [
    e('splash_day_noodles', { stock: 6 }), e('smashed_cucumber', { stock: 8 }), e('chilled_cloudmelon', { stock: 8 }),
    e('roasted_buckwheat_tea', { stock: 10 }), e('ribboned_straw_hat', { stock: 4 }), e('rice_seeds', { stock: 10 }),
  ], ['Feet in, back bent, rows straight — and then noodles!', 'Cold noodles for muddy hands. Wash first. Or don\'t. It\'s a festival.']),

  stall('firefly_vigil', 'Vigil Table', [
    e('firefly_parcels', { stock: 9 }), e('brookmint_infusion', { stock: 10 }), e('vigil_lantern_hood', { stock: 8 }),
    e('berry_jelly', { stock: 4 }),
  ], ['Walk soft. Parcels are on the cloth. Leave a chime in the bowl.', 'Nothing hot tonight. Just sweet, and cool, and quiet.']),

  stall('harvest_table', 'Harvest Table Stall', [
    e('obens_pot', { stock: 3 }), e('chestnut_rice', { stock: 5 }), e('persimmon_cake', { stock: 3 }),
    e('rice_wine', { price: 460, stock: 4 }), e('rice_sheaf_bundle', { stock: 6 }), e('crock_shelf_plate', { stock: 2 }),
  ], ['For Oben, first! Then you. Sit, there\'s room.', 'Bring a dish, take a dish. It\'s honest, all of it.']),

  stall('lanternfall', 'Lantern Bridge Stall', [
    e('lanternfall_chestnut_soup', { stock: 6 }), e('ember_roast_sweet_potato', { stock: 8 }), e('rice_crackers', { stock: 10 }),
    e('lantern_floating', { stock: 10 }), e('bark_paper', { stock: 20 }), e('lantern_paper_amber', { stock: 4 }),
  ], ['Carry it down! Paper\'s by the bridge, brushes by the soup.', 'Tell them we\'re here. And eat something warm before the bell.']),

  stall('steam_snow_fair', 'Steam & Snow Stall', [
    e('snowfair_ginger_soup', { stock: 8 }), e('steamrest_eggs', { stock: 12 }), e('butter_tea', { stock: 6 }),
    e('hot_toasted_nuts', { stock: 10 }), e('bath_salts', { stock: 6 }), e('tallow_candle', { stock: 10 }),
  ], ['Steam and snow! Ginger soup for the brave, eggs for the braver.', 'In you go — after a cup. Doctor\'s orders. Well. Berto\'s orders.']),

  stall('long_night_kindling', 'Kindling Stall', [
    e('long_night_soup', { stock: 9 }), e('nine_dot_honey_cakes', { stock: 9 }), e('sweet_rice_wine', { stock: 4 }),
    e('nine_dot_cutout', { stock: 18 }), e('lantern_candle_cluster', { stock: 9 }),
  ], ['Light kept. Soup\'s on. Nine for the nine.', 'Take a candle for your door. Take two. Someone always forgets.']),
] satisfies ShopDef[];
