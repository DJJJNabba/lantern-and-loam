/**
 * Artisan goods from farm machines (pickles, preserves, wines, vinegars, ferments, dairy, oils, cloth, dried goods,
 * flours, incense). Flavoured families use `flavored` (meta.of = source item id). Owner: farmdata.
 * Machines: src/content/machines/_data/artisan.ts. Price ladder: docs/design/economy.md §7.
 */
import type { ItemDef } from '@/core/schema';

const good = (id: string, name: string, price: number, tags: string[], description: string, energy = 0, drink = false): ItemDef => ({
  id, name, description, category: 'artisan', price, quality: true, tags: ['artisan', ...tags],
  ...(energy ? { edible: { energy, health: Math.round(energy * 0.4), ...(drink ? { drink: true } : {}) } } : {}),
});

const flavored = (
  id: string, name: string, pattern: string, mult: number, add: number, tags: string[], description: string, energy = 0, drink = false,
): ItemDef => ({
  // `price` is only the fallback when meta.of is missing: priced as if made from a 40-chime source.
  ...good(id, name, Math.round(add + mult * 40), tags, description, energy, drink),
  flavored: { name: pattern, mult, add },
});

export default [
  // ── Pickling crock ──
  flavored('pickles', 'Pickles', 'Pickled {0}', 1.75, 10, ['pickle', 'savory', 'preserved'],
    'A jar of vegetables in cloudy brine that fizzes faintly on the tongue.', 25),
  good('ember_kraut', 'Ember Kraut', 560, ['pickle', 'spicy', 'preserved'],
    'Mistheart cabbage fermented with ember pepper until it glows red and smells fiercely sour.', 60),
  good('salted_duck_egg', 'Salted Duck Egg', 160, ['egg', 'savory', 'preserved'],
    'A brined egg whose yolk turns firm, oily and sunset orange.', 40),
  // ── Preserves pot ──
  flavored('preserves', 'Preserves', '{0} Preserve', 2, 15, ['preserve', 'sweet', 'preserved'],
    'A crock of slow-cooked fruit set firm enough to hold the spoon upright.', 30),
  good('sweet_bean_paste', 'Sweet Bean Paste', 190, ['sweet', 'bean', 'preserved'],
    'A dark, glossy paste of ruby beans and honey that smells of caramel.', 40),
  // ── Fermenting cask ──
  good('rice_wine', 'Rice Wine', 170, ['wine', 'drink', 'rice'], 'A cloudy, faintly sweet wine with a nose like ripe pears.', 20, true),
  good('clear_rice_wine', 'Clear Rice Wine', 260, ['wine', 'drink', 'rice'], 'Polished-rice wine, clear as spring water, that blooms with melon on the tongue.', 20, true),
  good('sweet_rice_wine', 'Sweet Pearl Wine', 210, ['wine', 'drink', 'rice', 'sweet'], 'A thick, milky pearl-rice wine with soft grains still floating in it.', 25, true),
  good('ink_rice_wine', 'Ink Rice Wine', 300, ['wine', 'drink', 'rice'], 'A wine the colour of plum skins that tastes of red fruit and toasted grain.', 20, true),
  good('hill_mead', 'Hill Mead', 260, ['wine', 'drink', 'sweet'], 'Golden honey wine that leaves a warm, waxy sweetness on the lips.', 30, true),
  flavored('fruit_wine', 'Fruit Wine', '{0} Wine', 2.5, 20, ['wine', 'drink'], 'A dark bottle of fruit wine that catches the lamplight like garnet.', 20, true),
  // ── Vinegar jar ──
  good('rice_vinegar', 'Rice Vinegar', 300, ['vinegar', 'sour'], 'A pale gold vinegar with a soft, sweetish sourness that prickles the nose.'),
  flavored('fruit_vinegar', 'Fruit Vinegar', '{0} Vinegar', 2.4, 20, ['vinegar', 'sour'], 'A bright vinegar that smells unmistakably of its fruit, then bites.'),
  // ── Miso vat ──
  good('miso', 'Miso', 260, ['ferment', 'savory', 'bean'], 'A crock of thick brown paste that smells of salt, earth and something like cheese.', 30),
  good('soy_sauce', 'Soy Sauce', 280, ['ferment', 'savory', 'bean'], 'A dark, glossy sauce that stains the dish rim mahogany and smells deeply of roast.'),
  // ── Cheese press & churn ──
  good('cheese', 'Wheel Cheese', 230, ['cheese', 'dairy', 'savory'], 'A small rind-washed wheel with a nutty, barn-warm smell.', 50),
  good('goat_cheese', 'Goat Cheese', 330, ['cheese', 'dairy', 'savory'], 'A crumbly white cheese rolled in ash that tastes bright and tangy.', 55),
  good('butter', 'Butter', 160, ['dairy'], 'A pale yellow pat wrapped in leaves that softens the second it meets a warm knife.', 30),
  // ── Oil press ──
  good('sesame_oil', 'Sesame Oil', 190, ['oil', 'savory'], 'A dark amber oil with a toasted smell that fills the kitchen from a single drop.'),
  good('perilla_oil', 'Perilla Oil', 140, ['oil'], 'A green-gold oil that smells of mint and cut hay.'),
  // ── Loom ──
  good('silk_bolt', 'Silk Bolt', 720, ['silk', 'cloth'], 'A bolt of cream silk that pours off the roll and whispers as it falls.'),
  good('moonsilk_bolt', 'Moonsilk Bolt', 1300, ['silk', 'cloth', 'spirit'], 'Silk that holds a faint blue sheen even in a dark room, cool as river water.'),
  good('angora_yarn', 'Angora Yarn', 520, ['wool', 'cloth'], 'A skein of white yarn so soft that it seems to have no weight at all.'),
  good('cloud_yarn', 'Cloud Yarn', 880, ['wool', 'cloth'], 'A silvery skein that crackles faintly and clings to anything warm.'),
  // ── Drying rack ──
  good('amber_persimmon', 'Amber Persimmon', 520, ['fruit', 'sweet', 'dried'], 'A hung persimmon dried to chewy amber with a dusting of natural white sugar.', 45),
  flavored('dried_mushroom', 'Dried Mushrooms', 'Dried {0}', 3.4, 20, ['mushroom', 'dried', 'savory'], 'A paper twist of shrivelled mushrooms whose smell is ten times stronger than fresh.', 30),
  flavored('dried_fruit', 'Dried Fruit', 'Dried {0}', 4.5, 20, ['dried', 'sweet'], 'Chewy slices of sun-dried fruit, sticky at the edges.', 35),
  flavored('dried_herb', 'Dried Herbs', 'Dried {0}', 4.2, 10, ['herb', 'dried'], 'A tied bundle of dried herbs that rustles like paper and scents the whole room.'),
  // ── Mill & rice polisher ──
  good('buckwheat_flour', 'Buckwheat Flour', 70, ['flour', 'grain'], 'A soft grey flour flecked with dark husk that smells of toast.'),
  good('rice_flour', 'Rice Flour', 90, ['flour', 'grain', 'rice'], 'A bright white flour that squeaks when pinched between finger and thumb.'),
  good('polished_rice', 'Polished Rice', 34, ['grain', 'rice'], 'Pearly grains rubbed smooth until they chime when poured into a bowl.'),
  good('roasted_soybean', 'Roasted Soybeans', 40, ['bean', 'savory'], 'Pan-roasted beans that crack between the teeth and taste like warm nuts.', 12),
  // ── Incense roller ──
  flavored('incense', 'Incense', '{0} Incense', 2.5, 40, ['incense', 'spirit'], 'Hand-rolled sticks that send up a single thread of blue smoke smelling of the flowers in them.'),
] satisfies ItemDef[];
