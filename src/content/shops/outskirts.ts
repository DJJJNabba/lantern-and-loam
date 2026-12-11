/**
 * Shops beyond the square: High Pasture, Delvers' Lodge, Steamrest Inn, Fen's cart, the Night Market.
 * Owner: craftdata. Hours: docs/design/cast.md "Shop hours". Conventions: ./_lib.ts.
 * Livestock (Bram) and geode cracking (Garrick/Hale) are services, documented in docs/design/crafting.md §6.
 */
import type { ShopDef } from '@/core/schema';
import { DAY, T, deepest, e, each, flag, season } from './_lib';

const pasture: ShopDef = {
  id: 'pasture', name: 'High Pasture', keeper: 'bram', hours: [T(8, 30), T(13)], closed: [DAY.sun],
  stock: [
    e('hay'), e('grain_mash'), e('koi_pellets'), e('bee_syrup'),
    e('mulberry_leaves', { when: flag('lantern.herd') }),
    e('shears', { stock: 1 }), e('milk_pail', { stock: 1 }),
    e('yard_feed_trough', { price: 120, stock: 2 }), e('yard_water_trough', { price: 150, stock: 2 }),
    e('yard_hay_bale', { price: 60, stock: 4 }),
    // Animal-yard props (glue2: every craftable item needs a source; economy.md "Animal-yard props").
    e('yard_nest_box', { price: 80, stock: 4 }), e('yard_hay_rack', { price: 90, stock: 2 }),
    e('yard_salt_lick', { price: 60, stock: 2 }), e('yard_brush_peg', { price: 40, stock: 2 }),
    e('yard_milk_churn_stand', { price: 110, stock: 1 }), e('yard_egg_basket', { price: 30, stock: 2 }),
    e('yard_duck_house', { price: 180, stock: 1 }), e('yard_rabbit_hutch', { price: 190, stock: 1 }),
    e('yard_cat_cushion', { price: 50, stock: 1 }), e('yard_owl_perch', { price: 55, stock: 1 }),
    e('yard_incubator', { price: 400, stock: 1, when: { hearts: { npc: 'bram', min: 2 } } }),
    e('yard_silkworm_tray', { price: 70, stock: 2, when: flag('lantern.herd') }),
    e('goat_milk', { price: 500, stock: 2 }), e('milk', { price: 350, stock: 2 }),
  ],
  buys: { match: ['category:animal_product'], mult: 1 },
  greet: [
    'Oh. Hello. …The goats saw you first. They always do.',
    'Hay\'s by the gate. Animals are by the fence. Don\'t buy a goat because it looked at you. They all look at you.',
  ],
};

const lodge: ShopDef = {
  id: 'lodge', name: "Delvers' Lodge", keeper: 'garrick', hours: [T(8), T(17, 30)],
  stock: [
    e('cedar_staff'), e('grass_hook'), e('rice_pounder'),
    e('copper_shortblade', { when: deepest(5) }),
    e('lantern_pole', { when: deepest(10) }),
    e('iron_hewing_blade', { when: deepest(15) }),
    e('stonebreaker_maul', { when: deepest(20) }),
    e('silver_moon_sickle', { when: deepest(25) }),
    e('hat_reed_cap'), e('boots_straw_sandals'),
    e('boots_cellar_clogs', { when: deepest(5) }),
    e('hat_lamp_brim', { when: deepest(10) }),
    e('charm_brass_chime', { stock: 1 }),
    e('charm_stair_compass', { stock: 1, when: deepest(10) }),
    e('hand_lantern', { stock: 1 }),
    e('lamp_oil', { stock: 5 }), e('tallow_candle', { stock: 10 }),
    e('miso_rice_balls', { price: 220, stock: 6 }), e('rice_crackers', { price: 150, stock: 6 }),
    e('delvers_loaf', { price: 260, stock: 3 }),
    e('wardwort_salve', { price: 180, stock: 3 }),
  ],
  buys: { match: ['tag:monster_part', 'tag:geode'], mult: 1 },
  greet: [
    'Delver! Back from the dark? Sit. Tell me everything. Then I\'ll tell you how I did it bigger.',
    'Blades on the wall, bread on the shelf. Take both. The Stair eats the unprepared.',
    'Bring me those stone eggs. Twenty-five chimes and a story, and I\'ll crack \'em.',
  ],
};

// Berto's dish of the day rotates through the week; Steamrest eggs and drinks are always on.
const DISH_OF_THE_DAY: [number, string][] = [
  [DAY.mon, 'miso_noodle_soup'], [DAY.tue, 'crayfish_pot'], [DAY.wed, 'dumpling_broth'], [DAY.thu, 'ninefold_hotpot'],
  [DAY.fri, 'glazed_eel_rice'], [DAY.sat, 'butter_boletes'], [DAY.sun, 'honeycomb_pastries'],
];
const inn: ShopDef = {
  id: 'inn', name: 'Steamrest Inn', keeper: 'berto', hours: [T(8), T(23)],
  stock: [
    e('steamrest_eggs', { stock: 6 }),
    ...DISH_OF_THE_DAY.map(([d, id]) => e(id, { stock: 3, when: { dayOfWeek: d } })),
    e('hearth_squash_soup', { stock: 2, when: season('autumn', 'winter') }),
    e('brewed_black_tea', { stock: 4 }), e('rice_wine', { price: 460, stock: 2 }), e('hill_mead', { stock: 1 }),
    e('bath_salts', { price: 180, stock: 3, when: flag('lantern.hearth') }),
  ],
  buys: { match: ['category:cooked'], mult: 1 },
  greet: [
    'Enter! The stage is set, the broth is simmering, and you, dear heart, are our audience!',
    'Tonight\'s dish is a tragedy in three bites. The good kind of tragedy.',
    'Recipe cards by the till, my friend. Every one a small play. Steal them; I\'ll write more.',
  ],
};

