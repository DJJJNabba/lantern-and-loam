/**
 * Canonical raw resources everyone relies on. These ids are STABLE: wood, hardwood, stone, fiber, clay, bamboo, resin,
 * coal, sap, reed, moss. Owner: wilddata. Sources are listed in docs/design/wilds.md §Resources.
 */
import type { ItemDef } from '@/core/schema';

export default [
  {
    id: 'wood', name: 'Wood', category: 'resource', price: 2, tags: ['wood', 'resource', 'fuel'],
    description: 'A split length of cedar and pine that leaves sticky, sweet-smelling sap on your palms.',
  },
  {
    id: 'hardwood', name: 'Hardwood', category: 'resource', price: 15, tags: ['wood', 'hardwood', 'resource', 'fuel'],
    description: 'A dense, dark block that rings like a struck bell when two pieces knock together.',
  },
  {
    id: 'stone', name: 'Stone', category: 'resource', price: 2, tags: ['stone', 'resource'],
    description: 'A grey mountain stone, cool on one side and warm where the sun has been sitting on it.',
  },
  {
    id: 'fiber', name: 'Fiber', category: 'resource', price: 1, tags: ['fiber', 'resource'],
    description: 'A green twist of stems and grass that smells sharply of a freshly cut bank.',
  },
  {
    id: 'clay', name: 'Clay', category: 'resource', price: 5, tags: ['clay', 'resource', 'earth'],
    description: 'A slick red-brown lump that keeps the print of your thumb.',
  },
  {
    id: 'bamboo', name: 'Bamboo', category: 'resource', price: 4, tags: ['bamboo', 'wood', 'resource'],
    description: 'A green-gold cane that knocks hollowly at every joint.',
  },
  {
    id: 'resin', name: 'Resin', category: 'resource', price: 12, tags: ['resin', 'tap', 'resource', 'incense'],
    description: 'An amber bead of pine resin that smells like a warm afternoon in the woods.',
  },
  {
    id: 'coal', name: 'Coal', category: 'resource', price: 15, tags: ['coal', 'fuel', 'resource'],
    description: 'A black, glittering lump that leaves soot on your fingertips.',
  },
  {
    id: 'sap', name: 'Sap', category: 'resource', price: 3, tags: ['sap', 'tap', 'resource'],
    description: 'Clear birch sap, faintly sweet and cold as spring water.',
  },
  {
    id: 'reed', name: 'Reed', category: 'resource', price: 3, tags: ['reed', 'fiber', 'resource'],
    description: 'A hollow lakeside reed that whistles if you blow across the cut end.',
  },
  {
    id: 'moss', name: 'Moss', category: 'resource', price: 4, tags: ['moss', 'resource'],
    description: 'A soft green cushion of moss that is always a little damp underneath.',
  },
] satisfies ItemDef[];
