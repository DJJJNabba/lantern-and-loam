/**
 * Placing items for the yard objects (fences, gates, paths, props). Item id = object id with dots → underscores.
 * Objects: src/content/objects/yard_fences.ts and yard_props.ts. Owner: art-farmobjects.
 * Icons default to `item.<id>` (drawn by the item-icon art agent; missing ids show a placeholder).
 */
import type { ItemDef } from '@/core/schema';

const place = (objectId: string, name: string, price: number, description: string, category: ItemDef['category'], tags: string[]): ItemDef => ({
  id: objectId.replace(/\./g, '_'), name, description, category, price, places: objectId, tags: ['yard', 'placeable', ...tags],
});
const craft = (o: string, n: string, p: number, d: string, t: string[] = []): ItemDef => place(o, n, p, d, 'craftable', ['craftable', ...t]);
const decor = (o: string, n: string, p: number, d: string, t: string[] = []): ItemDef => place(o, n, p, d, 'furniture', ['decor', ...t]);

export default [
  // fences and gates
  craft('fence.bamboo', 'Bamboo Fence', 2, 'Green poles lashed with straw cord that knock together hollowly in the wind.', ['fence']),
  craft('fence.wood', 'Cedar Fence', 3, 'Split cedar rails on squared posts that still smell faintly of resin.', ['fence']),
  craft('fence.stone', 'Dry-Stone Wall', 4, 'Fieldstones fitted without mortar, cool to the touch and already sprouting moss.', ['fence']),
  craft('fence.rope', 'Rope Fence', 1, 'Short stakes strung with a sagging straw rope and a few fluttering paper tags.', ['fence']),
  craft('gate.bamboo', 'Bamboo Gate', 6, 'A light slatted gate that swings shut with a soft wooden clack.', ['fence', 'gate']),
  craft('gate.wood', 'Cedar Gate', 8, 'A braced cedar gate on rope hinges that creaks a little going out and not coming in.', ['fence', 'gate']),
  // paths
  craft('path.stepping_stone', 'Stepping Stones', 2, 'Flat river stones worn smooth enough to stand on barefoot.', ['path']),
  craft('path.gravel', 'Gravel Path', 1, 'A scoop of grit and pebbles that crunches pleasantly underfoot.', ['path']),
  craft('path.plank', 'Plank Walk', 2, 'Short boards pegged side by side that keep your boots out of the mud.', ['path']),
  craft('path.flagstone', 'Flagstone Path', 3, 'Broad slate slabs with moss creeping into every joint.', ['path']),
  craft('path.brick', 'Brick Path', 3, 'Kiln-red bricks laid in staggered rows that hold the afternoon warmth.', ['path']),
  // working yard props
  craft('yard.shipping_crate', 'Shipping Crate', 20, 'A brass-cornered cedar chest that the courier empties every night without a word.', ['shipping']),
  craft('yard.sign', 'Wooden Sign', 4, 'A plank on a post with room for a few brushed words.', ['sign']),
  craft('yard.scarecrow_post', 'Straw Watcher', 12, 'A straw-caped figure under a wide hat whose rustling keeps crows guessing.', ['scare']),
  craft('yard.feed_trough', 'Feed Trough', 10, 'A long cedar trough worn pale where muzzles have rubbed it.', ['animal']),
  craft('yard.water_trough', 'Water Trough', 12, 'A hollowed stone trough that keeps its water cold even at noon.', ['animal']),
  craft('yard.compost_bin', 'Compost Bin', 15, 'A slatted box where scraps steam quietly into dark, crumbly loam.', ['compost']),
  craft('yard.campfire', 'Campfire', 6, 'A ring of blackened stones around crossed logs that pop and hiss as they catch.', ['station', 'light']),
  // decor
  decor('yard.well', 'Old Stone Well', 60, 'A coursed-stone well under a slate cap whose dry bucket still sways on its rope.'),
  decor('yard.hay_bale', 'Hay Bale', 3, 'A tight bale of summer hay that prickles through your sleeves.'),
  decor('yard.tool_rack', 'Tool Rack', 8, 'A cedar rack of pegs hung with a hoe, a rake and a hooked sickle.'),
  decor('yard.wood_pile', 'Wood Pile', 6, 'Split firewood stacked under a board roof, every end ringed like a tree stump.'),
  decor('yard.cart', 'Hand Cart', 18, 'A two-handled cart whose big wheel squeaks once per turn.'),
  decor('yard.barrel', 'Rain Barrel', 8, 'An iron-hooped barrel that drums softly when the eaves drip.'),
  decor('yard.crate_stack', 'Crate Stack', 6, 'Two stencilled crates stacked slightly askew, smelling of dry straw.'),
  decor('yard.flower_box', 'Flower Box', 10, 'A planter of bright blooms that hums with bees on warm afternoons.'),
  decor('yard.bird_bath', 'Bird Bath', 14, 'A shallow stone bowl on a pillar where sparrows squabble at dawn.'),
  decor('yard.kennel', 'Kennel', 25, 'A small slate-roofed house with a clay bowl and a name plaque left blank.'),
  decor('yard.trellis_arch', 'Trellis Arch', 20, 'A bamboo arch laced with climbing vines that drop petals on your hat.'),
  decor('yard.bench', 'Cedar Bench', 15, 'A long plank bench, sun-warmed and just wide enough for two.'),
  decor('yard.picnic_mat', 'Picnic Mat', 12, 'A checked indigo mat laid with a lacquer tray, a teapot and two cups.'),
  decor('yard.stone_basin', 'Stone Basin', 16, 'A carved water basin with a bamboo dipper laid across its cold rim.'),
  decor('yard.wind_chime', 'Wind Chime', 10, 'A little bronze bell with a paper tail that rings at the faintest breeze.'),
  decor('yard.bee_skep_decor', 'Straw Skep', 8, 'A coiled straw beehive, empty now, that still smells of wax.'),
] satisfies ItemDef[];
