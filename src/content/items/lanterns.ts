/**
 * Placeable lantern items (category 'craftable'); `places` = the lantern object id. Icons `item.lantern_<kind>`
 * are drawn in src/art/buildings/lanterns.art.ts. Recipes belong to the crafting data owner. Owner: art-buildings.
 */
import type { ItemDef } from '@/core/schema';

export default [
  { id: 'lantern_paper_amber', name: "Amber Paper Lantern", description: "A ribbed paper lantern on a bamboo crook. Its ring-and-dot mark glows when lit.", category: 'craftable', price: 60, places: 'lantern.paper_amber', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_paper_red', name: "Red Paper Lantern", description: "Vermilion paper over a bamboo frame. Festival red, and warm as embers.", category: 'craftable', price: 70, places: 'lantern.paper_red', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_paper_blue', name: "Spirit-blue Lantern", description: "Indigo paper that burns with a cool, teal glow. Said to be seen by spirits.", category: 'craftable', price: 120, places: 'lantern.paper_blue', tags: ['lantern', 'light', 'decor', 'spirit'] },
  { id: 'lantern_paper_green', name: "Tea-green Lantern", description: "Green paper lit to a firefly gold. Lovely among the tea rows.", category: 'craftable', price: 70, places: 'lantern.paper_green', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_paper_pink', name: "Blossom Lantern", description: "Blossom-pink paper; when lit it blushes a warm peach.", category: 'craftable', price: 70, places: 'lantern.paper_pink', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_stone_small', name: "Small Stone Lantern", description: "A knee-high stone lantern with an upturned cap. Moss loves it.", category: 'craftable', price: 90, places: 'lantern.stone_small', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_stone_tall', name: "Tall Stone Lantern", description: "A proper highland stone lantern: plinth, stem, light-box and hat.", category: 'craftable', price: 180, places: 'lantern.stone_tall', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_post', name: "Lantern Post", description: "A timber post with a glazed box lamp, like the ones on the lamplighter's round.", category: 'craftable', price: 110, places: 'lantern.post', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_hanging_pole', name: "Hanging Lantern Pole", description: "A bent pole with a paper lantern swinging from its arm.", category: 'craftable', price: 90, places: 'lantern.hanging_pole', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_floor_lamp', name: "Paper Floor Lamp", description: "A square paper lamp on four legs. Soft light for porches and rooms.", category: 'craftable', price: 80, places: 'lantern.floor_lamp', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_candle_cluster', name: "Candle Cluster", description: "Three tallow candles on a flat stone. Small, steady, kind.", category: 'craftable', price: 30, places: 'lantern.candle_cluster', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_floating', name: "Floating Lantern", description: "A paper lantern on a little wooden float. Place it on water.", category: 'craftable', price: 50, places: 'lantern.floating', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern_string_post', name: "Lantern String Post", description: "A post with a swag of three small coloured lanterns.", category: 'craftable', price: 100, places: 'lantern.string_post', tags: ['lantern', 'light', 'decor'] },
] satisfies ItemDef[];
