/**
 * Thirty relics of the terrace-builders for Dorian's Archive, in six display sets.
 * Every relic carries `relic`, `archive.set.<set>` and `depth.<1..6>` (the biome it is mostly found in).
 * Owner: depthsdata. Design doc: docs/design/depths.md §3.
 */
import type { ItemDef } from '@/core/schema';

/** The six Archive display sets, in gallery order, with the reward Dorian gives when a set is complete. */
export const ARCHIVE_SETS: { id: string; name: string; blurb: string; reward: string }[] = [
  { id: 'lamplighters', name: 'The Lamplighters\' Bench', blurb: 'Tools of the people who kept the nine flames.', reward: 'Recipe: Builder\'s Lantern; 500 chimes' },
  { id: 'masons', name: 'Marks of the Masons', blurb: 'How nine steps were cut, and who cut them.', reward: 'Ilka repairs terrace walls at half price' },
  { id: 'tea_table', name: 'The First Tea Table', blurb: 'Bowls and seals from the oldest tea gatherings.', reward: 'Rare tea cultivar seed: Stairleaf' },
  { id: 'waterworks', name: 'Water-Works', blurb: 'Clasps and spouts of the original flumes.', reward: 'Recipe: Builder\'s Drip Head (5×5)' },
  { id: 'votives', name: 'Votives of the Nine', blurb: 'One small animal for each Warden, carried down the Stair.', reward: 'Charm: Ninefold Knot' },
  { id: 'reckonings', name: 'Cords and Reckonings', blurb: 'How the builders counted, paid and promised.', reward: 'Lore: The Bargain, read aloud by Dorian; 1,000 chimes' },
];

const relic = (id: string, name: string, set: string, depth: number, price: number, description: string, lore: string,
  extra: string[] = []): ItemDef =>
  ({ id, name, category: 'artifact', price, description, lore, tags: ['relic', `archive.set.${set}`, `depth.${depth}`, ...extra] });

