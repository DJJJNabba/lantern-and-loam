/**
 * `dev.shop` — shop system test room (owner: shops agent). Two counters:
 *   left  — `dev_general` (seeds by season, a limited lantern, a rotating egg, buys produce/fish/forage),
 *           marked with object state on one counter tile: m.object('furn.shop_counter', x, y, { shop: 'dev_general' })
 *   right — `dev_forge` (bars, tool upgrades, stone eggs), marked with a zone in front of the counter: 'shop.dev_forge'
 * The two test ShopDefs live here (not in src/content/shops) and are registered when the map is built.
 *   ?map=dev.shop&spot=general      ?map=dev.shop&spot=forge      ?scenario=shop-buy
 */
import type { ShopDef } from '@/core/schema/craft';
import type { MapDef } from '@/core/schema/world';

export const DEV_SHOPS: ShopDef[] = [
  {
    id: 'dev_general', name: 'Test Pantry',
    stock: [
      { item: 'radish_seeds', when: { season: 'spring' } },
      { item: 'cabbage_seeds', when: { season: 'spring' } },
      { item: 'snow_pea_seeds', when: { season: 'spring' } },
      { item: 'corn_seeds', when: { season: 'summer' } },
      { item: 'loam_worms' },
      { item: 'hand_lantern', stock: 1 },
      { item: 'mist_egg', price: 400, stock: 2, when: { chance: 0.6 } },
      { item: 'copper_ore', price: 30 },
    ],
    buys: { match: ['crop', 'forage', 'fish', 'tag:vegetable', 'category:artisan', 'category:cooked'], mult: 1 },
    greet: ['Morning! Fresh packets in from the valley today.', 'Mind the step — the floorboard sings.', 'Seeds, bait, odds and ends. Take your time.'],
  },
  {
    id: 'dev_forge', name: 'Test Forge',
    stock: [
      { item: 'copper_bar', price: 250 },
      { item: 'iron_bar', price: 600 },
      { item: 'coal', price: 60, stock: 20 },
    ],
    buys: { match: ['ore', 'bar', 'mineral', 'gem'], mult: 0.75 },
    greet: ['Hm. Tools, bars, or eggs to crack?', 'Speak up — the bellows are loud.'],
  },
];

export default {
  id: 'dev.shop',
  name: 'Shop Test Room',
  kind: 'indoor',
  width: 16,
  height: 11,
  ambient: [0.9, 0.8, 0.66],
  build(m, ctx) {
    const shops = ctx?.game?.content?.shops;
    if (shops) for (const d of DEV_SHOPS) if (!shops.has(d.id)) shops.define(d);
    const has = (id: string) => !!ctx?.game?.content?.objects?.has(id);
    const obj = (id: string, x: number, y: number, state?: Record<string, string>) => { if (has(id)) m.object(id, x, y, state); };

    m.fill('floor_wood');
    m.rect('wall_plaster', 0, 0, 16, 2);
    m.rect('wall_wood', 0, 0, 1, 11);
    m.rect('wall_wood', 15, 0, 1, 11);
    m.rect('wall_wood', 0, 10, 16, 1);
    m.rect('floor_mat', 7, 6, 2, 4);

    // left: the general store
    obj('furn.shelf_seeds', 1, 2);
    obj('furn.shelf_jars', 3, 2);
    obj('furn.crate_produce', 5, 2);
    for (let x = 1; x <= 5; x++) obj('furn.shop_counter', x, 4, x === 3 ? { shop: 'dev_general', spot: 'counter.general' } : undefined);
    obj('furn.scales', 6, 4);
    obj('furn.sacks', 1, 8);

    // right: the forge
    obj('furn.forge', 12, 2);
    obj('furn.tool_rack', 10, 2);
    obj('furn.anvil', 14, 3);
    for (let x = 10; x <= 14; x++) obj('furn.shop_counter', x, 4);
    m.zone('shop.dev_forge', { x: 10, y: 5, w: 5, h: 1 }, { spot: 'counter.forge' });
    obj('furn.barrel', 14, 8);

    obj('furn.lantern_hanging', 3, 6);
    obj('furn.lantern_hanging', 12, 6);
    m.light(3, 6, { radius: 64, color: [1, 0.82, 0.55], on: 'always' });
    m.light(12, 6, { radius: 64, color: [1, 0.7, 0.45], on: 'always' });

    m.spot('counter.general', 3, 3);
    m.spot('counter.forge', 12, 3);
    m.spot('general', 3, 5, 'up');
    m.spot('forge', 12, 5, 'up');
    m.spot('entry', 7, 8, 'up');
    m.spot('default', 7, 8, 'up');
  },
} satisfies MapDef;