// Fen visits Tuesday and Saturday. Tuesday's pack leans on food; Saturday's on oddments. `chance` rolls daily.
const TUE = { dayOfWeek: DAY.tue };
const SAT = { dayOfWeek: DAY.sat };
const fen: ShopDef = {
  id: 'fen_cart', name: "Fen's Cart", keeper: 'fen', hours: [T(7, 30), T(18, 30)],
  closed: [DAY.mon, DAY.wed, DAY.thu, DAY.fri, DAY.sun],
  stock: [
    e('wardenroot_seeds', { stock: 1, when: { year: 2, season: ['spring', 'summer', 'autumn'] } }),   // its crop's seasons (QT-S5)
    e('mistmote_lichen', { price: 220, stock: 1, when: { chance: 0.4 } }),
    e('veilbloom', { price: 600, stock: 1, when: { chance: 0.15 } }),
    e('mistblossom_seed', { price: 180, stock: 1, when: { chance: 0.3 } }),
    // Tuesday: "lowland" delicacies (mostly from the mountain, dressed as somewhere else)
    e('chestnut_honey', { price: 400, stock: 2, when: TUE }),
    e('dried_fruit', { price: 420, stock: 3, when: TUE }), // 800 while it carried `fruit` (cask loop); final wave dropped the tag
    e('pine_nut', { price: 60, stock: 10, when: TUE }),
    e('ginger', { price: 230, stock: 5, when: TUE }),
    e('saffron', { price: 320, stock: 2, when: { ...TUE, chance: 0.5 } }),
    e('candied_chestnuts', { price: 700, stock: 1, when: { ...TUE, season: ['autumn', 'winter'] } }),
    // Saturday: oddments
    e('spring_salt', { price: 90, stock: 5, when: SAT }),
    e('red_cord_knot', { price: 400, stock: 1, when: { ...SAT, chance: 0.5 } }),
    e('furn_globe', { price: 900, stock: 1, when: { ...SAT, chance: 0.3 } }),
    e('furn_clock_tall', { price: 1400, stock: 1, when: { ...SAT, chance: 0.3 } }),
    e('lantern_paper_blue', { price: 500, stock: 1, when: { ...SAT, chance: 0.25 } }),
    e('charm_lodestone', { price: 2000, stock: 1, when: { ...SAT, chance: 0.1 } }),
    e('furn_bonsai_maple', { price: 1100, stock: 1, when: { ...SAT, chance: 0.2 } }),
    e('incense', { price: 320, stock: 2, when: SAT }),
  ],
  buys: { match: ['category:artisan'], mult: 1 },
  greet: [
    'Ah! A customer with taste and pockets. Butter, look sharp.',
    'Everything on this cart came a long way. Some of it came a long way *round*.',
    'As they say in Far Brindle, a cheap knot is an expensive fall. That\'ll be the dear knot, then.',
  ],
};

// The Night Market: Friday nights in the square once Vesper's lantern (Craft) burns.
const LIT = flag('lantern.craft');
const nightMarket: ShopDef = {
  id: 'night_market', name: 'Night Market', hours: [T(18), T(24)],
  closed: [DAY.mon, DAY.tue, DAY.wed, DAY.thu, DAY.sat, DAY.sun],
  stock: [
    e('lantern_gourd_seeds', { stock: 2, when: { flag: 'lantern.craft', season: 'summer' } }),
    ...each(['lantern_paper_red', 'lantern_paper_pink', 'lantern_paper_green', 'lantern_paper_blue', 'lantern_string_post',
      'lantern_hanging_pole'], { stock: 2, when: LIT }),
    ...each(['furn_lantern_hanging', 'furn_lamp_square', 'furn_candelabra', 'furn_lantern_wall'], { stock: 1, when: LIT }),
    e('furn_spirit_lamp', { price: 1600, stock: 1, when: LIT }),
    e('mistglass', { price: 140, stock: 3, when: LIT }),
    e('incense', { stock: 3, when: LIT }),
    e('brewed_jasmine_green_tea', { stock: 4, when: LIT }),
    e('kettle_buns', { price: 300, stock: 8, when: LIT }),
    e('hay', { stock: 5, when: { flag: 'lantern.craft', year: 2 } }),
  ],
  buys: { match: ['category:artisan'], mult: 1.2 },
  greet: [
    'Lanterns, lanterns, every colour of the dark!',
    'Vesper\'s light is on the square tonight. Everything handmade sells for a fifth more.',
  ],
};

export default [pasture, lodge, inn, fen, nightMarket] satisfies ShopDef[];
