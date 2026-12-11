/**
 * Tea-craft items (GDD §6): processing stages and finished teas, including six blends.
 * Fresh leaf grades come from the tea cultivars (src/content/crops/_data/rows-perennial.ts).
 * Machines: src/content/machines/_data/tea.ts. Chain and prices: docs/design/economy.md §5. Owner: farmdata.
 *
 *   fresh leaf ─[withering rack]→ withered leaf ─[rolling table]→ rolled leaf ─┬─[firing pan]→ green
 *                                                                             └─[oxidation basket]→ half/full oxidised ─[firing pan]→ oolong / black
 *   silver bud ×2 ─[withering rack, 1 day]→ white        shade leaf ×2 ─[firing pan]→ shade flakes ─[stone mill]→ powdered
 *   broad leaf ×4 ─[withering rack]→ withered broad ─[rolling table]→ leaf cake ─[tea cellar shelf, 10 days]→ dark brick
 *   blends: flower/fruit/herb + finished tea ─[tea cellar shelf, 1 day]→ blend
 */
import type { BuffSpec, ItemDef } from '@/core/schema';

const stage = (id: string, name: string, price: number, description: string): ItemDef => ({
  id, name, description, category: 'tea', price, quality: true, tags: ['tea_intermediate'],
});

const buff = (stat: string, amount: number, minutes: number): BuffSpec => ({ stat, amount, minutes });

const tea = (
  id: string, name: string, price: number, energy: number, buffs: BuffSpec[], tags: string[], description: string, lore?: string,
): ItemDef => ({
  id, name, description, category: 'tea', price, quality: true, tags: ['tea', 'drink', ...tags],
  edible: { energy, health: Math.round(energy * 0.3), drink: true, buffs },
  ...(lore ? { lore } : {}),
});

export default [
  // ── Processing stages ──
  stage('withered_leaf', 'Withered Leaf', 95, 'Limp, darkened leaves that have lost their snap and gained a smell like ripe apples.'),
  stage('withered_broad_leaf', 'Withered Broad Leaf', 100, 'Big leathery leaves gone soft as old gloves, smelling of hay and wood.'),
  stage('rolled_leaf', 'Rolled Leaf', 110, 'Leaves twisted into tight dark curls that leave green juice on your palms.'),
  stage('oxidised_leaf_light', 'Half-Oxidised Leaf', 125, 'Curled leaves blushing copper at their edges, with a smell of orchids and stone fruit.'),
  stage('oxidised_leaf_full', 'Full-Oxidised Leaf', 135, 'Leaves gone a deep coppery brown that smell of malt and dried cherries.'),
  stage('shade_flakes', 'Shade Flakes', 120, 'Steamed and dried shade leaf, crisp as paper, that crumbles to green dust on a fingertip.'),
  stage('leaf_cake', 'Pressed Leaf Cake', 140, 'A round cake of pressed broad leaf, wrapped in bamboo husk, that smells of a damp forest floor.'),
  {
    id: 'roasted_rice', name: 'Roasted Rice', category: 'artisan', price: 65, quality: true, tags: ['grain', 'rice', 'tea_blend_base'],
    description: 'Rice toasted in the pan until some grains pop open white, smelling like warm bread crust.',
    edible: { energy: 15, health: 5 },
  },

  // ── Finished teas ──
  tea('green_tea', 'Green Tea', 220, 25, [buff('speed', 1, 480)], ['tea.green'],
    'Tight dark-green spirals that unfurl in hot water and smell of spring grass and chestnuts.'),
  tea('oolong_tea', 'Oolong Tea', 290, 30, [buff('foraging', 1, 600)], ['tea.oolong'],
    'Rolled pellets that open into whole leaves, the cup smelling of orchids and toasted honey.'),
  tea('black_tea', 'Black Tea', 260, 35, [buff('maxEnergy', 30, 600)], ['tea.black'],
    'Wiry coppery leaves that brew a red-amber cup with a malty smell like fresh bread.'),
  tea('white_tea', 'White Tea', 270, 20, [buff('luck', 1, 600)], ['tea.white'],
    'Silver-furred buds that brew a pale cup tasting faintly of melon and hay.',
    'Silvertip buds are only dried, never rolled; the old pickers said rolling would scare the silver off.'),
  tea('powdered_tea', 'Powdered Tea', 280, 30, [buff('farming', 2, 300)], ['tea.powdered'],
    'A jade-green powder so fine it clouds the air when the tin is opened, whisking to a sweet foam.'),
  tea('dark_brick_tea', 'Dark Brick Tea', 420, 40, [buff('warmth', 1, 720), buff('defense', 1, 720)], ['tea.dark', 'aged'],
    'A cellar-aged brick of tea, dark as wet bark, that brews earthy and smooth as old leather.',
    'A brick tea is never finished; it just keeps getting better until someone drinks it.'),

  // ── Blends (tea cellar shelf) ──
  tea('jasmine_green_tea', 'Night Jasmine Green', 400, 30, [buff('speed', 1, 480), buff('luck', 1, 480)], ['tea.green', 'tea_blend', 'flower'],
    'Green tea layered overnight with night jasmine until each leaf breathes perfume into the steam.'),
  tea('plum_oolong', 'Mist Plum Oolong', 430, 32, [buff('foraging', 2, 600)], ['tea.oolong', 'tea_blend', 'fruit'],
    'Oolong rested with sliced green plums, giving the cup a sour-sweet lift like an early summer orchard.'),
  tea('ginger_black_tea', 'Ginger Black', 390, 40, [buff('warmth', 1, 600), buff('maxEnergy', 30, 600)], ['tea.black', 'tea_blend', 'spicy'],
    'Black tea with dried ginger slivers that warms your chest from the first sip.'),
  tea('chrysanthemum_white_tea', 'Chrysanthemum White', 470, 22, [buff('luck', 2, 600)], ['tea.white', 'tea_blend', 'flower'],
    'White buds steeped with a single golden chrysanthemum that blooms open in the cup.'),
  tea('toasted_rice_tea', 'Toasted Rice Tea', 340, 35, [buff('maxEnergy', 20, 480), buff('farming', 1, 480)], ['tea.green', 'tea_blend', 'grain'],
    'Green tea mixed with popped roasted rice that smells like a warm kitchen on a cold morning.'),
  tea('sunfruit_black_tea', 'Sunfruit Black', 430, 35, [buff('speed', 1, 600), buff('fishing', 1, 600)], ['tea.black', 'tea_blend', 'fruit', 'citrus'],
    'Black tea scented with sunfruit peel, so bright and sharp it makes your eyes open wider.'),
] satisfies ItemDef[];
