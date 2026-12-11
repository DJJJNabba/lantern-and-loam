/**
 * `kettlewick` — Kettlewick, the tea village on the Kettle Step (owner: map-village). 104×84, region 'village'.
 * Overview, districts, doors, spots and festival pitches: README_kettlewick.md. Coordinates: _lib/village/plan.ts.
 *   npx vite-node tools/map-preview.ts -- kettlewick --out .scratch/map-village/kettlewick.png --spots
 */
import type { MapDef } from '@/core/schema/world';
import type { MapBuilder } from '@/core/world';
import { Village, type Rect } from './_lib/village/kit';
import { BRIDGES, EXITS, H, PLOTS, RIVER, STREETS, W } from './_lib/village/plan';
import { banks, blob, bridgeEW, bridgeNS, river, tidyRiver, wall } from './_lib/village/ground';
import { buildSquare } from './_lib/village/square';
import { dressNorth, dressSouth, dressWest, dressWoods } from './_lib/village/dressing';
import { placeSpots, placeZones } from './_lib/village/spots';
import { festivalSpots } from './_lib/festival_spots';

export interface Crossings { upper: Rect; middle: Rect; lower: Rect }

/** The cobbled square: a rounded rectangle on the inside of the Kettle bend. */
function paveSquare(m: MapBuilder): void {
  for (let y = 34; y <= 52; y++) for (let x = 40; x <= 70; x++) {
    const dx = Math.abs(x + 0.5 - 55.5) / 12.6, dy = Math.abs(y + 0.5 - 43.6) / 8.2;
    if (dx ** 4 + dy ** 4 < 1 && m.get(x, y) !== 'water') m.set(x, y, 'path_cobble');
  }
}

/** Flagstones framing the Ninefold Ring, and the little basin of the square (lore: chimes dropped in the fountain). */
function ringStones(m: MapBuilder): void {
  for (let y = 36; y <= 50; y++) for (let x = 48; x <= 64; x++) {
    const d = Math.hypot(x + 0.5 - 56, y + 0.5 - 43);
    if (d > 2.4 && d < 4.6 && m.get(x, y) === 'path_cobble') m.set(x, y, 'path_stone');
  }
  m.rect('path_stone', 44, 40, 4, 4);
  m.rect('water_pond', 45, 41, 2, 2);
}

function ground(m: MapBuilder): Crossings {
  m.fill('grass');
  m.patches('grass_lush', { x: 0, y: 0, w: W, h: H }, { scale: 7, threshold: 0.56 });
  // the shrine woods and the high north-east are lusher; the lower south a little drier
  m.rect('grass_lush', 0, 0, W, 6);
  m.patches('grass_lush', { x: 0, y: 0, w: W, h: 14 }, { scale: 4, threshold: 0.4 });

  river(m, RIVER);
  tidyRiver(m, { x: 0, y: 0, w: W, h: H });
  banks(m, { x: 0, y: 0, w: W, h: H });

  // terraces (north = uphill): shrine terrace wall, square wall (jogs west), south-bank walls
  wall(m, 0, 27, 9);
  m.rect('terrace_wall', 27, 9, 2, 4);
  wall(m, 28, 86, 11, [[55, 3]]);
  wall(m, 37, 77, 29, [[55, 3], [68, 2]]);
  m.rect('terrace_wall', 35, 29, 2, 6);
  wall(m, 11, 36, 33, [[19, 3]]);
  wall(m, 0, 10, 35);
  m.rect('terrace_wall', 10, 33, 2, 4);
  wall(m, 80, 103, 31, [[91, 2]]);
  wall(m, 45, 74, 70, [[49, 3]]);
  wall(m, 76, 103, 67, [[83, 2]]);
  m.rect('terrace_wall', 75, 67, 2, 5);

  // laid ways
  paveSquare(m);
  for (const s of STREETS) m.path(s.t, s.pts, s.w, s.wob ?? 0);
  m.rect('path_stone', 58, 26, 19, 3);                 // the teahouse terrace
  m.path('path_stone', [[76, 27], [76, 23]], 2);       // terrace → Oldbridge
  m.rect('path_stone', 36, 37, 8, 3);                  // Pantry forecourt
  m.path('path_plank', [[47, 51], [63, 51]], 1);       // riverside boardwalk below the square
  m.rect('stairs_stone', 60, 51, 2, 2);                // the washing steps down into the Kettle
  ringStones(m);

  // stairs where streets cross walls (re-cut after paving)
  wall(m, 55, 57, 11, [[55, 3]]);
  wall(m, 55, 57, 29, [[55, 3]]);
  wall(m, 68, 69, 29, [[68, 2]]);
  wall(m, 19, 21, 33, [[19, 3]]);
  wall(m, 91, 92, 31, [[91, 2]]);
  wall(m, 49, 51, 70, [[49, 3]]);
  wall(m, 83, 84, 67, [[83, 2]]);

  const middle = bridgeNS(m, BRIDGES.middle.x, BRIDGES.middle.w, BRIDGES.middle.yMid);
  const lower = bridgeNS(m, BRIDGES.lower.x, BRIDGES.lower.w, BRIDGES.lower.yMid);
  const upper = bridgeEW(m, BRIDGES.upper.y, BRIDGES.upper.h, BRIDGES.upper.xMid);
  blob(m, 'gravel', 44, 62, 2.5, 2, ['grass', 'grass_lush', 'dirt']);   // forge yard
  return { upper, middle, lower };
}

export default {
  id: 'kettlewick',
  name: 'Kettlewick',
  kind: 'outdoor',
  region: 'village',
  width: W,
  height: H,
  ambience: ['stream'],
  build(m, ctx) {
    const v = new Village(m, ctx);
    const x = ground(m);

    // the square's first spot is `default` (validators flood-fill from the first spot)
    m.spot('default', 56, 47, 'down');

    for (const [id, tx, ty, interior] of PLOTS) v.building(id, tx, ty, interior);
    // keep the street lamp off the strip's mouth above the Quince garden (a lamp at 18,35 sealed 12..17,35, QT-M2)
    v.keepClear(12, 35, 7, 1);
    buildSquare(v);
    dressNorth(v, x);
    dressWest(v, x);
    dressSouth(v, x);

    for (const e of EXITS) {
      m.warp({ area: e.area, to: { map: e.to, spot: 'from.kettlewick' }, kind: 'walk' });
      m.spot(`from.${e.to}`, e.arrive[0], e.arrive[1], e.facing);
      v.keepClear(e.area.x - 1, e.area.y - 1, e.area.w + 2, e.area.h + 2);
    }
    placeSpots(v, x);
    placeZones(v, x);
    dressWoods(v);
    festivalSpots(m, 'kettlewick');
    if (v.failed.length) ctx.game?.debug?.log?.('kettlewick', `blocked placements: ${v.failed.join(' ')}`);
  },
} satisfies MapDef;
