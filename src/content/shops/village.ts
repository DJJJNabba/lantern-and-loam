/**
 * Kettlewick shops: Quince Pantry, Hask Forge, Brandt Carpentry, Kettle & Crane, Orlo's Catch, Vey Apothecary.
 * Owner: craftdata. Hours/closed days: docs/design/cast.md "Shop hours". Conventions: ./_lib.ts.
 * Services that are not stock (tool upgrades, buildings, egg cracking) are documented in docs/design/crafting.md §6.
 */
import type { ItemDef, ShopDef, ShopEntry } from '@/core/schema';
import furniture from '../items/furniture';
import yard from '../items/yard';
import { DAY, T, e, each, flag, hearts, season, skill } from './_lib';

/** Courtable villagers (NpcDef.romanceable) for the courtship fallback stock. */
const COURTABLE = ['dorian', 'ilka', 'kesh', 'lune', 'maribel', 'sorrel', 'tobin', 'wren'];

// ── Quince Pantry ─────────────────────────────────────────────────────────────────────────────────────────────────
const SPRING = ['radish_seeds', 'mustard_greens_seeds', 'buckwheat_seeds', 'scallion_seeds', 'snow_pea_seeds', 'cabbage_seeds',
  'broad_bean_seeds', 'poppy_seeds', 'rice_seeds', 'thimbleberry_seeds'];
const SUMMER = ['buckwheat_seeds', 'millet_seeds', 'chili_seeds', 'bottle_gourd_seeds', 'cucumber_seeds', 'eggplant_seeds', 'corn_seeds',
  'sesame_seeds', 'soybean_seeds', 'cloudmelon_seeds', 'jasmine_seeds', 'rice_seeds', 'sticky_rice_seeds', 'ginger_seeds',
  'perilla_seeds', 'lantern_gooseberry_seeds', 'thimbleberry_seeds'];
const AUTUMN = ['millet_seeds', 'corn_seeds', 'soybean_seeds', 'sticky_rice_seeds', 'ginger_seeds', 'perilla_seeds', 'sweet_potato_seeds',
  'squash_seeds', 'daikon_seeds', 'chrysanthemum_seeds', 'red_bean_seeds', 'black_rice_seeds', 'leek_seeds', 'carrot_seeds',
  'frost_currant_seeds', 'lantern_gooseberry_seeds'];
const WINTER = ['daikon_seeds', 'leek_seeds', 'kale_seeds', 'turnip_seeds', 'frost_currant_seeds'];

const pantry: ShopDef = {
  id: 'pantry', name: 'Quince Pantry', keeper: 'odessa', hours: [T(9), T(17)], closed: [DAY.sun],
  stock: [
    ...each(SPRING, { when: season('spring') }),
    ...each(SUMMER, { when: season('summer') }),
    ...each(AUTUMN, { when: season('autumn') }),
    ...each(WINTER, { when: season('winter') }),
    // Paddy specialities once Anselm vouches for you; streamroot is planted from autumn into spring.
    e('lotus_seeds', { when: { season: 'summer', hearts: { npc: 'anselm', min: 2 } } }),
    e('water_chestnut_seeds', { when: { season: ['summer', 'autumn'], hearts: { npc: 'anselm', min: 2 } } }),
    e('taro_seeds', { when: { season: ['summer', 'autumn'], hearts: { npc: 'anselm', min: 2 } } }),
    e('streamroot_seeds', { stock: 10, when: { season: ['autumn', 'winter', 'spring'], hearts: { npc: 'anselm', min: 4 } } }),
    // Glasshouse seeds after the Loam lantern restores it.
    e('goldthread_crocus_seeds', { stock: 10, when: flag('lantern.loam') }),
    e('orchid_seeds', { stock: 10, when: flag('lantern.loam') }),
    // Fruit saplings, one of each per day, all year (they mature over 28 days and fruit in their season).
    ...each(['plum_sapling', 'mulberry_sapling', 'hill_pear_sapling', 'persimmon_sapling', 'sweet_chestnut_sapling', 'sunfruit_sapling'], { stock: 1 }),
    // Kitchen staples.
    e('buckwheat_flour', { stock: 10 }), e('rice_flour', { stock: 10 }), e('tofu', { stock: 6 }),
    e('buckwheat_noodles', { stock: 10 }), e('hen_egg', { price: 80, stock: 6 }),
    e('spring_salt', { price: 80, stock: 5 }), e('miso', { price: 390, stock: 2 }), e('soy_sauce', { price: 420, stock: 2 }),
    e('bark_paper', { stock: 20 }), e('bug_net', { stock: 1 }),
    // Courtship fallback (story.md §7): a bouquet for anyone with 8+ bonds with a courtable villager.
    e('bouquet', { price: 300, stock: 1, when: { any: COURTABLE.map((npc) => ({ hearts: { npc, min: 8 } })) } }),
  ],
  buys: { match: ['category:crop', 'category:forage', 'category:flower', 'tag:egg'], mult: 1 },
  greet: [
    'Right. What do you need. Don\'t say "just looking", nobody walks up the Switchback to look.',
    'Seeds on the left, flour on the right, the post is not for sale. Go on.',
    'Policy is cash on the counter. Policy also says you look half-starved. Take a rice cake.',
  ],
};

