/**
 * Kettlewick plan: the single source of truth for the map's coordinates (river reaches, terrace walls, streets,
 * building plots, exits). `kettlewick.ts` paints from it; README_kettlewick.md describes it. Owner: map-village.
 *
 * Orientation: north is uphill. The Hushwater enters at the north-east corner from Mirror Tarn's outflow, crosses the
 * village diagonally and leaves at the south-west corner towards the Ladder Rapids. Around the square it swings in
 * a round bend (the Kettle): the square sits on the inside of the bend, on the north-west bank.
 */
import type { Pt } from './kit';

export const W = 104;
export const H = 84;

/** River reaches; `straight` ones carry the bridges. */
export const RIVER: { pts: Pt[]; width: number; wobble?: number }[] = [
  { pts: [[106, 2], [98, 6], [90, 11], [84, 15], [80, 19]], width: 4, wobble: 0.7 },
  { pts: [[80, 19], [80, 29]], width: 4 },                                                    // Oldbridge reach
  { pts: [[80, 29], [77, 34], [73, 38], [71, 42], [70, 46], [67, 50], [63, 53], [60, 54]], width: 4, wobble: 0.55 },
  { pts: [[60, 54], [50, 54]], width: 4 },                                                    // Lantern Bridge reach
  { pts: [[50, 54], [45, 55], [40, 57], [34, 60], [30, 62]], width: 4, wobble: 0.6 },
  { pts: [[30, 62], [19, 62]], width: 4 },                                                    // Mill Bridge reach
  { pts: [[19, 62], [14, 66], [9, 71], [4, 77], [-2, 85]], width: 5, wobble: 0.8 },
];

/** Bridges: lore names ↔ cast spots (bridge.upper / .middle / .lower). */
export const BRIDGES = {
  upper: { name: 'Oldbridge', y: 23, h: 2, xMid: 80 },          // E–W, Hollen stone piers, nearest the teahouse
  middle: { name: 'Lantern Bridge', x: 55, w: 3, yMid: 54 },    // N–S, the main crossing from the square
  lower: { name: 'Mill Bridge', x: 23, w: 2, yMid: 62 },        // N–S, by the ruined rice mill
};

/** Exits (world graph, ARCHITECTURE §10) and arrival spots. */
export const EXITS = [
  { to: 'shrine_ruins', area: { x: 55, y: 0, w: 3, h: 1 }, arrive: [56, 2] as Pt, facing: 'down' as const },
  { to: 'terrace_road', area: { x: 40, y: 83, w: 3, h: 1 }, arrive: [41, 81] as Pt, facing: 'up' as const },
  { to: 'high_pasture', area: { x: 0, y: 18, w: 1, h: 3 }, arrive: [2, 19] as Pt, facing: 'right' as const },
  { to: 'mirror_tarn', area: { x: 103, y: 37, w: 1, h: 3 }, arrive: [101, 38] as Pt, facing: 'left' as const },
];

/** Building plots: [object id, tx, ty, interior override]. */
export const PLOTS: [string, number, number, string?][] = [
  // the square and the shrine terrace
  ['build.elder_hall', 45, 31],
  ['build.pantry', 37, 33],
  ['build.house_f', 60, 31],                       // Lune's lamp loft, backed against the terrace wall
  ['build.teahouse', 63, 21],                      // Kettle & Crane on its raised terrace
  ['build.archive', 27, 16],
  ['build.house_d', 40, 18],                       // Thane house, by the Elder's path
  ['build.inn', 41, 4],                            // Steamrest Inn, at the top of the village on the springs road
  // west bank lanes
  ['build.school', 35, 45],
  ['build.house_b', 25, 37],                       // Quince house
  // south bank: Kettle Row and the lanes
  ['build.fishmonger', 59, 56],
  ['build.forge', 47, 59],
  ['build.apothecary', 59, 63],
  ['build.house_a', 33, 64],                       // Hask house
  ['build.house_g', 71, 61],                       // Maren's house
  ['build.carpentry', 80, 41],
  ['build.house_c', 88, 50],                       // Brandt house
  ['build.courier_loft', 86, 20],                  // the courier loft over Oldbridge (ferry-hut exterior)
];

/** Streets (terrain, width, wobble, points). */
export const STREETS: { t: string; w: number; wob?: number; pts: Pt[] }[] = [
  // the Hundred Steps: shrine gate (N exit) straight down to the square
  { t: 'path_stone', w: 3, pts: [[56, 0], [56, 32]] },
  // upper road: W exit → Archive → Thane house → Hundred Steps → teahouse terrace
  { t: 'path_stone', w: 2, wob: 0.35, pts: [[0, 19], [9, 19], [18, 21], [26, 22], [34, 23], [44, 24], [52, 23], [57, 24]] },
  { t: 'path_stone', w: 3, pts: [[2, 19], [0, 19]] },
  // inn lane: Hundred Steps → Steamrest Inn door
  { t: 'path_stone', w: 2, wob: 0.25, pts: [[55, 8], [49, 9], [43, 9]] },
  // the old Wick terrace track (dirt) to the west stairs
  { t: 'dirt', w: 1, wob: 0.4, pts: [[19, 22], [20, 28], [20, 33]] },
  // west lane: square → school/Quince → Mill Bridge
  { t: 'path_stone', w: 2, wob: 0.3, pts: [[44, 42], [36, 42], [28, 43], [23, 45], [22, 51], [23, 56], [24, 60]] },
  { t: 'path_stone', w: 2, pts: [[20, 35], [21, 44]] },
  // main street: Lantern Bridge → Kettle Row → stairs → S exit
  { t: 'path_cobble', w: 3, wob: 0.2, pts: [[56, 57], [56, 62], [54, 66], [50, 69], [50, 73], [46, 77], [42, 80], [41, 83]] },
  // east road: Lantern Bridge foot → round the bend → carpentry → E exit
  { t: 'path_stone', w: 2, wob: 0.3, pts: [[57, 61], [65, 61], [70, 58], [74, 53], [77, 49], [82, 47], [90, 47], [96, 45], [99, 41], [103, 38]] },
  // north-east lane: E road → stairs → courier loft → Oldbridge
  { t: 'path_stone', w: 2, wob: 0.3, pts: [[93, 46], [92, 36], [91, 30], [88, 26], [84, 24]] },
  // lower lane: Mill Bridge foot → Posy's cottage → main street
  { t: 'dirt', w: 2, wob: 0.4, pts: [[24, 65], [25, 70], [27, 77], [33, 79], [40, 80]] },
];
