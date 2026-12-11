/**
 * First-place keepsakes of the autumn and winter festivals (owner: festivals-b). Icons: src/art/festivals_b.
 * Given by src/systems/festivals/{autumn,winter}/** — not sold in shops.
 */
import type { ItemDef } from '@/core/schema';

export default [
  {
    id: 'maple_ribbon', name: 'Maple Ribbon', category: 'misc', price: 0, stack: 1, tags: ['keepsake', 'festival.harvest_table'],
    description: 'Maribel pins it on whoever set the long table without a single wrong plate; the leaf is pressed, the ribbon still smells of soup.',
  },
  {
    id: 'village_book_page', name: 'Village Book Page', category: 'misc', price: 0, stack: 1, tags: ['keepsake', 'festival.harvest_table'],
    description: 'A copy of the page your dish was written onto in the Village Book, in Oriel\'s careful hand, with a soy-sauce thumbprint.',
  },
  {
    id: 'painted_lantern_charm', name: 'Painted Lantern Charm', category: 'misc', price: 0, stack: 1, tags: ['keepsake', 'festival.lanternfall'],
    description: 'A thumb-sized paper lantern from Lune, painted with a moth whose left wing is one stroke short, on purpose.',
  },
  {
    id: 'snow_warden_figure', name: 'Snow Warden Figure', category: 'misc', price: 0, stack: 1, tags: ['keepsake', 'festival.steam_snow_fair'],
    description: 'Stellan carved your sculpture again in pale birch so it would last past the thaw; it is cold to the touch anyway.',
  },
  {
    id: 'kindling_taper', name: 'Kindling Taper', category: 'misc', price: 0, stack: 1, tags: ['keepsake', 'festival.long_night_kindling'],
    description: 'The stub of the taper you carried down the Hundred Steps on the Long Night, wax dripped in a little frozen river.',
  },
] satisfies ItemDef[];