// ── Hask Forge ────────────────────────────────────────────────────────────────────────────────────────────────────
const forge: ShopDef = {
  id: 'forge', name: 'Hask Forge', keeper: 'hale', hours: [T(8), T(17)], closed: [DAY.fri],
  stock: [
    e('copper_ore', { price: 15, stock: 25 }),
    e('coal', { price: 40, stock: 10 }),
    e('copper_bar', { price: 150, stock: 5 }),
    e('iron_ore', { price: 30, stock: 15, when: flag('depths.boss.brine_crock') }),
    e('iron_bar', { price: 300, stock: 3, when: flag('depths.boss.brine_crock') }),
    e('silver_bar', { price: 600, stock: 2, when: flag('depths.boss.old_gutterwhisker') }),
    e('gold_bar', { price: 900, stock: 1, when: flag('lantern.stone') }),
    e('yard_wind_chime', { price: 120, stock: 2 }),
    e('furn_anvil', { stock: 1, when: hearts('hale', 6) }),
  ],
  buys: { match: ['category:ore', 'category:bar', 'category:gem', 'category:mineral'], mult: 1 },
  greet: ['Hrm. Morning.', 'Tools on the bench. Leave them two days. Don\'t hover.', 'Hrm. Bring ore next time. Good ore.'],
};

// ── Brandt Carpentry ──────────────────────────────────────────────────────────────────────────────────────────────
// Furniture catalogue: a fixed core, plus the rest of the furniture list rotating in three sets across the week.
const CORE = new Set(['chest', 'workbench', 'tea_table', 'kitchen_stove', 'furn_bed', 'furn_bed_double', 'furn_stool', 'furn_low_table',
  'furn_cushion_red', 'furn_cushion_indigo', 'furn_rug_small', 'furn_lamp_paper', 'furn_wall_shelf', 'furn_side_table']);
const catalogue = [...(furniture as ItemDef[]), ...(yard as ItemDef[]).filter((i) => i.category === 'furniture')]
  .filter((i) => !CORE.has(i.id));
const ROTATION = [[DAY.mon, DAY.thu], [DAY.tue, DAY.fri], [DAY.wed, DAY.sat]];
const rotating: ShopEntry[] = catalogue.map((it, i) => e(it.id, { stock: 1, when: { dayOfWeek: ROTATION[i % 3] } }));

