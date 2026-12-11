/**
 * Animal products (regular + deluxe), honey varieties, silk cocoons and animal feed. Owner: farmdata.
 * Animals themselves: src/content/animals/livestock.ts. Balance: docs/design/economy.md §6.
 */
import type { ItemDef } from '@/core/schema';

const product = (
  id: string, name: string, price: number, tags: string[], description: string, energy = 0, extra: Partial<ItemDef> = {},
): ItemDef => ({
  id, name, description, category: 'animal_product', price, quality: true, tags: ['animal_product', ...tags],
  ...(energy ? { edible: { energy, health: Math.round(energy * 0.4) } } : {}),
  ...extra,
});

const feed = (id: string, name: string, price: number, buyPrice: number, forAnimals: string, description: string, tags: string[] = []): ItemDef => ({
  id, name, description, category: 'feed', price, buyPrice, tags: ['feed', ...tags], effect: { id: 'feed', value: 1 },
  lore: `Eaten by: ${forAnimals}.`,
});

export default [
  // ── Coop ──
  product('hen_egg', 'Hen Egg', 40, ['egg'], 'A speckled brown egg, still warm, with a wisp of straw stuck to the shell.', 20),
  product('double_yolk_egg', 'Double-Yolk Egg', 75, ['egg', 'deluxe'], 'A long, heavy egg that sloshes faintly when you tilt it.', 35),
  product('duck_egg', 'Duck Egg', 70, ['egg'], 'A pale blue-green egg with a thick, cool shell and a faint smell of paddy water.', 30),
  product('duck_down', 'Duck Down', 180, ['feather', 'deluxe'], 'A handful of grey down so light that it drifts off your palm if you breathe.'),
  product('angora_wool', 'Angora Wool', 260, ['wool'], 'A cloud of white rabbit fur that crackles with static against your sleeve.'),
  product('cloud_angora', 'Cloud Angora', 420, ['wool', 'deluxe'], 'Long, faintly silver fibres that feel cool and slip through the fingers like water.'),
  // ── Barn ──
  product('milk', 'Shaggy Milk', 90, ['milk'], 'A jug of rich cattle milk with a yellow ring of cream around the neck.', 30, { edible: { energy: 30, health: 12, drink: true } }),
  product('cream_top_milk', 'Cream-Top Milk', 150, ['milk', 'deluxe'], 'Milk so rich the cream sits a finger thick and wobbles when you set the jug down.', 45, { edible: { energy: 45, health: 18, drink: true } }),
  product('goat_milk', 'Goat Milk', 140, ['milk'], 'A small jug of milk with a clean, grassy tang of high meadow.', 35, { edible: { energy: 35, health: 14, drink: true } }),
  product('rich_goat_milk', 'Rich Goat Milk', 210, ['milk', 'deluxe'], 'Thick, ivory milk that smells faintly of the clover the goats got into.', 50, { edible: { energy: 50, health: 20, drink: true } }),
  // ── Silkhouse ──
  product('silk_cocoon', 'Silk Cocoon', 110, ['silk'], 'A pale gold cocoon that rattles softly when shaken beside your ear.'),
  product('moonsilk_cocoon', 'Moonsilk Cocoon', 260, ['silk', 'deluxe', 'spirit'], 'A cocoon spun so fine it shines blue-white in moonlight and is warm in shade.'),
  // ── Pond ──
  product('koi_scale', 'Koi Scale', 60, ['scale'], 'A shed scale like a fingernail of orange glass that flashes when it turns.'),
  product('koi_pearl', 'Koi Pearl', 400, ['pearl', 'deluxe', 'spirit'], 'A small, warm pearl with a faint orange swirl, found where the old koi sleep.'),
  // ── Honey (bee colonies in hive stands, and the craftable bee hive) ──
  product('wild_honey', 'Wild Honey', 90, ['honey', 'sweet'], 'Cloudy amber honey with a stray flake of wax and the smell of a whole hillside.', 30),
  product('comb_honey', 'Comb Honey', 200, ['honey', 'sweet', 'deluxe'], 'A square of capped comb that crunches like thin ice before it floods with honey.', 50),
  product('buckwheat_honey', 'Buckwheat Honey', 150, ['honey', 'sweet'], 'Honey nearly black, with a malty, bitter edge that clings to the back of the throat.', 35),
  product('chestnut_honey', 'Chestnut Honey', 170, ['honey', 'sweet'], 'A dark, smoky honey with a bitterness like strong tea.', 35),
  {
    id: 'honey', name: 'Honey', category: 'artisan', price: 140, quality: true, tags: ['honey', 'sweet', 'artisan'],
    description: 'A jar of flower honey that catches the light and smells of whatever bloomed nearest the hive.',
    flavored: { name: '{0} Honey', mult: 1, add: 80 },
    edible: { energy: 35, health: 14 },
  },

  // ── Feed ──
  feed('hay', 'Hay', 25, 50, 'cattle, goats', 'A pressed bundle of dried meadow grass that prickles and smells of summer.', ['grass']),
  feed('grain_mash', 'Grain Mash', 20, 40, 'hens, ducks, rabbits', 'Cracked millet and bran that rattles in the scoop like dry rain.', ['grain']),
  feed('mulberry_leaves', 'Mulberry Leaves', 5, 15, 'silk moths', 'A bundle of glossy lobed leaves that the silk moths can hear you carrying.', ['leaf']),
  feed('koi_pellets', 'Koi Pellets', 8, 20, 'koi', 'Little red pellets that float, bob and smell faintly of shrimp.'),
  feed('bee_syrup', 'Bee Syrup', 10, 25, 'bee colonies (winter only)', 'Thin sugar syrup in a shallow jar that bees cluster on in a humming crown.', ['sweet']),
] satisfies ItemDef[];
