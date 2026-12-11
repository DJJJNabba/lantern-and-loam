/**
 * Layout of the painted valley map (`guide.map.valley`), shared by the art module and the Map tab
 * (src/systems/guide/map-tab.ts). Coordinates are px inside the illustration; north is up. The node graph mirrors
 * ARCHITECTURE §10. Not an art module (no `.art.ts`). Owner: onboarding.
 */
export const MAP_W = 248;
export const MAP_H = 156;

export interface MapNode {
  /** Outdoor map id. */
  id: string;
  x: number;
  y: number;
  /** Label side relative to the node. */
  label: 'above' | 'below' | 'left' | 'right';
  /** Hidden until visited (the Spirit Glade). */
  hidden?: boolean;
}

export const MAP_NODES: readonly MapNode[] = [
  { id: 'cloudgate', x: 124, y: 17, label: 'right' },
  { id: 'shrine_ruins', x: 124, y: 45, label: 'left' },
  { id: 'steamrest', x: 184, y: 43, label: 'right' },
  { id: 'high_pasture', x: 58, y: 70, label: 'above' },
  { id: 'kettlewick', x: 124, y: 72, label: 'left' },
  { id: 'mirror_tarn', x: 192, y: 76, label: 'below' },
  { id: 'hollow_stair', x: 50, y: 100, label: 'left' },
  { id: 'terrace_road', x: 124, y: 100, label: 'right' },
  { id: 'cedarhush', x: 54, y: 128, label: 'above' },
  { id: 'farm', x: 124, y: 130, label: 'below' },
  { id: 'paddies', x: 194, y: 128, label: 'below' },
  { id: 'whisperstalk', x: 22, y: 146, label: 'right' },
  { id: 'spirit_glade', x: 88, y: 146, label: 'right', hidden: true },
];

/** Roads between places (both directions), as painted on the map. */
export const MAP_EDGES: readonly [string, string][] = [
  ['farm', 'terrace_road'], ['terrace_road', 'kettlewick'], ['farm', 'cedarhush'], ['farm', 'paddies'],
  ['paddies', 'mirror_tarn'], ['kettlewick', 'mirror_tarn'], ['kettlewick', 'high_pasture'], ['kettlewick', 'shrine_ruins'],
  ['shrine_ruins', 'steamrest'], ['shrine_ruins', 'cloudgate'], ['high_pasture', 'hollow_stair'], ['hollow_stair', 'cedarhush'],
  ['cedarhush', 'whisperstalk'],
];

/** The glade's mist path (drawn only in the overlay sprite, once found). */
export const GLADE_EDGE: [string, string] = ['cedarhush', 'spirit_glade'];

/** Top-left of the glade overlay sprite (`guide.map.glade`, 50x32) inside the map. */
export const GLADE_AT: [number, number] = [50, 124];

export const nodeOf = (id: string): MapNode | undefined => MAP_NODES.find((n) => n.id === id);
