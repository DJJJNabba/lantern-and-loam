/**
 * Tea-table data (owner: craftdata): brewed cups of every finished tea and blend, two special brews and herbal
 * infusions from forage. Items: items/food_brews.ts. Recipes: recipes/brewing.ts (kind 'brew', station 'tea_table').
 * A brewed cup carries a stronger, longer, themed buff than chewing the dry tea; two cups per pot ≈ 1.2x the leaf.
 * Cups are tagged `tea_drink`, never `tea` (so a cup can't be offered or blended as a finished tea).
 */
import { U, type FoodRow } from './lib';

const H = 60;

const cup = (id: string, tea: string, name: string, price: number, energy: number, buffs: FoodRow['buffs'],
  unlock: FoodRow['unlock'], desc: string, extra: string[] = []): FoodRow => ({
  id, name, price, energy, buffs, unlock, desc, in: [[tea, 1]], qty: 2, group: 'teas',
  tags: ['drink', 'tea_drink', 'warm', ...extra],
});

export const BREW_ROWS: FoodRow[] = [
  // ── finished teas → two cups ───────────────────────────────────────────────────────────────────────────────────
  cup('brewed_green_tea', 'green_tea', 'Cup of Green Tea', 135, 40, [['focus', 2, 8 * H], ['speed', 1, 8 * H]], U.d,
    'A pale jade cup with a grassy steam that wakes you up before the first sip.'),
  cup('brewed_oolong_tea', 'oolong_tea', 'Cup of Oolong', 175, 45, [['foraging', 2, 10 * H], ['calm', 1, 10 * H]], U.d,
    'Amber oolong whose rolled leaves unfurl in the pot with tiny clicks.'),
  cup('brewed_black_tea', 'black_tea', 'Cup of Black Tea', 160, 55, [['maxEnergy', 40, 10 * H], ['focus', 1, 10 * H]], U.d,
    'Strong red-black tea with a malty smell like warm bread crust.'),
  cup('brewed_white_tea', 'white_tea', 'Cup of White Tea', 165, 35, [['luck', 2, 10 * H], ['calm', 1, 10 * H]], U.sk('teacraft', 3),
    'Tea so pale it is nearly water, with a faint scent of hay and honeysuckle.'),
  cup('brewed_powdered_tea', 'powdered_tea', 'Bowl of Whisked Tea', 170, 45, [['farming', 2, 6 * H], ['focus', 2, 6 * H]],
    U.sk('teacraft', 5), 'Bright green tea whisked into a fine froth that leaves a moustache on the unwary.'),
  cup('brewed_dark_brick_tea', 'dark_brick_tea', 'Cup of Brick Tea', 255, 60, [['warmth', 2, 12 * H], ['defense', 2, 12 * H]],
    U.sk('teacraft', 7), 'Dark, earthy tea chipped from an old brick, smelling of cellars and rain on stone.', ['aged']),
  cup('brewed_jasmine_green_tea', 'jasmine_green_tea', 'Cup of Night Jasmine Green', 240, 45, [['calm', 2, 8 * H], ['luck', 1, 8 * H]],
    U.sk('teacraft', 3), 'Green tea breathing night jasmine, sweet enough that moths come to the window.', ['tea_blend_drink']),
  cup('brewed_plum_oolong', 'plum_oolong', 'Cup of Mist Plum Oolong', 260, 48, [['foraging', 2, 10 * H], ['luck', 1, 10 * H]],
    U.sk('teacraft', 4), 'Oolong with a sour-plum edge that makes your mouth water after every sip.', ['tea_blend_drink']),
  cup('brewed_ginger_black_tea', 'ginger_black_tea', 'Cup of Ginger Black', 235, 60, [['warmth', 2, 10 * H], ['maxEnergy', 30, 10 * H]],
    U.sk('teacraft', 4), 'Black tea with ginger that warms your ears from the inside.', ['tea_blend_drink']),
  cup('brewed_chrysanthemum_white_tea', 'chrysanthemum_white_tea', 'Cup of Chrysanthemum White', 285, 38, [['luck', 3, 10 * H]],
    U.sk('teacraft', 6), 'White tea with a single chrysanthemum head that opens slowly like a yellow sun.', ['tea_blend_drink']),
  cup('brewed_toasted_rice_tea', 'toasted_rice_tea', 'Cup of Toasted Rice Tea', 205, 50, [['maxEnergy', 30, 8 * H], ['farming', 1, 8 * H]],
    U.sk('teacraft', 2), 'Green tea with toasted rice grains that smell like a bakery and float like little boats.', ['tea_blend_drink']),
  cup('brewed_sunfruit_black_tea', 'sunfruit_black_tea', 'Cup of Sunfruit Black', 260, 52, [['speed', 1, 10 * H], ['fishing', 2, 10 * H]],
    U.sk('teacraft', 6), 'Black tea brightened with sunfruit peel, its citrus oil shining on the surface.', ['tea_blend_drink']),

  // ── special brews ──────────────────────────────────────────────────────────────────────────────────────────────
  { id: 'butter_tea', name: 'Butter Tea', price: 280, energy: 90, qty: 2, group: 'teas', unlock: U.h('bram', 3),
    tags: ['drink', 'tea_drink', 'warm', 'savory'], in: [['black_tea', 1], ['butter', 1], ['spring_salt', 1]],
    buffs: [['warmth', 3, 12 * H], ['maxEnergy', 40, 12 * H]],
    lore: 'Strong black tea churned with butter and salt; drunk on the High Shelf in winter.',
    desc: 'Black tea churned with butter and salt into a rich, savoury cup with a sheen like a lamp-lit window.' },
  { id: 'lullmoth_tea', name: 'Lullmoth Tea', price: 95, energy: 30, qty: 2, group: 'teas', unlock: U.sk('teacraft', 7),
    tags: ['drink', 'infusion', 'warm'], in: [['chrysanthemum', 1], ['lull_dust', 1]],
    buffs: [['regen', 2, 10 * H], ['calm', 1, 10 * H]],
    desc: 'A drowsy silver brew of chrysanthemum and lullmoth dust that makes the room seem to sway gently.' },

  // ── herbal infusions from forage ───────────────────────────────────────────────────────────────────────────────
  { id: 'roasted_buckwheat_tea', name: 'Roasted Buckwheat Tea', price: 30, energy: 30, qty: 3, group: 'infusions', unlock: U.d,
    tags: ['drink', 'infusion', 'warm'], in: [['buckwheat', 4]], buffs: [['maxEnergy', 15, 6 * H], ['focus', 1, 6 * H]],
    desc: 'Toasted buckwheat steeped to a nutty brown, the cheapest cup in Kettlewick and nobody minds.' },
  { id: 'brookmint_infusion', name: 'Brookmint Infusion', price: 30, energy: 25, qty: 2, group: 'infusions', unlock: U.sk('foraging', 1),
    tags: ['drink', 'infusion', 'cold'], in: [['brookmint', 2]], buffs: [['fishing', 1, 5 * H], ['focus', 1, 5 * H]],
    desc: 'Brookmint steeped and left to cool, so sharp and clean it seems to hum on the teeth.' },
  { id: 'goatsthyme_infusion', name: 'Goatsthyme Infusion', price: 35, energy: 25, qty: 2, group: 'infusions', unlock: U.h('bram', 2),
    tags: ['drink', 'infusion', 'warm'], in: [['goatsthyme', 3]], buffs: [['defense', 1, 5 * H], ['warmth', 1, 5 * H]],
    desc: 'A resinous green brew that tastes exactly the way High Pasture smells after rain.' },
  { id: 'wardwort_tisane', name: 'Wardwort Tisane', price: 55, energy: 20, health: 40, qty: 2, group: 'infusions',
    unlock: U.h('maren', 2), tags: ['drink', 'infusion', 'warm', 'medicinal'], in: [['wardwort', 2]],
    buffs: [['maxHealth', 15, 6 * H], ['regen', 1, 6 * H]],
    desc: 'A bitter yellow tisane that Doc Maren prescribes for everything, including complaining about bitterness.' },
  { id: 'thornhip_infusion', name: 'Thornhip Infusion', price: 45, energy: 30, qty: 2, group: 'infusions', unlock: U.sk('foraging', 3),
    tags: ['drink', 'infusion', 'warm', 'sweet'], in: [['thornhip', 3]], buffs: [['maxEnergy', 20, 8 * H], ['warmth', 1, 8 * H]],
    desc: 'A ruby-red infusion that is sour first, sweet second, and warm the whole way down.' },
  { id: 'mist_sorrel_cooler', name: 'Mist Sorrel Cooler', price: 120, energy: 35, qty: 2, group: 'infusions', unlock: U.h('sorrel', 2),
    tags: ['drink', 'infusion', 'cold', 'spirit'], in: [['mist_sorrel', 2], ['tag:honey', 1]], buffs: [['speed', 2, 5 * H]],
    desc: 'A cold, lemony cooler sweetened with honey, beaded with water like the leaves it came from.' },
  { id: 'hushberry_cordial', name: 'Hushberry Cordial', price: 60, energy: 30, qty: 2, group: 'infusions', unlock: U.h('yew', 2),
    tags: ['drink', 'infusion', 'warm', 'sweet'], in: [['hushberry', 3]], buffs: [['calm', 2, 8 * H]],
    desc: 'A deep purple cordial that quiets the room around whoever is drinking it.' },
  { id: 'glimmerfern_night_tea', name: 'Glimmerfern Night Tea', price: 65, energy: 25, qty: 2, group: 'infusions', unlock: U.h('lune', 3),
    tags: ['drink', 'infusion', 'warm', 'glow', 'spirit'], in: [['glimmerfern', 2]], buffs: [['glow', 2, 8 * H], ['calm', 1, 8 * H]],
    desc: 'A faintly luminous green tea that makes your fingertips glow softly in the dark for hours.' },
  { id: 'kettle_orchid_steep', name: 'Kettle Orchid Steep', price: 45, energy: 25, qty: 2, group: 'infusions', unlock: U.sk('teacraft', 5),
    tags: ['drink', 'infusion', 'warm'], in: [['kettle_orchid', 1]], buffs: [['luck', 1, 6 * H], ['calm', 1, 6 * H]],
    desc: 'A single steam-grown orchid in hot water, perfuming the whole house like a bathhouse in bloom.' },
];