const carpentry: ShopDef = {
  id: 'carpentry', name: 'Brandt Carpentry', keeper: 'ilka', hours: [T(9), T(17)], closed: [DAY.sun],
  stock: [
    e('wood', { price: 6 }), e('stone', { price: 6 }), e('clay', { price: 12 }), e('bamboo', { price: 10 }),
    e('hardwood', { price: 40, stock: 20, when: hearts('ilka', 2) }),
    e('chest', { price: 200 }), e('workbench', { price: 400 }), e('tea_table', { price: 600 }),
    e('kitchen_stove', { price: 1500, when: hearts('ilka', 4) }),
    e('furn_bed', { price: 400, stock: 1 }), e('furn_bed_double', { price: 1200, stock: 1 }),
    ...each(['furn_stool', 'furn_low_table', 'furn_cushion_red', 'furn_cushion_indigo', 'furn_rug_small', 'furn_lamp_paper',
      'furn_wall_shelf', 'furn_side_table'], { stock: 2 }),
    ...rotating,
  ],
  buys: { match: ['tag:wood'], mult: 1 },
  greet: [
    'Morning. Your east wall\'s leaning. Not your fault. Not *not* your fault.',
    'Catalogue changes through the week. Good joinery doesn\'t.',
    'Buildings at the desk, furniture on the floor. Mind the shavings.',
  ],
};

// ── Kettle & Crane ────────────────────────────────────────────────────────────────────────────────────────────────
const teahouse: ShopDef = {
  id: 'teahouse', name: 'Kettle & Crane', keeper: 'ysolde', hours: [T(9), T(18)], closed: [DAY.mon],
  stock: [
    e('tea_kettlewick_seeds', { stock: 3 }),
    e('tea_broadleaf_seeds', { stock: 2 }),
    e('tea_red_terrace_seeds', { stock: 2, when: skill('teacraft', 2) }),
    e('tea_cloud_needle_seeds', { stock: 1, when: flag('lantern.leaf') }),
    e('tea_silvertip_seeds', { stock: 1, when: flag('lantern.leaf') }),
    e('tea_shade_jade_seeds', { stock: 1, when: { flag: 'lantern.leaf', hearts: { npc: 'ysolde', min: 3 } } }),
    e('brewed_green_tea', { stock: 4 }),
    e('roasted_buckwheat_tea', { stock: 6 }),
    e('brewed_oolong_tea', { stock: 3, when: { dayOfWeek: [DAY.tue, DAY.thu, DAY.sat] } }),
    e('brewed_black_tea', { stock: 3, when: { dayOfWeek: [DAY.wed, DAY.fri, DAY.sun] } }),
    e('brewed_white_tea', { stock: 2, when: { flag: 'lantern.leaf', dayOfWeek: DAY.sun } }),
    e('green_tea', { stock: 2 }),
    e('tea_table', { price: 600, stock: 1 }),
    e('furn_tea_chest', { stock: 2 }), e('furn_shelf_teaware', { stock: 1 }),
    e('furn_tasting_counter', { stock: 1, when: hearts('ysolde', 4) }),
    // Courtship fallback (story.md §7): paired cords for anyone courting.
    e('keepsake', { price: 1000, stock: 1, when: { any: COURTABLE.map((npc) => ({ custom: { id: 'npc.status', args: { npc, status: 'courting' } } })) } }),
  ],
  buys: { match: ['tag:tea'], mult: 1.1 },
  greet: [
    'Good morning. You are on time. Do not let it become a habit; I shall come to expect it.',
    'Leave the lid ajar if you want more water. Do not call out. This is not a noodle cart.',
    'Bring me tea worth grading and I shall pay a tenth over the crate. Bring me honest tea and I shall say so.',
  ],
};

// ── Orlo's Catch ──────────────────────────────────────────────────────────────────────────────────────────────────
const fishmonger: ShopDef = {
  id: 'fishmonger', name: "Orlo's Catch", keeper: 'thessaly', hours: [T(8), T(17)], closed: [DAY.thu],
  stock: [
    e('loam_worms'), e('bran_ball'), e('hopper_bait', { when: season('summer', 'autumn') }),
    e('cork_float', { stock: 2 }), e('split_sinker', { stock: 2 }),
    e('bell_float', { stock: 1, when: skill('fishing', 3) }),
    e('brass_spinner', { stock: 1, when: skill('fishing', 5) }),
    e('silk_leader', { stock: 1, when: skill('fishing', 6) }),
    e('red_cord_knot', { stock: 1, when: skill('fishing', 8) }),
    e('fish_trap', { price: 200, stock: 2 }),
    e('pebble_loach', { stock: 5 }), e('tarn_perch', { stock: 3 }), e('glass_shrimp', { stock: 5 }), e('stone_crayfish', { stock: 3 }),
    e('moonscale_carp', { stock: 2, when: season('spring', 'summer', 'autumn') }),
    e('copperback_trout', { stock: 1, when: season('spring', 'autumn') }),
    e('snowmelt_smelt', { stock: 3, when: season('winter') }),
  ],
  buys: { match: ['category:fish'], mult: 1 },
  greet: [
    'Morning, minnow! What\'re you after? Don\'t say "just looking". Fish can tell.',
    'Worms are fresh. Fish are fresher. Gossip\'s free and mostly true.',
    'Ugly fish make the best broth. Ask Maribel. Don\'t ask Berto.',
  ],
};

