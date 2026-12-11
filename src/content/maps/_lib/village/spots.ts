/**
 * Kettlewick named spots outside the square (cast.md Appendix B REQUIRED SPOTS + lore.md §7.3 POIs) and zones
 * (mist, ambience, shops, festival and market pitches). Square spots live in square.ts. Owner: map-village.
 */
import type { Village } from './kit';
import type { Crossings } from '../../kettlewick';

export function placeSpots(v: Village, x: Crossings): void {
  const { m } = v;
  const midY = (r: { y: number; h: number }) => r.y + Math.floor(r.h / 2);
  const midX = (r: { x: number; w: number }) => r.x + Math.floor(r.w / 2);

  // --- bridges: upper = Oldbridge (E–W), middle = Lantern Bridge (N–S), lower = Mill Bridge (N–S)
  const u = x.upper, mid = x.middle, low = x.lower;
  m.spot('bridge.upper', midX(u), u.y, 'down');
  m.spot('bridge.upper.2', Math.min(midX(u) + 2, u.x + u.w - 1), u.y, 'down');
  m.spot('bridge.upper.end', u.x + u.w, u.y + 1, 'left');
  m.spot('oldbridge', midX(u) - 1, u.y + 1, 'down');
  m.spot('lantern.post.2', u.x - 1, u.y - 1, 'right');
  m.spot('bridge.middle', mid.x + 1, midY(mid), 'right');
  m.spot('bridge.middle.2', mid.x + 2, midY(mid) + 2 < mid.y + mid.h ? midY(mid) + 2 : midY(mid) - 2, 'right');
  m.spot('bridge.lower', low.x, midY(low), 'left');

  // --- Pantry: Maribel's rain-day cart under the awning, the post outside, the door
  m.spot('pantry.door', 40, 37, 'down');
  m.spot('pantry.awning', 41, 37, 'down');
  m.spot('pantry.awning.2', 42, 37, 'up');
  v.lantern('lantern.post', 36, 37);
  m.spot('lantern.post.3', 37, 38, 'left');

  // --- shrine terrace
  m.spot('archive.steps', 31, 21, 'down');
  m.spot('lamp_loft.door', 62, 35, 'down');
  m.spot('lamp_loft.roof', 64, 28, 'down');
  m.spot('lamp_loft.roof.2', 65, 28, 'down');
  m.spot('teahouse.garden', 72, 20, 'up');
  m.spot('teahouse.garden.2', 73, 23, 'left');

  // --- west bank
  m.spot('school.door', 37, 49, 'down');
  m.spot('school.tree', 34, 52, 'right');
  m.spot('school.tree.2', 36, 52, 'left');
  m.spot('school.tree.3', 35, 53, 'up');
  m.spot('school.yard', 39, 51, 'down');
  const [b1x, b1y] = v.shore(45, 53);
  m.spot('river.bank', b1x, b1y, 'down');
  const [b2x, b2y] = v.shore(36, 55);
  m.spot('river.bank.2', b2x, b2y, 'down');
  m.spot('river.steps', 61, 51, 'down');
  m.spot('river.steps.2', 61, 52, 'down');

  // --- south bank
  m.spot('forge.yard', 43, 61, 'left');
  m.spot('forge.yard.fence', 44, 65, 'up');
  m.spot('fishmonger.stall', 66, 55, 'down');
  m.spot('fishmonger.stall.front', 66, 58, 'up');
  m.spot('apothecary.herb_garden', 66, 64, 'down');
  m.spot('carpenter.yard', 88, 43, 'right');
  m.spot('carpenter.yard.2', 91, 44, 'left');
  m.spot('river.bank.east', 83, 28, 'left');
}

export function placeZones(v: Village, x: Crossings): void {
  const { m } = v;
  // dawn mist pooling over the Kettle (strongest on mist days; the atmosphere fades it with distance)
  m.zone('mist.kettle', { x: 44, y: 49, w: 30, h: 10 }, { mist: 0.35, dawn: true });
  m.zone('mist.oldbridge', { x: 74, y: 16, w: 12, h: 16 }, { mist: 0.3, dawn: true });
  m.zone('mist.millrace', { x: 8, y: 56, w: 24, h: 12 }, { mist: 0.4, dawn: true });
  // ambience
  m.zone('ambience.kettle', { x: 46, y: 48, w: 28, h: 12 }, { ambience: { stream: 0.8 } });
  m.zone('ambience.forge', { x: 40, y: 57, w: 16, h: 10 }, { ambience: { fire: 0.6 }, clang: true });
  m.zone('ambience.chimes', { x: 56, y: 45, w: 10, h: 7 }, { ambience: { chimes: 0.7 } });
  m.zone('ambience.ducks', { x: 3, y: 54, w: 14, h: 10 }, { ambience: { frogs: 0.6 } });
  m.zone('ambience.steps', { x: 48, y: 0, w: 18, h: 12 }, { ambience: { bamboo: 0.4, birds: 0.5 } });

  // shop fronts (the shops system may use them for queues / awnings)
  m.zone('shop.pantry', { x: 36, y: 37, w: 8, h: 3 }, { shop: 'pantry' });
  m.zone('shop.fishmonger.stall', { x: 64, y: 55, w: 5, h: 4 }, { shop: 'fishmonger' });
  m.zone('shop.noodle_cart', { x: 47, y: 43, w: 5, h: 4 }, { shop: 'noodles', spot: 'square.noodle_stall' });

  // market pitches (daily stalls) and Night Market pitches (empty until the Craft lantern; 3×2 each)
  const pitches: [number, number][] = [[62, 38], [62, 42]];
  pitches.forEach(([px, py], i) => m.zone(`market.pitch.${i + 1}`, { x: px, y: py, w: 3, h: 2 }, { stall: true }));
  const night: [number, number][] = [[46, 38], [51, 38], [59, 40], [59, 44], [48, 48]];   // free 3×2 cobble, 1-tile margins
  night.forEach(([px, py], i) => m.zone(`night_market.pitch.${i + 1}`, { x: px, y: py, w: 3, h: 2 }, { stall: true, flag: 'lantern.craft' }));

  // festival venues (the festival system places tables, stalls and people inside them)
  m.zone('festival.square', { x: 43, y: 35, w: 25, h: 16 }, { festivals: ['first_flush', 'harvest_table', 'long_night_kindling'] });
  m.zone('festival.first_flush.bushes', { x: 46, y: 38, w: 8, h: 2 }, { festival: 'first_flush', pots: true });
  m.zone('festival.harvest_table.tables', { x: 52, y: 47, w: 10, h: 2 }, { festival: 'harvest_table', tables: true });
  m.zone('festival.mistblossom_viewing', { x: 47, y: 1, w: 19, h: 28 }, { festival: 'mistblossom_viewing', blankets: true });
  const mid = x.middle;
  m.zone('festival.lanternfall', { x: mid.x - 8, y: mid.y - 2, w: mid.w + 16, h: mid.h + 4 }, { festival: 'lanternfall', launch: [mid.x + 1, mid.y + 2] });
  m.zone('festival.firefly_vigil', { x: 30, y: 48, w: 56, h: 16 }, { festival: 'firefly_vigil', count: 'oldbridge' });
  m.zone('festival.long_night_kindling.steps', { x: 53, y: 0, w: 7, h: 33 }, { festival: 'long_night_kindling' });
}
