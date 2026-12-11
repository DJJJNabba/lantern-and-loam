/**
 * Monster parts (one per regular monster) and boss trophies. Every part has a `use.*` tag so recipe, shop and
 * offering agents can find it: use.fertilizer, use.bait, use.remedy, use.dye, use.glow, use.gear, use.fuel,
 * use.pickling, use.lantern, use.offering.
 * Owner: depthsdata. Design doc: docs/design/depths.md §4.
 */
import type { ItemDef } from '@/core/schema';

const part = (id: string, name: string, price: number, depth: number, uses: string[], description: string): ItemDef =>
  ({ id, name, description, category: 'resource', price, tags: ['monster_part', `depth.${depth}`, ...uses.map((u) => `use.${u}`)] });

const trophy = (id: string, name: string, price: number, depth: number, description: string, lore: string): ItemDef =>
  ({ id, name, description, lore, category: 'misc', price, tags: ['trophy', 'boss_drop', 'rare', `depth.${depth}`, 'use.offering'] });

const DEFS: ItemDef[] = [
  // Root Cellars
  part('moss_tuft', 'Moss Tuft', 4, 1, ['fertilizer', 'gear'], 'A springy green tuft that squeezes out a drop of cold water.'),
  part('mimic_brine', 'Mimic Brine', 12, 1, ['pickling', 'remedy'], 'A stoppered splash of jar-mimic brine, sharp as plum vinegar.'),
  part('rootnose_whisker', 'Rootnose Whisker', 6, 1, ['bait', 'gear'], 'A stiff, tickling whisker that twitches when held near soil.'),
  part('wick_dust', 'Wick Dust', 8, 1, ['glow', 'dye'], 'Powdery moth scales that glow buttery yellow on your fingertips.'),
  // Drip Galleries
  part('bat_felt', 'Bat Felt', 14, 2, ['gear'], 'A square of drip-bat wing felt, thin as paper and warm as breath.'),
  part('glow_slime', 'Glow Slime', 10, 2, ['fertilizer', 'glow'], 'A jar of blue-green snail slime that glows when you swirl it.'),
  part('crab_plate', 'Crab Plate', 18, 2, ['gear'], 'A grey shell plate as hard as slate that clicks against its neighbours.'),
  part('eft_tail', 'Eft Tail', 16, 2, ['remedy', 'bait', 'gear'], 'A rubbery speckled tail that keeps wriggling a little longer than seems fair.'),
  // Lantern Vaults
  part('gloom_essence', 'Gloom Essence', 24, 3, ['dye', 'remedy'], 'A thimble of drifting dark that cools the bottle like snowmelt.'),
  part('tallow_lump', 'Tallow Lump', 18, 3, ['lantern', 'fuel'], 'A greasy lump of pale wax that smells of old candles and honey.'),
  part('sentinel_core', 'Sentinel Core', 30, 3, ['gear', 'offering'], 'A pebble scored with a mason\'s mark that warms slowly in the hand.'),
  part('bell_shard', 'Bell Shard', 26, 3, ['gear', 'lantern'], 'A curved bronze sliver that sings a thin note when it touches stone.'),
  // Mistglass Seams
  part('lurcher_fur', 'Lurcher Fur', 34, 4, ['gear', 'dye'], 'A hank of grey fur so fine it vanishes when held against the sky.'),
  part('prism_dust', 'Prism Dust', 28, 4, ['dye', 'glow'], 'Glittering grit that throws tiny rainbows across your palm.'),
  part('glasswing_scale', 'Glasswing Scale', 36, 4, ['gear', 'lantern'], 'A clear wing scale that rings like a glass bell when flicked.'),
  part('seam_eel_fin', 'Seam-Eel Fin', 40, 4, ['bait', 'remedy'], 'A translucent fin that leaves a cold dew on anything it touches.'),
  // Ember Roots
  part('beetle_carapace', 'Ember Carapace', 46, 5, ['gear', 'fuel'], 'A domed beetle shell with a red glow pulsing slowly under the lacquer.'),
  part('ash_down', 'Ash Down', 38, 5, ['gear', 'fertilizer'], 'A puff of grey down that smells of toasted rice and never quite settles.'),
  part('slag_bead', 'Slag Bead', 42, 5, ['fuel', 'dye'], 'A glassy black bead with a bright copper swirl, still faintly warm.'),
  part('wyrm_scale', 'Wyrm Scale', 52, 5, ['gear', 'remedy'], 'A charcoal-coloured scale with a red edge that crackles when bent.'),
  // Sleeping Deep
  part('root_antler', 'Root Antler', 70, 6, ['gear', 'offering'], 'A branching antler grown of pale root, smelling of turned earth after rain.'),
  part('lull_dust', 'Lull Dust', 60, 6, ['remedy', 'dye'], 'Violet moth dust that makes you yawn if you sniff it.'),
  part('vein_core', 'Vein Core', 80, 6, ['gear', 'fuel'], 'A knot of braided ore that ticks quietly like a cooling kettle.'),
  part('leveret_tuft', 'Leveret Tuft', 64, 6, ['gear', 'bait'], 'A tuft of moon-pale fur that feels colder the longer you hold it.'),

  // Boss trophies
  trophy('crock_seal', 'Brine Crock Seal', 150, 1, 'A wax seal the size of a plate, stamped with a toad and smelling of pickled plums.',
    'The Crock was a storehouse once. Something kept the pickles going long after the people left.'),
  trophy('gutter_whisker', 'Gutterwhisker\'s Barbel', 300, 2, 'A long pale barbel that still curls toward the sound of dripping water.',
    'Old Gutterwhisker has eaten every blind fish in the Galleries except one, out of courtesy.'),
  trophy('keepers_lamp_cage', 'Keeper\'s Lamp-Cage', 500, 3, 'An empty bronze lamp-cage whose bars are warm though nothing burns inside.',
    'The Keeper walked its round for a hundred years after the oil ran out, out of habit, out of love.'),
  trophy('fogwright_whorl', 'Fogwright\'s Shell Whorl', 750, 4, 'A spiral of living glass that fogs over whenever you breathe on it.',
    'The Fogwright weaves the Seams\' mist; it was asked to, long ago, and no one asked it to stop.'),
  trophy('kilnback_brick', 'Kilnback Brick', 1000, 5, 'A shell-brick glazed by its own heat, smelling faintly of fired tea.',
    'The first tea of the terraces was fired on Old Kilnback\'s back, and it remembers the smell.'),
  trophy('dream_lantern_wick', 'Dreaming Wick', 2000, 6, 'A wick of silver hair that lights itself whenever no one is looking.',
    'When the Delving Dream lay down to sleep again, this was left on the floor where its heart had been.'),
];

export default DEFS;