// ── Vey Apothecary ────────────────────────────────────────────────────────────────────────────────────────────────
const apothecary: ShopDef = {
  id: 'apothecary', name: 'Vey Apothecary', keeper: 'sorrel', hours: [T(9), T(17)], closed: [DAY.wed],
  stock: [
    e('loam_fertilizer'), e('quickroot_tonic'), e('dew_moss'),
    e('rich_loam', { when: skill('farming', 4) }),
    e('deep_dew_moss', { when: skill('farming', 6) }),
    e('swiftroot_tonic', { stock: 10, when: skill('farming', 7) }),
    e('mist_tonic', { stock: 5, when: flag('lantern.leaf') }),
    e('cedar_cap_seeds', { when: season('spring', 'summer', 'autumn') }),
    e('wood_ear_seeds', { when: season('summer', 'autumn') }),
    e('enoki_seeds', { when: season('winter') }),
    e('mushroom_log', { price: 250, stock: 2 }),
    e('wardwort_salve', { price: 160, stock: 5 }),
    e('dreamless_draught', { price: 260, stock: 2, when: hearts('sorrel', 4) }),
    e('ember_salve', { price: 320, stock: 2, when: flag('lantern.stone') }),
  ],
  buys: { match: ['tag:herb', 'tag:mushroom', 'tag:flower', 'tag:medicinal'], mult: 1 },
  greet: [
    'You again. Good. You\'re the only one who doesn\'t ask me if things are poisonous before *looking*.',
    'Everything on the left shelf heals. Everything on the right shelf is for plants. Don\'t mix them up. Someone did.',
  ],
};

// ── Maribel's noodle cart ─────────────────────────────────────────────────────────────────────────────────────────
// Under the weather-cock crane (kettlewick `square.noodle_stall`): a few bowls and buns a day, sold to whoever is in
// the queue. Hours follow her plan (cast.md): cart from 09:30, Pantry shift 14:00–16:00 (note on the cart), cart
// again until 20:00; shut on Wednesdays (she "helps" at the inn). fix-town, qa-town QT-S2.
const noodles: ShopDef = {
  id: 'noodles', name: "Maribel's Noodle Cart", keeper: 'maribel', hours: [T(9, 30), T(20)], closed: [DAY.wed],
  stock: [
    e('plain_broth_noodles', { stock: 4 }),
    e('switchback_noodles', { stock: 3 }),
    e('leek_egg_buns', { stock: 4 }),
    e('sweet_bean_buns', { stock: 3 }),
    e('ember_noodles', { stock: 2, when: season('summer', 'autumn') }),
    e('sesame_noodles', { stock: 2, when: season('summer') }),
    e('kettle_buns', { stock: 4, when: season('autumn', 'winter') }),
    e('buckwheat_noodles', { stock: 6 }), e('rice_noodles', { stock: 4 }), e('mushroom_broth', { stock: 2 }),
  ],
  greet: [
    'Bowl or bun? Bowl. You look like a bowl. Sit, sit, the stools only wobble a bit.',
    "Broth's been going since seven. It's gossip-strength by now.",
    'Extra chilli? Brave. I like brave. I charge brave the same.',
  ],
};

export default [pantry, forge, carpentry, teahouse, fishmonger, apothecary, noodles] satisfies ShopDef[];
