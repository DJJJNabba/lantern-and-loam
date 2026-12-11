/**
 * Fishing bait and tackle. Rods are tools (another agent). `effect.id` values are interpreted by the fishing system;
 * the table in docs/design/wilds.md §Fishing gear says exactly what each should do. Owner: wilddata.
 */
import type { ItemDef } from '@/core/schema';

export default [
  // ── Bait (category 'bait', consumed one per cast; traps accept any bait) ──
  {
    id: 'loam_worms', name: 'Loam Worms', category: 'bait', price: 2, buyPrice: 5, tags: ['bait'],
    effect: { id: 'bait.basic', value: 0.5 },
    description: 'A twist of damp leaves full of pink worms that smell of turned soil.',
  },
  {
    id: 'bran_ball', name: 'Bran Ball', category: 'bait', price: 3, buyPrice: 8, tags: ['bait'],
    effect: { id: 'bait.bran', value: 2 },
    description: 'Rice bran pressed into a sticky ball that leaves a cloudy trail as it sinks.',
  },
  {
    id: 'hopper_bait', name: 'Hopper Bait', category: 'bait', price: 4, buyPrice: 10, tags: ['bait'],
    effect: { id: 'bait.surface', value: 2 },
    description: 'A little tin of live grasshoppers that tick against the lid.',
  },
  {
    id: 'glowmoss_bait', name: 'Glowmoss Bait', category: 'bait', price: 6, buyPrice: 15, tags: ['bait'],
    effect: { id: 'bait.glow', value: 2 },
    description: 'Glow-moss rolled in clay, shining soft green through your fingers.',
  },
  {
    id: 'dewcap_paste', name: 'Dewcap Paste', category: 'bait', price: 12, buyPrice: 30, tags: ['bait', 'spirit'],
    effect: { id: 'bait.mist', value: 0.5 },
    description: 'A grey paste that beads with cold dew even in a warm hand.',
  },
  {
    id: 'sinker_dough', name: 'Sinker Dough', category: 'bait', price: 8, buyPrice: 20, tags: ['bait'],
    effect: { id: 'bait.deep', value: 1.5 },
    description: 'A heavy dough of bran, clay and fish oil that drops like a pebble.',
  },

  // ── Tackle (category 'misc', tag 'tackle'; one tackle slot per rod from copper tier; wears out after 20 catches) ──
  {
    id: 'cork_float', name: 'Cork Float', category: 'misc', price: 25, buyPrice: 80, stack: 1, tags: ['tackle', 'float'],
    effect: { id: 'tackle.float', value: 0.25 },
    description: 'A fat cork float painted red and white that bobs like a nodding head.',
  },
  {
    id: 'heron_quill_float', name: 'Heron-Quill Float', category: 'misc', price: 60, buyPrice: 180, stack: 1,
    tags: ['tackle', 'float'], effect: { id: 'tackle.quill', value: 0.3 },
    description: 'A grey quill float so light it trembles at the touch of a fin.',
  },
  {
    id: 'bell_float', name: 'Bell Float', category: 'misc', price: 40, buyPrice: 120, stack: 1, tags: ['tackle', 'float'],
    effect: { id: 'tackle.bell', value: 1 },
    description: 'A float with a pea-sized brass bell that tinkles the instant something bites.',
  },
  {
    id: 'split_sinker', name: 'Split Sinker', category: 'misc', price: 30, buyPrice: 90, stack: 1, tags: ['tackle', 'sinker'],
    effect: { id: 'tackle.sinker', value: 0.2 },
    description: 'A pinched bead of lead, cold and heavier than it looks.',
  },
  {
    id: 'silk_leader', name: 'Silk Leader', category: 'misc', price: 70, buyPrice: 220, stack: 1, tags: ['tackle', 'silk'],
    effect: { id: 'tackle.leader', value: 0.15 },
    description: 'A length of twisted silk line that squeaks faintly when pulled taut.',
  },
  {
    id: 'brass_spinner', name: 'Brass Spinner', category: 'misc', price: 50, buyPrice: 150, stack: 1, tags: ['tackle', 'lure'],
    effect: { id: 'tackle.spinner', value: 0.3 },
    description: 'A curled brass blade that flickers and whirs as it is drawn through the water.',
  },
  {
    id: 'red_cord_knot', name: 'Red Cord Knot', category: 'misc', price: 90, buyPrice: 300, stack: 1, tags: ['tackle', 'charm_knot'],
    effect: { id: 'tackle.quality', value: 0.1 },
    description: 'A lucky knot of red cord tied above the hook, its tassel dark from many dunkings.',
  },
] satisfies ItemDef[];