const DEFS: ItemDef[] = [
  // ── The Lamplighters' Bench (5) ────────────────────────────────────────────
  relic('relic_wick_trimmer', 'Wick Trimmer', 'lamplighters', 1, 40,
    'Bronze snips gone green at the hinge, still sharp enough to bite a thread.',
    'Scratched on one blade: a tally of nine strokes, the ninth crossed twice.'),
  relic('relic_lantern_hook', 'Lantern Hook', 'lamplighters', 2, 45,
    'A long iron hook worn silver-smooth where a hand gripped it every dusk.',
    'The crook is shaped to lift a lantern without ever touching its glass.'),
  relic('relic_mica_pane', 'Mica Lantern Pane', 'lamplighters', 1, 50,
    'A thin amber window of mica that flakes into gold leaves at the edges.',
    'Before mistglass was found, every lantern wore mica and burned a little sleepy.'),
  relic('relic_oil_ladle', 'Oil Ladle', 'lamplighters', 3, 60,
    'A small copper ladle whose bowl still smells faintly of camellia oil.',
    'Its handle is stamped with a moth, the sign of the Lantern of Craft.'),
  relic('relic_lantern_cap', 'Soot-Marked Lantern Cap', 'lamplighters', 3, 90,
    'A bronze lantern roof furred black underneath with very old soot.',
    'Nine notches ring the rim; eight are filled with wax, one left open.'),

  // ── Marks of the Masons (5) ────────────────────────────────────────────────
  relic('relic_mason_mark_stone', 'Mason\'s Mark Stone', 'masons', 1, 35,
    'A fist-sized block with a crane-foot sign cut deep and rubbed with ochre.',
    'Each mason signed the stones they laid; this mark appears on every ninth step.'),
  relic('relic_plumb_bob', 'Stone Plumb Bob', 'masons', 2, 40,
    'A teardrop of black stone on a rotten cord that still swings perfectly true.',
    'Masons said a wall built by the bob would outlast the people who built it.'),
  relic('relic_mark_chisel', 'Marking Chisel', 'masons', 2, 55,
    'A short iron chisel with a mushroomed head and a palm-shaped dent in the grip.',
    'The dent fits no hand in Kettlewick but Stellan Brandt\'s, which he finds very funny.'),
  relic('relic_step_keystone', 'Step Keystone', 'masons', 3, 110,
    'A wedge of pale granite carved with nine nested steps, cool as a stream bed.',
    'Keystones were set last, at dawn, while someone sang the step\'s name.'),
  relic('relic_mortar_trowel', 'Lime Trowel', 'masons', 4, 80,
    'A leaf-shaped trowel still crusted with white lime that squeaks under a nail.',
    'Mixed into the lime: a pinch of mistglass dust, so the wall would breathe.'),

  // ── The First Tea Table (4) ────────────────────────────────────────────────
  relic('relic_crackle_tea_bowl', 'Crackle-Glaze Tea Bowl', 'tea_table', 1, 70,
    'A grey bowl crazed with hairline cracks that ring faintly when you run a finger round.',
    'The cracks were rubbed with tea for years until they turned the colour of the leaf.'),
  relic('relic_leaf_press_seal', 'Leaf-Press Seal', 'tea_table', 2, 65,
    'A clay stamp that leaves a little macaque holding a leaf in any soft surface.',
    'Brick tea pressed with this seal was offered to Pekoe each first flush.'),
  relic('relic_kettle_lid_bird', 'Kettle-Lid Bird', 'tea_table', 3, 85,
    'A small iron bird that once topped a kettle lid, its beak worn bright by thumbs.',
    'When the kettle boiled, the bird is said to have whistled a note for each Warden.'),
  relic('relic_offering_cup', 'Offering Cup', 'tea_table', 4, 120,
    'A thimble-small cup of white clay, stained gold inside from centuries of tea.',
    'The first cup of every pot went to the mountain; the cup was never washed.'),

  // ── Water-Works (4) ────────────────────────────────────────────────────────
  relic('relic_flume_clasp', 'Flume Clasp', 'waterworks', 2, 45,
    'A bronze ring-clasp for joining bamboo pipes, green and lumpy with drip-stone.',
    'Clasps were cast in pairs; a builder kept one half until the flume was finished.'),
  relic('relic_sluice_peg', 'Sluice Peg', 'waterworks', 2, 50,
    'A cedar peg soaked so long it is heavy as stone and smells of wet bark.',
    'Pulling the peg each morning was a child\'s first job on the terraces.'),
  relic('relic_spring_spout', 'Toad-Mouth Spout', 'waterworks', 3, 95,
    'A stone spout carved as a grinning toad, its lips worn smooth by water.',
    'Brumble was thanked at every spring by letting the first water run through his mouth.'),
  relic('relic_water_clock_bowl', 'Water-Clock Bowl', 'waterworks', 5, 150,
    'A bronze bowl with a pinhole that sinks in a slow, gurgling hour.',
    'Shifts at the deep forges were counted in bowls; three bowls, then rest.'),

  // ── Votives of the Nine (9) ────────────────────────────────────────────────
  relic('relic_votive_toad', 'Votive Toad', 'votives', 1, 60,
    'A thumb-sized clay toad with a belly full of tiny seeds that rattle.',
    'Brumble, the Loam Toad: carried down for good soil.', ['votive', 'warden.brumble']),
  relic('relic_votive_macaque', 'Votive Macaque', 'votives', 2, 70,
    'A carved wooden macaque clutching a leaf, its face rubbed nearly flat by kisses.',
    'Pekoe, the Tea Macaque: carried down for a kind first flush.', ['votive', 'warden.pekoe']),
  relic('relic_votive_heron', 'Votive Heron', 'votives', 4, 120,
    'A slender heron of grey stone standing on one leg, balanced so it never tips.',
    'Sill, the Grey Heron: carried down for clear water.', ['votive', 'warden.sill']),
  relic('relic_votive_fox', 'Votive Fox', 'votives', 3, 90,
    'A russet clay fox curled nose-to-tail, still smelling faintly of cedar smoke.',
    'Russet, the Cedar Fox: carried down to find the way home.', ['votive', 'warden.russet']),
  relic('relic_votive_bear', 'Votive Bear', 'votives', 5, 130,
    'A plump bronze bear with a honeycomb in its paws, always slightly warm.',
    'Oben, the Honey Bear: carried down for a full table.', ['votive', 'warden.oben']),
  relic('relic_votive_badger', 'Votive Badger', 'votives', 3, 110,
    'A black-and-white stone badger with tiny claws cut so fine they catch on cloth.',
    'Dolm, the Delving Badger: every delver carried one, and many left them on the Stair.',
    ['votive', 'warden.dolm']),
  relic('relic_votive_serow', 'Votive Serow', 'votives', 4, 120,
    'A horn-carved serow on a cliff of bark, its hooves stained with green paint.',
    'Tuft, the Cliff Serow: carried down for sure feet.', ['votive', 'warden.tuft']),
  relic('relic_votive_moth', 'Votive Moth', 'votives', 3, 100,
    'A moth of folded copper foil whose wings still shiver in a breath of air.',
    'Vesper, the Lantern Moth: carried down so the light would follow.', ['votive', 'warden.vesper']),
  relic('relic_votive_owl', 'Votive Owl', 'votives', 6, 220,
    'A white owl of moonmilk stone, its eyes two chips of veil opal that seem to follow you.',
    'Hush, the Snow Owl: no one carried this down. It was waiting at the bottom.',
    ['votive', 'warden.hush', 'rare']),

  // ── Cords and Reckonings (3) ───────────────────────────────────────────────
  relic('relic_tally_cord', 'Tally Cord', 'reckonings', 2, 75,
    'A braided cord of hemp and hair knotted in tight clusters that feel like a language.',
    'Knots counted jars of rice, days of work, and the years left on the Bargain.'),
  relic('relic_chime_string', 'Old Chime String', 'reckonings', 4, 160,
    'A cord of pierced brass coins so old they are thin as leaves and ring like rain.',
    'The first chimes were not money but promises; each coin was a lantern-night owed.'),
  relic('relic_bargain_tablet', 'Bargain Tablet', 'reckonings', 6, 300,
    'A fired clay tablet pressed with nine paw-prints beside nine human hands.',
    'The only written copy of the Bargain: "Light kept, water kept. Light lost, sleep."',
    ['rare', 'spirit']),
];

export default DEFS;
